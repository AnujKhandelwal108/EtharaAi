import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const SignupPage = () => {
  const { signup } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signup(form);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-100 to-slate-200 px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md rounded-2xl border bg-white p-7 shadow-sm">
        <h1 className="mb-1 text-2xl font-bold tracking-tight">Create account</h1>
        <p className="mb-4 text-sm text-slate-500">All registrations are created as Member by default.</p>
        {error && <p className="mb-3 rounded-lg bg-red-100 p-2 text-sm text-red-700">{error}</p>}

        <div className="mb-3">
          <label className="mb-1 block text-sm font-medium">Name</label>
          <input name="name" required className="w-full rounded-lg border px-3 py-2 outline-none focus:border-blue-400" onChange={handleChange} value={form.name} />
        </div>
        <div className="mb-3">
          <label className="mb-1 block text-sm font-medium">Email</label>
          <input name="email" type="email" required className="w-full rounded-lg border px-3 py-2 outline-none focus:border-blue-400" onChange={handleChange} value={form.email} />
        </div>
        <div className="mb-4">
          <label className="mb-1 block text-sm font-medium">Password</label>
          <div className="flex rounded-lg border">
            <input name="password" type={showPassword ? "text" : "password"} required minLength={6} className="w-full rounded-l-lg px-3 py-2 outline-none" onChange={handleChange} value={form.password} />
            <button type="button" onClick={() => setShowPassword((s) => !s)} className="rounded-r-lg border-l px-3 text-sm text-slate-600">
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">Use at least 6 characters.</p>
        </div>

        <button disabled={loading} className="w-full rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-500 disabled:opacity-50">
          {loading ? "Creating..." : "Create account"}
        </button>

        <p className="mt-4 text-sm text-slate-600">
          Already have an account? <Link to="/login" className="font-medium text-blue-700">Login</Link>
        </p>
      </form>
    </div>
  );
};

export default SignupPage;
