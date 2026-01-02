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
export const createEnvironment = (name, secret, projectId, headers = []) => {
  return API.post("/environments", {
    name,
    secret,
    project_id: projectId,
    headers
  });
};

export const updateEnvironment = (envId, data) => {
  console.log("Updating environment:", envId, data);
  return API.put(`/environments/${envId}`, {
    ...data,
    headers: data.headers || []
  });
};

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

export const runWorkflow = (workflowId, environment) =>
  API.post("/workflows/run_workflow", { workflow_id: workflowId, environment });

export const saveWorkflow = (projectId, name, nodes, edges, mappings) =>
  API.post("/workflows/", { project_id: projectId, name, nodes, edges, mappings });

export const getWorkflows = (projectId) =>
  API.get(`/workflows/${projectId}`);

export const getWorkflowReport = (workflowId) =>
  API.get(`/workflows/report/${workflowId}`);

export const exportWorkflowReport = (workflowId, format = "markdown") =>
  API.get(`/workflows/report/${workflowId}/export`, { params: { format } });

// Endpoint Management
export const getEndpoints = (projectId) =>
  API.get(`/endpoints/project/${projectId}`);

export const getEndpoint = (endpointId) =>
  API.get(`/endpoints/${endpointId}`);

export const createEndpoint = (endpointData) =>
  API.post("/endpoints/", endpointData);

export const updateEndpoint = (endpointId, endpointData) =>
  API.put(`/endpoints/${endpointId}`, endpointData);

export const deleteEndpoint = (endpointId) =>
  API.delete(`/endpoints/${endpointId}`);

// Legacy swagger endpoints (deprecated but kept for compatibility)
export const getEndpointFields = (endpointId) =>
  API.get(`/swagger/fields/${endpointId}`);

export const uploadDataSet = (file, projectId, sheetName = null) => {
  const formData = new FormData();
  formData.append("file", file);
  const params = new URLSearchParams();
  params.append("project_id", projectId);
  if (sheetName) params.append("sheet_name", sheetName);
  
  return API.post(`/datasets/upload?${params}`, formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });
};

export const getDataSets = (projectId) => {
  return API.get(`/datasets?project_id=${projectId}`);
};

export const getDataSetDetails = (datasetId) => {
  return API.get(`/datasets/${datasetId}`);
};

export const getDataSetStats = (datasetId) => {
  return API.get(`/datasets/${datasetId}/stats`);
};

export const deleteDataSet = (datasetId) => {
  return API.delete(`/datasets/${datasetId}`);
};

export const executeDataDriven = (config) => {
  return API.post("/execute-data-driven", config);
};

export const getLogs = (workflowId = null, environmentId = null, status = null, limit = 100, offset = 0) => {
  const params = new URLSearchParams();
  if (workflowId) params.append("workflow_id", workflowId);
  if (environmentId) params.append("environment_id", environmentId);
  if (status) params.append("status", status);
  params.append("limit", limit);
  params.append("offset", offset);
  
  return API.get(`/api/logs?${params}`);
};

export const getLogDetail = (logId) => {
  return API.get(`/api/logs/${logId}`);
};

export const getWorkflowStats = (workflowId) => {
  return API.get(`/api/logs/workflow/${workflowId}/stats`);
};

export const deleteLog = (logId) => {
  return API.delete(`/api/logs/${logId}`);
};

export const deleteWorkflowLogs = (workflowId) => {
  return API.delete(`/api/logs/workflow/${workflowId}`);
};

export const getDefects = (filters = {}) => {
  const params = new URLSearchParams();
  Object.keys(filters).forEach(key => {
    if (filters[key] !== null && filters[key] !== undefined) {
      params.append(key, filters[key]);
    }
  });
  return API.get(`/defects/?${params}`);
};

export const createDefect = (defectData) => {
  return API.post("/defects/", defectData);
};

export const getDefect = (defectId) => {
  return API.get(`/defects/${defectId}`);
};

export const updateDefect = (defectId, defectData) => {
  return API.put(`/defects/${defectId}`, defectData);
};

export const deleteDefect = (defectId) => {
  return API.delete(`/defects/${defectId}`);
};

export const addDefectComment = (defectId, comment, author = "user") => {
  return API.post(`/defects/${defectId}/comments`, null, { 
    params: { comment, author } 
  });
};

export default API;