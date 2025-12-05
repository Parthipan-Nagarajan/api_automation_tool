from fastapi import APIRouter, Depends, HTTPException, requests
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.models import Workflow, Project,Endpoint
from backend.schemas import RunWorkflowRequest, WorkflowSaveRequest
from backend.services.ai_agent import summarize_workflow, summarize_results
from fastapi.responses import PlainTextResponse
from typing import Optional
import json
import random
from backend.models import ExecutionLog
from datetime import datetime
import json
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

    # Execute nodes in order
    for node in nodes:
        endpointid = node["id"].split("-")[0]
        endpoint = db.query(Endpoint).filter(Endpoint.id == int(endpointid)).first();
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

        # Execute request
      
        start_time = datetime.utcnow()
        try:
            # Make API call here
            resp = {"endpoint": url, "status": "success", "environment":payload.environment ,"headers":headers, "params":params, "json":body}
            end_time = datetime.utcnow()
            
            log_api_execution(
                db=db,
                workflow_id=payload.workflow_id,
                endpoint_id=endpoint.id,
                environment=payload.environment,
                method=methods[0],
                url=url,
                request_headers=dict(headers),
                request_body=body,
                response_status="200",
                response_headers=None,
                response_body=resp,
                start_time=start_time,
                end_time=end_time,
                status="success",
                error_message=None
            )
            
        except requests.Timeout:
            end_time = datetime.utcnow()
            log_api_execution(
                db=db,
                workflow_id=payload.workflow_id,
                endpoint_id=endpoint.id,
                environment=payload.environment,
                method=methods[0],
                url=url,
                request_headers=dict(headers),
                request_body=body,
                response_status=None,
                response_headers=None,
                response_body=None,
                start_time=start_time,
                end_time=end_time,
                status="timeout",
                error_message="Request timeout after 30s"
            )        
            resp = {"endpoint": url, "status": "failure", "environment":payload.environment ,"headers":headers, "params":params, "json":body}
        except Exception as e:
            end_time = datetime.utcnow()
            log_api_execution(
                db=db,
                workflow_id=payload.workflow_id,
                endpoint_id=endpoint.id,
                environment=payload.environment,
                method=methods[0],
                url=url,
                request_headers=dict(headers),
                request_body=body,
                response_status=None,
                response_headers=None,
                response_body=None,
                start_time=start_time,
                end_time=end_time,
                status="failed",
                error_message=str(e)
            )
            resp = {"endpoint": url, "status": "failure", "environment":payload.environment ,"headers":headers, "params":params, "json":body}

        results[node["id"]] = resp
        context[node["id"]] = resp
    return {"workflow_id": payload.workflow_id, "environment" : payload.environment, "results": results}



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