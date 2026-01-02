from pydantic import BaseModel, validator
from typing import List, Dict, Any, Optional
from datetime import datetime
import json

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
    request_body: Optional[Any]
    response_status_code: Optional[int]
    response_headers: Optional[Dict[str, Any]]
    response_body: Optional[Any]
    start_time: datetime
    end_time: Optional[datetime]
    duration_ms: Optional[int]
    status: str
    error_message: Optional[str]

    class Config:
        from_attributes = True

    @staticmethod
    def _maybe_parse_json(value):
        if value is None:
            return None
        # If SQLAlchemy already provided a dict/list, return as-is
        if isinstance(value, (dict, list)):
            return value
        # If it's a bytes object, decode first
        if isinstance(value, (bytes, bytearray)):
            try:
                value = value.decode("utf-8")
            except Exception:
                return None
        # If it's a string, try to parse JSON; otherwise return raw string
        if isinstance(value, str):
            s = value.strip()
            if not s:
                return None
            try:
                return json.loads(s)
            except Exception:
                # Not JSON, return original string (e.g., plain text response)
                return value
        # Any other type, return as-is
        return value

    @validator("request_headers", pre=True)
    def parse_request_headers(cls, v):
        return cls._maybe_parse_json(v)

    @validator("request_body", pre=True)
    def parse_request_body(cls, v):
        return cls._maybe_parse_json(v)

    @validator("response_headers", pre=True)
    def parse_response_headers(cls, v):
        return cls._maybe_parse_json(v)

    @validator("response_body", pre=True)
    def parse_response_body(cls, v):
        return cls._maybe_parse_json(v)

class DataDrivenExecutionRequest(BaseModel):
    workflow_id: int
    dataset_id: int
    environment_id: int
    variable_mapping: Dict[str, str]  # {workflow_var: excel_column}
    # Example: {"api_endpoint": "endpoint_url", "user_id": "user_id_column"}

class DefectCreate(BaseModel):
    title: str
    description: Optional[str] = None
    status: Optional[str] = "open"
    severity: Optional[str] = "medium"
    priority: Optional[str] = "medium"
    execution_log_id: Optional[int] = None
    assigned_to: Optional[str] = None
    reported_by: Optional[str] = None
    steps_to_reproduce: Optional[str] = None
    expected_result: Optional[str] = None
    actual_result: Optional[str] = None
    environment: Optional[str] = None
    tags: Optional[List[str]] = None

class DefectUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    severity: Optional[str] = None
    priority: Optional[str] = None
    assigned_to: Optional[str] = None
    steps_to_reproduce: Optional[str] = None
    expected_result: Optional[str] = None
    actual_result: Optional[str] = None
    environment: Optional[str] = None
    tags: Optional[List[str]] = None

class DefectResponse(BaseModel):
    id: int
    title: str
    description: Optional[str]
    status: str
    severity: str
    priority: str
    execution_log_id: Optional[int]
    assigned_to: Optional[str]
    reported_by: Optional[str]
    steps_to_reproduce: Optional[str]
    expected_result: Optional[str]
    actual_result: Optional[str]
    environment: Optional[str]
    tags: Optional[List[str]]
    comments: Optional[List[Dict[str, str]]]
    created_at: datetime
    updated_at: datetime
    created_by: Optional[str]

    class Config:
        from_attributes = True

    @validator("tags", pre=True)
    def parse_tags(cls, v):
        if v is None:
            return None
        if isinstance(v, list):
            return v
        if isinstance(v, str):
            try:
                return json.loads(v)
            except:
                return []
        return []

    @validator("comments", pre=True)
    def parse_comments(cls, v):
        if v is None:
            return None
        if isinstance(v, list):
            return v
        if isinstance(v, str):
            try:
                return json.loads(v)
            except:
                return []
        return []
