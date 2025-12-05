// frontend/src/components/DataDrivenExecution.js
import React, { useState, useEffect } from "react";
import { getProjects, getWorkflows, getDataSets, getDataSetDetails, getEnvironments, executeDataDriven } from "../api";

export default function DataDrivenExecution() {
  const [projects, setProjects] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [datasets, setDatasets] = useState([]);
  const [environments, setEnvironments] = useState([]);
  
  const [selectedProject, setSelectedProject] = useState("");
  const [selectedWorkflow, setSelectedWorkflow] = useState("");
  const [selectedDataset, setSelectedDataset] = useState("");
  const [selectedEnvironment, setSelectedEnvironment] = useState("");
  
  const [datasetDetails, setDatasetDetails] = useState(null);
  const [variableMapping, setVariableMapping] = useState({});
  const [executing, setExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState(null);

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const [projRes, envRes] = await Promise.all([
          getProjects(),
          getEnvironments()
        ]);
        setProjects(projRes.data || []);
        setEnvironments(envRes.data || []);
      } catch (err) {
        console.error("Failed to load initial data", err);
      }
    };
    loadInitial();
  }, []);

  useEffect(() => {
    if (!selectedProject) return;
    const loadWorkflowsAndDatasets = async () => {
      try {
        const [wfRes, dsRes] = await Promise.all([
          getWorkflows(selectedProject),
          getDataSets(selectedProject)
        ]);
        setWorkflows(wfRes.data || []);
        setDatasets(dsRes.data || []);
        setSelectedWorkflow("");
        setSelectedDataset("");
      } catch (err) {
        console.error("Failed to load workflows/datasets", err);
      }
    };
    loadWorkflowsAndDatasets();
  }, [selectedProject]);

  useEffect(() => {
    if (!selectedDataset) {
      setDatasetDetails(null);
      setVariableMapping({});
      return;
    }

    const loadDatasetDetails = async () => {
      try {
        const res = await getDataSetDetails(selectedDataset);
        setDatasetDetails(res.data);
        
        // Extract column headers from first row
        if (res.data.rows && res.data.rows.length > 0) {
          const headers = Object.keys(res.data.rows[0].data || {});
          const defaultMapping = {};
          headers.forEach(header => {
            defaultMapping[header] = "";
          });
          setVariableMapping(defaultMapping);
        }
      } catch (err) {
        console.error("Failed to load dataset details", err);
      }
    };
    loadDatasetDetails();
  }, [selectedDataset]);

  const handleMappingChange = (column, workflowVar) => {
    setVariableMapping(prev => ({
      ...prev,
      [column]: workflowVar
    }));
  };

  const handleExecute = async () => {
    if (!selectedWorkflow || !selectedDataset || !selectedEnvironment) {
      alert("Please select workflow, dataset, and environment");
      return;
    }

    setExecuting(true);
    try {
      // Filter out unmapped columns
      const finalMapping = {};
      Object.entries(variableMapping).forEach(([col, wfVar]) => {
        if (wfVar) finalMapping[wfVar] = col;
      });

      const res = await executeDataDriven({
        workflow_id: selectedWorkflow,
        dataset_id: selectedDataset,
        environment_id: selectedEnvironment,
        variable_mapping: finalMapping
      });

      setExecutionResult(res.data);
      alert(`Execution complete! ${res.data.total_rows} rows processed.`);
    } catch (err) {
      console.error("Execution failed", err);
      alert(`Execution failed: ${err.response?.data?.detail || err.message}`);
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div style={{ border: "1px solid #ddd", padding: 15, marginTop: 15, borderRadius: 4 }}>
      <h2>🚀 Data-Driven Execution</h2>

      {/* Selection Section */}
      <div style={{ marginBottom: 20, padding: 12, backgroundColor: "#f9f9f9", borderRadius: 4 }}>
        <h3>Configure Execution</h3>

        <div style={{ marginBottom: 12 }}>
          <label>
            Project:
            <select
              value={selectedProject}
              onChange={e => setSelectedProject(e.target.value)}
              style={{ marginLeft: 8, padding: 6 }}
            >
              <option value="">-- Select --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        </div>

        {selectedProject && (
          <>
            <div style={{ marginBottom: 12 }}>
              <label>
                Workflow:
                <select
                  value={selectedWorkflow}
                  onChange={e => setSelectedWorkflow(e.target.value)}
                  style={{ marginLeft: 8, padding: 6 }}
                >
                  <option value="">-- Select --</option>
                  {workflows.map(wf => <option key={wf.id} value={wf.id}>{wf.name}</option>)}
                </select>
              </label>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label>
                Dataset:
                <select
                  value={selectedDataset}
                  onChange={e => setSelectedDataset(e.target.value)}
                  style={{ marginLeft: 8, padding: 6 }}
                >
                  <option value="">-- Select --</option>
                  {datasets.map(ds => <option key={ds.id} value={ds.id}>{ds.name} ({ds.row_count} rows)</option>)}
                </select>
              </label>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label>
                Environment:
                <select
                  value={selectedEnvironment}
                  onChange={e => setSelectedEnvironment(e.target.value)}
                  style={{ marginLeft: 8, padding: 6 }}
                >
                  <option value="">-- Select --</option>
                  {environments.map(env => <option key={env.id} value={env.id}>{env.name} (Project {env.project_id})</option>)}
                </select>
              </label>
            </div>
          </>
        )}
      </div>

      {/* Variable Mapping Section */}
      {datasetDetails && (
        <div style={{ marginBottom: 20, padding: 12, backgroundColor: "#f0f8ff", borderRadius: 4 }}>
          <h3>Map Dataset Columns to Workflow Variables</h3>
          <p style={{ fontSize: "0.9em", color: "#666" }}>
            Match each Excel column to the corresponding workflow variable
          </p>

          <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 12 }}>
            <thead>
              <tr style={{ backgroundColor: "#e3f2fd" }}>
                <th style={{ border: "1px solid #ddd", padding: 8, textAlign: "left" }}>Excel Column</th>
                <th style={{ border: "1px solid #ddd", padding: 8, textAlign: "left" }}>Sample Value</th>
                <th style={{ border: "1px solid #ddd", padding: 8, textAlign: "left" }}>Map to Workflow Variable</th>
              </tr>
            </thead>
            <tbody>
              {Object.keys(variableMapping).map((column, idx) => {
                const sampleValue = datasetDetails.rows?.[0]?.data?.[column] || "-";
                return (
                  <tr key={idx}>
                    <td style={{ border: "1px solid #ddd", padding: 8 }}>
                      <strong>{column}</strong>
                    </td>
                    <td style={{ border: "1px solid #ddd", padding: 8, fontSize: "0.85em", color: "#666" }}>
                      {String(sampleValue).substring(0, 30)}
                    </td>
                    <td style={{ border: "1px solid #ddd", padding: 8 }}>
                      <input
                        type="text"
                        placeholder="e.g., endpoint_url, user_id"
                        value={variableMapping[column]}
                        onChange={e => handleMappingChange(column, e.target.value)}
                        style={{ width: "100%", padding: 6, boxSizing: "border-box" }}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <button
            onClick={handleExecute}
            disabled={executing}
            style={{
              padding: "10px 20px",
              backgroundColor: "#2196F3",
              color: "#fff",
              border: "none",
              cursor: executing ? "not-allowed" : "pointer",
              borderRadius: 4,
              fontSize: "1em",
              fontWeight: "bold"
            }}
          >
            {executing ? "Executing..." : `Execute for ${datasetDetails.row_count} Rows`}
          </button>
        </div>
      )}

      {/* Execution Results */}
      {executionResult && (
        <div style={{ marginTop: 20, padding: 12, backgroundColor: "#e8f5e9", borderRadius: 4 }}>
          <h3>✓ Execution Complete</h3>
          <div style={{ display: "flex", gap: 20, marginBottom: 12 }}>
            <div>Total Rows: <strong>{executionResult.total_rows}</strong></div>
            <div>Workflow ID: <strong>{executionResult.workflow_id}</strong></div>
            <div>Dataset ID: <strong>{executionResult.dataset_id}</strong></div>
          </div>

          <h4>Results Summary</h4>
          <ul style={{ paddingLeft: 20 }}>
            {executionResult.results.slice(0, 10).map((result, idx) => (
              <li key={idx} style={{ marginBottom: 6 }}>
                Row {result.row_number}: <span style={{ color: result.status === "executed" ? "green" : "red" }}>
                  {result.status}
                </span>
                {result.error && <span style={{ color: "red", marginLeft: 8 }}>({result.error})</span>}
              </li>
            ))}
          </ul>
          {executionResult.results.length > 10 && (
            <p style={{ color: "#666", marginTop: 8 }}>
              ... and {executionResult.results.length - 10} more rows
            </p>
          )}
        </div>
      )}
    </div>
  );
}