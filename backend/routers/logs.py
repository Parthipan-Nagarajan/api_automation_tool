# backend/routers/logs.py
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from backend.database import SessionLocal
from backend.models import ExecutionLog
from backend.schemas import ExecutionLogResponse
from typing import List, Optional

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("/logs", response_model=List[ExecutionLogResponse])
def get_execution_logs(
    workflow_id: Optional[int] = Query(None),
    environment: Optional[str] = Query(None),
    status: Optional[str] = Query(None),  # "success", "failed", "timeout"
    limit: int = Query(100, le=1000),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    """
    Retrieve execution logs with optional filters.
    - workflow_id: filter by workflow
    - environment_id: filter by environment
    - status: filter by execution status
    - limit/offset: pagination
    """
    query = db.query(ExecutionLog)
    
    if workflow_id:
        query = query.filter(ExecutionLog.workflow_id == workflow_id)
    if environment:
        query = query.filter(ExecutionLog.environment == environment)
    if status:
        query = query.filter(ExecutionLog.status == status)
    
    # Order by most recent first
    logs = query.order_by(ExecutionLog.start_time.desc()).offset(offset).limit(limit).all()
    return logs

@router.get("/logs/{log_id}", response_model=ExecutionLogResponse)
def get_execution_log(log_id: int, db: Session = Depends(get_db)):
    """Retrieve a single execution log by ID."""
    log = db.query(ExecutionLog).filter(ExecutionLog.id == log_id).first()
    if not log:
        raise HTTPException(status_code=404, detail="Execution log not found")
    return log

@router.get("/logs/workflow/{workflow_id}/stats")
def get_workflow_execution_stats(workflow_id: int, db: Session = Depends(get_db)):
    """
    Get execution statistics for a workflow.
    Returns: total runs, success count, failure count, avg duration.
    """
    logs = db.query(ExecutionLog).filter(ExecutionLog.workflow_id == workflow_id).all()
    
    if not logs:
        return {
            "total_runs": 0,
            "success_count": 0,
            "failed_count": 0,
            "timeout_count": 0,
            "avg_duration_ms": 0,
            "total_duration_ms": 0
        }
    
    success = len([l for l in logs if l.status == "success"])
    failed = len([l for l in logs if l.status == "failed"])
    timeout = len([l for l in logs if l.status == "timeout"])
    total_duration = sum([l.duration_ms or 0 for l in logs if l.duration_ms])
    avg_duration = total_duration // len(logs) if logs else 0
    
    return {
        "total_runs": len(logs),
        "success_count": success,
        "failed_count": failed,
        "timeout_count": timeout,
        "avg_duration_ms": avg_duration,
        "total_duration_ms": total_duration
    }

@router.delete("/logs/{log_id}")
def delete_execution_log(log_id: int, db: Session = Depends(get_db)):
    """Delete a single execution log."""
    log = db.query(ExecutionLog).filter(ExecutionLog.id == log_id).first()
    if not log:
        raise HTTPException(status_code=404, detail="Execution log not found")
    
    db.delete(log)
    db.commit()
    return {"message": "Execution log deleted"}

@router.delete("/logs/workflow/{workflow_id}")
def delete_workflow_logs(workflow_id: int, db: Session = Depends(get_db)):
    """Delete all logs for a workflow."""
    count = db.query(ExecutionLog).filter(ExecutionLog.workflow_id == workflow_id).delete()
    db.commit()
    return {"message": f"Deleted {count} execution logs"}