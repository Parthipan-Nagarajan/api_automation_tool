import React, { useState, useEffect } from "react";
import { getEnvironments, createEnvironment, getProjects } from "../api";

export default function EnvironmentSetup() {
  const [envs, setEnvs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState("DEV");
  const [secret, setSecret] = useState("");
  const [projectId, setProjectId] = useState("");

  useEffect(() => {
    getEnvironments().then(res => setEnvs(res.data));
    getProjects().then(res => setProjects(res.data));
  }, []);

  const addEnv = async () => {
    if (!name.trim() || !projectId) return;
    const res = await createEnvironment(name.trim(), secret, Number(projectId));
    setEnvs(prev => [...prev, res.data]);
    setSecret("");
  };

  return (
    <div style={{ border: "1px solid #ddd", padding: 10, marginTop: 10 }}>
      <h2>Environment setup</h2>
      <div>
        <select value={projectId} onChange={e => setProjectId(e.target.value)}>
          <option value="">Select project</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select value={name} onChange={e => setName(e.target.value)} style={{ marginLeft: 8 }}>
          <option>DEV</option>
          <option>ST</option>
          <option>RT</option>
          <option>PROD</option>
        </select>
        <input
          value={secret}
          onChange={e => setSecret(e.target.value)}
          placeholder="Secret/token"
          style={{ marginLeft: 8 }}
        />
        <button onClick={addEnv} style={{ marginLeft: 8 }}>Add</button>
      </div>
      <ul>
        {envs.map(e => <li key={e.id}>{e.name} (project {e.project_id})</li>)}
      </ul>
    </div>
  );
}