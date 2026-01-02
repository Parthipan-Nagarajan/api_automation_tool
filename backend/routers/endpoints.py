from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.models import Endpoint, Project
from pydantic import BaseModel
from typing import Optional, List
import json

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class EndpointCreate(BaseModel):
    project_id: int
    url: str
    methods: str  # comma-separated: GET, POST, PUT, DELETE
    description: Optional[str] = None
    request_fields: Optional[List[dict]] = None  # [{name, type, required, default}]
    response_fields: Optional[List[dict]] = None  # [{name, type, description}]
    headers: Optional[List[dict]] = None  # [{name, value, required}]
    query_params: Optional[List[dict]] = None  # [{name, type, required, default}]
    request_body: Optional[dict] = None  # {type, properties, example}
    response_body: Optional[dict] = None  # {type, properties, example}


class EndpointUpdate(BaseModel):
    url: Optional[str] = None
    methods: Optional[str] = None
    description: Optional[str] = None
    request_fields: Optional[List[dict]] = None
    response_fields: Optional[List[dict]] = None
    headers: Optional[List[dict]] = None
    query_params: Optional[List[dict]] = None
    request_body: Optional[dict] = None
    response_body: Optional[dict] = None


class EndpointResponse(BaseModel):
    id: int
    project_id: int
    url: str
    methods: str
    description: Optional[str] = None
    request_fields: Optional[List[dict]] = None
    response_fields: Optional[List[dict]] = None
    headers: Optional[List[dict]] = None
    query_params: Optional[List[dict]] = None
    request_body: Optional[dict] = None
    response_body: Optional[dict] = None

    class Config:
        from_attributes = True


@router.post("/")
def create_endpoint(payload: EndpointCreate, db: Session = Depends(get_db)):
    """Create a new endpoint configuration."""
    project = db.query(Project).filter(Project.id == payload.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    endpoint = Endpoint(
        project_id=payload.project_id,
        url=payload.url,
        methods=payload.methods,
        request_fields=json.dumps(payload.request_fields) if payload.request_fields else None,
        response_fields=json.dumps(payload.response_fields) if payload.response_fields else None,
        swagger_schema=json.dumps({
            "description": payload.description,
            "headers": payload.headers,
            "query_params": payload.query_params,
            "request_body": payload.request_body,
            "response_body": payload.response_body
        })
    )
    db.add(endpoint)
    db.commit()
    db.refresh(endpoint)
    return _serialize_endpoint(endpoint)


@router.get("/project/{project_id}")
def list_endpoints(project_id: int, db: Session = Depends(get_db)):
    """List all endpoints for a project."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    endpoints = db.query(Endpoint).filter(Endpoint.project_id == project_id).all()
    return [_serialize_endpoint(e) for e in endpoints]


@router.get("/{endpoint_id}")
def get_endpoint(endpoint_id: int, db: Session = Depends(get_db)):
    """Get a specific endpoint configuration."""
    endpoint = db.query(Endpoint).filter(Endpoint.id == endpoint_id).first()
    if not endpoint:
        raise HTTPException(status_code=404, detail="Endpoint not found")
    
    return _serialize_endpoint(endpoint)


@router.put("/{endpoint_id}")
def update_endpoint(endpoint_id: int, payload: EndpointUpdate, db: Session = Depends(get_db)):
    """Update an endpoint configuration."""
    endpoint = db.query(Endpoint).filter(Endpoint.id == endpoint_id).first()
    if not endpoint:
        raise HTTPException(status_code=404, detail="Endpoint not found")
    
    if payload.url:
        endpoint.url = payload.url
    if payload.methods:
        endpoint.methods = payload.methods
    if payload.request_fields is not None:
        endpoint.request_fields = json.dumps(payload.request_fields)
    if payload.response_fields is not None:
        endpoint.response_fields = json.dumps(payload.response_fields)
    
    # Update swagger_schema with other fields
    swagger_data = {}
    if endpoint.swagger_schema:
        swagger_data = json.loads(endpoint.swagger_schema)
    
    if payload.description is not None:
        swagger_data["description"] = payload.description
    if payload.headers is not None:
        swagger_data["headers"] = payload.headers
    if payload.query_params is not None:
        swagger_data["query_params"] = payload.query_params
    if payload.request_body is not None:
        swagger_data["request_body"] = payload.request_body
    if payload.response_body is not None:
        swagger_data["response_body"] = payload.response_body
    
    endpoint.swagger_schema = json.dumps(swagger_data)
    
    db.commit()
    db.refresh(endpoint)
    return _serialize_endpoint(endpoint)


@router.delete("/{endpoint_id}")
def delete_endpoint(endpoint_id: int, db: Session = Depends(get_db)):
    """Delete an endpoint configuration."""
    endpoint = db.query(Endpoint).filter(Endpoint.id == endpoint_id).first()
    if not endpoint:
        raise HTTPException(status_code=404, detail="Endpoint not found")
    
    db.delete(endpoint)
    db.commit()
    return {"message": "Endpoint deleted successfully"}


def _serialize_endpoint(endpoint):
    """Helper to serialize endpoint with parsed JSON fields."""
    swagger_data = {}
    if endpoint.swagger_schema:
        swagger_data = json.loads(endpoint.swagger_schema)
    
    return {
        "id": endpoint.id,
        "project_id": endpoint.project_id,
        "url": endpoint.url,
        "methods": endpoint.methods,
        "description": swagger_data.get("description"),
        "request_fields": json.loads(endpoint.request_fields) if endpoint.request_fields else [],
        "response_fields": json.loads(endpoint.response_fields) if endpoint.response_fields else [],
        "headers": swagger_data.get("headers", []),
        "query_params": swagger_data.get("query_params", []),
        "request_body": swagger_data.get("request_body"),
        "response_body": swagger_data.get("response_body")
    }
