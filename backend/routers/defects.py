from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.models import Defect
from backend.schemas import DefectCreate, DefectUpdate, DefectResponse
import json

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/", response_model=DefectResponse)
def create_defect(defect: DefectCreate, db: Session = Depends(get_db)):
    db_defect = Defect(**defect.dict())
    if defect.tags:
        db_defect.tags = json.dumps(defect.tags)
    db.add(db_defect)
    db.commit()
    db.refresh(db_defect)
    return db_defect

@router.get("/", response_model=list[DefectResponse])
def list_defects(
    status: str = None,
    severity: str = None,
    priority: str = None,
    assigned_to: str = None,
    execution_log_id: int = None,
    db: Session = Depends(get_db)
):
    query = db.query(Defect)
    if status:
        query = query.filter(Defect.status == status)
    if severity:
        query = query.filter(Defect.severity == severity)
    if priority:
        query = query.filter(Defect.priority == priority)
    if assigned_to:
        query = query.filter(Defect.assigned_to == assigned_to)
    if execution_log_id:
        query = query.filter(Defect.execution_log_id == execution_log_id)
    
    defects = query.all()
    return defects

@router.get("/{defect_id}", response_model=DefectResponse)
def get_defect(defect_id: int, db: Session = Depends(get_db)):
    defect = db.query(Defect).filter(Defect.id == defect_id).first()
    if not defect:
        raise HTTPException(status_code=404, detail="Defect not found")
    return defect

@router.put("/{defect_id}", response_model=DefectResponse)
def update_defect(defect_id: int, defect_update: DefectUpdate, db: Session = Depends(get_db)):
    defect = db.query(Defect).filter(Defect.id == defect_id).first()
    if not defect:
        raise HTTPException(status_code=404, detail="Defect not found")
    
    update_data = defect_update.dict(exclude_unset=True)
    if "tags" in update_data and update_data["tags"] is not None:
        update_data["tags"] = json.dumps(update_data["tags"])
    
    for field, value in update_data.items():
        setattr(defect, field, value)
    
    db.commit()
    db.refresh(defect)
    return defect

@router.delete("/{defect_id}")
def delete_defect(defect_id: int, db: Session = Depends(get_db)):
    defect = db.query(Defect).filter(Defect.id == defect_id).first()
    if not defect:
        raise HTTPException(status_code=404, detail="Defect not found")
    db.delete(defect)
    db.commit()
    return {"message": "Defect deleted successfully"}

@router.post("/{defect_id}/comments")
def add_comment(defect_id: int, comment: str, author: str = "user", db: Session = Depends(get_db)):
    defect = db.query(Defect).filter(Defect.id == defect_id).first()
    if not defect:
        raise HTTPException(status_code=404, detail="Defect not found")
    
    import datetime
    new_comment = {
        "text": comment,
        "author": author,
        "timestamp": datetime.datetime.utcnow().isoformat()
    }
    
    existing_comments = []
    if defect.comments:
        try:
            existing_comments = json.loads(defect.comments)
        except:
            existing_comments = []
    
    existing_comments.append(new_comment)
    defect.comments = json.dumps(existing_comments)
    
    db.commit()
    return {"message": "Comment added successfully"}