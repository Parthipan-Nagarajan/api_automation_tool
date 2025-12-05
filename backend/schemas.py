from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime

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

class ExecutionLogResponse(BaseModel):
    id: int
    workflow_id: int
    endpoint_id: Optional[int]
    environment: Optional[str]
    request_method: str
    request_url: str
    request_headers: Optional[Dict[str, Any]]
    request_body: Optional[Dict[str, Any]]
    response_status_code: Optional[int]
    response_headers: Optional[Dict[str, Any]]
    response_body: Optional[Dict[str, Any]]
    start_time: datetime
    end_time: Optional[datetime]
    duration_ms: Optional[int]
    status: str
    error_message: Optional[str]

    class Config:
        from_attributes = True

class DataDrivenExecutionRequest(BaseModel):
    workflow_id: int
    dataset_id: int
    environment_id: int
    variable_mapping: Dict[str, str]  # {workflow_var: excel_column}
    # Example: {"api_endpoint": "endpoint_url", "user_id": "user_id_column"}
