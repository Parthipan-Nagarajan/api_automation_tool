from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.schemas import RunWorkflowRequest
from backend.services.executor import execute_workflow
from backend.services.ai_agent import summarize_results
from backend.models import DataSet, DataSetRow
from backend.schemas import DataDrivenExecutionRequest
import json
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

@router.post("/execute-data-driven")
async def execute_data_driven(
    req: DataDrivenExecutionRequest,
    db: Session = Depends(get_db)
):
    """
    Execute workflow for each row in a dataset.
    Substitutes variables from Excel columns into the workflow.
    """
    workflow = db.query(Workflow).filter(Workflow.id == req.workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    dataset = db.query(DataSet).filter(DataSet.id == req.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    # Get all pending rows
    rows = db.query(DataSetRow).filter(
        DataSetRow.dataset_id == req.dataset_id,
        DataSetRow.status == "pending"
    ).all()
    
    execution_results = []
    
    for dset_row in rows:
        row_data = json.loads(dset_row.data)
        
        try:
            # Substitute variables in workflow from row data
            workflow_payload = json.loads(workflow.nodes) if isinstance(workflow.nodes, str) else workflow.nodes
            
            # Replace placeholders {column_name} in workflow with row values
            for var_name, excel_column in req.variable_mapping.items():
                value = row_data.get(excel_column)
                # Replace in workflow/nodes as needed (implementation depends on your workflow structure)
                # This is a simplified example; adjust based on your actual workflow format
            
            # Execute workflow with substituted variables (call your execution logic)
            # result = await execute_workflow_with_data(workflow_payload, req.environment_id)
            
            # For now, just mark as executed
            dset_row.status = "executed"
            execution_results.append({
                "row_number": dset_row.row_number,
                "status": "executed",
                "data": row_data
            })
            
        except Exception as e:
            dset_row.status = "failed"
            dset_row.error_message = str(e)
            execution_results.append({
                "row_number": dset_row.row_number,
                "status": "failed",
                "error": str(e)
            })
        
        db.add(dset_row)
    
    db.commit()
    
    return {
        "workflow_id": req.workflow_id,
        "dataset_id": req.dataset_id,
        "total_rows": len(rows),
        "results": execution_results
    }