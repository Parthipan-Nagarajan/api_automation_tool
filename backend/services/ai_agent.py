
### backend/services/ai_agent.py

import os
import json

# Optional OpenAI integration
try:
    import openai
    OPENAI_KEY = os.getenv("OPENAI_API_KEY")
    if OPENAI_KEY:
        openai.api_key = OPENAI_KEY
    else:
        openai = None
except Exception:
    openai = None

def _llm_chat(system_prompt: str, user_prompt: str, max_tokens: int = 200, temperature: float = 0.3) -> str:
    """
    Calls OpenAI ChatCompletion if available; otherwise returns a heuristic summary.
    """
    if openai:
        try:
            resp = openai.ChatCompletion.create(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                max_tokens=max_tokens,
                temperature=temperature
            )
            return resp.choices[0].message["content"].strip()
        except Exception as e:
            return f"(LLM error: {e})"
    # Fallback heuristic
    return "(AI summary unavailable) Provide OPENAI_API_KEY to enable agentic summaries."

def summarize_results(results: dict) -> str:
    """
    Uses an LLM (if available) to summarize execution results.
    """
    system = "You are a helpful QA testing assistant."
    user = f"""
Analyze the following API execution results and summarize pass/fail, anomalies, and next steps:

{json.dumps(results, indent=2)}
"""
    return _llm_chat(system, user)

def summarize_workflow(workflow: dict) -> str:
    """
    Summarize a workflow (nodes + edges) into a human-readable description.
    """
    system = "You are a helpful QA workflow summarizer."
    user = f"""
Summarize the workflow nodes and edges. Describe logical flow and purpose of each step, concisely:

Nodes: {json.dumps(workflow.get("nodes", []), indent=2)}
Edges: {json.dumps(workflow.get("edges", []), indent=2)}
"""
    return _llm_chat(system, user)