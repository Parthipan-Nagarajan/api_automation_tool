import React, { useState,useEffect } from "react";
import { uploadSwagger ,getProjects} from "../api";

export default function SwaggerUpload() {
  const [file, setFile] = useState(null);
  const [endpoints, setEndpoints] = useState([]);
  const [error, setError] = useState("");
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");

   useEffect(() => {
      getProjects().then(res => setProjects(res.data));
      let defaultProjectId = projects.length > 0 ? projects[0].id : "";
      setProjectId(defaultProjectId);
    }, []);

  const handleUpload = async () => {
    setError("");
    if (!file) return;
    try {
      const res = await uploadSwagger(file,Number(projectId));
      setEndpoints(res.data.endpoints);
    } catch (e) {
      setError(e?.response?.data?.detail || "Upload failed");
    }
  };

  return (
    <div style={{ border: "1px solid #ddd", padding: 10 }}>
      <h2>Swagger upload</h2>
      <select value={projectId} onChange={e => setProjectId(e.target.value)}>
          <option value="">Select project</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        &nbsp;
      <input type="file" onChange={e => setFile(e.target.files[0])} />
      <button onClick={handleUpload} style={{ marginLeft: 8 }}>Parse & Save</button>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <ul>
        {endpoints.map((ep, idx) => (
          <li key={idx}>{ep.url} → {ep.methods.join(", ")}</li>
        ))}
      </ul>
    </div>
  );
}