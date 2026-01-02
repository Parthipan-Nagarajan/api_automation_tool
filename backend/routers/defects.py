from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.models import Defect
from backend.schemas import DefectCreate, DefectUpdate, DefectResponse
import json
from datetime import datetime
import uuid
from typing import Optional

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def _serialize_field(value):
    """Helper to serialize values to JSON if needed"""
    if value is None:
        return None
    if isinstance(value, (dict, list)):
        return json.dumps(value)
    if isinstance(value, bool):
        return "true" if value else "false"
    return value

@router.post("/", response_model=DefectResponse)
def create_defect(defect: DefectCreate, db: Session = Depends(get_db)):
    """Create a new defect with comprehensive fields"""
    
    # Generate defect_id if not provided
    defect_id = defect.defect_id or f"DEF-{uuid.uuid4().hex[:8].upper()}"
    
    db_defect = Defect(
        defect_id=defect_id,
        title=defect.title,
        description=defect.description,
        severity=defect.severity,
        priority=defect.priority,
        status=defect.status,
        category=defect.category,
        linked_test_case_id=defect.linked_test_case_id,
        linked_step_id=defect.linked_step_id,
        assertion_type=defect.assertion_type,
        expected_value=_serialize_field(defect.expected_value),
        actual_value=_serialize_field(defect.actual_value),
        request_details=_serialize_field(defect.request_details),
        response_details=_serialize_field(defect.response_details),
        latency_ms=defect.latency_ms,
        reproducibility=defect.reproducibility,
        environment=_serialize_field(defect.environment),
        created_by_agent=defect.created_by_agent,
        root_cause_summary=defect.root_cause_summary,
        suggested_fix=defect.suggested_fix,
        correlation_id=defect.correlation_id,
        workflow_id=defect.workflow_id,
        test_run_id=defect.test_run_id,
        execution_log_id=defect.execution_log_id,
        agent_trace=_serialize_field(defect.agent_trace),
        retry_attempts=defect.retry_attempts,
        is_blocker=_serialize_field(defect.is_blocker),
        is_auto_created=_serialize_field(defect.is_auto_created),
        is_duplicate_of=defect.is_duplicate_of,
        linked_requirements=_serialize_field(defect.linked_requirements),
        linked_api_spec_section=defect.linked_api_spec_section,
        assigned_to=defect.assigned_to,
        reported_by=defect.reported_by,
        steps_to_reproduce=defect.steps_to_reproduce,
        tags=_serialize_field(defect.tags) if defect.tags else None,
        comments=json.dumps([])  # Initialize empty comments array
    )
    
    # Initialize history with creation event
    history = [{
        "action": "created",
        "status": defect.status,
        "timestamp": datetime.utcnow().isoformat(),
        "details": f"Defect created by {defect.created_by_agent}"
    }]
    db_defect.history = json.dumps(history)
    
    db.add(db_defect)
    db.commit()
    db.refresh(db_defect)
    return db_defect

