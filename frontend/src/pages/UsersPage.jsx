import { useEffect, useMemo, useState } from "react";
import api from "../api/client";

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/users");
      setUsers(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q));
  }, [users, search]);

  const updateRole = async (id, role) => {
    try {
      setActionLoading(true);
      setError("");
      await api.patch(`/users/${id}/role`, { role });
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update role");
    } finally {
      setActionLoading(false);
    }
  };

  const deleteUser = async (id, name) => {
    if (!window.confirm(`Delete ${name}? This action cannot be undone.`)) return;

    try {
      setActionLoading(true);
      setError("");
      await api.delete(`/users/${id}`);
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete user");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div className="rounded-xl border bg-white p-4">Loading users...</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-semibold tracking-tight">Users (Admin)</h2>
        <input
          placeholder="Search by name or email"
          className="w-full rounded-lg border px-3 py-2 text-sm md:w-72"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && <div className="rounded-lg border bg-red-50 p-3 text-red-700">{error}</div>}

      <div className="rounded-xl border bg-white p-4 shadow-sm">
        <div className="mb-2 text-sm text-slate-500">Total users: {filteredUsers.length}</div>
        <div className="space-y-2">
          {filteredUsers.length === 0 && <div className="rounded-lg border border-dashed p-4 text-sm text-slate-500">No users match this search.</div>}
          {filteredUsers.map((u) => (
            <div key={u._id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2">
              <div>
                <p className="font-medium">{u.name}</p>
                <p className="text-xs text-slate-500">{u.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  className="rounded-lg border px-2 py-1"
                  value={u.role}
                  disabled={actionLoading}
                  onChange={(e) => updateRole(u._id, e.target.value)}
                >
                  <option value="Member">Member</option>
                  <option value="Admin">Admin</option>
                </select>
                <button
                  className="rounded-lg bg-red-100 px-2 py-1 text-sm text-red-700 disabled:opacity-50"
                  disabled={actionLoading}
                  onClick={() => deleteUser(u._id, u.name)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default UsersPage;
