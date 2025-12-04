def validate_response(response: dict, rules: dict):
    """
    Placeholder for validation rules.
    Returns True if keys in rules match values in response['data'].
    """
    data = response.get("data", {})
    return all(data.get(k) == v for k, v in rules.items())