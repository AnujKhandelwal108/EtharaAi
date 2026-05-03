import { useEffect, useMemo, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

const ProjectsPage = () => {
  const { isAdmin } = useAuth();
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ name: "", description: "" });
  const [selectedMembers, setSelectedMembers] = useState({});
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      setError("");
      const [projectRes, usersRes] = await Promise.all([api.get("/projects"), api.get("/users")]);
      setProjects(projectRes.data);
      setUsers(usersRes.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load projects");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const memberOptions = useMemo(() => users.filter((u) => u.role === "Member"), [users]);
  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => `${p.name} ${p.description || ""}`.toLowerCase().includes(q));
  }, [projects, search]);

  const createProject = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setError("");
      await api.post("/projects", form);
      setForm({ name: "", description: "" });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create project");
    } finally {
      setActionLoading(false);
    }
  };

  const addMembers = async (projectId) => {
    const value = selectedMembers[projectId];
    if (!value) return;
    try {
      setActionLoading(true);
      setError("");
      const existing = projects.find((p) => p._id === projectId)?.members?.map((m) => m._id) || [];
      if (existing.includes(value)) {
        setError("Selected member is already in this project");
        return;
      }

      await api.patch(`/projects/${projectId}/members`, { userIds: [value] });
      setSelectedMembers((prev) => ({ ...prev, [projectId]: "" }));
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add member");
    } finally {
      setActionLoading(false);
    }
  };

  const removeMember = async (projectId, memberId) => {
    try {
      setActionLoading(true);
      setError("");
      await api.delete(`/projects/${projectId}/members/${memberId}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to remove member");
    } finally {
      setActionLoading(false);
    }
  };

  const deleteProject = async (projectId, name) => {
    if (!window.confirm(`Delete project \"${name}\"? All tasks under it will be removed.`)) return;

    try {
      setActionLoading(true);
      setError("");
      await api.delete(`/projects/${projectId}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete project");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div className="rounded-xl border bg-white p-4">Loading projects...</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-semibold tracking-tight">Projects</h2>
        <input
          placeholder="Search projects"
          className="w-full rounded-lg border px-3 py-2 text-sm md:w-72"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {error && <div className="rounded-lg border bg-red-50 p-3 text-red-700">{error}</div>}

      {isAdmin && (
        <form onSubmit={createProject} className="rounded-xl border bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-semibold">Create Project</h3>
          <div className="grid gap-2 md:grid-cols-2">
            <input
              required
              placeholder="Project name"
              className="rounded-lg border px-3 py-2"
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            />
            <input
              placeholder="Description"
              className="rounded-lg border px-3 py-2"
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            />
          </div>
          <button className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50" disabled={actionLoading}>
            {actionLoading ? "Please wait..." : "Create"}
          </button>
        </form>
      )}

      <div className="grid gap-3">
        {filteredProjects.length === 0 && (
          <div className="rounded-xl border border-dashed bg-white p-6 text-center text-slate-500">
            No projects found.
          </div>
        )}

        {filteredProjects.map((project) => (
          <div key={project._id} className="rounded-xl border bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold text-slate-900">{project.name}</h3>
                <p className="text-sm text-slate-600">{project.description || "No description"}</p>
                <p className="mt-1 text-xs text-slate-500">Admin: {project.admin?.name || "N/A"}</p>
              </div>
              {isAdmin && (
                <button
                  className="rounded-lg bg-red-100 px-2 py-1 text-red-700 disabled:opacity-50"
                  disabled={actionLoading}
                  onClick={() => deleteProject(project._id, project.name)}
                >
                  Delete
                </button>
              )}
            </div>

            <p className="mb-2 text-xs text-slate-500">Members: {project.members.length}</p>
            <div className="mb-3 flex flex-wrap gap-2">
              {project.members.map((member) => (
                <span key={member._id} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs">
                  {member.name}
                  {isAdmin && member.role !== "Admin" && (
                    <button
                      className="ml-1 text-red-700 disabled:opacity-50"
                      disabled={actionLoading}
                      onClick={() => removeMember(project._id, member._id)}
                    >
                      x
                    </button>
                  )}
                </span>
              ))}
            </div>

            {isAdmin && (
              <div className="flex flex-wrap gap-2">
                <select
                  className="rounded-lg border px-2 py-1"
                  value={selectedMembers[project._id] || ""}
                  onChange={(e) => setSelectedMembers((prev) => ({ ...prev, [project._id]: e.target.value }))}
                >
                  <option value="">Select member</option>
                  {memberOptions.map((u) => (
                    <option key={u._id} value={u._id}>{u.name}</option>
                  ))}
                </select>
                <button
                  className="rounded-lg bg-slate-900 px-3 py-1 text-white disabled:opacity-50"
                  disabled={actionLoading}
                  onClick={() => addMembers(project._id)}
                >
                  Add member
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProjectsPage;
