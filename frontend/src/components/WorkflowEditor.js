import React, { useState, useEffect, useCallback } from "react";
import ReactFlow, { addEdge, MiniMap, Controls, Background } from "react-flow-renderer";

import {
  getProjects,
  getEndpoints,
  saveWorkflow,
  getWorkflows,
  runWorkflow,
  getWorkflowReport,
  exportWorkflowReport
} from "../api";

export default function WorkflowEditor() {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [endpoints, setEndpoints] = useState([]);
  const [workflowName, setWorkflowName] = useState("");
  const [savedWorkflows, setSavedWorkflows] = useState([]);
  const [results, setResults] = useState(null);
  const [report, setReport] = useState(null);
  const [mappings, setMappings] = useState({});


  // Load projects on mount
  useEffect(() => {
    getProjects().then(res => setProjects(res.data));
    let defaultProjectId = projects.length > 0 ? projects[0].id : "";
    setProjectId(defaultProjectId);
  }, []);

  // Refresh endpoints + workflows when project changes
  useEffect(() => {
    if (projectId) {
      getEndpoints(projectId).then(res => setEndpoints(res.data));
      getWorkflows(projectId).then(res => setSavedWorkflows(res.data));
      setNodes([]);
      setEdges([]);
    }
  }, [projectId]);

  const addNode = (ep) => {
    const newNode = {
      id: `${ep.url}-${nodes.length + 1}`,
      data: { label: `${ep.url} (${ep.methods.join(", ")})` },
      position: { x: Math.random() * 400, y: Math.random() * 400 },
      style: getNodeStyle(ep.url),
    };
    setNodes(nds => nds.concat(newNode));
  };

  const onConnect = (params) => {
  setEdges((eds) => addEdge({ ...params, animated: true }, eds));
  const sourceField = prompt("Map source field (e.g., token):");
  const targetField = prompt("Map to target input (e.g., Authorization):");
  setMappings(prev => ({
    ...prev,
    [`${params.source}->${params.target}`]: { [sourceField]: targetField }
  }));
};



  const save = async () => {
  if (!workflowName || !projectId) return;
  await saveWorkflow(projectId, workflowName, nodes, edges, mappings);
  const res = await getWorkflows(projectId);
  setSavedWorkflows(res.data);
  setWorkflowName("");
};


  // Keep your existing load and run workflow logic unchanged
  const load = (wfId) => {
    const wf = savedWorkflows.find(w => w.id === wfId);
    if (wf) {
      setNodes(wf.nodes);
      setEdges(wf.edges);
    }
  };

  const run = async () => {
    if (!projectId) return;
    const endpointsPayload = nodes.map(n => {
      const label = n.data.label || "";
      if (label.includes(" (")) {
        const [url, methods] = label.split(" (");
        return { url: url.trim(), methods: methods.replace(")", "").split(", ") };
      }
      return { url: label.trim(), methods: ["get"] };
    });
    const res = await runWorkflow(projectId, "DEV", endpointsPayload);
    setResults(res.data);
  };

  const generateReport = async (wfId) => {
    const res = await getWorkflowReport(wfId);
    setReport(res.data);
  };

  const exportReport = async (wfId) => {
    const res = await exportWorkflowReport(wfId, "markdown");
    setReport({ name: "Exported Markdown", markdown: res.data });
  };

  const onNodesChange = useCallback(
    (changes) => {
      setNodes((nds) =>
        nds.map((node) => {
          const change = changes.find((c) => c.id === node.id);
          if (change?.type === "position" && change.position) {
            return { ...node, position: change.position };
          }
          return node;
        })
      );
    },
    []
  );

  const onEdgesChange = useCallback(
    (changes) => {
      setEdges((eds) =>
        eds.filter((edge) => !changes.some((c) => c.id === edge.id && c.type === "remove"))
      );
    },
    []
  );

  return (
    <div style={{ display: "flex", height: "600px" }}>
      {/* Sidebar */}
      <div style={{ width: "250px", borderRight: "1px solid #ddd", padding: 10 }}>
        <h3>Select Project</h3>
        <select value={projectId} onChange={e => setProjectId(e.target.value)}>
          <option value="">-- Choose Project --</option>
          {projects.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>

        {projectId && (
          <>
            <h3 style={{ marginTop: 20 }}>Available Endpoints</h3>
            {endpoints.map((ep, idx) => (
              <div key={idx} style={{ marginBottom: 8 }}>
                <button onClick={() => addNode(ep)}>
                  {ep.url} ({ep.methods.join(", ")})
                </button>
              </div>
            ))}

            <h4 style={{ marginTop: 20 }}>Save Workflow</h4>
            <input
              value={workflowName}
              onChange={e => setWorkflowName(e.target.value)}
              placeholder="Workflow name"
            />
            <button onClick={save} style={{ marginLeft: 8 }}>Save</button>

            <h4 style={{ marginTop: 20 }}>Saved Workflows</h4>
            <ul>
              {savedWorkflows.map(w => (
                <li key={w.id}>
                  {w.name}
                  <button onClick={() => load(w.id)} style={{ marginLeft: 8 }}>Load</button>
                  <button onClick={() => generateReport(w.id)} style={{ marginLeft: 8 }}>Report</button>
                  <button onClick={() => exportReport(w.id)} style={{ marginLeft: 8 }}>Export</button>
                </li>
              ))}
            </ul>

            <button onClick={run} style={{ marginTop: 20 }}>Run Workflow</button>
          </>
        )}
      </div>

      {/* Canvas */}
      <div style={{ flexGrow: 1 }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          fitView
        >
          <MiniMap />
          <Controls />
          <Background />
        </ReactFlow>
      </div>

      {/* Results */}
      {results && (
        <div style={{ marginTop: 10, width: "100%" }}>
          <h3>Execution Results</h3>
          <pre style={{ background: "#f6f8fa", padding: 10 }}>
            {JSON.stringify(results, null, 2)}
          </pre>
        </div>
      )}

      {/* Reports */}
      {report && (
        <div style={{ marginTop: 20 }}>
          <h3>QA Report{report.name ? `: ${report.name}` : ""}</h3>
          {report.markdown ? (
            <pre style={{ background: "#f6f8fa", padding: 10 }}>{report.markdown}</pre>
          ) : (
            <>
              <p><strong>Workflow Summary:</strong> {report.workflow_summary}</p>
              <p><strong>Execution Summary:</strong> {report.execution_summary}</p>
              <pre style={{ background: "#f6f8fa", padding: 10 }}>
                {JSON.stringify(report.execution_results, null, 2)}
              </pre>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// Helper: color-coded node styling
const getNodeStyle = (url) => {
  if (url.toLowerCase().includes("auth") || url.toLowerCase().includes("login") || url.toLowerCase().includes("token")) {
    return { background: "#007bff", color: "#fff", padding: 10, borderRadius: 5 };
  }
  if (url.toLowerCase().includes("report") || url.toLowerCase().includes("validate")) {
    return { background: "#ff9800", color: "#fff", padding: 10, borderRadius: 5 };
  }
  return { background: "#4caf50", color: "#fff", padding: 10, borderRadius: 5 };
};