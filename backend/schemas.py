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
    defect_id: Optional[str] = None
    title: str
    description: str
    severity: str  # critical, high, medium, low
    priority: Optional[str] = None  # P0, P1, P2, P3
    status: str = "open"  # open, triaged, in_progress, resolved, closed
    category: str  # status_code, schema, business_rule, etc.
    tags: List[str] = []

    linked_test_case_id: str
    linked_step_id: Optional[str] = None
    assertion_type: Optional[str] = None

    expected_value: Optional[Any] = None
    actual_value: Optional[Any] = None

    request_details: Dict[str, Any] = {}
    response_details: Dict[str, Any] = {}
    latency_ms: Optional[float] = None

    reproducibility: str = "always"  # always, intermittent, unable_to_reproduce

    environment: Optional[Dict[str, Any]] = None
    
    created_by_agent: str = "validator"
    root_cause_summary: Optional[str] = None
    suggested_fix: Optional[str] = None

    correlation_id: Optional[str] = None
    workflow_id: Optional[str] = None
    test_run_id: Optional[str] = None

    agent_trace: Optional[Dict[str, Any]] = None
    retry_attempts: int = 0

    is_blocker: bool = False
    is_auto_created: bool = True
    is_duplicate_of: Optional[str] = None

    linked_requirements: List[str] = []
    linked_api_spec_section: Optional[str] = None
    
    # Legacy fields
    execution_log_id: Optional[int] = None
    assigned_to: Optional[str] = None
    reported_by: Optional[str] = None
    steps_to_reproduce: Optional[str] = None

class DefectUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    severity: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    category: Optional[str] = None
    linked_test_case_id: Optional[str] = None
    linked_step_id: Optional[str] = None
    assertion_type: Optional[str] = None
    expected_value: Optional[Any] = None
    actual_value: Optional[Any] = None
    request_details: Optional[Dict[str, Any]] = None
    response_details: Optional[Dict[str, Any]] = None
    latency_ms: Optional[float] = None
    reproducibility: Optional[str] = None
    environment: Optional[Dict[str, Any]] = None
    root_cause_summary: Optional[str] = None
    suggested_fix: Optional[str] = None
    correlation_id: Optional[str] = None
    workflow_id: Optional[str] = None
    test_run_id: Optional[str] = None
    retry_attempts: Optional[int] = None
    is_blocker: Optional[bool] = None
    is_duplicate_of: Optional[str] = None
    linked_requirements: Optional[List[str]] = None
    linked_api_spec_section: Optional[str] = None
    assigned_to: Optional[str] = None
    tags: Optional[List[str]] = None

class DefectResponse(BaseModel):
    id: int
    defect_id: Optional[str]
    title: str
    description: str
    severity: str
    priority: Optional[str]
    status: str
    category: str
    linked_test_case_id: str
    linked_step_id: Optional[str]
    assertion_type: Optional[str]
    expected_value: Optional[Any]
    actual_value: Optional[Any]
    request_details: Optional[Dict[str, Any]]
    response_details: Optional[Dict[str, Any]]
    latency_ms: Optional[int]
    reproducibility: str
    environment: Optional[Dict[str, Any]]
    created_by_agent: str
    root_cause_summary: Optional[str]
    suggested_fix: Optional[str]
    attachments: Optional[List[Dict[str, Any]]]
    history: Optional[List[Dict[str, Any]]]
    correlation_id: Optional[str]
    workflow_id: Optional[str]
    test_run_id: Optional[str]
    execution_log_id: Optional[int]
    agent_trace: Optional[Dict[str, Any]]
    retry_attempts: int
    is_blocker: bool
    is_auto_created: bool
    is_duplicate_of: Optional[str]
    linked_requirements: Optional[List[str]]
    linked_api_spec_section: Optional[str]
    assigned_to: Optional[str]
    reported_by: Optional[str]
    steps_to_reproduce: Optional[str]
    tags: Optional[List[str]]
    comments: Optional[List[Dict[str, Any]]]
    created_at: datetime
    updated_at: datetime
    created_by: Optional[str]

    class Config:
        from_attributes = True

    @staticmethod
    def _parse_json(value):
        if value is None:
            return None
        if isinstance(value, (dict, list)):
            return value
        if isinstance(value, str):
            try:
                return json.loads(value)
            except:
                return None
        return value

    @validator("tags", pre=True)
    def parse_tags(cls, v):
        parsed = cls._parse_json(v)
        return parsed if isinstance(parsed, list) else []

    @validator("comments", pre=True)
    def parse_comments(cls, v):
        parsed = cls._parse_json(v)
        return parsed if isinstance(parsed, list) else []

    @validator("attachments", pre=True)
    def parse_attachments(cls, v):
        parsed = cls._parse_json(v)
        return parsed if isinstance(parsed, list) else []

    @validator("history", pre=True)
    def parse_history(cls, v):
        parsed = cls._parse_json(v)
        return parsed if isinstance(parsed, list) else []

    @validator("request_details", pre=True)
    def parse_request_details(cls, v):
        parsed = cls._parse_json(v)
        return parsed if isinstance(parsed, dict) else {}

    @validator("response_details", pre=True)
    def parse_response_details(cls, v):
        parsed = cls._parse_json(v)
        return parsed if isinstance(parsed, dict) else {}

    @validator("environment", pre=True)
    def parse_environment(cls, v):
        parsed = cls._parse_json(v)
        return parsed if isinstance(parsed, dict) else {}

    @validator("agent_trace", pre=True)
    def parse_agent_trace(cls, v):
        parsed = cls._parse_json(v)
        return parsed if isinstance(parsed, dict) else None

    @validator("expected_value", pre=True)
    def parse_expected_value(cls, v):
        return cls._parse_json(v)

    @validator("actual_value", pre=True)
    def parse_actual_value(cls, v):
        return cls._parse_json(v)

    @validator("linked_requirements", pre=True)
    def parse_linked_requirements(cls, v):
        parsed = cls._parse_json(v)
        return parsed if isinstance(parsed, list) else []

    @validator("is_blocker", pre=True)
    def parse_is_blocker(cls, v):
        if isinstance(v, bool):
            return v
        if isinstance(v, str):
            return v.lower() == "true"
        return False

    @validator("is_auto_created", pre=True)
    def parse_is_auto_created(cls, v):
        if isinstance(v, bool):
            return v
        if isinstance(v, str):
            return v.lower() == "true"
        return True
