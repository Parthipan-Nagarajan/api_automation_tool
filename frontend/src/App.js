import React, { useState } from "react";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import ClientManager from "./components/ClientManager";
import ProjectManager from "./components/ProjectManager";
import EnvironmentSetup from "./components/EnvironmentSetup";
import SwaggerUpload from "./components/SwaggerUpload";
import EndpointManager from "./components/EndpointManager";
import WorkflowEditor from "./components/WorkflowEditor";
import DataSetManager from "./components/DataSetManager";
import DataDrivenExecution from "./components/DataDrivenExecution";
import ExecutionConsole from "./components/ExecutionConsole";
import ExecutionLogs from "./components/ExecutionLogs";
import DefectManager from "./components/DefectManager";
import "./index.css";

const COMPONENT_MAP = {
  dashboard: { name: "Dashboard", component: Dashboard },
  clients: { name: "Clients", component: ClientManager },
  projects: { name: "Projects", component: ProjectManager },
  environments: { name: "Environments", component: EnvironmentSetup },
  swagger: { name: "Swagger Upload", component: SwaggerUpload },
  endpoints: { name: "Endpoint Config", component: EndpointManager },
  workflow: { name: "Workflow Editor", component: WorkflowEditor },
  datasets: { name: "DataSets", component: DataSetManager },
  "data-driven": { name: "Data-Driven Execution", component: DataDrivenExecution },
  execution: { name: "Execution Console", component: ExecutionConsole },
  logs: { name: "Execution Logs", component: ExecutionLogs },
  defects: { name: "Defect Management", component: DefectManager },
};

function Dashboard() {
  return (
    <div className="card">
      <h2>Welcome to API Automation Tool</h2>
      <p>Select a menu item on the left to get started.</p>
      <div className="grid-3 mt-3">
        <div className="card">
          <h4>📁 Projects</h4>
          <p>Organize and manage your API projects.</p>
        </div>
        <div className="card">
          <h4>⚙️ Environments</h4>
          <p>Configure DEV, ST, RT, PROD environments.</p>
        </div>
        <div className="card">
          <h4>🎨 Workflows</h4>
          <p>Design and execute API workflows visually.</p>
        </div>
        <div className="card">
          <h4>📊 Datasets</h4>
          <p>Upload Excel files for data-driven testing.</p>
        </div>
        <div className="card">
          <h4>📝 Logs</h4>
          <p>Track and analyze execution history.</p>
        </div>
        <div className="card">
          <h4>🚀 Execution</h4>
          <p>Run workflows and monitor results in real-time.</p>
        </div>
        <div className="card">
          <h4>🐛 Defects</h4>
          <p>Track and manage defects found during execution.</p>
        </div>
      </div>
    </div>
  );
}


export default function App() {
  const [activeComponent, setActiveComponent] = React.useState("dashboard");

  const ComponentToRender = COMPONENT_MAP[activeComponent]?.component || Dashboard;
  const componentName = COMPONENT_MAP[activeComponent]?.name || "Dashboard";

  return (
    <div style={{ display: "flex" }}>
      <Sidebar activeComponent={activeComponent} onSelect={setActiveComponent} />
      <div style={{ width: "100%" }}>
        <Navbar activeComponent={componentName} />
        <div className="main-content">
          <ComponentToRender />
        </div>
      </div>
    </div>
  );
}