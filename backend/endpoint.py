import json

def flatten_properties(props: dict, parent: str = "") -> list:
    fields = []
    for key, val in props.items():
        full_key = f"{parent}.{key}" if parent else key
        fields.append(full_key)
        # If nested object, recurse
        if val.get("type") == "object" and "properties" in val:
            fields.extend(flatten_properties(val["properties"], full_key))
        # If array of objects
        elif val.get("type") == "array" and "items" in val and "properties" in val["items"]:
            fields.extend(flatten_properties(val["items"]["properties"], full_key + "[]"))
    return fields

def extract_fields_from_schema(schema: dict):
    response_fields = []
    request_fields = {"headers": [], "query": [], "body": [], "security": []}


    # Responses
    if "responses" in schema:
        for _, resp in schema["responses"].items():
            print(f"Response: {json.dumps(resp)}")
            if "content" in resp:
                for _, content in resp["content"].items():
                    props = content.get("schema", {}).get("properties", {})
                    response_fields.extend(flatten_properties(props))
            if "schema" in resp:
                props = resp.get("schema", {}).get("properties", {})
                response_fields.extend(flatten_properties(props))            

    # Parameters
    if "parameters" in schema:
        for param in schema["parameters"]:
            if param.get("in") == "header":
                request_fields["headers"].append(param["name"])
            elif param.get("in") == "query":
                request_fields["query"].append(param["name"])

    # Request body
    if "requestBody" in schema:
        for _, content in schema["requestBody"].get("content", {}).items():
            props = content.get("schema", {}).get("properties", {})
            request_fields["body"].extend(flatten_properties(props))

    if "security" in schema:
        for sec in schema["security"]:
            for scheme_name in sec.keys():
                request_fields["security"].append(scheme_name)

    return request_fields, response_fields
