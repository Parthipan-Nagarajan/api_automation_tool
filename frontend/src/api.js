import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000",
});

export const getClients = () => API.get("/clients/");
export const createClient = (name) => API.post("/clients/", null, { params: { name } });

export const getProjects = () => API.get("/projects/");
export const createProject = (name, clientId) =>
  API.post("/projects/", null, { params: { name, client_id: clientId } });

export const getEnvironments = () => API.get("/environments/");
export const createEnvironment = (name, secret, projectId) =>
  API.post("/environments/", null, { params: { name, secret, project_id: projectId } });

export const uploadSwagger = (file,projectId) => {
  const formData = new FormData();
  formData.append("file", file);
  try{
     return API.post("/swagger/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    params: { project_id: projectId }
  });
    }
  catch (err) {
    console.error(err.response?.data);  // Log the actual validation error
  }
};

export const runExecution = (projectId, environment) =>
  API.post("/execution/run", null, { params: { project_id: projectId, environment } });

export const runWorkflow = (projectId, environment, endpoints) =>
  API.post("/execution/run_workflow", { project_id: projectId, environment, endpoints });

export const saveWorkflow = (projectId, name, nodes, edges, mappings) =>
  API.post("/workflows/", { project_id: projectId, name, nodes, edges, mappings });

export const getWorkflows = (projectId) =>
  API.get(`/workflows/${projectId}`);

export const getWorkflowReport = (workflowId) =>
  API.get(`/workflows/report/${workflowId}`);

export const exportWorkflowReport = (workflowId, format = "markdown") =>
  API.get(`/workflows/report/${workflowId}/export`, { params: { format } });

export const getEndpoints = (projectId) =>
  API.get(`/swagger/endpoints/${projectId}`);

export const getEndpointFields = (endpointId) =>
  API.get(`/swagger/fields/${endpointId}`);

export default API;