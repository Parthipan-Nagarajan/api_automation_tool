import React, { useState, useEffect } from "react";
import { getProjects, createProject, getClients } from "../api";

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
    <div style={{ border: "1px solid #ddd", padding: 10, marginTop: 10 }}>
      <h2>Projects</h2>
      <div>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Project name" />
        <select value={clientId} onChange={e => setClientId(e.target.value)} style={{ marginLeft: 8 }}>
          <option value="">Select client</option>
          {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button onClick={addProject} style={{ marginLeft: 8 }}>Add</button>
      </div>
      <ul>
        {projects.map(p => <li key={p.id}>{p.name} (id: {p.id}) - client {p.client_id}</li>)}
      </ul>
    </div>
  );
}