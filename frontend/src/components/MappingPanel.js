import React, { useState } from "react";
import Dropdown from "./Dropdown";

export default function MappingPanel({ sourceId, targetId, sourceFields, targetFields, onSave, onClose }) {
  const [mappings, setMappings] = useState([{ from: "", to: "" }]);

  const addMapping = () => {
    setMappings((prev) => [...prev, { from: "", to: "" }]);
  };

  const updateMapping = (index, field, value) => {
    setMappings((prev) => {
      const copy = [...prev];
      copy[index][field] = value;
      return copy;
    });
  };

  const removeMapping = (index) => {
    setMappings((prev) => prev.filter((_, i) => i !== index));
  };

  const save = () => {
    const cleaned = mappings.filter((m) => m.from && m.to);
    onSave(`${sourceId}->${targetId}`, cleaned);
    onClose();
  };

  const fromOptions = sourceFields;
  const toOptions = targetFields;

  return (
    <div
      style={{
        position: "absolute",
        right: 20,
        top: 20,
        background: "#fff",
        border: "1px solid #ddd",
        padding: 12,
        zIndex: 10,
        width: 360,
        boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
        borderRadius: 8
      }}
    >
      <h4 style={{ marginTop: 0 }}>Configure mappings</h4>
      {mappings.map((m, idx) => (
        <div key={idx} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
          <Dropdown
            label="From"
            value={m.from}
            onChange={(val) => updateMapping(idx, "from", val)}
            options={fromOptions.map(opt => ({ value: opt, label: opt }))}
            placeholder="Select field"
            style={{ flex: 1 }}
          />
          <span>→</span>
          <Dropdown
            label="To"
            value={m.to}
            onChange={(val) => updateMapping(idx, "to", val)}
            options={toOptions.map(opt => ({ value: opt, label: opt }))}
            placeholder="Select variable"
            style={{ flex: 1 }}
          />
          <button onClick={() => removeMapping(idx)}>✕</button>
        </div>
      ))}
      <button onClick={addMapping}>+ Add mapping</button>
      <div style={{ marginTop: 10 }}>
        <button onClick={save}>Save</button>
        <button onClick={onClose} style={{ marginLeft: 8 }}>Cancel</button>
      </div>
    </div>
  );
}