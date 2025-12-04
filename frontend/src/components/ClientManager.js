import React, { useState, useEffect } from "react";
import { getClients, createClient } from "../api";

export default function ClientManager() {
  const [clients, setClients] = useState([]);
  const [name, setName] = useState("");

  useEffect(() => {
    getClients().then(res => setClients(res.data));
  }, []);

  const addClient = async () => {
    if (!name.trim()) return;
    const res = await createClient(name.trim());
    setClients(prev => [...prev, res.data]);
    setName("");
  };

  return (
    <div style={{ border: "1px solid #ddd", padding: 10 }}>
      <h2>Clients</h2>
      <div>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Client name" />
        <button onClick={addClient} style={{ marginLeft: 8 }}>Add</button>
      </div>
      <ul>
        {clients.map(c => <li key={c.id}>{c.name} (id: {c.id})</li>)}
      </ul>
    </div>
  );
}