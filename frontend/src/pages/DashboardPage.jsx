import { useEffect, useMemo, useState } from "react";
import api from "../api/client";

const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStats = async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/dashboard/stats");
      setStats(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const statusData = useMemo(() => {
    if (!stats) return [];
    const map = Object.fromEntries(stats.byStatus.map((item) => [item._id, item.count]));
    return [
      { key: "Todo", count: map.Todo || 0, color: "bg-slate-400" },
      { key: "In Progress", count: map["In Progress"] || 0, color: "bg-amber-400" },
      { key: "Done", count: map.Done || 0, color: "bg-emerald-500" },
    ];
  }, [stats]);

  if (loading) return <div className="rounded-xl border bg-white p-4">Loading dashboard...</div>;
  if (error) return <div className="rounded-xl border bg-red-50 p-4 text-red-700">{error}</div>;

  const total = Math.max(1, stats.totalTasks);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold tracking-tight">Dashboard</h2>
        <button className="rounded-lg border bg-white px-3 py-2 text-sm hover:bg-slate-50" onClick={loadStats}>Refresh</button>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <Card title="Total Tasks" value={stats.totalTasks} tone="blue" />
        <Card title="Overdue Tasks" value={stats.overdueTasks} tone="red" />
        <Card title="Todo" value={statusData.find((s) => s.key === "Todo")?.count || 0} tone="slate" />
        <Card title="Done" value={statusData.find((s) => s.key === "Done")?.count || 0} tone="green" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-semibold">Tasks by Status</h3>
          <div className="space-y-3">
            {statusData.map((item) => (
              <div key={item.key}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span>{item.key}</span>
                  <span className="font-medium">{item.count}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100">
                  <div className={`h-2 rounded-full ${item.color}`} style={{ width: `${Math.round((item.count / total) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-semibold">Tasks Per User</h3>
          <div className="space-y-2">
            {stats.tasksPerUser.length === 0 && <p className="text-sm text-slate-500">No task assignments yet.</p>}
            {stats.tasksPerUser.map((item) => (
              <div key={item.userId} className="flex items-center justify-between rounded-lg border px-3 py-2">
                <span className="text-sm">
                  {item.name} <span className="text-xs text-slate-500">({item.email})</span>
                </span>
                <span className="rounded bg-blue-100 px-2 py-1 text-sm font-semibold text-blue-700">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const toneMap = {
  blue: "from-blue-50 to-white text-blue-700",
  red: "from-red-50 to-white text-red-700",
  slate: "from-slate-100 to-white text-slate-700",
  green: "from-emerald-50 to-white text-emerald-700",
};

const Card = ({ title, value, tone = "blue" }) => (
  <div className={`rounded-xl border bg-gradient-to-b p-4 shadow-sm ${toneMap[tone]}`}>
    <p className="text-sm">{title}</p>
    <p className="mt-1 text-3xl font-bold">{value}</p>
  </div>
);

export default DashboardPage;
