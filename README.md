# API Automation Tool

A comprehensive API automation, testing, and workflow orchestration platform with visual workflow editor, data-driven execution, execution logging, and environmental management.

**Backend:** FastAPI + SQLAlchemy + SQLite (production-ready with Docker)
**Frontend:** React + React Flow + Axios
**Additional Features:** Agentic AI (OpenAI), Swagger/OpenAPI support, Excel data-driven testing, execution auditing

---

## 📋 Table of Contents

- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Backend Setup](#backend-setup)
- [Frontend Setup](#frontend-setup)
- [Features](#features)
- [Docker Setup](#docker-setup)
- [API Endpoints](#api-endpoints)
- [Database Models](#database-models)
- [Usage Examples](#usage-examples)
- [Troubleshooting](#troubleshooting)

---

## Prerequisites

- **Python 3.11+** (latest version recommended)
- **Node.js 16+** 
- **Docker & Docker Compose** (optional, for containerized deployment)
- **Git** (for version control)

### Optional

- **OpenAI API Key** – for agentic reasoning features (set `OPENAI_API_KEY` environment variable)
- **PostgreSQL** – for production database (default is SQLite for local dev)

---

## Quick Start

### 1. Clone & Setup Workspace

```bash
cd d:\Projects\api_automation_tool
```

### 2. Backend Setup

```bash
cd api_automation_tool
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn backend.main:app --reload
```

- Backend runs at [http://127.0.0.1:8000](http://127.0.0.1:8000)
- API docs: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### 3. Frontend Setup

```bash
cd frontend
npm install
npm start
```

- Frontend runs at [http://localhost:3000](http://localhost:3000)
- CORS is enabled in backend

---

## Features

- **Visual Workflow Editor:** Design workflows with drag-and-drop simplicity.
- **Data-Driven Testing:** Execute API tests with data from Excel or manual entry.
- **Execution Logging:** Detailed logs for each execution, with request/response payloads.
- **Environmental Management:** Switch between different environments (e.g., dev, test, prod).
- **Agentic AI:** Leverage OpenAI's models for intelligent test case generation and issue resolution.

---

## Docker Setup

To run the application using Docker:

1. Ensure Docker and Docker Compose are installed.
2. Copy `.env.example` to `.env` and adjust settings as needed.
3. Run `docker-compose up --build` to start the services.

Access the application at [http://localhost:8000](http://localhost:8000) for the backend and [http://localhost:3000](http://localhost:3000) for the frontend.

---

## API Endpoints

- **Authentication:**
  - `POST /api/auth/login`: User login
  - `POST /api/auth/logout`: User logout
  - `POST /api/auth/register`: User registration

- **Clients:**
  - `POST /api/clients`: Create a new client
  - `GET /api/clients`: List all clients
  - `GET /api/clients/{id}`: Get client details
  - `PUT /api/clients/{id}`: Update client information
  - `DELETE /api/clients/{id}`: Delete a client

- **Projects:**
  - `POST /api/projects`: Create a new project
  - `GET /api/projects`: List all projects
  - `GET /api/projects/{id}`: Get project details
  - `PUT /api/projects/{id}`: Update project information
  - `DELETE /api/projects/{id}`: Delete a project

- **Environments:**
  - `POST /api/environments`: Add a new environment
  - `GET /api/environments`: List all environments
  - `GET /api/environments/{id}`: Get environment details
  - `PUT /api/environments/{id}`: Update environment information
  - `DELETE /api/environments/{id}`: Delete an environment

- **Workflows:**
  - `POST /api/workflows`: Create a new workflow
  - `GET /api/workflows`: List all workflows
  - `GET /api/workflows/{id}`: Get workflow details
  - `PUT /api/workflows/{id}`: Update workflow information
  - `DELETE /api/workflows/{id}`: Delete a workflow
  - `POST /api/workflows/{id}/run`: Execute a workflow

- **Reports:**
  - `GET /api/reports`: List all reports
  - `GET /api/reports/{id}`: Get report details
  - `POST /api/reports/export`: Export report as PDF/Excel

---

## Database Models

- **User:** Represents a system user.
- **Client:** Represents a client organization.
- **Project:** Represents a project under a client.
- **Environment:** Represents an environment for testing (e.g., DEV, PROD).
- **Workflow:** Represents an automated workflow.
- **Node:** Represents a node in a workflow (e.g., an API call).
- **Edge:** Represents a connection between nodes in a workflow.

---

## Usage Examples

- **Creating a Client:**
  ```bash
  curl -X POST http://127.0.0.1:8000/api/clients -H "Content-Type: application/json" -d '{"name": "Acme Corp"}'
  ```

- **Running a Workflow:**
  ```bash
  curl -X POST http://127.0.0.1:8000/api/workflows/1/run
  ```

- **Exporting a Report:**
  ```bash
  curl -X POST http://127.0.0.1:8000/api/reports/export -H "Content-Type: application/json" -d '{"report_id": 1, "format": "pdf"}'
  ```

---

## Troubleshooting

- **Backend not starting?**
  - Ensure all dependencies are installed.
  - Check for port conflicts (default is 8000).

- **Frontend not loading?**
  - Ensure the backend is running.
  - Check browser console for errors.

- **API errors?**
  - Ensure request payloads match the API specifications.
  - Check the backend logs for detailed error messages.

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.