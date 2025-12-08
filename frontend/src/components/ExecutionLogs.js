import React, { useState, useEffect } from "react";
import { getLogs, deleteLog, getProjects, getWorkflows, getEnvironments } from "../api";
import Dropdown from "./Dropdown";

export default function ExecutionLogs() {
  const [logs, setLogs] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [page, setPage] = React.useState(0);
  const [limit] = React.useState(25);

  // Filter state
  const [projectFilter, setProjectFilter] = React.useState("");
  const [projects, setProjects] = React.useState([]);

  const [workflowFilter, setWorkflowFilter] = React.useState("");
  const [workflows, setWorkflows] = React.useState([]);

  const [environmentFilter, setEnvironmentFilter] = React.useState("");
  const [environments, setEnvironments] = React.useState([]);

  const [statusFilter, setStatusFilter] = React.useState("");

  // Expanded rows (id => boolean)
  const [expanded, setExpanded] = React.useState({});

  // Load projects and environments on mount
  React.useEffect(() => {
    getProjects()
      .then(res => setProjects(res.data || []))
      .catch(err => console.error("Failed to load projects", err));

    getEnvironments()
      .then(res => setEnvironments(res.data || []))
      .catch(err => console.error("Failed to load environments", err));
  }, []);

  // When project changes, load workflows for that project
  React.useEffect(() => {
    if (!projectFilter) {
      setWorkflows([]);
      setWorkflowFilter("");
      return;
    }
    getWorkflows(projectFilter)
      .then(res => setWorkflows(res.data || []))
      .catch(err => {
        console.error("Failed to load workflows", err);
        setWorkflows([]);
      });
  }, [projectFilter]);

  const fetchLogs = React.useCallback(() => {
    setLoading(true);
    const offset = page * limit;
    // getLogs(workflowId, environmentId, status, limit, offset)
    // Use workflowFilter (id) and environmentFilter (env id or name depending on backend)
    getLogs(workflowFilter || null, environmentFilter || null, statusFilter || null, limit, offset)
      .then(res => setLogs(res.data || []))
      .catch(err => {
        console.error("Failed to load logs", err);
        setLogs([]);
      })
      .finally(() => setLoading(false));
  }, [page, limit, workflowFilter, environmentFilter, statusFilter]);

  React.useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const toggleExpand = (id) => {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this execution log?")) return;
    try {
      await deleteLog(id);
      fetchLogs();
    } catch (err) {
      console.error("Delete failed", err);
      alert("Failed to delete log");
    }
  };

  const handlePrev = () => {
    if (page === 0) return;
    setPage(p => p - 1);
  };
  const handleNext = () => setPage(p => p + 1);

  if (loading) return <div className="spinner"></div>;

  return (
    <div className="card">
      <h2>📝 Execution Logs</h2>

      {/* Filters: Project -> Workflow, Environment, Status */}
      <div className="form-row" style={{ marginBottom: 12 }}>
        <div style={{ flex: 1 }}>
          <Dropdown
            label="Project (optional)"
            value={projectFilter}
            onChange={setProjectFilter}
            options={projects.map(p => ({ value: p.id, label: p.name }))}
            placeholder="-- Select project (optional) --"
          />
        </div>

        <div style={{ flex: 1 }}>
          <Dropdown
            label="Workflow (optional)"
            value={workflowFilter}
            onChange={setWorkflowFilter}
            options={workflows.map(w => ({ value: w.id, label: w.name }))}
            placeholder="-- Select workflow (optional) --"
          />
        </div>

        <div style={{ flex: 1 }}>
          <Dropdown
            label="Environment (optional)"
            value={environmentFilter}
            onChange={setEnvironmentFilter}
            options={environments.map(env => ({ value: env.id, label: `${env.name} (proj ${env.project_id})` }))}
            placeholder="-- Select environment (optional) --"
          />
        </div>

        <div style={{ flex: 1 }}>
          <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>Status</label>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="form-control"
          >
            <option value="">All statuses</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
            <option value="timeout">Timeout</option>
          </select>
        </div>

        <div style={{ display: "flex", gap: 8, marginLeft: 8, alignItems: "flex-end" }}>
          <button
            className="btn btn-primary"
            onClick={() => { setPage(0); fetchLogs(); }}
          >
            Apply
          </button>
          <button
            className="btn btn-outline"
            onClick={() => {
              setProjectFilter("");
              setWorkflowFilter("");
              setEnvironmentFilter("");
              setStatusFilter("");
              setPage(0);
              fetchLogs();
            }}
          >
            Clear
          </button>
        </div>
      </div>

      {logs.length === 0 ? (
        <p className="text-muted">No execution logs found.</p>
      ) : (
        <>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Workflow</th>
                <th>Environment</th>
                <th>Endpoint</th>
                <th>Method</th>
                <th>URL</th>
                <th>Status</th>
                <th>Duration (ms)</th>
                <th>Start Time</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <React.Fragment key={log.id}>
                  <tr>
                    <td>{log.id}</td>
                    <td>{log.workflow_id}</td>
                    <td>{log.environment}</td>
                    <td>{log.endpoint_id ?? "-"}</td>
                    <td>{log.request_method}</td>
                    <td style={{ maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{log.request_url}</td>
                    <td>
                      <span className={`badge ${log.status === "success" ? "badge-success" : log.status === "timeout" ? "badge-warning" : "badge-danger"}`}>
                        {log.status}
                      </span>
                    </td>
                    <td>{log.duration_ms ?? "-"}</td>
                    <td>{new Date(log.start_time).toLocaleString()}</td>
                    <td>
                      <button className="btn btn-sm btn-outline" onClick={() => toggleExpand(log.id)}>
                        {expanded[log.id] ? "Hide" : "View"}
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(log.id)} style={{ marginLeft: 6 }}>
                        Delete
                      </button>
                    </td>
                  </tr>

                  {expanded[log.id] && (
                    <tr>
                      <td colSpan={9}>
                        <div style={{ padding: 12, background: "#fafafa", border: "1px solid var(--border)", borderRadius: 6 }}>
                          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                            <div>
                              <h4>Request</h4>
                              <div><strong>Method:</strong> {log.request_method}</div>
                              <div><strong>URL:</strong> {log.request_url}</div>
                              <div><strong>Headers:</strong></div>
                              <pre style={{ background: "#fff", padding: 8, borderRadius: 4 }}>{JSON.stringify(log.request_headers || {}, null, 2)}</pre>
                              <div><strong>Body:</strong></div>
                              <pre style={{ background: "#fff", padding: 8, borderRadius: 4 }}>{JSON.stringify(log.request_body || {}, null, 2)}</pre>
                            </div>

                            <div>
                              <h4>Response</h4>
                              <div><strong>Status:</strong> {log.response_status_code ?? "-"}</div>
                              <div><strong>Headers:</strong></div>
                              <pre style={{ background: "#fff", padding: 8, borderRadius: 4 }}>{JSON.stringify(log.response_headers || {}, null, 2)}</pre>
                              <div><strong>Body:</strong></div>
                              <pre style={{ background: "#fff", padding: 8, borderRadius: 4 }}>{JSON.stringify(log.response_body || {}, null, 2)}</pre>
                              {log.error_message && (
                                <div className="alert alert-error" style={{ marginTop: 8 }}>
                                  <strong>Error:</strong> {log.error_message}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
            <div>
              <button className="btn btn-outline" onClick={handlePrev} disabled={page === 0}>Prev</button>
              <button className="btn btn-outline" onClick={handleNext} style={{ marginLeft: 8 }}>Next</button>
            </div>
            <div className="text-muted">Page {page + 1}</div>
          </div>
        </>
      )}
    </div>
  );
}