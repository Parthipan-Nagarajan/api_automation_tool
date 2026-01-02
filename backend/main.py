from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.database import Base, engine
from backend.routers import clients, projects, swagger, environments, workflows, logs, datasets, defects, endpoints
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="API Automation Tool")

# CORS for React frontend on localhost:3000
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(clients.router, prefix="/clients", tags=["Clients"])
app.include_router(projects.router, prefix="/projects", tags=["Projects"])
app.include_router(endpoints.router, prefix="/endpoints", tags=["Endpoints"])
app.include_router(swagger.router, prefix="/swagger", tags=["Swagger"])
app.include_router(environments.router, prefix="/environments", tags=["Environments"])
app.include_router(workflows.router, prefix="/workflows", tags=["Workflows"])
app.include_router(logs.router, prefix="/api", tags=["logs"])
app.include_router(datasets.router, prefix="/api", tags=["datasets"])
app.include_router(defects.router, prefix="/defects", tags=["Defects"])