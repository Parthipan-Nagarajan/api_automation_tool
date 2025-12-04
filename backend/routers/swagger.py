from fastapi import APIRouter, UploadFile, HTTPException, Depends
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.models import Endpoint, Project
import json

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/upload")
async def upload_swagger(file: UploadFile, project_id: int, db: Session = Depends(get_db)):
    if not file.filename.endswith(".json"):
        raise HTTPException(status_code=400, detail="Only JSON Swagger supported")
    content = await file.read()
    try:
        swagger_json = json.loads(content)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON file")

    paths = swagger_json.get("paths", {})
    endpoints = [{"url": k, "methods": list(v.keys())} for k, v in paths.items()]

    # Clear old endpoints for this project
    
    db.query(Endpoint).filter(Endpoint.project_id == project_id).delete()

    # Save new endpoints
    for ep in endpoints:
        db.add(Endpoint(
            project_id=project_id,
            url=ep["url"],
            methods=",".join(ep["methods"])
        ))
    db.commit()
   
    return {"project_id": project_id, "endpoints": endpoints}

@router.get("/endpoints/{project_id}")
def list_endpoints(project_id: int, db: Session = Depends(get_db)):
    eps = db.query(Endpoint).filter(Endpoint.project_id == project_id).all()
    return [{"url": e.url, "methods": e.methods.split(",")} for e in eps]