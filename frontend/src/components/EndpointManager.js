import React, { useState, useEffect } from "react";
import axios from "axios";

const EndpointManager = () => {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [endpoints, setEndpoints] = useState([]);
  const [selectedEndpoint, setSelectedEndpoint] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    url: "",
    methods: "GET",
    description: "",
    headers: [],
    query_params: [],
    request_fields: [],
    response_fields: [],
    request_body: null,
    response_body: null
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      loadEndpoints();
    } else {
      setEndpoints([]);
    }
  }, [selectedProject]);

  const loadProjects = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `http://127.0.0.1:8000/projects/`
      );
      setProjects(response.data);
      setError(null);
    } catch (err) {
      setError("Failed to load projects");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadEndpoints = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `http://127.0.0.1:8000/endpoints/project/${selectedProject}`
      );
      setEndpoints(response.data);
      setError(null);
    } catch (err) {
      setError("Failed to load endpoints");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddEndpoint = () => {
    setFormData({
      url: "",
      methods: "GET",
      description: "",
      headers: [],
      query_params: [],
      request_fields: [],
      response_fields: [],
      request_body: null,
      response_body: null
    });
    setSelectedEndpoint(null);
    setShowForm(true);
  };

  const normalizeArray = (arr, template) => {
    if (!Array.isArray(arr)) return [];
    return arr.map(item => {
      if (typeof item === 'string') {
        // If it's a string, convert it to an object using the template
        return template ? { ...template, name: item } : { name: item };
      }
      return { ...template, ...item };
    });
  };

  const handleEditEndpoint = (endpoint) => {
    setFormData({
      url: endpoint.url || "",
      methods: endpoint.methods || "GET",
      description: endpoint.description || "",
      headers: normalizeArray(endpoint.headers, { name: "", value: "", required: false }),
      query_params: normalizeArray(endpoint.query_params, { name: "", type: "string", required: false, default: "" }),
      request_fields: normalizeArray(endpoint.request_fields, { name: "", type: "string", required: false, default: "" }),
      response_fields: normalizeArray(endpoint.response_fields, { name: "", type: "string", description: "" }),
      request_body: endpoint.request_body || null,
      response_body: endpoint.response_body || null
    });
    setSelectedEndpoint(endpoint);
    setShowForm(true);
  };

  const handleSaveEndpoint = async () => {
    try {
      if (!formData.url || !formData.methods) {
        setError("URL and Methods are required");
        return;
      }

      const payload = {
        project_id: selectedProject,
        ...formData
      };

      if (selectedEndpoint) {
        await axios.put(
          `http://127.0.0.1:8000/endpoints/${selectedEndpoint.id}`,
          payload
        );
      } else {
        await axios.post(
          `http://127.0.0.1:8000/endpoints/`,
          payload
        );
      }

      setShowForm(false);
      setSelectedEndpoint(null);
      loadEndpoints();
      setError(null);
    } catch (err) {
      setError("Failed to save endpoint");
      console.error(err);
    }
  };

  const handleDeleteEndpoint = async (id) => {
    if (window.confirm("Are you sure you want to delete this endpoint?")) {
      try {
        await axios.delete(`http://127.0.0.1:8000/endpoints/${id}`);
        loadEndpoints();
        setError(null);
      } catch (err) {
        setError("Failed to delete endpoint");
        console.error(err);
      }
    }
  };

  const addHeader = () => {
    const headers = Array.isArray(formData.headers) ? formData.headers : [];
    setFormData({
      ...formData,
      headers: [...headers, { name: "", value: "", required: false }]
    });
  };

  const removeHeader = (index) => {
    const headers = Array.isArray(formData.headers) ? formData.headers : [];
    setFormData({
      ...formData,
      headers: headers.filter((_, i) => i !== index)
    });
  };

  const updateHeader = (index, field, value) => {
    const headers = Array.isArray(formData.headers) ? [...formData.headers] : [];
    if (headers[index]) {
      headers[index][field] = value;
      setFormData({ ...formData, headers: headers });
    }
  };

  const addQueryParam = () => {
    const params = Array.isArray(formData.query_params) ? formData.query_params : [];
    setFormData({
      ...formData,
      query_params: [...params, { name: "", type: "string", required: false, default: "" }]
    });
  };

  const removeQueryParam = (index) => {
    const params = Array.isArray(formData.query_params) ? formData.query_params : [];
    setFormData({
      ...formData,
      query_params: params.filter((_, i) => i !== index)
    });
  };

  const updateQueryParam = (index, field, value) => {
    const params = Array.isArray(formData.query_params) ? [...formData.query_params] : [];
    if (params[index]) {
      params[index][field] = value;
      setFormData({ ...formData, query_params: params });
    }
  };

  const addRequestField = () => {
    const fields = Array.isArray(formData.request_fields) ? formData.request_fields : [];
    setFormData({
      ...formData,
      request_fields: [...fields, { name: "", type: "string", required: false, default: "" }]
    });
  };

  const removeRequestField = (index) => {
    const fields = Array.isArray(formData.request_fields) ? formData.request_fields : [];
    setFormData({
      ...formData,
      request_fields: fields.filter((_, i) => i !== index)
    });
  };

  const updateRequestField = (index, field, value) => {
    const fields = Array.isArray(formData.request_fields) ? [...formData.request_fields] : [];
    if (fields[index]) {
      fields[index][field] = value;
      setFormData({ ...formData, request_fields: fields });
    }
  };

  const addResponseField = () => {
    const fields = Array.isArray(formData.response_fields) ? formData.response_fields : [];
    setFormData({
      ...formData,
      response_fields: [...fields, { name: "", type: "string", description: "" }]
    });
  };

  const removeResponseField = (index) => {
    const fields = Array.isArray(formData.response_fields) ? formData.response_fields : [];
    setFormData({
      ...formData,
      response_fields: fields.filter((_, i) => i !== index)
    });
  };

  const updateResponseField = (index, field, value) => {
    const fields = Array.isArray(formData.response_fields) ? [...formData.response_fields] : [];
    if (fields[index]) {
      fields[index][field] = value;
      setFormData({ ...formData, response_fields: fields });
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>Endpoint Configuration</h1>
      {error && <div style={{ color: "red", marginBottom: "10px" }}>{error}</div>}

      {/* Project Selector */}
      <div style={{ marginBottom: "20px", maxWidth: "400px" }}>
        <label><strong>Select Project:</strong></label>
        <select
          value={selectedProject || ""}
          onChange={(e) => setSelectedProject(e.target.value ? parseInt(e.target.value) : null)}
          style={{
            width: "100%",
            padding: "10px",
            marginTop: "5px",
            border: "1px solid #ddd",
            borderRadius: "4px",
            fontSize: "1em"
          }}
        >
          <option value="">-- Select a Project --</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      </div>

      {!selectedProject ? (
        <div style={{ color: "#666", padding: "20px", backgroundColor: "#f0f0f0", borderRadius: "4px" }}>
          Please select a project to view and manage its endpoints.
        </div>
      ) : !showForm ? (
        <>
          <button
            onClick={handleAddEndpoint}
            style={{
              padding: "10px 20px",
              marginBottom: "20px",
              backgroundColor: "#007bff",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer"
            }}
          >
            + Add New Endpoint
          </button>

          {loading ? (
            <p>Loading endpoints...</p>
          ) : (
            <div style={{ display: "grid", gap: "10px" }}>
              {endpoints.map((endpoint) => (
                <div
                  key={endpoint.id}
                  style={{
                    border: "1px solid #ddd",
                    padding: "15px",
                    borderRadius: "4px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    backgroundColor: "#f9f9f9"
                  }}
                >
                  <div>
                    <h3 style={{ margin: "0 0 5px 0" }}>{endpoint.url}</h3>
                    <p style={{ margin: "0 0 5px 0", fontSize: "0.9em", color: "#666" }}>
                      Methods: <strong>{endpoint.methods}</strong>
                    </p>
                    {endpoint.description && (
                      <p style={{ margin: "0", fontSize: "0.85em", color: "#999" }}>
                        {endpoint.description}
                      </p>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button
                      onClick={() => handleEditEndpoint(endpoint)}
                      style={{
                        padding: "8px 15px",
                        backgroundColor: "#28a745",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer"
                      }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteEndpoint(endpoint.id)}
                      style={{
                        padding: "8px 15px",
                        backgroundColor: "#dc3545",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer"
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div
          style={{
            backgroundColor: "#f5f5f5",
            padding: "20px",
            borderRadius: "4px",
            maxWidth: "1000px"
          }}
        >
          <h2>{selectedEndpoint ? "Edit Endpoint" : "Create New Endpoint"}</h2>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px", marginBottom: "20px" }}>
            <div>
              <label>API URL *</label>
              <input
                type="text"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                placeholder="e.g., /api/users or https://api.example.com/users"
                style={{
                  width: "100%",
                  padding: "8px",
                  boxSizing: "border-box",
                  border: "1px solid #ddd",
                  borderRadius: "4px"
                }}
              />
            </div>

            <div>
              <label>Methods *</label>
              <input
                type="text"
                value={formData.methods}
                onChange={(e) => setFormData({ ...formData, methods: e.target.value })}
                placeholder="e.g., GET, POST, PUT"
                style={{
                  width: "100%",
                  padding: "8px",
                  boxSizing: "border-box",
                  border: "1px solid #ddd",
                  borderRadius: "4px"
                }}
              />
            </div>
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label>Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="What does this endpoint do?"
              style={{
                width: "100%",
                padding: "8px",
                boxSizing: "border-box",
                border: "1px solid #ddd",
                borderRadius: "4px",
                minHeight: "80px",
                fontFamily: "Arial"
              }}
            />
          </div>

          {/* Headers Section */}
          <div style={{ marginBottom: "20px" }}>
            <h3>Request Headers</h3>
            {Array.isArray(formData.headers) && formData.headers.map((header, index) => (
              <div
                key={index}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 100px 40px",
                  gap: "10px",
                  marginBottom: "10px",
                  alignItems: "center"
                }}
              >
                <input
                  type="text"
                  placeholder="Header name"
                  value={header.name}
                  onChange={(e) => updateHeader(index, "name", e.target.value)}
                  style={{
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px"
                  }}
                />
                <input
                  type="text"
                  placeholder="Header value"
                  value={header.value}
                  onChange={(e) => updateHeader(index, "value", e.target.value)}
                  style={{
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px"
                  }}
                />
                <label style={{ display: "flex", alignItems: "center" }}>
                  <input
                    type="checkbox"
                    checked={header.required}
                    onChange={(e) => updateHeader(index, "required", e.target.checked)}
                    style={{ marginRight: "5px" }}
                  />
                  Required
                </label>
                <button
                  onClick={() => removeHeader(index)}
                  style={{
                    padding: "5px",
                    backgroundColor: "#dc3545",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer"
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              onClick={addHeader}
              style={{
                padding: "8px 15px",
                backgroundColor: "#17a2b8",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "0.9em"
              }}
            >
              + Add Header
            </button>
          </div>

          {/* Query Parameters Section */}
          <div style={{ marginBottom: "20px" }}>
            <h3>Query Parameters</h3>
            {Array.isArray(formData.query_params) && formData.query_params.map((param, index) => (
              <div
                key={index}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 0.8fr 1fr 100px 40px",
                  gap: "10px",
                  marginBottom: "10px",
                  alignItems: "center"
                }}
              >
                <input
                  type="text"
                  placeholder="Parameter name"
                  value={param.name}
                  onChange={(e) => updateQueryParam(index, "name", e.target.value)}
                  style={{
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px"
                  }}
                />
                <select
                  value={param.type}
                  onChange={(e) => updateQueryParam(index, "type", e.target.value)}
                  style={{
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px"
                  }}
                >
                  <option value="string">string</option>
                  <option value="integer">integer</option>
                  <option value="number">number</option>
                  <option value="boolean">boolean</option>
                </select>
                <input
                  type="text"
                  placeholder="Default value"
                  value={param.default}
                  onChange={(e) => updateQueryParam(index, "default", e.target.value)}
                  style={{
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px"
                  }}
                />
                <label style={{ display: "flex", alignItems: "center", whiteSpace: "nowrap" }}>
                  <input
                    type="checkbox"
                    checked={param.required}
                    onChange={(e) => updateQueryParam(index, "required", e.target.checked)}
                    style={{ marginRight: "5px" }}
                  />
                  Required
                </label>
                <button
                  onClick={() => removeQueryParam(index)}
                  style={{
                    padding: "5px",
                    backgroundColor: "#dc3545",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer"
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              onClick={addQueryParam}
              style={{
                padding: "8px 15px",
                backgroundColor: "#17a2b8",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "0.9em"
              }}
            >
              + Add Query Parameter
            </button>
          </div>

          {/* Request Fields Section */}
          <div style={{ marginBottom: "20px" }}>
            <h3>Request Body Fields</h3>
            {Array.isArray(formData.request_fields) && formData.request_fields.map((field, index) => (
              <div
                key={index}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 0.8fr 1fr 100px 40px",
                  gap: "10px",
                  marginBottom: "10px",
                  alignItems: "center"
                }}
              >
                <input
                  type="text"
                  placeholder="Field name"
                  value={field.name}
                  onChange={(e) => updateRequestField(index, "name", e.target.value)}
                  style={{
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px"
                  }}
                />
                <select
                  value={field.type}
                  onChange={(e) => updateRequestField(index, "type", e.target.value)}
                  style={{
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px"
                  }}
                >
                  <option value="string">string</option>
                  <option value="integer">integer</option>
                  <option value="number">number</option>
                  <option value="boolean">boolean</option>
                  <option value="object">object</option>
                  <option value="array">array</option>
                </select>
                <input
                  type="text"
                  placeholder="Default value"
                  value={field.default}
                  onChange={(e) => updateRequestField(index, "default", e.target.value)}
                  style={{
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px"
                  }}
                />
                <label style={{ display: "flex", alignItems: "center", whiteSpace: "nowrap" }}>
                  <input
                    type="checkbox"
                    checked={field.required}
                    onChange={(e) => updateRequestField(index, "required", e.target.checked)}
                    style={{ marginRight: "5px" }}
                  />
                  Required
                </label>
                <button
                  onClick={() => removeRequestField(index)}
                  style={{
                    padding: "5px",
                    backgroundColor: "#dc3545",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer"
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              onClick={addRequestField}
              style={{
                padding: "8px 15px",
                backgroundColor: "#17a2b8",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "0.9em"
              }}
            >
              + Add Request Field
            </button>
          </div>

          {/* Response Fields Section */}
          <div style={{ marginBottom: "20px" }}>
            <h3>Response Fields</h3>
            {Array.isArray(formData.response_fields) && formData.response_fields.map((field, index) => (
              <div
                key={index}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 0.8fr 1.5fr 40px",
                  gap: "10px",
                  marginBottom: "10px",
                  alignItems: "center"
                }}
              >
                <input
                  type="text"
                  placeholder="Field name"
                  value={field.name}
                  onChange={(e) => updateResponseField(index, "name", e.target.value)}
                  style={{
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px"
                  }}
                />
                <select
                  value={field.type}
                  onChange={(e) => updateResponseField(index, "type", e.target.value)}
                  style={{
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px"
                  }}
                >
                  <option value="string">string</option>
                  <option value="integer">integer</option>
                  <option value="number">number</option>
                  <option value="boolean">boolean</option>
                  <option value="object">object</option>
                  <option value="array">array</option>
                </select>
                <input
                  type="text"
                  placeholder="Description"
                  value={field.description}
                  onChange={(e) => updateResponseField(index, "description", e.target.value)}
                  style={{
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px"
                  }}
                />
                <button
                  onClick={() => removeResponseField(index)}
                  style={{
                    padding: "5px",
                    backgroundColor: "#dc3545",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer"
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              onClick={addResponseField}
              style={{
                padding: "8px 15px",
                backgroundColor: "#17a2b8",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "0.9em"
              }}
            >
              + Add Response Field
            </button>
          </div>

          <div style={{ display: "flex", gap: "10px", marginTop: "30px" }}>
            <button
              onClick={handleSaveEndpoint}
              style={{
                padding: "10px 30px",
                backgroundColor: "#28a745",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "1em",
                fontWeight: "bold"
              }}
            >
              Save Endpoint
            </button>
            <button
              onClick={() => setShowForm(false)}
              style={{
                padding: "10px 30px",
                backgroundColor: "#6c757d",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "1em"
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default EndpointManager;
