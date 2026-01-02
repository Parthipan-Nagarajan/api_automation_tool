// frontend/src/components/Sidebar.js
import React from "react";

const MENU_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "🏠" },
  { id: "clients", label: "Clients", icon: "👥" },
  { id: "projects", label: "Projects", icon: "📁" },
  { id: "environments", label: "Environments", icon: "⚙️" },
  { id: "swagger", label: "Swagger Upload", icon: "📜" },
  { id: "endpoints", label: "Endpoint Config", icon: "🔌" },
  { id: "workflow", label: "Workflow Editor", icon: "🎨" },
  { id: "datasets", label: "DataSets", icon: "📊" },
  { id: "data-driven", label: "Data-Driven Exec", icon: "🚀" },
  { id: "execution", label: "Execution", icon: "▶️" },
  { id: "logs", label: "Execution Logs", icon: "📝" },
  { id: "defects", label: "Defects", icon: "🐛" },
];

export default function Sidebar({ activeComponent, onSelect }) {
  return (
    <div className="sidebar">
      <h1>🔧 API Automation</h1>
      <ul className="sidebar-menu">
        {MENU_ITEMS.map(item => (
          <li key={item.id}>
            <button
              className={activeComponent === item.id ? "active" : ""}
              onClick={() => onSelect(item.id)}
              title={item.label}
            >
              <span className="menu-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}