@router.get("/", response_model=list[DefectResponse])
def list_defects(
    status: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    assigned_to: Optional[str] = Query(None),
    execution_log_id: Optional[int] = Query(None),
    is_blocker: Optional[bool] = Query(None),
    test_run_id: Optional[str] = Query(None),
    correlation_id: Optional[str] = Query(None),
    limit: int = Query(100, le=1000),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    """List defects with comprehensive filtering"""
    query = db.query(Defect)
    
    if status:
        query = query.filter(Defect.status == status)
    if severity:
        query = query.filter(Defect.severity == severity)
    if priority:
        query = query.filter(Defect.priority == priority)
    if category:
        query = query.filter(Defect.category == category)
    if assigned_to:
        query = query.filter(Defect.assigned_to == assigned_to)
    if execution_log_id:
        query = query.filter(Defect.execution_log_id == execution_log_id)
    if is_blocker is not None:
        blocker_str = "true" if is_blocker else "false"
        query = query.filter(Defect.is_blocker == blocker_str)
    if test_run_id:
        query = query.filter(Defect.test_run_id == test_run_id)
    if correlation_id:
        query = query.filter(Defect.correlation_id == correlation_id)
    
    defects = query.order_by(Defect.created_at.desc()).offset(offset).limit(limit).all()
    return defects

@router.get("/{defect_id_or_pk}", response_model=DefectResponse)
def get_defect(defect_id_or_pk: str, db: Session = Depends(get_db)):
    """Get a defect by ID (database ID or defect_id)"""
    # Try to get by database ID first
    try:
        db_id = int(defect_id_or_pk)
        defect = db.query(Defect).filter(Defect.id == db_id).first()
        if defect:
            return defect
    except ValueError:
        pass
    
    # Try to get by defect_id
    defect = db.query(Defect).filter(Defect.defect_id == defect_id_or_pk).first()
    if not defect:
        raise HTTPException(status_code=404, detail="Defect not found")
    return defect

@router.put("/{defect_id_or_pk}", response_model=DefectResponse)
def update_defect(defect_id_or_pk: str, defect_update: DefectUpdate, db: Session = Depends(get_db)):
    """Update a defect by ID or defect_id"""
    # Try to get by database ID first
    defect = None
    try:
        db_id = int(defect_id_or_pk)
        defect = db.query(Defect).filter(Defect.id == db_id).first()
    except ValueError:
        pass
    
    # Try to get by defect_id
    if not defect:
        defect = db.query(Defect).filter(Defect.defect_id == defect_id_or_pk).first()
    
    if not defect:
        raise HTTPException(status_code=404, detail="Defect not found")
    
    update_data = defect_update.dict(exclude_unset=True)
    
    # Track status changes in history
    old_status = defect.status
    
    for field, value in update_data.items():
        if value is not None:
            setattr(defect, field, _serialize_field(value) if field in [
                'expected_value', 'actual_value', 'request_details', 'response_details',
                'environment', 'agent_trace', 'tags', 'is_blocker', 'is_duplicate_of',
                'linked_requirements'
            ] else value)
    
    # Add history entry if status changed
    if "status" in update_data and update_data["status"] != old_status:
        try:
            history = json.loads(defect.history or "[]")
        except:
            history = []
        
        history.append({
            "action": "status_changed",
            "from_status": old_status,
            "to_status": update_data["status"],
            "timestamp": datetime.utcnow().isoformat()
        })
        defect.history = json.dumps(history)
    
    db.commit()
    db.refresh(defect)
    return defect

@router.delete("/{defect_id_or_pk}")
def delete_defect(defect_id_or_pk: str, db: Session = Depends(get_db)):
    """Delete a defect by ID or defect_id"""
    defect = None
    try:
        db_id = int(defect_id_or_pk)
        defect = db.query(Defect).filter(Defect.id == db_id).first()
    except ValueError:
        pass
    
    if not defect:
        defect = db.query(Defect).filter(Defect.defect_id == defect_id_or_pk).first()
    
    if not defect:
        raise HTTPException(status_code=404, detail="Defect not found")
    
    db.delete(defect)
    db.commit()
    return {"message": "Defect deleted successfully"}

@router.post("/{defect_id_or_pk}/comments")
def add_comment(defect_id_or_pk: str, comment: str, author: str = "user", db: Session = Depends(get_db)):
    """Add a comment to a defect"""
    defect = None
    try:
        db_id = int(defect_id_or_pk)
        defect = db.query(Defect).filter(Defect.id == db_id).first()
    except ValueError:
        pass
    
    if not defect:
        defect = db.query(Defect).filter(Defect.defect_id == defect_id_or_pk).first()
    
    if not defect:
        raise HTTPException(status_code=404, detail="Defect not found")
    
    new_comment = {
        "text": comment,
        "author": author,
        "timestamp": datetime.utcnow().isoformat()
    }
    
    try:
        existing_comments = json.loads(defect.comments or "[]")
    except:
        existing_comments = []
    
    existing_comments.append(new_comment)
    defect.comments = json.dumps(existing_comments)
    
    db.commit()
    return {"message": "Comment added successfully"}

@router.post("/{defect_id_or_pk}/mark-duplicate")
def mark_duplicate(defect_id_or_pk: str, duplicate_of: str, db: Session = Depends(get_db)):
    """Mark a defect as duplicate of another"""
    defect = None
    try:
        db_id = int(defect_id_or_pk)
        defect = db.query(Defect).filter(Defect.id == db_id).first()
    except ValueError:
        pass
    
    if not defect:
        defect = db.query(Defect).filter(Defect.defect_id == defect_id_or_pk).first()
    
    if not defect:
        raise HTTPException(status_code=404, detail="Defect not found")
    
    defect.is_duplicate_of = duplicate_of
    defect.status = "closed"
    
    try:
        history = json.loads(defect.history or "[]")
    except:
        history = []
    
    history.append({
        "action": "marked_duplicate",
        "duplicate_of": duplicate_of,
        "timestamp": datetime.utcnow().isoformat()
    })
    defect.history = json.dumps(history)
    
    db.commit()
    db.refresh(defect)
    return defect

@router.get("/stats/by-severity")
def get_stats_by_severity(test_run_id: Optional[str] = Query(None), db: Session = Depends(get_db)):
    """Get defect statistics grouped by severity"""
    query = db.query(Defect)
    if test_run_id:
        query = query.filter(Defect.test_run_id == test_run_id)
    
    stats = {
        "critical": query.filter(Defect.severity == "critical").count(),
        "high": query.filter(Defect.severity == "high").count(),
        "medium": query.filter(Defect.severity == "medium").count(),
        "low": query.filter(Defect.severity == "low").count()
    }
    return stats

@router.get("/stats/by-category")
def get_stats_by_category(test_run_id: Optional[str] = Query(None), db: Session = Depends(get_db)):
    """Get defect statistics grouped by category"""
    query = db.query(Defect)
    if test_run_id:
        query = query.filter(Defect.test_run_id == test_run_id)
    
    categories = db.query(Defect.category).distinct()
    stats = {cat[0]: query.filter(Defect.category == cat[0]).count() for cat in categories}
    return stats