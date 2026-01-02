from datetime import datetime
from sqlalchemy import Column, DateTime, Integer, String, ForeignKey, Text
from sqlalchemy.orm import relationship
from backend.database import Base

# Helper mixin for audit fields
class AuditMixin:
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    created_by = Column(String, nullable=True)  # store username or user id as string (adjust if you have a users table)

class Client(Base, AuditMixin):
    __tablename__ = "clients"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)

    projects = relationship("Project", back_populates="client")

class Project(Base, AuditMixin):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False)

    client = relationship("Client", back_populates="projects")
    environments = relationship("Environment", back_populates="project")
    endpoints = relationship("Endpoint", back_populates="project")
    workflows = relationship("Workflow", back_populates="project")
    datasets = relationship("DataSet", back_populates="project")

class Environment(Base, AuditMixin):
    __tablename__ = "environments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    secret = Column(String, nullable=True)
    headers = Column(Text, nullable=True)  # JSON string of [{key, value}]
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)

    project = relationship("Project", back_populates="environments")

class Endpoint(Base, AuditMixin):
    __tablename__ = "endpoints"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    url = Column(String, nullable=False)
    methods = Column(String, nullable=True)  # comma-separated methods

    swagger_schema = Column(Text, nullable=True)  # raw schema JSON
    request_fields = Column(Text, nullable=True)  # JSON list of request fields
    response_fields = Column(Text, nullable=True) # JSON list of response fields


    project = relationship("Project", back_populates="endpoints")

class Workflow(Base, AuditMixin):
    __tablename__ = "workflows"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    name = Column(String, nullable=False)
    nodes = Column(Text, nullable=True)    # JSON string
    edges = Column(Text, nullable=True)    # JSON string
    mappings = Column(Text, nullable=True) # JSON string

    project = relationship("Project", back_populates="workflows")

class ExecutionLog(Base, AuditMixin):
    __tablename__ = "execution_logs"

    id = Column(Integer, primary_key=True, index=True)
    workflow_id = Column(Integer, ForeignKey("workflows.id"), nullable=False)
    endpoint_id = Column(Integer, ForeignKey("endpoints.id"), nullable=True)
    environment = Column(String, nullable=False)  # DEV, QA, etc.
    
    # Request details
    request_method = Column(String, nullable=False)  # GET, POST, etc.
    request_url = Column(String, nullable=False)
    request_headers = Column(Text, nullable=True)  # JSON string
    request_body = Column(Text, nullable=True)     # JSON string
    
    # Response details
    response_status_code = Column(Integer, nullable=True)
    response_headers = Column(Text, nullable=True)  # JSON string
    response_body = Column(Text, nullable=True)     # JSON string
    
    # Execution metadata
    start_time = Column(DateTime, default=datetime.utcnow, nullable=False)
    end_time = Column(DateTime, nullable=True)
    duration_ms = Column(Integer, nullable=True)  # milliseconds
    
    # Status & error handling
    status = Column(String, nullable=False)  # "success", "failed", "timeout"
    error_message = Column(Text, nullable=True)
    
    # Relationships
    workflow = relationship("Workflow", backref="execution_logs")
    endpoint = relationship("Endpoint")

class DataSet(Base, AuditMixin):
    __tablename__ = "datasets"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    name = Column(String, nullable=False)
    file_path = Column(String, nullable=False)  # Store relative path to Excel file
    sheet_name = Column(String, nullable=False)  # Which sheet in the Excel
    description = Column(Text, nullable=True)
    row_count = Column(Integer, default=0)
    
    project = relationship("Project", back_populates="datasets")
    rows = relationship("DataSetRow", back_populates="dataset", cascade="all, delete-orphan")

class DataSetRow(Base, AuditMixin):
    __tablename__ = "dataset_rows"

    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(Integer, ForeignKey("datasets.id"), nullable=False)
    row_number = Column(Integer, nullable=False)  # Excel row number
    data = Column(Text, nullable=False)  # JSON string of {column: value}
    status = Column(String, default="pending")  # "pending", "executed", "failed"
    execution_log_id = Column(Integer, ForeignKey("execution_logs.id"), nullable=True)
    error_message = Column(Text, nullable=True)
    
    dataset = relationship("DataSet", back_populates="rows")
    execution_log = relationship("ExecutionLog")

class Defect(Base, AuditMixin):
    __tablename__ = "defects"

    id = Column(Integer, primary_key=True, index=True)
    defect_id = Column(String, nullable=True, unique=True)  # Custom defect identifier
    
    # Core defect information
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    severity = Column(String, nullable=False)  # critical, high, medium, low
    priority = Column(String, nullable=True)  # P0, P1, P2, P3
    status = Column(String, default="open")  # open, triaged, in_progress, resolved, closed
    category = Column(String, nullable=False)  # status_code, schema, business_rule, etc.
    
    # Linked test information
    linked_test_case_id = Column(String, nullable=False)
    linked_step_id = Column(String, nullable=True)
    assertion_type = Column(String, nullable=True)
    
    # Expected vs Actual values
    expected_value = Column(Text, nullable=True)  # JSON serialized
    actual_value = Column(Text, nullable=True)    # JSON serialized
    
    # Request/Response details
    request_details = Column(Text, nullable=True)  # JSON
    response_details = Column(Text, nullable=True)  # JSON
    latency_ms = Column(Integer, nullable=True)
    
    # Reproducibility
    reproducibility = Column(String, default="always")  # always, intermittent, unable_to_reproduce
    
    # Environment information
    environment = Column(Text, nullable=True)  # JSON - environment config
    
    # Agent & AI analysis
    created_by_agent = Column(String, default="validator")
    root_cause_summary = Column(Text, nullable=True)
    suggested_fix = Column(Text, nullable=True)
    
    # Attachments and history
    attachments = Column(Text, nullable=True)  # JSON array of {name, type, content_url}
    history = Column(Text, nullable=True)  # JSON array of status changes and updates
    
    # Correlation information
    correlation_id = Column(String, nullable=True)
    workflow_id = Column(String, nullable=True)
    test_run_id = Column(String, nullable=True)
    
    # Execution log link (from original model)
    execution_log_id = Column(Integer, ForeignKey("execution_logs.id"), nullable=True)
    
    # Agent trace and retry info
    agent_trace = Column(Text, nullable=True)  # JSON - agent decision trace
    retry_attempts = Column(Integer, default=0)
    
    # Defect classification flags
    is_blocker = Column(String, default="false")  # "true" or "false"
    is_auto_created = Column(String, default="true")  # "true" or "false"
    is_duplicate_of = Column(String, nullable=True)  # Reference to original defect_id
    
    # Requirement and spec links
    linked_requirements = Column(Text, nullable=True)  # JSON array of requirement IDs
    linked_api_spec_section = Column(String, nullable=True)
    
    # Legacy fields from original model
    assigned_to = Column(String, nullable=True)
    reported_by = Column(String, nullable=True)
    steps_to_reproduce = Column(Text, nullable=True)
    tags = Column(Text, nullable=True)  # JSON array of tags
    comments = Column(Text, nullable=True)  # JSON array of comments with timestamps
    
    # Relationships
    execution_log = relationship("ExecutionLog", backref="defects")