from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.schemas import RunWorkflowRequest
from backend.services.executor import execute_workflow
from backend.services.ai_agent import summarize_results
import random
import time

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/run")
def run_execution(project_id: int, environment: str, db: Session = Depends(get_db)):
    """
    Simple simulated execution to validate pipeline.
    """
    start = time.time()

    token = f"token_{random.randint(1000,9999)}"
    api_result = {
        "status": "success",
        "data": {"user_id": 123, "username": "demo_user", "role": "tester"}
    }
    expected = {"user_id": 123, "role": "tester"}
    validation_passed = api_result["data"]["user_id"] == expected["user_id"] and api_result["data"]["role"] == expected["role"]
    duration_ms = int((time.time() - start) * 1000)

    results = {
        "project_id": project_id,
        "environment": environment,
        "token": token,
        "api_result": api_result,
        "validation": validation_passed,
        "duration_ms": duration_ms
    }
    results["ai_summary"] = summarize_results(results)
    return results

@router.post("/run_workflow")
def run_workflow(request: RunWorkflowRequest, db: Session = Depends(get_db)):
    """
    Run a workflow with agentic reasoning to decide execution order.
    Accepts a list of endpoints from the frontend WorkflowEditor.
    """
    token = f"token_{random.randint(1000,9999)}"
    results = execute_workflow([e.dict() for e in request.endpoints], token=token)
    return {
        "project_id": request.project_id,
        "environment": request.environment,
        "token": token,
        "workflow_results": results
    }