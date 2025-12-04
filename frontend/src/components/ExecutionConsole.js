import React, { useState, useEffect } from "react";
import { getProjects, getWorkflows, runWorkflow } from "../api";

export default function ExecutionConsole() {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [workflows, setWorkflows] = useState([]);
  const [workflowId, setWorkflowId] = useState("");
  const [environment, setEnvironment] = useState("DEV");
  const [result, setResult] = useState(null);

  useEffect(() => {
    getProjects().then(res => setProjects(res.data));
  }, []);

  useEffect(() => {
    if (projectId) {
      getWorkflows(projectId).then(res => setWorkflows(res.data));
      setWorkflowId("");
    }
  }, [projectId]);

  const run = async () => {
    if (!projectId || !workflowId) return;
    const wf = workflows.find(w => w.id === Number(workflowId));
    if (!wf) return;

    // Convert nodes into endpoints for backend
    const endpointsPayload = wf.nodes.map(n => {
      const label = n.data.label || "";
      if (label.includes(" (")) {
        const [url, methods] = label.split(" (");
        return { url: url.trim(), methods: methods.replace(")", "").split(", ") };
      }
      return { url: label.trim(), methods: ["get"] };
    });

    const res = await runWorkflow(projectId, environment, endpointsPayload);
    setResult(res.data);
  };

  return (
    <div style={{ border: "1px solid #ddd", padding: 10, marginTop: 10 }}>
      <h2>Execution Console</h2>
      <div>
        <select value={projectId} onChange={e => setProjectId(e.target.value)}>
          <option value="">Select project</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>

        {projectId && (
          <>
            <select value={workflowId} onChange={e => setWorkflowId(e.target.value)} style={{ marginLeft: 8 }}>
              <option value="">Select workflow</option>
              {workflows.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>

            <select value={environment} onChange={e => setEnvironment(e.target.value)} style={{ marginLeft: 8 }}>
              <option>DEV</option>
              <option>ST</option>
              <option>RT</option>
              <option>PROD</option>
            </select>

            <button onClick={run} style={{ marginLeft: 8 }}>Run Workflow</button>
          </>
        )}
      </div>

      {result && (
        <div style={{ marginTop: 10 }}>
          <h3>Result</h3>
          <pre style={{ background: "#f6f8fa", padding: 10 }}>
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}