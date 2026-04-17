import { useState, useEffect } from "react"

const API = "/api"

const PRIORITY_COLOR = {
  high:   { bg: "#3b0a0a", text: "#f87171", dot: "#ef4444" },
  medium: { bg: "#1a1a0a", text: "#fbbf24", dot: "#f59e0b" },
  low:    { bg: "#0a1a0a", text: "#4ade80", dot: "#22c55e" },
}

const STATUS_COLS = ["todo", "in_progress", "done"]
const STATUS_LABEL = { todo: "To Do", in_progress: "In Progress", done: "Done" }
const STATUS_COLOR = { todo: "#6366f1", in_progress: "#f59e0b", done: "#22c55e" }

export default function App() {
  const [tasks, setTasks]   = useState([])
  const [stats, setStats]   = useState({})
  const [form, setForm]     = useState({ title: "", description: "", priority: "medium", status: "todo" })
  const [showForm, setShowForm] = useState(false)
  const [filter, setFilter] = useState("all")
  const [loading, setLoading] = useState(true)

  const fetchAll = async () => {
    const [tr, sr] = await Promise.all([
      fetch(`${API}/tasks`).then(r => r.json()),
      fetch(`${API}/stats`).then(r => r.json()),
    ])
    setTasks(tr)
    setStats(sr)
    setLoading(false)
  }

  useEffect(() => { fetchAll() }, [])

  const createTask = async () => {
    if (!form.title.trim()) return
    await fetch(`${API}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
    setForm({ title: "", description: "", priority: "medium", status: "todo" })
    setShowForm(false)
    fetchAll()
  }

  const updateStatus = async (id, status) => {
    await fetch(`${API}/tasks/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    })
    fetchAll()
  }

  const deleteTask = async (id) => {
    await fetch(`${API}/tasks/${id}`, { method: "DELETE" })
    fetchAll()
  }

  const filtered = filter === "all" ? tasks : tasks.filter(t => t.priority === filter)
  const byStatus = col => filtered.filter(t => t.status === col)

  return (
    <div style={{ minHeight: "100vh", background: "#0f0f13" }}>

      {/* Header */}
      <header style={{ background: "#16161e", borderBottom: "1px solid #2a2a3a", padding: "16px 32px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 32, height: 32, background: "linear-gradient(135deg,#6366f1,#8b5cf6)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>⚡</div>
          <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.5px" }}>TaskFlow</span>
        </div>
        <button onClick={() => setShowForm(true)} style={{ background: "#6366f1", color: "#fff", padding: "8px 18px", borderRadius: 8, fontWeight: 600, fontSize: 14 }}>
          + New Task
        </button>
      </header>

      {/* Stats bar */}
      <div style={{ display: "flex", gap: 16, padding: "20px 32px", background: "#13131a" }}>
        {[
          { label: "Total",       value: stats.total       ?? 0, color: "#6366f1" },
          { label: "To Do",       value: stats.todo        ?? 0, color: "#94a3b8" },
          { label: "In Progress", value: stats.in_progress ?? 0, color: "#f59e0b" },
          { label: "Done",        value: stats.done        ?? 0, color: "#22c55e" },
        ].map(s => (
          <div key={s.label} style={{ background: "#1c1c28", borderRadius: 10, padding: "14px 24px", flex: 1, borderLeft: `3px solid ${s.color}` }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div style={{ padding: "12px 32px", display: "flex", gap: 8 }}>
        {["all", "high", "medium", "low"].map(p => (
          <button key={p} onClick={() => setFilter(p)} style={{
            padding: "6px 14px", borderRadius: 20, fontSize: 13, fontWeight: 600,
            background: filter === p ? "#6366f1" : "#1c1c28",
            color: filter === p ? "#fff" : "#888",
            border: "1px solid " + (filter === p ? "#6366f1" : "#2a2a3a"),
          }}>
            {p === "all" ? "All" : p.charAt(0).toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>

      {/* Kanban board */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20, padding: "8px 32px 32px" }}>
        {STATUS_COLS.map(col => (
          <div key={col} style={{ background: "#16161e", borderRadius: 12, padding: 16, border: "1px solid #2a2a3a" }}>

            {/* Column header */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: STATUS_COLOR[col] }} />
              <span style={{ fontWeight: 700, fontSize: 14 }}>{STATUS_LABEL[col]}</span>
              <span style={{ marginLeft: "auto", background: "#2a2a3a", borderRadius: 12, padding: "2px 8px", fontSize: 12, color: "#888" }}>
                {byStatus(col).length}
              </span>
            </div>

            {/* Cards */}
            {loading ? (
              <div style={{ color: "#444", textAlign: "center", padding: 24 }}>Loading…</div>
            ) : byStatus(col).length === 0 ? (
              <div style={{ color: "#333", textAlign: "center", padding: 24, fontSize: 13 }}>No tasks</div>
            ) : (
              byStatus(col).map(task => {
                const pc = PRIORITY_COLOR[task.priority]
                return (
                  <div key={task.id} style={{ background: "#1c1c28", borderRadius: 10, padding: 14, marginBottom: 10, border: "1px solid #2a2a3a" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                      <span style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.4 }}>{task.title}</span>
                      <button onClick={() => deleteTask(task.id)} style={{ background: "none", color: "#444", fontSize: 16, flexShrink: 0 }}>×</button>
                    </div>
                    {task.description && (
                      <p style={{ fontSize: 12, color: "#666", marginTop: 6, lineHeight: 1.5 }}>{task.description}</p>
                    )}
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
                      <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 8px", borderRadius: 6, background: pc.bg, color: pc.text, display: "flex", alignItems: "center", gap: 4 }}>
                        <span style={{ width: 6, height: 6, borderRadius: "50%", background: pc.dot, display: "inline-block" }} />
                        {task.priority}
                      </span>
                      <select value={task.status} onChange={e => updateStatus(task.id, e.target.value)}
                        style={{ background: "#2a2a3a", color: "#ccc", border: "1px solid #3a3a4a", borderRadius: 6, padding: "4px 8px", fontSize: 12 }}>
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="done">Done</option>
                      </select>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        ))}
      </div>

      {/* New Task Modal */}
      {showForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "#1c1c28", borderRadius: 16, padding: 32, width: 480, border: "1px solid #2a2a3a" }}>
            <h2 style={{ marginBottom: 24, fontSize: 18 }}>New Task</h2>

            <label style={{ fontSize: 12, color: "#888", display: "block", marginBottom: 6 }}>Title *</label>
            <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
              placeholder="What needs to be done?"
              style={{ width: "100%", background: "#13131a", border: "1px solid #2a2a3a", borderRadius: 8, padding: "10px 14px", color: "#e8e8f0", fontSize: 14, marginBottom: 16 }} />

            <label style={{ fontSize: 12, color: "#888", display: "block", marginBottom: 6 }}>Description</label>
            <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
              placeholder="Optional details…" rows={3}
              style={{ width: "100%", background: "#13131a", border: "1px solid #2a2a3a", borderRadius: 8, padding: "10px 14px", color: "#e8e8f0", fontSize: 14, resize: "vertical", marginBottom: 16 }} />

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
              <div>
                <label style={{ fontSize: 12, color: "#888", display: "block", marginBottom: 6 }}>Priority</label>
                <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}
                  style={{ width: "100%", background: "#13131a", border: "1px solid #2a2a3a", borderRadius: 8, padding: "10px 14px", color: "#e8e8f0", fontSize: 14 }}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#888", display: "block", marginBottom: 6 }}>Status</label>
                <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}
                  style={{ width: "100%", background: "#13131a", border: "1px solid #2a2a3a", borderRadius: 8, padding: "10px 14px", color: "#e8e8f0", fontSize: 14 }}>
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
              <button onClick={() => setShowForm(false)} style={{ background: "#2a2a3a", color: "#888", padding: "10px 20px", borderRadius: 8, fontSize: 14 }}>Cancel</button>
              <button onClick={createTask} style={{ background: "#6366f1", color: "#fff", padding: "10px 20px", borderRadius: 8, fontWeight: 600, fontSize: 14 }}>Create Task</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}