import React, { useState, useEffect } from "react";
import { getEnvironments, createEnvironment, getProjects, updateEnvironment } from "../api";
import Dropdown from "./Dropdown";

function normalizeHeaders(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function EnvironmentSetup() {
  const [envs, setEnvs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState("DEV");
  const [secret, setSecret] = useState("");
  const [projectId, setProjectId] = useState("");
  const [headers, setHeaders] = useState([]); // [{key: "Authorization", value: "Bearer token"}]
  const [expandedEnvId, setExpandedEnvId] = useState(null);
  const [editHeaders, setEditHeaders] = useState({}); // { envId: [{key, value}, ...] }

  useEffect(() => {
    getEnvironments().then(res => {
      setEnvs(res.data);
      console.log("Fetched environments:", res.data);
  });
    getProjects().then(res => setProjects(res.data));
  }, []);

  const addEnv = async () => {
    if (!name.trim() || !projectId) return;
    const res = await createEnvironment(name.trim(), secret, Number(projectId), headers);
    setEnvs(prev => [...prev, res.data]);
    setSecret("");
    setHeaders([]);
  };

  const addHeader = () => {
    setHeaders(prev => [...prev, { key: "", value: "" }]);
  };

  const updateHeader = (index, field, value) => {
    console.log("Updating header at index", index, "field", field, "to value", value);  
    setHeaders(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const removeHeader = (index) => {
    setHeaders(prev => prev.filter((_, i) => i !== index));
  };

  const saveEnvHeaders = async (envId) => {
    const headersToSave = editHeaders[envId] || [];
    try {
      const res = await updateEnvironment(envId, { headers: headersToSave });
      const updatedEnv = { ...res.data, headers: normalizeHeaders(res.data.headers) };
      setEnvs(prev => prev.map(e => (e.id === envId ? updatedEnv : e)));
      setExpandedEnvId(null);
    } catch (err) {
      console.error("Failed to save headers", err);
    }
  };

  const toggleEdit = (envId) => {
    if (expandedEnvId === envId) {
      setExpandedEnvId(null);
      setEditHeaders(prev => {
        const next = { ...prev };
        delete next[envId];
        return next;
      });
      return;
    }
    console.log("Editing headers for envId:", envId);
    const env = envs.find(x => x.id === Number(envId));
    console.log("Found environment:", env);
    if (env) {
      const headersToEdit = normalizeHeaders(env.headers);
      setEditHeaders(prev => ({ ...prev, [envId]: headersToEdit }));
      setExpandedEnvId(envId);     
    }
  };

  const updateHeaderForEnv = (envId, index, field, value) => {
    setEditHeaders(prev => {
      const updated = { ...prev };
      if (!updated[envId]) updated[envId] = [];
      updated[envId][index] = { ...updated[envId][index], [field]: value };
      console.log("Updated headers for envId", envId, ":", updated[envId]);
      return updated;
    });
  };

  const removeHeaderForEnv = (envId, index) => {
    setEditHeaders(prev => {
      const updated = { ...prev };
      if (updated[envId]) {
        updated[envId] = updated[envId].filter((_, i) => i !== index);
        if (updated[envId].length === 0) delete updated[envId];
      }
      return updated;
    });
  };

  const addHeaderForEnv = (envId) => {
    setEditHeaders(prev => {
      const updated = { ...prev };
      if (!updated[envId]) updated[envId] = [];
      updated[envId].push({ key: "", value: "" });
      return updated;
    });
  };

  return (
    <div className="card">
      <h2>⚙️ Environment Setup</h2>
      
      {/* Create new environment */}
      <div style={{ marginBottom: 20, padding: 10, backgroundColor: "#f9f9f9" }}>
        <h3>Create Environment</h3>
        <div style={{ marginBottom: 10 }}>
          <Dropdown
            label="Select Project"
            value={projectId}
            onChange={(value) => setProjectId(value)}
            options={projects.map(p => ({ value: p.id, label: p.name }))}
            placeholder="-- Select a project --"
            fullWidth
          />

          <Dropdown
            label="Environment"
            value={name}
            onChange={(value) => setName(value)}
            options={[
              { value: "DEV", label: "DEV" },
              { value: "ST", label: "ST" },
              { value: "RT", label: "RT" },
              { value: "PROD", label: "PROD" }
            ]}
          />

          <input
            value={secret}
            onChange={e => setSecret(e.target.value)}
            placeholder="Secret/token"
            style={{ marginLeft: 8 }}
            type="password"
          />
        </div>

        {/* Headers for new environment */}
        <div style={{ marginBottom: 10 }}>
          <h4>Headers</h4>
          {headers.map((h, i) => (
            <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              <input
                value={h.key}
                onChange={e => updateHeader(i, "key", e.target.value)}
                placeholder="Key (e.g., Authorization)"
                style={{ flex: 1 }}
              />
              <input
                value={h.value}
                onChange={e => updateHeader(i, "value", e.target.value)}
                placeholder="Value"
                style={{ flex: 2 }}
                type="password"
              />
              <button onClick={() => removeHeader(i)}>Remove</button>
            </div>
          ))}
          <button onClick={addHeader}>+ Add Header</button>
        </div>

        <button onClick={addEnv} style={{ padding: "8px 16px", backgroundColor: "#4CAF50", color: "#fff", border: "none", cursor: "pointer" }}>
          Create Environment Variable
        </button>
      </div>

      {/* List existing environments */}
      <div>
        <h3>Environments</h3>
        <ul style={{ listStyle: "none", padding: 0 }}>
          {envs.map(e => (
            <li key={e.id} style={{ border: "1px solid #eee", padding: 10, marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span><strong>{e.name}</strong> (Project: {e.project_id})</span>
                <button onClick={() => toggleEdit(e.id)}>
                  {expandedEnvId === e.id ? "Collapse" : "Edit Headers"}
                </button>
              </div>

              {/* Edit headers for existing environment */}
              {expandedEnvId === e.id && (
                <div style={{ marginTop: 10, padding: 10, backgroundColor: "#f0f0f0" }}>
                  <h4>Headers for {e.name}</h4>
                  {(editHeaders[e.id] || []).map((h, i) => (
                    <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                      <input
                        value={h?.key || ""}
                        onChange={ev => updateHeaderForEnv(e.id, i, "key", ev.target.value)}
                        placeholder="Key"
                        style={{ flex: 1 }}
                      />
                      <input
                        value={h?.value || ""}
                        onChange={ev => updateHeaderForEnv(e.id, i, "value", ev.target.value)}
                        placeholder="Value"
                        style={{ flex: 2 }}
                        type="password"
                      />
                      <button onClick={() => removeHeaderForEnv(e.id, i)}>Remove</button>
                    </div>
                  ))}
                  <div style={{ marginTop: 8 }}>
                    <button onClick={() => addHeaderForEnv(e.id)}>+ Add Header</button>
                    <button onClick={() => saveEnvHeaders(e.id)} style={{ marginLeft: 8 }}>Save Headers</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}