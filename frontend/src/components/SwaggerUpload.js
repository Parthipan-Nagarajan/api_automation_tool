import React, { useState, useEffect } from "react";
import { uploadSwagger, getProjects } from "../api";
import Dropdown from "./Dropdown";

export default function SwaggerUpload() {
  const [file, setFile] = useState(null);
  const [endpoints, setEndpoints] = useState([]);
  const [error, setError] = useState("");
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getProjects().then(res => {
      setProjects(res.data || []);
      if (res.data?.length > 0) {
        setProjectId(res.data[0].id);
      }
    });
  }, []);

  const handleUpload = async () => {
    setError("");
    if (!file || !projectId) {
      setError("Please select a project and file");
      return;
    }
    
    setLoading(true);
    try {
      const res = await uploadSwagger(file, Number(projectId));
      setEndpoints(res.data.endpoints || []);
    } catch (e) {
      setError(e?.response?.data?.detail || "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>📜 Swagger Upload</h2>
      
      <div className="form-row">
        <Dropdown
          label="Select Project"
          value={projectId}
          onChange={setProjectId}
          options={projects.map(p => ({ value: p.id, label: p.name }))}
          placeholder="-- Select a project --"
        />
        
        <div className="form-group">
          <label>Upload Swagger File</label>
          <input 
            type="file" 
            accept=".json"
            onChange={e => setFile(e.target.files[0])}
            className="form-control"
          />
        </div>
      </div>

      <button 
        className="btn btn-primary" 
        onClick={handleUpload}
        disabled={loading}
      >
        {loading ? "Parsing..." : "Parse & Save"}
      </button>

      {error && <div className="alert alert-error mt-2">{error}</div>}

      {endpoints.length > 0 && (
        <div className="mt-3">
          <h3>Parsed Endpoints</h3>
          <table>
            <thead>
              <tr>
                <th>URL</th>
                <th>Methods</th>
              </tr>
            </thead>
            <tbody>
              {endpoints.map((ep, idx) => (
                <tr key={idx}>
                  <td>{ep.url}</td>
                  <td>{ep.methods.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}