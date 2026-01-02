import React, { useState, useEffect } from "react";
import { getDefects, createDefect, updateDefect, deleteDefect, addDefectComment } from "../api";

export default function DefectManager() {
  const [defects, setDefects] = useState([]);
  const [filters, setFilters] = useState({
    status: "",
    severity: "",
    priority: "",
    assigned_to: "",
    execution_log_id: ""
  });
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedDefect, setSelectedDefect] = useState(null);
  const [newComment, setNewComment] = useState("");
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    status: "open",
    severity: "medium",
    priority: "medium",
    execution_log_id: "",
    assigned_to: "",
    reported_by: "",
    steps_to_reproduce: "",
    expected_result: "",
    actual_result: "",
    environment: "",
    tags: []
  });

  useEffect(() => {
    loadDefects();
  }, [filters]);

  const loadDefects = async () => {
    try {
      const cleanFilters = Object.fromEntries(
        Object.entries(filters).filter(([_, v]) => v !== "")
      );
      const res = await getDefects(cleanFilters);
      setDefects(res.data);
    } catch (error) {
      console.error("Error loading defects:", error);
    }
  };

  const handleCreateDefect = async () => {
    try {
      const defectData = {
        ...formData,
        execution_log_id: formData.execution_log_id ? parseInt(formData.execution_log_id) : null,
        tags: formData.tags.length > 0 ? formData.tags : null
      };
      await createDefect(defectData);
      setShowCreateForm(false);
      setFormData({
        title: "",
        description: "",
        status: "open",
        severity: "medium",
        priority: "medium",
        execution_log_id: "",
        assigned_to: "",
        reported_by: "",
        steps_to_reproduce: "",
        expected_result: "",
        actual_result: "",
        environment: "",
        tags: []
      });
      loadDefects();
    } catch (error) {
      console.error("Error creating defect:", error);
    }
  };

  const handleUpdateDefect = async (defectId, updates) => {
    try {
      await updateDefect(defectId, updates);
      loadDefects();
      if (selectedDefect && selectedDefect.id === defectId) {
        setSelectedDefect(null);
      }
    } catch (error) {
      console.error("Error updating defect:", error);
    }
  };

  const handleDeleteDefect = async (defectId) => {
    if (window.confirm("Are you sure you want to delete this defect?")) {
      try {
        await deleteDefect(defectId);
        loadDefects();
        if (selectedDefect && selectedDefect.id === defectId) {
          setSelectedDefect(null);
        }
      } catch (error) {
        console.error("Error deleting defect:", error);
      }
    }
  };

  const handleAddComment = async (defectId) => {
    if (!newComment.trim()) return;
    try {
      await addDefectComment(defectId, newComment);
      setNewComment("");
      loadDefects();
    } catch (error) {
      console.error("Error adding comment:", error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "open": return "#dc3545";
      case "in_progress": return "#ffc107";
      case "closed": return "#28a745";
      case "rejected": return "#6c757d";
      default: return "#6c757d";
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case "low": return "#28a745";
      case "medium": return "#ffc107";
      case "high": return "#fd7e14";
      case "critical": return "#dc3545";
      default: return "#6c757d";
    }
  };

  return (
    <div className="card">
      <h2>Defect Management</h2>

      {/* Filters */}
      <div className="card" style={{ marginBottom: "20px" }}>
        <h3>Filters</h3>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <select
            value={filters.status}
            onChange={(e) => setFilters({...filters, status: e.target.value})}
          >
            <option value="">All Status</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="closed">Closed</option>
            <option value="rejected">Rejected</option>
          </select>
          <select
            value={filters.severity}
            onChange={(e) => setFilters({...filters, severity: e.target.value})}
          >
            <option value="">All Severity</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <select
            value={filters.priority}
            onChange={(e) => setFilters({...filters, priority: e.target.value})}
          >
            <option value="">All Priority</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
          <input
            type="text"
            placeholder="Assigned To"
            value={filters.assigned_to}
            onChange={(e) => setFilters({...filters, assigned_to: e.target.value})}
          />
          <input
            type="number"
            placeholder="Execution Log ID"
            value={filters.execution_log_id}
            onChange={(e) => setFilters({...filters, execution_log_id: e.target.value})}
          />
        </div>
      </div>

      {/* Create Defect Button */}
      <div style={{ marginBottom: "20px" }}>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="btn-primary"
        >
          {showCreateForm ? "Cancel" : "Create New Defect"}
        </button>
      </div>

      {/* Create Defect Form */}
      {showCreateForm && (
        <div className="card" style={{ marginBottom: "20px" }}>
          <h3>Create New Defect</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <input
              type="text"
              placeholder="Title *"
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              required
            />
            <select
              value={formData.status}
              onChange={(e) => setFormData({...formData, status: e.target.value})}
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="closed">Closed</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              value={formData.severity}
              onChange={(e) => setFormData({...formData, severity: e.target.value})}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
            <select
              value={formData.priority}
              onChange={(e) => setFormData({...formData, priority: e.target.value})}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            <input
              type="number"
              placeholder="Execution Log ID"
              value={formData.execution_log_id}
              onChange={(e) => setFormData({...formData, execution_log_id: e.target.value})}
            />
            <input
              type="text"
              placeholder="Assigned To"
              value={formData.assigned_to}
              onChange={(e) => setFormData({...formData, assigned_to: e.target.value})}
            />
            <input
              type="text"
              placeholder="Reported By"
              value={formData.reported_by}
              onChange={(e) => setFormData({...formData, reported_by: e.target.value})}
            />
            <input
              type="text"
              placeholder="Environment"
              value={formData.environment}
              onChange={(e) => setFormData({...formData, environment: e.target.value})}
            />
          </div>
          <textarea
            placeholder="Description"
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
            rows="3"
            style={{ width: "100%", marginTop: "10px" }}
          />
          <textarea
            placeholder="Steps to Reproduce"
            value={formData.steps_to_reproduce}
            onChange={(e) => setFormData({...formData, steps_to_reproduce: e.target.value})}
            rows="3"
            style={{ width: "100%", marginTop: "10px" }}
          />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "10px" }}>
            <textarea
              placeholder="Expected Result"
              value={formData.expected_result}
              onChange={(e) => setFormData({...formData, expected_result: e.target.value})}
              rows="2"
            />
            <textarea
              placeholder="Actual Result"
              value={formData.actual_result}
              onChange={(e) => setFormData({...formData, actual_result: e.target.value})}
              rows="2"
            />
          </div>
          <div style={{ marginTop: "10px" }}>
            <input
              type="text"
              placeholder="Tags (comma separated)"
              value={formData.tags.join(", ")}
              onChange={(e) => setFormData({...formData, tags: e.target.value.split(",").map(t => t.trim()).filter(t => t)})}
            />
          </div>
          <div style={{ marginTop: "10px" }}>
            <button onClick={handleCreateDefect} className="btn-primary">Create Defect</button>
          </div>
        </div>
      )}

      {/* Defects List */}
      <div className="card">
        <h3>Defects ({defects.length})</h3>
        {defects.length === 0 ? (
          <p>No defects found.</p>
        ) : (
          <div style={{ display: "grid", gap: "10px" }}>
            {defects.map(defect => (
              <div key={defect.id} className="card" style={{ borderLeft: `4px solid ${getStatusColor(defect.status)}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: "0 0 5px 0" }}>{defect.title}</h4>
                    <div style={{ display: "flex", gap: "10px", marginBottom: "5px" }}>
                      <span style={{ color: getStatusColor(defect.status), fontWeight: "bold" }}>
                        {defect.status.replace("_", " ").toUpperCase()}
                      </span>
                      <span style={{ color: getSeverityColor(defect.severity), fontWeight: "bold" }}>
                        {defect.severity.toUpperCase()}
                      </span>
                      <span style={{ fontWeight: "bold" }}>
                        Priority: {defect.priority}
                      </span>
                      {defect.execution_log_id && (
                        <span>Exec Log: {defect.execution_log_id}</span>
                      )}
                    </div>
                    {defect.description && (
                      <p style={{ margin: "5px 0", color: "#666" }}>{defect.description}</p>
                    )}
                    <div style={{ fontSize: "0.9em", color: "#666" }}>
                      {defect.assigned_to && <span>Assigned: {defect.assigned_to} | </span>}
                      {defect.reported_by && <span>Reported: {defect.reported_by} | </span>}
                      Created: {new Date(defect.created_at).toLocaleDateString()}
                    </div>
                    {defect.tags && defect.tags.length > 0 && (
                      <div style={{ marginTop: "5px" }}>
                        {defect.tags.map((tag, idx) => (
                          <span key={idx} style={{ background: "#f0f0f0", padding: "2px 6px", marginRight: "5px", borderRadius: "3px", fontSize: "0.8em" }}>
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: "5px" }}>
                    <button
                      onClick={() => setSelectedDefect(selectedDefect?.id === defect.id ? null : defect)}
                      className="btn-secondary"
                    >
                      {selectedDefect?.id === defect.id ? "Hide" : "Details"}
                    </button>
                    <button
                      onClick={() => handleDeleteDefect(defect.id)}
                      className="btn-danger"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {selectedDefect?.id === defect.id && (
                  <div style={{ marginTop: "15px", paddingTop: "15px", borderTop: "1px solid #ddd" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "15px" }}>
                      <div>
                        <strong>Steps to Reproduce:</strong>
                        <p>{defect.steps_to_reproduce || "Not specified"}</p>
                      </div>
                      <div>
                        <strong>Expected vs Actual:</strong>
                        <p><strong>Expected:</strong> {defect.expected_result || "Not specified"}</p>
                        <p><strong>Actual:</strong> {defect.actual_result || "Not specified"}</p>
                      </div>
                    </div>

                    {/* Quick Update Actions */}
                    <div style={{ marginBottom: "15px" }}>
                      <strong>Quick Update:</strong>
                      <div style={{ display: "flex", gap: "10px", marginTop: "5px" }}>
                        <select
                          value={defect.status}
                          onChange={(e) => handleUpdateDefect(defect.id, { status: e.target.value })}
                        >
                          <option value="open">Open</option>
                          <option value="in_progress">In Progress</option>
                          <option value="closed">Closed</option>
                          <option value="rejected">Rejected</option>
                        </select>
                        <select
                          value={defect.severity}
                          onChange={(e) => handleUpdateDefect(defect.id, { severity: e.target.value })}
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                          <option value="critical">Critical</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Assign to"
                          value={defect.assigned_to || ""}
                          onChange={(e) => handleUpdateDefect(defect.id, { assigned_to: e.target.value })}
                        />
                      </div>
                    </div>

                    {/* Comments Section */}
                    <div>
                      <strong>Comments:</strong>
                      {defect.comments && defect.comments.length > 0 && (
                        <div style={{ marginTop: "10px", marginBottom: "10px" }}>
                          {defect.comments.map((comment, idx) => (
                            <div key={idx} style={{ background: "#f9f9f9", padding: "8px", marginBottom: "5px", borderRadius: "4px" }}>
                              <div style={{ fontSize: "0.9em", color: "#666" }}>
                                <strong>{comment.author || "User"}</strong> - {new Date(comment.timestamp).toLocaleString()}
                              </div>
                              <div>{comment.text}</div>
                            </div>
                          ))}
                        </div>
                      )}
                      <div style={{ marginTop: "10px" }}>
                        <textarea
                          placeholder="Add a comment..."
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          rows="2"
                          style={{ width: "100%" }}
                        />
                        <button
                          onClick={() => handleAddComment(defect.id)}
                          className="btn-primary"
                          style={{ marginTop: "5px" }}
                        >
                          Add Comment
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}