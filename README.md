# CVFilter — Data Science ATS Scorer & Resume Reviewer

> Full-stack ML project | FastAPI + React + PostgreSQL | Deployed on Render

## Features
- **Resume Upload** — PDF or text paste
- **ATS Scoring** — ML model scores resume 0-100
- **Skill Detection** — 40+ Data Science skills
- **Improvement Tips** — Specific suggestions to boost score
- **HR Dashboard** — Manage and rank all candidates
- **PostgreSQL** — Persistent storage

## Tech Stack
- **ML**: GradientBoosting Regressor (scikit-learn)
- **Backend**: FastAPI + SQLAlchemy
- **Frontend**: React + Vite + Recharts
- **DB**: PostgreSQL (Render free tier)
- **Deploy**: Render

## Local Setup
```bash
# Backend
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload

# Frontend
cd frontend && npm install && npm run build
```

## Deploy on Render
1. Push to GitHub
2. New Web Service → connect repo
3. Build: `bash build.sh`
4. Start: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
5. Add PostgreSQL database → copy DATABASE_URL to env vars

## Author
Abhishek Singh | NIT Patna | 2026
