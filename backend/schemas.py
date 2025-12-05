from pydantic import BaseModel
from typing import List, Dict, Any, Optional

class HeaderModel(BaseModel):
    key: str
    value: str

class EnvironmentCreate(BaseModel):
    name: str
    secret: Optional[str] = None
    project_id: int
    headers: Optional[List[HeaderModel]] = None

class EnvironmentUpdate(BaseModel):
    name: Optional[str] = None
    secret: Optional[str] = None
    headers: Optional[List[HeaderModel]] = None

class Endpoint(BaseModel):
    url: str
    methods: List[str]

class RunWorkflowRequest(BaseModel):
    workflow_id: int
    environment: str  # Changed from environment string to environment_id
    
class WorkflowSaveRequest(BaseModel):
    project_id: int
    name: str
    nodes: List[Dict[str, Any]]
    edges: List[Dict[str, Any]]
    mappings: Optional[Dict[str, List[Dict[str, str]]]] = None
