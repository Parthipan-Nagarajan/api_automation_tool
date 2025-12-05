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
