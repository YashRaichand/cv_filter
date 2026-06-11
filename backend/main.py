import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from .db.database import init_db
from .routers.candidates import router as candidates_router

app = FastAPI(title="CV Filter API", version="1.0.0", description="Data Science Job CV Filter & ATS Scorer")

app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

@app.on_event("startup")
def startup():
    init_db()

app.include_router(candidates_router)

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "CV Filter", "version": "1.0.0"}

# ── Serve React frontend ──────────────────────────────────────────────────────
STATIC = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
if os.path.exists(STATIC):
    app.mount("/assets", StaticFiles(directory=os.path.join(STATIC, "assets")), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        return FileResponse(os.path.join(STATIC, "index.html"))
