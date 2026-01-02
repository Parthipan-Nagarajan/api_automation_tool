import React, { useState, useEffect } from "react";
import { getDefects, createDefect, updateDefect, deleteDefect, addDefectComment } from "../api";

export default function DefectManager() {
  const [defects, setDefects] = useState([]);
  const [filters, setFilters] = useState({
    status: "",
    severity: "",
    priority: "",
    category: "",
    assigned_to: "",
    execution_log_id: "",
    is_blocker: "",
    test_run_id: ""
  });
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedDefect, setSelectedDefect] = useState(null);
  const [newComment, setNewComment] = useState("");
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    status: "open",
    severity: "medium",
    priority: "P2",
    category: "schema",
    linked_test_case_id: "",
    linked_step_id: "",
    assertion_type: "",
    expected_value: "",
    actual_value: "",
    request_details: "",
    response_details: "",
    latency_ms: "",
    reproducibility: "always",
    environment: "",
    created_by_agent: "validator",
    root_cause_summary: "",
    suggested_fix: "",
    correlation_id: "",
    workflow_id: "",
    test_run_id: "",
    retry_attempts: 0,
    is_blocker: false,
    is_auto_created: true,
    is_duplicate_of: "",
    linked_requirements: [],
    linked_api_spec_section: "",
    assigned_to: "",
    reported_by: "",
    steps_to_reproduce: "",
    tags: []
  });

  useEffect(() => {
    loadDefects();
  }, [filters]);

  const loadDefects = async () => {
    try {
      const cleanFilters = Object.fromEntries(
        Object.entries(filters).filter(([_, v]) => v !== "" && v !== false)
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
        latency_ms: formData.latency_ms ? parseFloat(formData.latency_ms) : null,
        retry_attempts: formData.retry_attempts || 0,
        tags: formData.tags.length > 0 ? formData.tags : [],
        linked_requirements: formData.linked_requirements.length > 0 ? formData.linked_requirements : [],
        request_details: formData.request_details ? JSON.parse(formData.request_details) : {},
        response_details: formData.response_details ? JSON.parse(formData.response_details) : {},
        environment: formData.environment ? JSON.parse(formData.environment) : null,
        agent_trace: null
      };
      await createDefect(defectData);
      setShowCreateForm(false);
      setFormData({
        title: "",
        description: "",
        status: "open",
        severity: "medium",
        priority: "P2",
        category: "schema",
        linked_test_case_id: "",
        linked_step_id: "",
        assertion_type: "",
        expected_value: "",
        actual_value: "",
        request_details: "",
        response_details: "",
        latency_ms: "",
        reproducibility: "always",
        environment: "",
        created_by_agent: "validator",
        root_cause_summary: "",
        suggested_fix: "",
        correlation_id: "",
        workflow_id: "",
        test_run_id: "",
        retry_attempts: 0,
        is_blocker: false,
        is_auto_created: true,
        is_duplicate_of: "",
        linked_requirements: [],
        linked_api_spec_section: "",
        assigned_to: "",
        reported_by: "",
        steps_to_reproduce: "",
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

  const parseJsonField = (value, defaultValue = null) => {
    if (value === null || value === undefined) return defaultValue;
    if (typeof value === 'object') return value;
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch (e) {
        return defaultValue;
      }
    }
    return defaultValue;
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
            <option value="triaged">Triaged</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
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
            <option value="P0">P0</option>
            <option value="P1">P1</option>
            <option value="P2">P2</option>
            <option value="P3">P3</option>
          </select>
          <select
            value={filters.category}
            onChange={(e) => setFilters({...filters, category: e.target.value})}
          >
            <option value="">All Categories</option>
            <option value="status_code">Status Code</option>
            <option value="schema">Schema</option>
            <option value="business_rule">Business Rule</option>
            <option value="performance">Performance</option>
            <option value="other">Other</option>
          </select>
          <input
            type="text"
            placeholder="Assigned To"
            value={filters.assigned_to}
            onChange={(e) => setFilters({...filters, assigned_to: e.target.value})}
          />
          <input
            type="text"
            placeholder="Test Run ID"
            value={filters.test_run_id}
            onChange={(e) => setFilters({...filters, test_run_id: e.target.value})}
          />
          <label style={{ display: "flex", alignItems: "center", gap: "5px" }}>
            <input
              type="checkbox"
              checked={filters.is_blocker === "true"}
              onChange={(e) => setFilters({...filters, is_blocker: e.target.checked ? "true" : ""})}
            />
            Blockers Only
          </label>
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
        <div className="card" style={{ marginBottom: "20px", maxHeight: "600px", overflowY: "auto" }}>
          <h3>Create New Defect</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
            <input
              type="text"
              placeholder="Title *"
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              required
            />
            <input
              type="text"
              placeholder="Category *"
              value={formData.category}
              onChange={(e) => setFormData({...formData, category: e.target.value})}
              required
            />
            <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})}>
              <option value="open">Open</option>
              <option value="triaged">Triaged</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            <select value={formData.severity} onChange={(e) => setFormData({...formData, severity: e.target.value})}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
            <select value={formData.priority} onChange={(e) => setFormData({...formData, priority: e.target.value})}>
              <option value="P0">P0 - Urgent</option>
              <option value="P1">P1 - High</option>
              <option value="P2">P2 - Medium</option>
              <option value="P3">P3 - Low</option>
            </select>
            <input type="text" placeholder="Linked Test Case ID *" value={formData.linked_test_case_id} onChange={(e) => setFormData({...formData, linked_test_case_id: e.target.value})} />
            <input type="text" placeholder="Linked Step ID" value={formData.linked_step_id} onChange={(e) => setFormData({...formData, linked_step_id: e.target.value})} />
            <input type="text" placeholder="Assertion Type" value={formData.assertion_type} onChange={(e) => setFormData({...formData, assertion_type: e.target.value})} />
            <select value={formData.reproducibility} onChange={(e) => setFormData({...formData, reproducibility: e.target.value})}>
              <option value="always">Always Reproducible</option>
              <option value="intermittent">Intermittent</option>
              <option value="unable_to_reproduce">Unable to Reproduce</option>
            </select>
            <input type="text" placeholder="Root Cause Summary" value={formData.root_cause_summary} onChange={(e) => setFormData({...formData, root_cause_summary: e.target.value})} />
            <input type="text" placeholder="Suggested Fix" value={formData.suggested_fix} onChange={(e) => setFormData({...formData, suggested_fix: e.target.value})} />
            <input type="text" placeholder="Correlation ID" value={formData.correlation_id} onChange={(e) => setFormData({...formData, correlation_id: e.target.value})} />
            <input type="text" placeholder="Workflow ID" value={formData.workflow_id} onChange={(e) => setFormData({...formData, workflow_id: e.target.value})} />
            <input type="text" placeholder="Test Run ID" value={formData.test_run_id} onChange={(e) => setFormData({...formData, test_run_id: e.target.value})} />
            <input type="text" placeholder="Assigned To" value={formData.assigned_to} onChange={(e) => setFormData({...formData, assigned_to: e.target.value})} />
            <input type="text" placeholder="Reported By" value={formData.reported_by} onChange={(e) => setFormData({...formData, reported_by: e.target.value})} />
            <input type="number" placeholder="Latency (ms)" value={formData.latency_ms} onChange={(e) => setFormData({...formData, latency_ms: e.target.value})} />
            <input type="number" placeholder="Retry Attempts" value={formData.retry_attempts} onChange={(e) => setFormData({...formData, retry_attempts: e.target.value})} />
            <input type="text" placeholder="API Spec Section" value={formData.linked_api_spec_section} onChange={(e) => setFormData({...formData, linked_api_spec_section: e.target.value})} />
            <input type="text" placeholder="Duplicate Of (Defect ID)" value={formData.is_duplicate_of} onChange={(e) => setFormData({...formData, is_duplicate_of: e.target.value})} />
          </div>
          <textarea
            placeholder="Description *"
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
            rows="2"
            style={{ width: "100%", marginTop: "10px" }}
            required
          />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "10px" }}>
            <textarea
              placeholder="Expected Value (JSON)"
              value={formData.expected_value}
              onChange={(e) => setFormData({...formData, expected_value: e.target.value})}
              rows="2"
            />
            <textarea
              placeholder="Actual Value (JSON)"
              value={formData.actual_value}
              onChange={(e) => setFormData({...formData, actual_value: e.target.value})}
              rows="2"
            />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "10px" }}>
            <textarea
              placeholder="Request Details (JSON)"
              value={formData.request_details}
              onChange={(e) => setFormData({...formData, request_details: e.target.value})}
              rows="2"
            />
            <textarea
              placeholder="Response Details (JSON)"
              value={formData.response_details}
              onChange={(e) => setFormData({...formData, response_details: e.target.value})}
              rows="2"
            />
          </div>
          <textarea
            placeholder="Steps to Reproduce"
            value={formData.steps_to_reproduce}
            onChange={(e) => setFormData({...formData, steps_to_reproduce: e.target.value})}
            rows="2"
            style={{ width: "100%", marginTop: "10px" }}
          />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "10px" }}>
            <textarea
              placeholder="Expected Value (JSON)"
              value={formData.expected_value}
              onChange={(e) => setFormData({...formData, expected_value: e.target.value})}
              rows="2"
            />
            <textarea
              placeholder="Actual Value (JSON)"
              value={formData.actual_value}
              onChange={(e) => setFormData({...formData, actual_value: e.target.value})}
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
                    {(() => {
                      const tags = parseJsonField(defect.tags, []);
                      return tags && Array.isArray(tags) && tags.length > 0 && (
                        <div style={{ marginTop: "5px" }}>
                          {tags.map((tag, idx) => (
                            <span key={idx} style={{ background: "#f0f0f0", padding: "2px 6px", marginRight: "5px", borderRadius: "3px", fontSize: "0.8em" }}>
                              {tag}
                            </span>
                          ))}
                        </div>
                      );
                    })()}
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
                        <p><strong>Expected:</strong> {typeof defect.expected_value === 'object' ? JSON.stringify(defect.expected_value) : (defect.expected_value || "Not specified")}</p>
                        <p><strong>Actual:</strong> {typeof defect.actual_value === 'object' ? JSON.stringify(defect.actual_value) : (defect.actual_value || "Not specified")}</p>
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
                          <option value="triaged">Triaged</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                          <option value="closed">Closed</option>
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

                    {/* Extended Details */}
                    <div style={{ marginBottom: "15px", padding: "10px", background: "#f9f9f9", borderRadius: "4px" }}>
                      <strong>Extended Details:</strong>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "10px", fontSize: "0.9em" }}>
                        {defect.category && <div><strong>Category:</strong> {defect.category}</div>}
                        {defect.priority && <div><strong>Priority:</strong> {defect.priority}</div>}
                        {defect.reproducibility && <div><strong>Reproducibility:</strong> {defect.reproducibility}</div>}
                        {defect.latency_ms && <div><strong>Latency:</strong> {defect.latency_ms}ms</div>}
                        {defect.is_blocker && <div><strong>Blocker:</strong> {String(defect.is_blocker)}</div>}
                        {defect.correlation_id && <div><strong>Correlation ID:</strong> {defect.correlation_id}</div>}
                        {defect.test_run_id && <div><strong>Test Run:</strong> {defect.test_run_id}</div>}
                        {defect.linked_api_spec_section && <div><strong>API Spec:</strong> {defect.linked_api_spec_section}</div>}
                        {defect.root_cause_summary && <div><strong>Root Cause:</strong> {defect.root_cause_summary}</div>}
                        {defect.suggested_fix && <div><strong>Suggested Fix:</strong> {defect.suggested_fix}</div>}
                      </div>
                    </div>

                    {/* Comments Section */}
                    <div>
                      <strong>Comments:</strong>
                      {(() => {
                        const comments = parseJsonField(defect.comments, []);
                        return comments && Array.isArray(comments) && comments.length > 0 && (
                          <div style={{ marginTop: "10px", marginBottom: "10px" }}>
                            {comments.map((comment, idx) => (
                              <div key={idx} style={{ background: "#f9f9f9", padding: "8px", marginBottom: "5px", borderRadius: "4px" }}>
                                <div style={{ fontSize: "0.9em", color: "#666" }}>
                                  <strong>{comment.author || "User"}</strong> - {new Date(comment.timestamp).toLocaleString()}
                                </div>
                                <div>{comment.text}</div>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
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