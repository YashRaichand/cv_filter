from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Text, Boolean
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./cvfilter.db")

# Render PostgreSQL gives postgres:// but SQLAlchemy needs postgresql://
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class Candidate(Base):
    __tablename__ = "candidates"
    id              = Column(Integer, primary_key=True, index=True)
    name            = Column(String(200))
    email           = Column(String(200))
    phone           = Column(String(50), nullable=True)
    position        = Column(String(200), default="Data Scientist")
    resume_text     = Column(Text)
    resume_filename = Column(String(300), nullable=True)
    # Scores
    ats_score       = Column(Float)
    skill_score     = Column(Float)
    experience_score= Column(Float)
    education_score = Column(Float)
    completeness_score = Column(Float)
    # Extracted info
    skills_found    = Column(Text)       # comma separated
    years_experience= Column(Float, default=0)
    education_level = Column(String(100), default="Not Specified")
    has_github      = Column(Boolean, default=False)
    has_linkedin    = Column(Boolean, default=False)
    has_quantified  = Column(Boolean, default=False)
    # ATS Review
    strengths       = Column(Text)       # JSON string
    weaknesses      = Column(Text)       # JSON string
    suggestions     = Column(Text)       # JSON string
    missing_keywords= Column(Text)       # JSON string
    # Meta
    uploaded_at     = Column(DateTime, default=datetime.utcnow)
    status          = Column(String(50), default="reviewed")  # reviewed / shortlisted / rejected

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    Base.metadata.create_all(bind=engine)
