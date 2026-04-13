import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register as registerApi } from "../api/authApi";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const EyeOpen = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
);
const EyeOff = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
  </svg>
);

function StrengthBar({ password }) {
  if (!password) return null;
  const checks = [
    password.length >= 6,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const levels = [
    { label: "Weak",    color: "bg-red-500" },
    { label: "Fair",    color: "bg-orange-400" },
    { label: "Good",    color: "bg-yellow-400" },
    { label: "Strong",  color: "bg-emerald-500" },
  ];
  const { label, color } = levels[score - 1] || levels[0];
  return (
    <div className="mt-2">
      <div className="flex gap-1 mb-1">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${i <= score ? color : "bg-gray-200"}`} />
        ))}
      </div>
      <p className={`text-xs font-semibold ${score <= 1 ? "text-red-500" : score === 2 ? "text-orange-500" : score === 3 ? "text-yellow-600" : "text-emerald-600"}`}>
        {label} password
      </p>
    </div>
  );
}

export default function Register() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [showPw,  setShowPw]  = useState(false);
  const [showCon, setShowCon] = useState(false);
  const [error,   setError]   = useState("");
  const [loading, setLoading] = useState(false);
  const { login }    = useAuth();
  const { addToast } = useToast();
  const navigate     = useNavigate();

  const f = (key) => (e) => setForm((p) => ({ ...p, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim())          return setError("Full name is required.");
    if (form.password.length < 6)   return setError("Password must be at least 6 characters.");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    setLoading(true);
    try {
      const { data } = await registerApi({
        name:     form.name.trim(),
        email:    form.email.trim(),
        phone:    form.phone.trim() || undefined,
        password: form.password,
      });
      login(data.token, data.user);
      addToast(`Account created! Welcome, ${data.user.name}! 🎉`);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const pwMatch = form.confirm && form.confirm === form.password;
  const pwMismatch = form.confirm && form.confirm !== form.password;

  return (
    <div className="min-h-screen flex">

      {/* ── Left brand panel ── */}
      <div className="hidden lg:flex lg:w-5/12 xl:w-1/2 bg-gradient-to-br from-violet-600 via-indigo-700 to-indigo-800 flex-col justify-between p-10 xl:p-14 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-56 h-56 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center">
            <span className="text-white font-black text-lg">M</span>
          </div>
          <span className="text-white font-bold text-xl tracking-tight">MERN CRUD</span>
        </div>

        {/* Hero */}
        <div className="relative">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur rounded-full px-4 py-1.5 mb-6">
            <span className="w-2 h-2 bg-violet-300 rounded-full" />
            <span className="text-white/80 text-xs font-medium">Free forever · No credit card</span>
          </div>
          <h1 className="text-4xl xl:text-5xl font-black text-white leading-tight mb-4">
            Create your<br />
            <span className="text-violet-200">free account.</span>
          </h1>
          <p className="text-indigo-200 text-base leading-relaxed max-w-sm">
            Join and start managing your tasks with full CRUD, real-time stats, and secure authentication.
          </p>
        </div>

        {/* Feature list */}
        <div className="relative space-y-3">
          {[
            { icon: "🔐", title: "JWT Authentication",    desc: "Secure token-based auth" },
            { icon: "📊", title: "Real-time Stats",       desc: "Live item counts by status" },
            { icon: "📧", title: "Password Reset Email",  desc: "Secure reset via email link" },
            { icon: "🗄️", title: "MySQL Database",        desc: "Persistent relational storage" },
          ].map(({ icon, title, desc }) => (
            <div key={title} className="flex items-center gap-3 bg-white/10 backdrop-blur rounded-2xl px-4 py-3">
              <span className="text-xl">{icon}</span>
              <div>
                <p className="text-white font-semibold text-sm">{title}</p>
                <p className="text-white/60 text-xs">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="flex-1 flex items-center justify-center bg-gray-50 px-6 py-12 overflow-y-auto">
        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-black">M</span>
            </div>
            <span className="font-bold text-gray-900 text-lg">MERN CRUD</span>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-black text-gray-900 mb-2">Create account</h2>
            <p className="text-gray-500 text-sm">
              Already have an account?{" "}
              <Link to="/login" className="text-indigo-600 font-semibold hover:text-indigo-700 transition">
                Sign in →
              </Link>
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-2xl px-4 py-3 mb-6">
              <svg className="w-5 h-5 shrink-0 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name + Phone */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Full Name <span className="text-red-500">*</span></label>
                <input
                  type="text" value={form.name} onChange={f("name")}
                  required autoComplete="name" placeholder="John Doe"
                  className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Phone</label>
                <input
                  type="tel" value={form.phone} onChange={f("phone")}
                  autoComplete="tel" placeholder="+91 98765 43210"
                  className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Email address <span className="text-red-500">*</span></label>
              <input
                type="email" value={form.email} onChange={f("email")}
                required autoComplete="email" placeholder="you@example.com"
                className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Password <span className="text-red-500">*</span></label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"} value={form.password} onChange={f("password")}
                  required autoComplete="new-password" placeholder="Min. 6 characters"
                  className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 pr-12 text-sm text-gray-900 placeholder-gray-400 bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition"
                />
                <button type="button" onClick={() => setShowPw((v) => !v)} tabIndex={-1}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition">
                  {showPw ? <EyeOff /> : <EyeOpen />}
                </button>
              </div>
              <StrengthBar password={form.password} />
            </div>

            {/* Confirm password */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Confirm Password <span className="text-red-500">*</span></label>
              <div className="relative">
                <input
                  type={showCon ? "text" : "password"} value={form.confirm} onChange={f("confirm")}
                  required autoComplete="new-password" placeholder="Re-enter password"
                  className={`w-full border-2 rounded-2xl px-4 py-3 pr-12 text-sm text-gray-900 placeholder-gray-400 bg-white focus:outline-none focus:ring-4 transition ${
                    pwMatch    ? "border-emerald-400 focus:border-emerald-500 focus:ring-emerald-100" :
                    pwMismatch ? "border-red-400    focus:border-red-500    focus:ring-red-100"    :
                                 "border-gray-200   focus:border-indigo-500 focus:ring-indigo-100"
                  }`}
                />
                <button type="button" onClick={() => setShowCon((v) => !v)} tabIndex={-1}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition">
                  {showCon ? <EyeOff /> : <EyeOpen />}
                </button>
              </div>
              {pwMatch    && <p className="text-xs text-emerald-600 font-semibold mt-1.5">✓ Passwords match</p>}
              {pwMismatch && <p className="text-xs text-red-500 font-semibold mt-1.5">✗ Passwords do not match</p>}
            </div>

            {/* Submit */}
            <button
              type="submit" disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 transition shadow-lg shadow-indigo-200 text-sm mt-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Creating account…
                </>
              ) : "Create Account →"}
            </button>
          </form>

          <p className="text-center text-xs text-gray-400 mt-6">
            By creating an account you agree to our{" "}
            <span className="text-indigo-500 cursor-pointer hover:underline">Terms of Service</span>
          </p>
        </div>
      </div>
    </div>
  );
}
