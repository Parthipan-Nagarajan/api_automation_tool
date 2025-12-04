API Automation Tool - Frontend

Scripts:
- npm start  -> start dev server on http://localhost:3000
- npm run build -> build static assets

Ensure backend is running at http://127.0.0.1:8000.


# API Automation Tool (Final Runnable)

Backend: FastAPI + SQLite (+ optional agentic AI via OpenAI)
Frontend: React + React Flow

## Prerequisites
- Python 3.9+
- Node.js 16+
- (Optional) OpenAI API Key to enable agentic reasoning:
  - Set env var: OPENAI_API_KEY=your_key_here

## Backend setup
1. cd api_automation_tool
2. pip install -r requirements.txt
   - If you want agentic AI features, also install: pip install openai
3. uvicorn backend.main:app --reload
   - Backend runs at http://127.0.0.1:8000
   - API docs: http://127.0.0.1:8000/docs

## Frontend setup
1. cd api_automation_tool/frontend
2. npm install
3. npm start
   - Frontend runs at http://localhost:3000
   - CORS is enabled in backend

## Quick test
- Clients: create a client
- Projects: create a project for that client
- Environments: add an environment (DEV)
- Workflow Editor:
  - Upload a Swagger JSON (with "paths")
  - Generate nodes, save workflow (project_id=1 demo)
  - Run workflow → agent decides order (auth first)
  - Generate QA report or export Markdown

## Notes
- Agentic features gracefully fall back if OPENAI_API_KEY is not set.
- Workflow persistence stores nodes+edges JSON in SQLite.
- Reporting endpoint can be extended to produce PDFs via external libraries.