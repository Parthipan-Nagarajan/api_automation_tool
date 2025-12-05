// frontend/src/components/DataSetManager.js
import React, { useState, useEffect } from "react";
import { uploadDataSet, getDataSets, getDataSetDetails, deleteDataSet, getDataSetStats } from "../api";
import { getProjects } from "../api";

export default function DataSetManager() {
  const [datasets, setDatasets] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [file, setFile] = useState(null);
  const [sheetName, setSheetName] = useState("");
  const [loading, setLoading] = useState(false);
  const [expandedDatasetId, setExpandedDatasetId] = useState(null);
  const [datasetDetails, setDatasetDetails] = useState({});
  const [stats, setStats] = useState({});

  useEffect(() => {
    // Load projects on mount
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await getProjects();
      setProjects(res.data || []);
    } catch (err) {
      console.error("Failed to load projects", err);
    }
  };

  const loadDatasets = async (projectId) => {
    if (!projectId) return;
    try {
      const res = await getDataSets(projectId);
      setDatasets(res.data || []);
    } catch (err) {
      console.error("Failed to load datasets", err);
    }
  };

  useEffect(() => {
    if (selectedProject) {
      loadDatasets(selectedProject);
    }
  }, [selectedProject]);

  const handleUpload = async () => {
    if (!file || !selectedProject) {
      alert("Please select a project and a file");
      return;
    }

    setLoading(true);
    try {
      const res = await uploadDataSet(file, selectedProject, sheetName);
      alert(`Dataset uploaded: ${res.data.name} with ${res.data.row_count} rows`);
      setFile(null);
      setSheetName("");
      loadDatasets(selectedProject);
    } catch (err) {
      console.error("Upload failed", err);
      alert(`Upload failed: ${err.response?.data?.detail || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const toggleDatasetDetails = async (datasetId) => {
    if (expandedDatasetId === datasetId) {
      setExpandedDatasetId(null);
      return;
    }

    try {
      const [details, statsData] = await Promise.all([
        getDataSetDetails(datasetId),
        getDataSetStats(datasetId)
      ]);
      setDatasetDetails(prev => ({ ...prev, [datasetId]: details.data }));
      setStats(prev => ({ ...prev, [datasetId]: statsData.data }));
      setExpandedDatasetId(datasetId);
    } catch (err) {
      console.error("Failed to load dataset details", err);
    }
  };

  const handleDelete = async (datasetId) => {
    if (!window.confirm("Delete this dataset?")) return;
    try {
      await deleteDataSet(datasetId);
      loadDatasets(selectedProject);
      alert("Dataset deleted");
    } catch (err) {
      console.error("Delete failed", err);
      alert("Delete failed");
    }
  };

  return (
    <div style={{ border: "1px solid #ddd", padding: 15, marginTop: 15, borderRadius: 4 }}>
      <h2>📊 DataSet Manager</h2>

      {/* Upload Section */}
      <div style={{ marginBottom: 20, padding: 12, backgroundColor: "#f9f9f9", borderRadius: 4 }}>
        <h3>Upload Test Data</h3>
        <div style={{ marginBottom: 10 }}>
          <label>
            Select Project:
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

        <div style={{ marginBottom: 10 }}>
          <label>
            Excel File:
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={e => setFile(e.target.files?.[0])}
              style={{ marginLeft: 8 }}
            />
          </label>
        </div>

        <div style={{ marginBottom: 10 }}>
          <label>
            Sheet Name (optional):
            <input
              type="text"
              value={sheetName}
              onChange={e => setSheetName(e.target.value)}
              placeholder="Leave blank for first sheet"
              style={{ marginLeft: 8, padding: 6 }}
            />
          </label>
        </div>

        <button
          onClick={handleUpload}
          disabled={loading}
          style={{
            padding: "8px 16px",
            backgroundColor: "#4CAF50",
            color: "#fff",
            border: "none",
            cursor: loading ? "not-allowed" : "pointer",
            borderRadius: 4
          }}
        >
          {loading ? "Uploading..." : "Upload Dataset"}
        </button>
      </div>

      {/* Datasets List */}
      <div>
        <h3>Datasets for {projects.find(p => p.id == selectedProject)?.name || "Select a project"}</h3>
        {datasets.length === 0 ? (
          <p style={{ color: "#666" }}>No datasets yet. Upload one above.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0 }}>
            {datasets.map(ds => (
              <li
                key={ds.id}
                style={{
                  border: "1px solid #eee",
                  padding: 12,
                  marginBottom: 10,
                  borderRadius: 4,
                  backgroundColor: expandedDatasetId === ds.id ? "#f0f8ff" : "#fff"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <strong>{ds.name}</strong>
                    <div style={{ fontSize: "0.9em", color: "#666", marginTop: 4 }}>
                      Sheet: {ds.sheet_name} | Rows: {ds.row_count}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={() => toggleDatasetDetails(ds.id)}
                      style={{ padding: "6px 12px", cursor: "pointer" }}
                    >
                      {expandedDatasetId === ds.id ? "Hide" : "View"}
                    </button>
                    <button
                      onClick={() => handleDelete(ds.id)}
                      style={{ padding: "6px 12px", backgroundColor: "#f44336", color: "#fff", cursor: "pointer" }}
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {expandedDatasetId === ds.id && datasetDetails[ds.id] && (
                  <div style={{ marginTop: 12, padding: 12, backgroundColor: "#fafafa", borderRadius: 4 }}>
                    <h4>Statistics</h4>
                    {stats[ds.id] && (
                      <div style={{ display: "flex", gap: 20, marginBottom: 12, fontSize: "0.95em" }}>
                        <div>Total: <strong>{stats[ds.id].total_rows}</strong></div>
                        <div>Pending: <strong>{stats[ds.id].pending}</strong></div>
                        <div>Executed: <strong>{stats[ds.id].executed}</strong></div>
                        <div>Failed: <strong>{stats[ds.id].failed}</strong></div>
                        <div>Success Rate: <strong>{stats[ds.id].success_rate.toFixed(1)}%</strong></div>
                      </div>
                    )}

                    <h4>Sample Data (first 5 rows)</h4>
                    <div style={{ overflowX: "auto", fontSize: "0.85em" }}>
                      <table style={{ borderCollapse: "collapse", width: "100%" }}>
                        <thead>
                          <tr style={{ backgroundColor: "#f0f0f0" }}>
                            <th style={{ border: "1px solid #ddd", padding: 8, textAlign: "left" }}>Row</th>
                            <th style={{ border: "1px solid #ddd", padding: 8, textAlign: "left" }}>Status</th>
                            <th style={{ border: "1px solid #ddd", padding: 8, textAlign: "left" }}>Data</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(datasetDetails[ds.id].rows || []).slice(0, 5).map((row, idx) => (
                            <tr key={idx}>
                              <td style={{ border: "1px solid #ddd", padding: 8 }}>{row.row_number}</td>
                              <td style={{
                                border: "1px solid #ddd",
                                padding: 8,
                                color: row.status === "executed" ? "green" : row.status === "failed" ? "red" : "orange"
                              }}>
                                {row.status}
                              </td>
                              <td style={{ border: "1px solid #ddd", padding: 8 }}>
                                <pre style={{ fontSize: "0.8em", maxWidth: "400px", overflow: "auto" }}>
                                  {JSON.stringify(row.data, null, 2)}
                                </pre>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}