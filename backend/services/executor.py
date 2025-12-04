import os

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

def decide_execution_order(endpoints: list) -> list:
    """
    Uses an LLM agent (if available) to decide the optimal order of API calls.
    Returns ordered list of endpoint URLs.
    """
    if openai:
        prompt = f"""
You are an API workflow planner. Given these endpoints:

{endpoints}

Decide the best execution order. Rules:
- Authentication endpoints (like /auth, /login, /token) must run first.
- Data retrieval endpoints (like /users, /orders) should follow.
- Validation or reporting endpoints should run last.
Return the ordered list of endpoint URLs, one per line.
"""
        try:
            response = openai.ChatCompletion.create(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": "You are a workflow planning assistant."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=200,
                temperature=0.2
            )
            ordered = response.choices[0].message["content"].strip().splitlines()
            ordered = [o.strip() for o in ordered if o.strip()]
            if ordered:
                return ordered
        except Exception:
            pass

    # Fallback heuristic: auth-like endpoints first, then others
    urls = [e["url"] for e in endpoints]
    auth_first = [u for u in urls if any(k in u.lower() for k in ["auth", "login", "token"])]
    others = [u for u in urls if u not in auth_first]
    return auth_first + others

def execute_workflow(endpoints: list, token: str = None) -> list:
    """
    Executes endpoints in the order decided by the agent.
    Simulation: returns success for each endpoint.
    """
    ordered_urls = decide_execution_order(endpoints)
    results = []
    for url in ordered_urls:
        result = {"endpoint": url, "status": "success", "token_used": bool(token)}
        results.append(result)
    return results

def execute_chained_workflow(nodes, edges, mappings, base_url):
    context = {}
    results = []

    for node in nodes:
        url = node["data"]["label"].split(" ")[0]
        method = "get"
        headers, params = {}, {}

        # Apply mappings from edges
        for edge in edges:
            if edge["target"] == node["id"]:
                mapping_list = mappings.get(f"{edge['source']}->{edge['target']}", [])
                source_result = next((r for r in results if r["node_id"] == edge["source"]), None)
                if source_result:
                    for mapping in mapping_list:
                        out_key = mapping["from"]
                        in_key = mapping["to"]
                        if out_key in source_result["response"]:
                            context[in_key] = source_result["response"][out_key]

        # Inject context values
        for k, v in context.items():
            if k.lower() == "authorization":
                headers[k] = v
            else:
                params[k] = v

        response = {"status": "success", "data": {k: v for k, v in context.items()}}
        results.append({"node_id": node["id"], "endpoint": url, "response": response})

    return results

