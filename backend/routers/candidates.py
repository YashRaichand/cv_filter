import json, io, re
from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from pydantic import BaseModel

from ..db.database import get_db, Candidate
from ..ml.scorer import score_resume

router = APIRouter(prefix="/api/candidates", tags=["candidates"])

# ── Pydantic schemas ──────────────────────────────────────────────────────────
class CandidateOut(BaseModel):
    id: int
    name: str
    email: str
    phone: Optional[str]
    position: str
    ats_score: float
    skill_score: float
    experience_score: float
    education_score: float
    completeness_score: float
    skills_found: list
    years_experience: float
    education_level: str
    has_github: bool
    has_linkedin: bool
    has_quantified: bool
    strengths: list
    weaknesses: list
    suggestions: list
    missing_keywords: list
    uploaded_at: str
    status: str

    class Config:
        from_attributes = True

def parse_json_field(val):
    if not val: return []
    try:    return json.loads(val)
    except: return [v.strip() for v in val.split(',') if v.strip()]

def candidate_to_dict(c: Candidate) -> dict:
    return {
        'id':                 c.id,
        'name':               c.name,
        'email':              c.email,
        'phone':              c.phone or '',
        'position':           c.position,
        'ats_score':          c.ats_score,
        'skill_score':        c.skill_score,
        'experience_score':   c.experience_score,
        'education_score':    c.education_score,
        'completeness_score': c.completeness_score,
        'skills_found':       parse_json_field(c.skills_found),
        'years_experience':   c.years_experience,
        'education_level':    c.education_level,
        'has_github':         c.has_github,
        'has_linkedin':       c.has_linkedin,
        'has_quantified':     c.has_quantified,
        'strengths':          parse_json_field(c.strengths),
        'weaknesses':         parse_json_field(c.weaknesses),
        'suggestions':        parse_json_field(c.suggestions),
        'missing_keywords':   parse_json_field(c.missing_keywords),
        'uploaded_at':        c.uploaded_at.isoformat() if c.uploaded_at else '',
        'status':             c.status,
    }

def extract_pdf_text(content: bytes) -> str:
    try:
        import fitz
        doc = fitz.open(stream=content, filetype="pdf")
        return "\n".join(page.get_text() for page in doc)
    except:
        return content.decode('utf-8', errors='ignore')

# ── Routes ────────────────────────────────────────────────────────────────────
@router.post("/upload")
async def upload_resume(
    name:     str = Form(...),
    email:    str = Form(...),
    phone:    str = Form(""),
    position: str = Form("Data Scientist"),
    file:     UploadFile = File(...),
    db:       Session = Depends(get_db)
):
    content = await file.read()
    if file.filename.lower().endswith('.pdf'):
        text = extract_pdf_text(content)
    else:
        text = content.decode('utf-8', errors='ignore')

    if len(text.strip()) < 50:
        raise HTTPException(status_code=400, detail="Could not extract text from resume. Please upload a text-based PDF.")

    result = score_resume(text)

    candidate = Candidate(
        name=name, email=email, phone=phone, position=position,
        resume_text=text[:10000],
        resume_filename=file.filename,
        ats_score=result['ats_score'],
        skill_score=result['skill_score'],
        experience_score=result['experience_score'],
        education_score=result['education_score'],
        completeness_score=result['completeness_score'],
        skills_found=json.dumps(result['skills_found']),
        years_experience=result['years_experience'],
        education_level=result['education_level'],
        has_github=result['has_github'],
        has_linkedin=result['has_linkedin'],
        has_quantified=result['has_quantified'],
        strengths=json.dumps(result['strengths']),
        weaknesses=json.dumps(result['weaknesses']),
        suggestions=json.dumps(result['suggestions']),
        missing_keywords=json.dumps(result['missing_keywords']),
        status='reviewed'
    )
    db.add(candidate)
    db.commit()
    db.refresh(candidate)
    return candidate_to_dict(candidate)

@router.post("/review-text")
async def review_text(payload: dict):
    """Review pasted resume text directly (no file upload)"""
    text = payload.get('text', '')
    if len(text.strip()) < 50:
        raise HTTPException(status_code=400, detail="Resume text too short")
    return score_resume(text)

@router.get("/")
def get_candidates(
    skip: int = 0, limit: int = 50,
    status: Optional[str] = None,
    min_score: Optional[float] = None,
    db: Session = Depends(get_db)
):
    q = db.query(Candidate)
    if status:    q = q.filter(Candidate.status == status)
    if min_score: q = q.filter(Candidate.ats_score >= min_score)
    q = q.order_by(Candidate.ats_score.desc())
    total = q.count()
    items = q.offset(skip).limit(limit).all()
    return {'total': total, 'candidates': [candidate_to_dict(c) for c in items]}

@router.get("/stats")
def get_stats(db: Session = Depends(get_db)):
    total     = db.query(Candidate).count()
    shortlist = db.query(Candidate).filter(Candidate.status == 'shortlisted').count()
    rejected  = db.query(Candidate).filter(Candidate.status == 'rejected').count()
    avg_score = db.query(func.avg(Candidate.ats_score)).scalar() or 0
    top5      = db.query(Candidate).order_by(Candidate.ats_score.desc()).limit(5).all()
    score_dist = {
        'excellent': db.query(Candidate).filter(Candidate.ats_score >= 80).count(),
        'good':      db.query(Candidate).filter(Candidate.ats_score >= 60, Candidate.ats_score < 80).count(),
        'average':   db.query(Candidate).filter(Candidate.ats_score >= 40, Candidate.ats_score < 60).count(),
        'poor':      db.query(Candidate).filter(Candidate.ats_score < 40).count(),
    }
    return {
        'total': total, 'shortlisted': shortlist, 'rejected': rejected,
        'avg_score': round(float(avg_score), 1),
        'score_distribution': score_dist,
        'top_candidates': [candidate_to_dict(c) for c in top5],
    }

@router.get("/{candidate_id}")
def get_candidate(candidate_id: int, db: Session = Depends(get_db)):
    c = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not c: raise HTTPException(status_code=404, detail="Candidate not found")
    return candidate_to_dict(c)

@router.patch("/{candidate_id}/status")
def update_status(candidate_id: int, payload: dict, db: Session = Depends(get_db)):
    c = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not c: raise HTTPException(status_code=404, detail="Not found")
    c.status = payload.get('status', c.status)
    db.commit()
    return {'id': c.id, 'status': c.status}

@router.delete("/{candidate_id}")
def delete_candidate(candidate_id: int, db: Session = Depends(get_db)):
    c = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not c: raise HTTPException(status_code=404, detail="Not found")
    db.delete(c)
    db.commit()
    return {'deleted': True}
