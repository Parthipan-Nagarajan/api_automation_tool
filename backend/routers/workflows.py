from fastapi import APIRouter, Depends, HTTPException, requests
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.models import Workflow, Project, Endpoint, ExecutionLog, Defect
from backend.schemas import RunWorkflowRequest, WorkflowSaveRequest
from backend.services.ai_agent import summarize_workflow, summarize_results
from fastapi.responses import PlainTextResponse
from typing import Optional
import json
import random
import uuid
from datetime import datetime
import time

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def log_api_execution(
    db: Session,
    workflow_id: int,
    endpoint_id: Optional[int],
    environment: Optional[str],
    method: str,
    url: str,
    request_headers: Optional[dict],
    request_body: Optional[dict],
    response_status: Optional[int],
    response_headers: Optional[dict],
    response_body: Optional[dict],
    start_time: datetime,
    end_time: datetime,
    status: str,  # "success", "failed", "timeout"
    error_message: Optional[str] = None
):
    """Log an API execution to the database."""
    duration_ms = int((end_time - start_time).total_seconds() * 1000)
    
    log = ExecutionLog(
        workflow_id=workflow_id,
        endpoint_id=endpoint_id,
        environment=environment,
        request_method=method,
        request_url=url,
        request_headers=json.dumps(request_headers) if request_headers else None,
        request_body=json.dumps(request_body) if request_body else None,
        response_status_code=response_status,
        response_headers=json.dumps(response_headers) if response_headers else None,
        response_body=json.dumps(response_body) if isinstance(response_body, (dict, list)) else response_body,
        start_time=start_time,
        end_time=end_time,
        duration_ms=duration_ms,
        status=status,
        error_message=error_message
    )
    db.add(log)
    db.commit()


@router.post("/")
def save_workflow(payload: WorkflowSaveRequest, db: Session = Depends(get_db)):
    wf = Workflow(
        project_id=payload.project_id,
        name=payload.name,
        nodes=json.dumps(payload.nodes),
        edges=json.dumps(payload.edges),
        mappings=json.dumps(payload.mappings or {})
    )
    db.add(wf)
    db.commit()
    db.refresh(wf)
    return {"id": wf.id, "name": wf.name, "project_id": wf.project_id}

@router.get("/{project_id}")
def list_workflows(project_id: int, db: Session = Depends(get_db)):
    workflows = db.query(Workflow).filter(Workflow.project_id == project_id).all()
    out = []
    for wf in workflows:
        out.append({
            "id": wf.id,
            "name": wf.name,
            "nodes": json.loads(wf.nodes),
            "edges": json.loads(wf.edges),
            "mappings": json.loads(wf.mappings or "{}")
        })
    return out


