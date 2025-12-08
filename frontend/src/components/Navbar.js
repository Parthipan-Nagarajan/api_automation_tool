// frontend/src/components/Navbar.js
import React from "react";

export default function Navbar({ activeComponent, projectName }) {
  return (
    <div className="navbar">
      <h2>📊 {activeComponent}</h2>
      <div className="navbar-right">
        {projectName && <span>Project: <strong>{projectName}</strong></span>}
        <div className="navbar-badge">3</div>
      </div>
    </div>
  );
}