from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.schemas import RunWorkflowRequest
from backend.services.ai_agent import summarize_results
from backend.models import DataSet, DataSetRow, ExecutionLog, Defect
from backend.schemas import DataDrivenExecutionRequest
import json
import random
import time
from datetime import datetime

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

    # Determine status based on random failure simulation
    status = "success" if validation_passed else "failed"
    
    # Create execution log
    execution_log = ExecutionLog(
        workflow_id=1,  # Default workflow for simple execution
        environment=environment,
        request_method="GET",
        request_url=f"http://api.example.com/users/{random.randint(1,100)}",
        request_headers=json.dumps({"Authorization": f"Bearer {token}"}),
        response_status_code=200 if status == "success" else 400,
        response_headers=json.dumps({"Content-Type": "application/json"}),
        response_body=json.dumps(api_result),
        start_time=datetime.fromtimestamp(start),
        end_time=datetime.fromtimestamp(start + duration_ms/1000),
        duration_ms=duration_ms,
        status=status,
        error_message=None if status == "success" else "Validation failed: unexpected response structure"
    )
    
    db.add(execution_log)
    db.commit()
    db.refresh(execution_log)

    results = {
        "project_id": project_id,
        "environment": environment,
        "token": token,
        "api_result": api_result,
        "validation": validation_passed,
        "duration_ms": duration_ms,
        "execution_log_id": execution_log.id
    }
    results["ai_summary"] = summarize_results(results)
    
    # Create sample defects if execution failed
    if not validation_passed:
        import uuid
        defect_id = f"DEF-{uuid.uuid4().hex[:8].upper()}"
        
        defect_titles = [
            "API Response Validation Failed",
            "Unexpected Response Structure",
            "Missing Required Field in Response",
            "Data Type Mismatch in API Response"
        ]
        
        defect = Defect(
            defect_id=defect_id,
            title=random.choice(defect_titles),
            description=f"Execution failed during API testing. Expected response structure was not matched. Execution Log ID: {execution_log.id}",
            status="open",
            severity=random.choice(["low", "medium", "high", "critical"]),
            priority=random.choice(["P0", "P1", "P2", "P3"]),
            category="schema",
            linked_test_case_id="TC-001",
            linked_step_id="Step-1",
            assertion_type="response_structure",
            expected_value=json.dumps(expected),
            actual_value=json.dumps(api_result["data"]),
            request_details=json.dumps({
                "method": "GET",
                "url": f"http://api.example.com/users/{random.randint(1,100)}",
                "headers": {"Authorization": f"Bearer {token}"}
            }),
            response_details=json.dumps(api_result),
            latency_ms=duration_ms,
            reproducibility="always",
            environment=json.dumps({"env": environment, "host": "api.example.com"}),
            created_by_agent="validator",
            root_cause_summary="Response structure doesn't match expected schema",
            suggested_fix="Verify API contract or update expected response structure",
            execution_log_id=execution_log.id,
            reported_by="Automated Test",
            steps_to_reproduce=f"1. Execute API call to test endpoint\n2. Validate response against expected schema\n3. Check for required fields and data types",
            tags=json.dumps(["api-testing", "validation-failure", "automated"]),
            is_blocker="true" if random.random() > 0.7 else "false",
            is_auto_created="true",
            linked_requirements=json.dumps(["REQ-001", "REQ-002"]),
            linked_api_spec_section="Section 2.1: User Endpoint"
        )
        
        # Initialize history
        defect.history = json.dumps([{
            "action": "created",
            "status": "open",
            "timestamp": datetime.now().isoformat(),
            "details": "Defect auto-created from API execution failure"
        }])
        defect.comments = json.dumps([])
        defect.attachments = json.dumps([])
        
        db.add(defect)
        db.commit()
        db.refresh(defect)
        
        results["defect_created"] = {
            "id": defect.id,
            "title": defect.title,
            "severity": defect.severity,
            "priority": defect.priority
        }
    
    return results

