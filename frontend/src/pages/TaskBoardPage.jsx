import { useEffect, useMemo, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

const statuses = ["Todo", "In Progress", "Done"];

const priorityTone = {
  Low: "bg-emerald-100 text-emerald-700",
  Medium: "bg-amber-100 text-amber-700",
  High: "bg-red-100 text-red-700",
};

const TaskBoardPage = () => {
  const { isAdmin, user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState({ status: "", assignedTo: "", project: "" });
  const [search, setSearch] = useState("");
  const [newTask, setNewTask] = useState({ title: "", description: "", dueDate: "", priority: "Medium", assignedTo: "", project: "" });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [draggingTaskId, setDraggingTaskId] = useState("");
  const [dropTargetStatus, setDropTargetStatus] = useState("");
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");
      const query = new URLSearchParams(Object.entries(filter).filter(([, v]) => v));
      const [taskRes, projectRes, userRes] = await Promise.all([
        api.get(`/tasks?${query.toString()}`),
        api.get("/projects"),
        api.get("/users"),
      ]);
      setTasks(taskRes.data);
      setProjects(projectRes.data);
      setUsers(userRes.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filter.status, filter.assignedTo, filter.project]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter((task) => {
      const blob = `${task.title} ${task.description || ""} ${task.project?.name || ""} ${task.assignedTo?.name || ""}`;
      return blob.toLowerCase().includes(q);
    });
  }, [tasks, search]);

  const grouped = useMemo(() => {
    return statuses.reduce((acc, status) => {
      acc[status] = filteredTasks.filter((task) => task.status === status);
      return acc;
    }, {});
  }, [filteredTasks]);

  const createTask = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setError("");
      await api.post("/tasks", newTask);
      setNewTask({ title: "", description: "", dueDate: "", priority: "Medium", assignedTo: "", project: "" });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create task");
    } finally {
      setActionLoading(false);
    }
  };

  const updateStatus = async (taskId, status) => {
    try {
      setActionLoading(true);
      setError("");
      await api.patch(`/tasks/${taskId}`, { status });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update task status");
    } finally {
      setActionLoading(false);
    }
  };

  const removeTask = async (taskId, title) => {
    if (!window.confirm(`Delete task \"${title}\"?`)) return;
    try {
      setActionLoading(true);
      setError("");
      await api.delete(`/tasks/${taskId}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete task");
    } finally {
      setActionLoading(false);
    }
  };

  const currentUserId = user?._id || user?.id;

  const canMoveTask = (task) => {
    if (isAdmin) return true;
    return String(task?.assignedTo?._id || task?.assignedTo) === String(currentUserId);
  };

  const handleDragStart = (task) => {
    if (!canMoveTask(task) || actionLoading) return;
    setDraggingTaskId(task._id);
  };

  const handleDropOnColumn = async (status) => {
    if (!draggingTaskId) return;
    const task = tasks.find((t) => t._id === draggingTaskId);
    if (!task) {
      setDraggingTaskId("");
      setDropTargetStatus("");
      return;
    }
    if (!canMoveTask(task) || task.status === status) {
      setDraggingTaskId("");
      setDropTargetStatus("");
      return;
    }

    await updateStatus(task._id, status);
    setDraggingTaskId("");
    setDropTargetStatus("");
  };

  const clearFilters = () => {
    setFilter({ status: "", assignedTo: "", project: "" });
    setSearch("");
  };

  const assignableUsers = isAdmin ? users.filter((u) => u.role === "Member") : [user];

  if (loading) return <div className="rounded-xl border bg-white p-4">Loading tasks...</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-semibold tracking-tight">Task Board</h2>
        <div className="flex w-full flex-wrap gap-2 md:w-auto">
          <input
            placeholder="Search tasks"
            className="w-full rounded-lg border px-3 py-2 text-sm md:w-72"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="rounded-lg border bg-white px-3 py-2 text-sm" onClick={clearFilters}>Clear</button>
        </div>
      </div>

      {error && <div className="rounded-lg border bg-red-50 p-3 text-red-700">{error}</div>}

      <div className="rounded-xl border bg-white p-4 shadow-sm">
        <h3 className="mb-3 font-semibold">Filters</h3>
        <div className="grid gap-2 md:grid-cols-3">
          <select className="rounded-lg border px-2 py-2" value={filter.status} onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value }))}>
            <option value="">All statuses</option>
            {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="rounded-lg border px-2 py-2" value={filter.assignedTo} onChange={(e) => setFilter((f) => ({ ...f, assignedTo: e.target.value }))}>
            <option value="">All assignees</option>
            {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
          </select>
          <select className="rounded-lg border px-2 py-2" value={filter.project} onChange={(e) => setFilter((f) => ({ ...f, project: e.target.value }))}>
            <option value="">All projects</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
        </div>
      </div>

      {isAdmin && (
        <form onSubmit={createTask} className="rounded-xl border bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-semibold">Create Task</h3>
          <div className="grid gap-2 md:grid-cols-3">
            <input required placeholder="Title" className="rounded-lg border px-2 py-2" value={newTask.title} onChange={(e) => setNewTask((t) => ({ ...t, title: e.target.value }))} />
            <input placeholder="Description" className="rounded-lg border px-2 py-2" value={newTask.description} onChange={(e) => setNewTask((t) => ({ ...t, description: e.target.value }))} />
            <input type="date" className="rounded-lg border px-2 py-2" value={newTask.dueDate} onChange={(e) => setNewTask((t) => ({ ...t, dueDate: e.target.value }))} />
            <select className="rounded-lg border px-2 py-2" value={newTask.priority} onChange={(e) => setNewTask((t) => ({ ...t, priority: e.target.value }))}>
              <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option>
            </select>
            <select required className="rounded-lg border px-2 py-2" value={newTask.assignedTo} onChange={(e) => setNewTask((t) => ({ ...t, assignedTo: e.target.value }))}>
              <option value="">Assign to</option>
              {assignableUsers.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
            </select>
            <select required className="rounded-lg border px-2 py-2" value={newTask.project} onChange={(e) => setNewTask((t) => ({ ...t, project: e.target.value }))}>
              <option value="">Select project</option>
              {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
            </select>
          </div>
          <button className="mt-3 rounded-lg bg-blue-600 px-3 py-2 text-white disabled:opacity-50" disabled={actionLoading}>
            {actionLoading ? "Please wait..." : "Create Task"}
          </button>
        </form>
      )}

      <div className="grid gap-3 md:grid-cols-3">
        {statuses.map((status) => (
          <div
            key={status}
            className={`rounded-xl border bg-white p-3 shadow-sm transition ${dropTargetStatus === status ? "ring-2 ring-blue-300" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDropTargetStatus(status);
            }}
            onDragLeave={() => setDropTargetStatus("")}
            onDrop={() => handleDropOnColumn(status)}
          >
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-semibold">{status}</h3>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{grouped[status]?.length || 0}</span>
            </div>
            <div className="space-y-2">
              {grouped[status]?.length === 0 && <div className="rounded-lg border border-dashed p-3 text-xs text-slate-400">No tasks</div>}
              {grouped[status]?.map((task) => {
                const due = task.dueDate ? new Date(task.dueDate) : null;
                const overdue = due && due < new Date() && task.status !== "Done";

                return (
                  <div
                    key={task._id}
                    className={`rounded-lg border p-3 ${canMoveTask(task) ? "cursor-move" : "cursor-not-allowed opacity-90"}`}
                    draggable={canMoveTask(task)}
                    onDragStart={() => handleDragStart(task)}
                    onDragEnd={() => {
                      setDraggingTaskId("");
                      setDropTargetStatus("");
                    }}
                  >
                    <p className="font-medium">{task.title}</p>
                    {task.description && <p className="mt-1 text-xs text-slate-600">{task.description}</p>}
                    <p className="mt-1 text-xs text-slate-500">{task.project?.name} | {task.assignedTo?.name}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${priorityTone[task.priority] || "bg-slate-100 text-slate-700"}`}>
                        {task.priority}
                      </span>
                      {due && (
                        <span className={`rounded-full px-2 py-0.5 text-xs ${overdue ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-600"}`}>
                          Due: {due.toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {statuses.map((s) => (
                        <button
                          key={s}
                          className="rounded border px-2 py-1 text-xs disabled:opacity-50"
                          disabled={actionLoading || s === task.status}
                          onClick={() => updateStatus(task._id, s)}
                        >
                          {s}
                        </button>
                      ))}
                      {isAdmin && (
                        <button
                          className="rounded bg-red-100 px-2 py-1 text-xs text-red-700 disabled:opacity-50"
                          disabled={actionLoading}
                          onClick={() => removeTask(task._id, task.title)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TaskBoardPage;
