from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from backend.database import SessionLocal
from backend.models import Environment, Project
from backend.schemas import EnvironmentCreate, EnvironmentUpdate
import json

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/")
def create_environment(env_data: EnvironmentCreate, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == env_data.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    headers_json = json.dumps([h.dict() for h in env_data.headers]) if env_data.headers else None
    
    env = Environment(
        name=env_data.name,
        secret=env_data.secret,
        project_id=env_data.project_id,
        headers=headers_json
    )
    db.add(env)
    db.commit()
    db.refresh(env)
    
    return {
        "id": env.id,
        "name": env.name,
        "secret": env.secret,
        "project_id": env.project_id,
        "headers": json.loads(env.headers) if env.headers else []
    }

@router.get("/")
def list_environments(db: Session = Depends(get_db)):
    envs = db.query(Environment).all()
    out = []
    for e in envs:
        out.append({
            "id": e.id,
            "name": e.name,
            "secret": e.secret,
            "project_id": e.project_id,
            "headers": json.loads(e.headers) if e.headers else []
        })
    return out

@router.get("/{env_id}")
def get_environment(env_id: int, db: Session = Depends(get_db)):
    env = db.query(Environment).filter(Environment.id == env_id).first()
    if not env:
        raise HTTPException(status_code=404, detail="Environment not found")
    return {
        "id": env.id,
        "name": env.name,
        "secret": env.secret,
        "project_id": env.project_id,
        "headers": json.loads(env.headers) if env.headers else []
    }

@router.put("/{env_id}")
def update_environment(env_id: int, env_data: EnvironmentUpdate, db: Session = Depends(get_db)):
    env = db.query(Environment).filter(Environment.id == env_id).first()
    if not env:
        raise HTTPException(status_code=404, detail="Environment not found")

    if env_data.name is not None:
        env.name = env_data.name
    if env_data.secret is not None:
        env.secret = env_data.secret
    if env_data.headers is not None:
        try:
            headers_json = json.dumps([h.dict() for h in env_data.headers])
            env.headers = headers_json
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid headers format")

    db.commit()
    db.refresh(env)
    return {
        "id": env.id,
        "name": env.name,
        "secret": env.secret,
        "project_id": env.project_id,
        "headers": json.loads(env.headers) if env.headers else []
    }

@router.delete("/{env_id}")
def delete_environment(env_id: int, db: Session = Depends(get_db)):
    env = db.query(Environment).filter(Environment.id == env_id).first()
    if not env:
        raise HTTPException(status_code=404, detail="Environment not found")

    db.delete(env)
    db.commit()
    return {"message": "Environment deleted"}