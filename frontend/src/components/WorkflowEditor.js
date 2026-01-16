import React, { useState, useEffect ,useCallback} from "react";
import ReactFlow, { addEdge, MiniMap, Controls, Background, applyNodeChanges, applyEdgeChanges } from "react-flow-renderer";
import {
  getProjects,
  getEndpoints,
  saveWorkflow,
  getWorkflows,
  runWorkflow,
  getWorkflowReport,
  exportWorkflowReport
} from "../api";
import MappingPanel from "./MappingPanel";
import Dropdown from "./Dropdown";

// Helper: color-coded node styling
const getNodeStyle = (url) => {
  const u = url.toLowerCase();
  if (u.includes("auth") || u.includes("login") || u.includes("token")) {
    return { background: "#007bff", color: "#fff", padding: 10, borderRadius: 5 };
  }
  if (u.includes("report") || u.includes("validate")) {
    return { background: "#ff9800", color: "#fff", padding: 10, borderRadius: 5 };
  }
  return { background: "#4caf50", color: "#fff", padding: 10, borderRadius: 5 };
};

export default function WorkflowEditor() {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [workflowId, setWorkflowId] = useState("");
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [endpoints, setEndpoints] = useState([]);
  const [workflowName, setWorkflowName] = useState("");
  const [savedWorkflows, setSavedWorkflows] = useState([]);
  const [results, setResults] = useState(null);
  const [report, setReport] = useState(null);
  const [mappings, setMappings] = useState({});
  const [activeMapping, setActiveMapping] = useState(null);

  // Load projects on mount
  useEffect(() => {
    getProjects().then((res) => setProjects(res.data));
  }, []);

  // Refresh endpoints + workflows when project changes (canvas resets, load/run unchanged)
  useEffect(() => {
    if (projectId) {
      getEndpoints(projectId).then((res) => setEndpoints(res.data));
      getWorkflows(projectId).then((res) => setSavedWorkflows(res.data));
      setNodes([]);
      setEdges([]);
      setMappings({});
      setResults(null);
      setReport(null);
    }
  }, [projectId]);

  const onNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );

  const onEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  // Add endpoint as a node
  const addNode = (ep) => {    
    const methodsArray = typeof ep.methods === 'string' ? ep.methods.split(', ') : ep.methods || [];
    const newNode = {
      id: `${ep.id}-${nodes.length + 1}`,
      data: { label: `${ep.url} (${methodsArray.join(", ")})` },
      position: { x: 120 + Math.random() * 420, y: 80 + Math.random() * 360 },
      style: getNodeStyle(ep.url),
      request_fields: ep.request_fields ? ep.request_fields: {},
      response_fields: ep.response_fields ? ep.response_fields : []
    };
    setNodes((nds) => nds.concat(newNode));
  };

 const onConnect = (params) => {
    // Guard: ensure source/target nodes exist and have positions
    const sourceNode = nodes.find((n) => n.id === params.source);
    const targetNode = nodes.find((n) => n.id === params.target);

    console.log("Attempting to connect", params, { sourceNode, targetNode });

    if (!sourceNode || !targetNode) {
      console.warn("Cannot connect - missing node", params, { sourceNode, targetNode });
      return;
    }
    if (!sourceNode.position || !targetNode.position) {
      console.warn("Cannot connect - node missing position", params, { sourceNode, targetNode });
      return;
    }


    const sourceFields = sourceNode ? sourceNode.response_fields || [] : [];
    const targetFields = targetNode
    ? [
        ...(targetNode.request_fields?.headers || []),
        ...(targetNode.request_fields?.query || []),
        ...(targetNode.request_fields?.body || []),
        ...(targetNode.request_fields?.security || [])
      ]
    : [];

    

    // Add the edge visually
    setEdges((eds) => addEdge({ ...params, animated: true }, eds));

    console.log("Source fields:", sourceFields);
    console.log("Target fields:", targetFields);

    // Open the mapping side panel for this connection
    setActiveMapping({
      source: params.source,
      target: params.target,
      sourceFields,
      targetFields
    });
  };



  // Save mappings from panel
  const saveMapping = (edgeKey, mappingList) => {
  setMappings((prev) => ({
    ...prev,
    [edgeKey]: mappingList   // mappingList is an array of {from, to}
  }));
};


  // Save workflow with mappings (unchanged load/run)
  const save = async () => {
    if (!workflowName || !projectId) return;
    await saveWorkflow(projectId, workflowName, nodes, edges, mappings);
    const res = await getWorkflows(projectId);
    setSavedWorkflows(res.data);
    setWorkflowName("");
  };

  // Load workflow unchanged
  const load = (wfId) => {
    const wf = savedWorkflows.find((w) => w.id === wfId);
    console.log("Loading workflow", wfId, wf);
    if (wf) {
      const parsedNodes = typeof wf.nodes === "string" && wf.nodes ? JSON.parse(wf.nodes) : wf.nodes || [];
      const parsedEdges = typeof wf.edges === "string" && wf.edges ? JSON.parse(wf.edges) : wf.edges || [];
      const parsedMappings = typeof wf.mappings === "string" && wf.mappings ? JSON.parse(wf.mappings) : wf.mappings || {};

      // Ensure every node has a position object (fallback if missing)
      const normalizedNodes = parsedNodes.map((n, i) => ({
        ...n,
        position: n.position || { x: 100 + i * 40, y: 100 + (i % 5) * 40 }
      }));

      setWorkflowId(wfId);
      setNodes(normalizedNodes);
      setEdges(parsedEdges);
      setMappings(parsedMappings);
      setResults(null);
      setReport(null);
    }
  };

  // Run workflow unchanged
  const run = async () => {
      if (!projectId || !workflowId) return;
      const wf = savedWorkflows.find(w => w.id === Number(workflowId));
      if (!wf) return;  
      console.log("Running workflow", workflowId, "in project", projectId);  
      const res = await runWorkflow(Number(workflowId), "DEV");
      setResults(res.data);
    };

  // Reports (optional helper actions)
  const generateReport = async (wfId) => {
    const res = await getWorkflowReport(wfId);
    setReport(res.data);
  };

  const exportReport = async (wfId) => {
    const res = await exportWorkflowReport(wfId, "markdown");
    setReport({ name: "Exported Markdown", markdown: res.data });
  };

  return (
    <div style={{ display: "flex", height: "600px", position: "relative" }}>
      {/* Sidebar */}
      <div style={{ width: "280px", borderRight: "1px solid #ddd", padding: 12 }}>
        <h3 style={{ marginTop: 0 }}>Select project</h3>
        <Dropdown
  label="Select Project"
  value={projectId}
  onChange={setProjectId}
  options={projects.map(p => ({ value: p.id, label: p.name }))}
  placeholder="-- Select a project --"
/>

        {projectId && (
          <>
            <h3 style={{ marginTop: 16 }}>Available endpoints</h3>
            <div style={{ maxHeight: 200, overflow: "auto", paddingRight: 6 }}>
              {endpoints.map((ep, idx) => {
                const methodsArray = typeof ep.methods === 'string' ? ep.methods.split(', ') : ep.methods || [];
                return (
                <div key={idx} style={{ marginBottom: 8 }}>
                  <button onClick={() => addNode(ep)}>
                    {ep.url} ({methodsArray.join(", ")})
                  </button>
                </div>
              );
              })}
            </div>

            <h4 style={{ marginTop: 16 }}>Save workflow</h4>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                value={workflowName}
                onChange={(e) => setWorkflowName(e.target.value)}
                placeholder="Workflow name"
                style={{ flex: 1 }}
              />
              <button onClick={save}>Save</button>
            </div>

            <h4 style={{ marginTop: 16 }}>Saved workflows</h4>
            <div style={{ maxHeight: 160, overflow: "auto", paddingRight: 6 }}>
              <ul style={{ paddingLeft: 18 }}>
                {savedWorkflows.map((w) => (
                  <li key={w.id} style={{ marginBottom: 6 }}>
                    {w.name}
                    <button onClick={() => load(w.id)} style={{ marginLeft: 8 }}>
                      Load
                    </button>
                    <button onClick={() => generateReport(w.id)} style={{ marginLeft: 8 }}>
                      Report
                    </button>
                    <button onClick={() => exportReport(w.id)} style={{ marginLeft: 8 }}>
                      Export
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <button onClick={run} style={{ marginTop: 12 }}>
              Run workflow
            </button>

            <h4 style={{ marginTop: 16 }}>Mappings overview</h4>
            <div style={{ maxHeight: 120, overflow: "auto", fontSize: 13, background: "#fafafa", padding: 8 }}>
              {Object.keys(mappings).length === 0 && <div>No mappings configured yet.</div>}
              {Object.entries(mappings).map(([edgeKey, list]) => (
                <div key={edgeKey} style={{ marginBottom: 6 }}>
                  <div style={{ fontWeight: 600 }}>{edgeKey}</div>
                  {list.length === 0 ? (
                    <div style={{ color: "#777" }}>No fields mapped</div>
                  ) : (
                    <ul style={{ paddingLeft: 18, marginTop: 4 }}>
                      {list.map((m, i) => (
                        <li key={`${edgeKey}-${i}`}>
                          {m.from} → {m.to}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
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

      {/* Mapping side panel */}
     {activeMapping && (
  <MappingPanel
    sourceId={activeMapping.source}
    targetId={activeMapping.target}
    sourceFields={
      activeMapping.sourceFields || []
    }
    targetFields={
      activeMapping.targetFields || []
    }
    onSave={saveMapping}
    onClose={() => setActiveMapping(null)}
  />
)}


      {/* Execution results */}
      {results && (
        <div style={{ position: "absolute", left: 300, bottom: 10, right: 10 }}>
          <h3 style={{ marginBottom: 8 }}>Execution results</h3>
          <pre style={{ background: "#f6f8fa", padding: 10, borderRadius: 6, maxHeight: 220, overflow: "auto" }}>
            {JSON.stringify(results, null, 2)}
          </pre>
        </div>
      )}

      {/* QA report */}
      {report && (
        <div style={{ position: "absolute", left: 300, bottom: results ? 240 : 10, right: 10 }}>
          <h3 style={{ marginBottom: 8 }}>
            QA report{report.name ? `: ${report.name}` : ""}
          </h3>
          {report.markdown ? (
            <pre style={{ background: "#f6f8fa", padding: 10, borderRadius: 6, maxHeight: 220, overflow: "auto" }}>
              {report.markdown}
            </pre>
          ) : (
            <div style={{ background: "#f6f8fa", padding: 10, borderRadius: 6 }}>
              {report.workflow_summary && (
                <p>
                  <strong>Workflow summary:</strong> {report.workflow_summary}
                </p>
              )}
              {report.execution_summary && (
                <p>
                  <strong>Execution summary:</strong> {report.execution_summary}
                </p>
              )}
              {report.execution_results && (
                <pre style={{ background: "#fff", padding: 10, borderRadius: 6, maxHeight: 180, overflow: "auto" }}>
                  {JSON.stringify(report.execution_results, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}