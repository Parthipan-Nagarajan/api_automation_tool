import React, { useState, useEffect } from "react";
import { getProjects, getWorkflows, runWorkflow } from "../api";
import Dropdown from "./Dropdown";

export default function ExecutionConsole() {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [workflows, setWorkflows] = useState([]);
  const [workflowId, setWorkflowId] = useState("");
  const [environment, setEnvironment] = useState("DEV");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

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
    setLoading(true);
    const res = await runWorkflow(Number(workflowId), environment);
    setResult(res.data);
    setLoading(false);
  };

  return (
    <div style={{ border: "1px solid #ddd", padding: 10, marginTop: 10 }}>
      <h2>Execution Console</h2>
      <div className="form-row">
        <Dropdown
          label="Select Project"
          value={projectId}
          onChange={setProjectId}
          options={projects.map(p => ({ value: p.id, label: p.name }))}
          placeholder="-- Select a project --"
        />
      </div>

      {projectId && (
        <div className="form-row">
          <Dropdown
            label="Select Workflow"
            value={workflowId}
            onChange={setWorkflowId}
            options={workflows.map(w => ({ value: w.id, label: w.name }))}
            placeholder="-- Select a workflow --"
          />

          <Dropdown
            label="Environment"
            value={environment}
            onChange={setEnvironment}
            options={[
              { value: "DEV", label: "DEV" },
              { value: "ST", label: "ST" },
              { value: "RT", label: "RT" },
              { value: "PROD", label: "PROD" }
            ]}
          />
        </div>
      )}

      <button
        className="btn btn-success"
        onClick={run}
        disabled={!projectId || !workflowId || loading}
        style={{ marginTop: 8 }}
      >
        {loading ? "Running..." : "▶️ Run Workflow"}
      </button>

      {result && (
        <div className="mt-3 card">
          <h3>Execution Result</h3>
          <pre
            style={{
              background: "#f6f8fa",
              padding: 16,
              borderRadius: 4,
              overflow: "auto",
              border: "1px solid var(--border)"
            }}
          >
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}