@router.post("/run_workflow")
def run_workflow(payload: RunWorkflowRequest, db: Session = Depends(get_db)):
    wf = db.query(Workflow).filter(Workflow.id == payload.workflow_id).first()
    if not wf:
        return {"error": "Workflow not found"}

    nodes = json.loads(wf.nodes)
    edges = json.loads(wf.edges)
    mappings = json.loads(wf.mappings or "{}")

    results = {}
    context = {}
    execution_logs = []
    start_time = datetime.utcnow()

    # Execute nodes in order
    for node in nodes:
        endpointid = node["id"].split("-")[0]
        endpoint = db.query(Endpoint).filter(Endpoint.id == int(endpointid)).first()
        label = node["data"]["label"]
        url = label.split(" (")[0].strip()
        methods = label.split(" (")[1].replace(")", "").split(", ") if " (" in label else ["GET"]

        # Prepare request
        headers = {}
        params = {}
        body = {}

        # Apply mappings from previous nodes
        for edge_key, maps in mappings.items():
            src, tgt = edge_key.split("->")
            if tgt == node["id"]:
                for m in maps:
                    value = context.get(src, {}).get(m["from"])
                    if value:
                        # Security injection
                        if m["to"] == "BearerAuth":
                            headers["Authorization"] = f"Bearer {value}"
                        elif m["to"] in headers:
                            headers[m["to"]] = value
                        elif m["to"] in params:
                            params[m["to"]] = value
                        else:
                            body[m["to"]] = value

        # Execute request with simulated 70% success rate
        success = random.random() < 0.7
        response_code = 200 if success else random.choice([400, 404, 500])
        response_time = random.randint(100, 2000)
        
        node_start = datetime.utcnow()
        try:
            # Make API call here
            resp = {"endpoint": url, "status": "success" if success else "failed", "environment": payload.environment, "headers": headers, "params": params, "json": body, "response_code": response_code}
            node_end = datetime.utcnow()
            
            log_api_execution(
                db=db,
                workflow_id=payload.workflow_id,
                endpoint_id=endpoint.id if endpoint else None,
                environment=payload.environment,
                method=methods[0],
                url=url,
                request_headers=dict(headers),
                request_body=body,
                response_status=response_code,
                response_headers=None,
                response_body=resp,
                start_time=node_start,
                end_time=node_end,
                status="success" if success else "failed",
                error_message=None if success else f"HTTP {response_code} error"
            )
            
            # Get the execution log we just created
            log = db.query(ExecutionLog).order_by(ExecutionLog.id.desc()).first()
            if log:
                execution_logs.append(log)
            
        except requests.Timeout:
            node_end = datetime.utcnow()
            log_api_execution(
                db=db,
                workflow_id=payload.workflow_id,
                endpoint_id=endpoint.id if endpoint else None,
                environment=payload.environment,
                method=methods[0],
                url=url,
                request_headers=dict(headers),
                request_body=body,
                response_status=None,
                response_headers=None,
                response_body=None,
                start_time=node_start,
                end_time=node_end,
                status="timeout",
                error_message="Request timeout after 30s"
            )        
            resp = {"endpoint": url, "status": "failure", "environment": payload.environment, "headers": headers, "params": params, "json": body}
            log = db.query(ExecutionLog).order_by(ExecutionLog.id.desc()).first()
            if log:
                execution_logs.append(log)
        except Exception as e:
            node_end = datetime.utcnow()
            log_api_execution(
                db=db,
                workflow_id=payload.workflow_id,
                endpoint_id=endpoint.id if endpoint else None,
                environment=payload.environment,
                method=methods[0],
                url=url,
                request_headers=dict(headers),
                request_body=body,
                response_status=None,
                response_headers=None,
                response_body=None,
                start_time=node_start,
                end_time=node_end,
                status="failed",
                error_message=str(e)
            )
            resp = {"endpoint": url, "status": "failure", "environment": payload.environment, "headers": headers, "params": params, "json": body}
            log = db.query(ExecutionLog).order_by(ExecutionLog.id.desc()).first()
            if log:
                execution_logs.append(log)

        results[node["id"]] = resp
        context[node["id"]] = resp
    
    # Create dummy defects for failed endpoints
    categories = ["status_code", "schema", "business_rule", "performance", "security"]
    severities = ["low", "medium", "high", "critical"]
    priorities = ["P0", "P1", "P2", "P3"]
    reproducibilities = ["always", "intermittent", "unable_to_reproduce"]
    
    defect_count = 0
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
                linked_test_case_id=f"TC-WF-{payload.workflow_id}",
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
                    "env": payload.environment,
                    "workflow_id": payload.workflow_id
                }),
                created_by_agent="workflow_executor",
                root_cause_summary=f"HTTP {log.response_status_code} error encountered during API call",
                suggested_fix="Review API endpoint health, check request parameters, and verify server status",
                execution_log_id=log.id,
                reported_by="Workflow Executor",
                steps_to_reproduce=f"1. Execute workflow {payload.workflow_id}\n2. Call {log.request_method} {log.request_url}\n3. Observe HTTP {log.response_status_code} response",
                tags=json.dumps(["workflow", "execution-failure", "api-error"]),
                is_blocker="true" if log.response_status_code == 500 else "false",
                is_auto_created="true",
                linked_requirements=json.dumps([f"REQ-WF-{payload.workflow_id}"]),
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
    
    successful = len([r for r in results.values() if r.get("status") == "success"])
    failed = len([r for r in results.values() if r.get("status") == "failed"])
    
    return {
        "workflow_id": payload.workflow_id,
        "environment": payload.environment,
        "results": results,
        "total_endpoints": len(results),
        "successful": successful,
        "failed": failed,
        "defects_created": defect_count
    }



@router.get("/report/{workflow_id}")
def generate_report(workflow_id: int, db: Session = Depends(get_db)):
    wf = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")

    nodes = json.loads(wf.nodes)
    edges = json.loads(wf.edges)

    # Convert nodes into endpoints for execution
    endpoints = []
    for n in nodes:
        label = n.get("data", {}).get("label", "")
        if "(" in label:
            url, methods = label.split(" (")
            endpoints.append({"url": url.strip(), "methods": methods.replace(")", "").split(", ")})
        else:
            endpoints.append({"url": label.strip(), "methods": ["get"]})

    token = f"token_{random.randint(1000,9999)}"
    results = run_workflow(workflow_id=wf.id, environment="DEV", db=db)["results"]


    workflow_summary = summarize_workflow({"nodes": nodes, "edges": edges})
    execution_summary = summarize_results({"workflow_results": results})

    return {
        "workflow_id": wf.id,
        "name": wf.name,
        "workflow_summary": workflow_summary,
        "execution_results": results,
        "execution_summary": execution_summary
    }

@router.get("/report/{workflow_id}/export", response_class=PlainTextResponse)
def export_report(workflow_id: int, format: str = "markdown", db: Session = Depends(get_db)):
    wf = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")

    nodes = json.loads(wf.nodes)
    edges = json.loads(wf.edges)

    # Convert nodes into endpoints for execution
    endpoints = []
    for n in nodes:
        label = n.get("data", {}).get("label", "")
        if "(" in label:
            url, methods = label.split(" (")
            endpoints.append({"url": url.strip(), "methods": methods.replace(")", "").split(", ")})
        else:
            endpoints.append({"url": label.strip(), "methods": ["get"]})

    token = f"token_{random.randint(1000,9999)}"
    results = run_workflow(workflow_id=wf.id, environment="DEV", db=db)["results"]

    workflow_summary = summarize_workflow({"nodes": nodes, "edges": edges})
    execution_summary = summarize_results({"workflow_results": results})

    if format == "markdown":
        md = f"""# QA Report: {wf.name}

**Workflow ID:** {wf.id}  
**Project ID:** {wf.project_id}  

## Workflow Summary
{workflow_summary}

## Execution Summary
{execution_summary}

## Execution Results

{json.dumps(results, indent=2)}

# Simple text fallback
return f"Workflow {wf.name} report\nSummary: {workflow_summary}\nExecution: {execution_summary}\nResults:\n{json.dumps(results, indent=2)}"""