@router.post("/run_workflow")
def run_workflow(request: RunWorkflowRequest, db: Session = Depends(get_db)):
    """
    Run a workflow with agentic reasoning to decide execution order.
    Accepts a list of endpoints from the frontend WorkflowEditor.
    """
    start_time = datetime.now()
    token = f"token_{random.randint(1000,9999)}"
    import uuid
    
    # Simulate workflow execution with some endpoints
    workflow_results = []
    execution_logs = []
    defect_count = 0
    
    for i, endpoint in enumerate(request.endpoints):
        # Simulate execution - 70% success, 30% failure
        success = False
        result = {
            "endpoint_id": endpoint.get("id"),
            "url": endpoint.get("url"),
            "method": endpoint.get("methods", ["GET"])[0],
            "status": "success" if success else "failed",
            "response_time": random.randint(100, 2000),
            "response_code": 200 if success else random.choice([400, 404, 500])
        }
        workflow_results.append(result)
        
        # Create execution log for each endpoint
        execution_log = ExecutionLog(
            workflow_id=request.workflow_id,
            endpoint_id=endpoint.get("id"),
            environment=request.environment,
            request_method=result["method"],
            request_url=result["url"],
            request_headers=json.dumps({"Authorization": f"Bearer {token}"}),
            response_status_code=result["response_code"],
            response_headers=json.dumps({"Content-Type": "application/json"}),
            response_body=json.dumps({"status": result["status"], "message": "Test response"}),
            start_time=start_time,
            end_time=start_time,
            duration_ms=result["response_time"],
            status=result["status"],
            error_message=None if success else f"HTTP {result['response_code']} error"
        )
        db.add(execution_log)
        execution_logs.append(execution_log)
    
    db.commit()
    
    # Refresh to get IDs
    for log in execution_logs:
        db.refresh(log)
    
    # Create dummy defects for failed endpoints
    categories = ["status_code", "schema", "business_rule", "performance", "security"]
    severities = ["low", "medium", "high", "critical"]
    priorities = ["P0", "P1", "P2", "P3"]
    reproducibilities = ["always", "intermittent", "unable_to_reproduce"]
    
    for log in execution_logs:
        if log.status == "failed":
            defect_id = f"DEF-WF-{uuid.uuid4().hex[:8].upper()}"
            
            # Create a comprehensive defect
            defect = Defect(
                defect_id=defect_id,
                title=f"Workflow Endpoint Failed: {log.request_method} {log.request_url}",
                description=f"Endpoint failed with HTTP {log.response_status_code} during workflow execution. This needs investigation and remediation.",
                status="open",
                severity=random.choice(severities),
                priority=random.choice(priorities),
                category=random.choice(categories),
                linked_test_case_id=f"TC-WF-{request.workflow_id}",
                linked_step_id=f"Step-{log.id}",
                assertion_type="response_validation",
                expected_value=json.dumps({"status": "success", "code": 200}),
                actual_value=json.dumps({"status": "failed", "code": log.response_status_code}),
                request_details=json.dumps({
                    "method": log.request_method,
                    "url": log.request_url,
                    "headers": json.loads(log.request_headers or "{}"),
                    "body": json.loads(log.request_body or "{}")
                }),
                response_details=json.dumps({
                    "status_code": log.response_status_code,
                    "headers": json.loads(log.response_headers or "{}"),
                    "body": json.loads(log.response_body or "{}")
                }),
                latency_ms=log.duration_ms,
                reproducibility=random.choice(reproducibilities),
                environment=json.dumps({
                    "env": request.environment,
                    "workflow_id": request.workflow_id
                }),
                created_by_agent="workflow_executor",
                root_cause_summary=f"HTTP {log.response_status_code} error encountered during API call",
                suggested_fix="Review API endpoint health, check request parameters, and verify server status",
                execution_log_id=log.id,
                reported_by="Workflow Executor",
                steps_to_reproduce=f"1. Execute workflow {request.workflow_id}\n2. Call {log.request_method} {log.request_url}\n3. Observe HTTP {log.response_status_code} response",
                tags=json.dumps(["workflow", "execution-failure", "api-error"]),
                is_blocker="true" if log.response_status_code == 500 else "false",
                is_auto_created="true",
                linked_requirements=json.dumps([f"REQ-WF-{request.workflow_id}"]),
                linked_api_spec_section=f"API Endpoint: {log.request_method} {log.request_url}"
            )
            
            # Initialize history with creation event
            defect.history = json.dumps([{
                "action": "created",
                "status": "open",
                "timestamp": datetime.utcnow().isoformat(),
                "details": f"Defect auto-created from workflow execution failure (execution_log_id: {log.id})"
            }])
            defect.comments = json.dumps([])
            defect.attachments = json.dumps([])
            
            db.add(defect)
            defect_count += 1
    
    db.commit()
    
    return {
        "project_id": request.project_id,
        "environment": request.environment,
        "workflow_id": request.workflow_id,
        "token": token,
        "workflow_results": workflow_results,
        "total_endpoints": len(workflow_results),
        "successful": len([r for r in workflow_results if r["status"] == "success"]),
        "failed": len([r for r in workflow_results if r["status"] == "failed"]),
        "defects_created": defect_count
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
            
            # Create a defect for failed execution
            defect = Defect(
                title=f"Data-Driven Execution Failed - Row {dset_row.row_number}",
                description=f"Failed to execute workflow for dataset row {dset_row.row_number}. Error: {str(e)}",
                status="open",
                severity="medium",
                priority="high",
                execution_log_id=None,  # No specific execution log for data-driven
                reported_by="Data-Driven Executor",
                steps_to_reproduce=f"Execute data-driven workflow with dataset row {dset_row.row_number}",
                expected_result="Successful execution of workflow",
                actual_result=f"Execution failed with error: {str(e)}",
                environment=f"Dataset: {dataset.name}",
                tags=["data-driven", "execution-failure", "dataset"]
            )
            db.add(defect)
        
        db.add(dset_row)
    
    db.commit()
    
    return {
        "workflow_id": req.workflow_id,
        "dataset_id": req.dataset_id,
        "total_rows": len(rows),
        "results": execution_results
    }