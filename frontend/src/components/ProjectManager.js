import React, { useState, useEffect } from "react";
import { getProjects, createProject, getClients } from "../api";
import Dropdown from "./Dropdown";

export default function ProjectManager() {
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [name, setName] = useState("");
  const [clientId, setClientId] = useState("");

  useEffect(() => {
    getProjects().then(res => setProjects(res.data));
    getClients().then(res => setClients(res.data));
  }, []);

  const addProject = async () => {
    if (!name.trim() || !clientId) return;
    const res = await createProject(name.trim(), Number(clientId));
    setProjects(prev => [...prev, res.data]);
    setName("");
    setClientId("");
  };

  return (
    <div className="card">
      <h2>📁 Projects</h2>
      <div className="form-group">
        <input 
          value={name} 
          onChange={e => setName(e.target.value)} 
          placeholder="Project name"
          className="form-control"
        />
      </div>
      <div className="form-group">
        <Dropdown
          label="Select Client"
          value={clientId}
          onChange={setClientId}
          options={clients.map(c => ({ value: c.id, label: c.name }))}
          placeholder="-- Select a client --"
        />
      </div>
      <button className="btn btn-primary" onClick={addProject}>Add Project</button>
      
      <div className="mt-3">
        <h3>Projects List</h3>
        {projects.length === 0 ? (
          <p className="text-muted">No projects yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Client ID</th>
                <th>Project ID</th>
              </tr>
            </thead>
            <tbody>
              {projects.map(p => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.client_id}</td>
                  <td>{p.id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}