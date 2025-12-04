from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.models import Environment, Project

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/")
def create_environment(name: str, secret: str, project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    env = Environment(name=name, secret=secret, project_id=project_id)
    db.add(env)
    db.commit()
    db.refresh(env)
    return {"id": env.id, "name": env.name, "secret": env.secret, "project_id": env.project_id}

@router.get("/")
def list_environments(db: Session = Depends(get_db)):
    envs = db.query(Environment).all()
    return [{"id": e.id, "name": e.name, "secret": e.secret, "project_id": e.project_id} for e in envs]