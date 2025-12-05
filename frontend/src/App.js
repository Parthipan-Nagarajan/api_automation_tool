import React from "react";
import ClientManager from "./components/ClientManager";
import ProjectManager from "./components/ProjectManager";
import EnvironmentSetup from "./components/EnvironmentSetup";
import SwaggerUpload from "./components/SwaggerUpload";
import ExecutionConsole from "./components/ExecutionConsole";
import WorkflowEditor from "./components/WorkflowEditor";
import DataSetManager from "./components/DataSetManager";
import DataDrivenExecution from "./components/DataDrivenExecution";

function App() {
  return (
    <div style={{ padding: "20px", fontFamily: "system-ui, Arial" }}>
      <h1>API Automation Tool</h1>
      <p style={{ color: "#666" }}>Backend: FastAPI + SQLite | Frontend: React + React Flow</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
        <div>
          <ClientManager />
          <ProjectManager />
          <EnvironmentSetup />
        </div>
        <div>
          <SwaggerUpload />
          <ExecutionConsole />         
        </div>
      </div>
       <WorkflowEditor />
       <DataSetManager />
       <DataDrivenExecution />
    </div>
  );
}

export default App;