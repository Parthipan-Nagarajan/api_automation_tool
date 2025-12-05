from fastapi import APIRouter, UploadFile, HTTPException, Depends
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.models import Endpoint, Project
from backend.endpoint import extract_fields_from_schema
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

    # Get existing endpoints for this project
    existing_endpoints = db.query(Endpoint).filter(Endpoint.project_id == project_id).all()
    existing_map = {ep.url: ep for ep in existing_endpoints}

    added = []
    updated = []
    
    for path, methods in swagger_json.get("paths", {}).items():
        for method, schema in methods.items():            
            request_fields, response_fields = extract_fields_from_schema(schema)
            
            if path in existing_map:
                # Update existing endpoint
                ep = existing_map[path]
                ep.methods = json.dumps([method.upper()])
                ep.swagger_schema = json.dumps(schema)
                ep.request_fields = json.dumps(request_fields)
                ep.response_fields = json.dumps(response_fields)
                updated.append(path)
            else:
                # Add new endpoint
                ep = Endpoint(
                    project_id=project_id,
                    url=path,
                    methods=json.dumps([method.upper()]),
                    swagger_schema=json.dumps(schema),
                    request_fields=json.dumps(request_fields),
                    response_fields=json.dumps(response_fields)
                )
                db.add(ep)
                added.append(path)

    db.commit()
   
    return {
        "project_id": project_id,
        "endpoints": endpoints,
        "added": added,
        "updated": updated,
        "total": len(endpoints)
    }

@router.get("/endpoints/{project_id}")
def get_endpoints(project_id: int, db: Session = Depends(get_db)):
    endpoints = db.query(Endpoint).filter(Endpoint.project_id == project_id).all()
    out = []
    for ep in endpoints:
        out.append({
            "id": ep.id,
            "url": ep.url,
            "methods": json.loads(ep.methods),
            "request_fields": json.loads(ep.request_fields or "{}"),
            "response_fields": json.loads(ep.response_fields or "[]"),
        })
    return out


@router.get("/fields/{endpoint_id}")
def get_endpoint_fields(endpoint_id: int, db: Session = Depends(get_db)):
    """
    Return available fields for a given endpoint:
    - Response fields (from Swagger schema or sample response)
    - Request fields (headers, query params, body schema)
    """
    ep = db.query(Endpoint).filter(Endpoint.id == endpoint_id).first()
    if not ep:
        return {"error": "Endpoint not found"}

    # Assume Endpoint model stores swagger_schema JSON
    schema = json.loads(ep.swagger_schema or "{}")

    response_fields = []
    request_fields = {"headers": [], "query": [], "body": []}

    # Extract response fields
    if "responses" in schema:
        for code, resp in schema["responses"].items():
            if "content" in resp:
                for _, content in resp["content"].items():
                    props = content.get("schema", {}).get("properties", {})
                    response_fields.extend(list(props.keys()))

    # Extract request fields
    if "parameters" in schema:
        for param in schema["parameters"]:
            if param.get("in") == "header":
                request_fields["headers"].append(param["name"])
            elif param.get("in") == "query":
                request_fields["query"].append(param["name"])

    if "requestBody" in schema:
        for _, content in schema["requestBody"].get("content", {}).items():
            props = content.get("schema", {}).get("properties", {})
            request_fields["body"].extend(list(props.keys()))

    return {
        "response_fields": response_fields,
        "request_fields": request_fields
    }
