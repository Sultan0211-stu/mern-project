import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { resetPassword as resetPasswordApi } from "../api/authApi";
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
  const score = [
    password.length >= 6,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  const levels = [
    { label: "Weak",   color: "bg-red-500",     text: "text-red-500" },
    { label: "Fair",   color: "bg-orange-400",  text: "text-orange-500" },
    { label: "Good",   color: "bg-yellow-400",  text: "text-yellow-600" },
    { label: "Strong", color: "bg-emerald-500", text: "text-emerald-600" },
  ];
  const { label, color, text } = levels[score - 1] || levels[0];
  return (
    <div className="mt-2">
      <div className="flex gap-1 mb-1">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${i <= score ? color : "bg-gray-200"}`} />
        ))}
      </div>
      <p className={`text-xs font-semibold ${text}`}>{label} password</p>
    </div>
  );
}

export default function ResetPassword() {
  const { token }    = useParams();
  const navigate     = useNavigate();
  const { addToast } = useToast();

  const [form,    setForm]    = useState({ newPassword: "", confirm: "" });
  const [showPw,  setShowPw]  = useState(false);
  const [showCon, setShowCon] = useState(false);
  const [error,   setError]   = useState("");
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(false);

  const f = (key) => (e) => setForm((p) => ({ ...p, [key]: e.target.value }));

  const pwMatch    = form.confirm && form.confirm === form.newPassword;
  const pwMismatch = form.confirm && form.confirm !== form.newPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.newPassword.length < 6)        return setError("Password must be at least 6 characters.");
    if (form.newPassword !== form.confirm)   return setError("Passwords do not match.");
    setLoading(true);
    try {
      await resetPasswordApi(token, { newPassword: form.newPassword });
      setDone(true);
      addToast("Password reset successful! Please sign in. ✅");
      setTimeout(() => navigate("/login"), 2500);
    } catch (err) {
      setError(err.response?.data?.message || "Reset failed. The link may have expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-violet-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
            <span className="text-white font-black text-lg">M</span>
          </div>
          <span className="font-bold text-gray-900 text-xl">MERN CRUD</span>
        </div>

        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">

          {done ? (
            /* ── Success state ── */
            <div className="p-8 text-center">
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5">
                <svg className="w-10 h-10 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-2xl font-black text-gray-900 mb-2">Password Reset!</h2>
              <p className="text-gray-500 text-sm mb-6 leading-relaxed">
                Your password has been successfully updated. Redirecting you to sign in…
              </p>
              <div className="flex items-center justify-center gap-2 text-indigo-600">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                <span className="text-sm font-semibold">Redirecting to login…</span>
              </div>
            </div>
          ) : (
            /* ── Form state ── */
            <div className="p-8">
              <div className="text-center mb-8">
                <div className="w-14 h-14 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <svg className="w-7 h-7 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-black text-gray-900 mb-1">Set new password</h2>
                <p className="text-gray-500 text-sm">Choose a strong password for your account.</p>
              </div>

              {/* Error */}
              {error && (
                <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-2xl px-4 py-3 mb-5">
                  <svg className="w-5 h-5 shrink-0 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* New password */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">New Password</label>
                  <div className="relative">
                    <input
                      type={showPw ? "text" : "password"} value={form.newPassword} onChange={f("newPassword")}
                      required autoComplete="new-password" placeholder="Min. 6 characters"
                      className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3.5 pr-12 text-sm text-gray-900 placeholder-gray-400 bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition"
                    />
                    <button type="button" onClick={() => setShowPw((v) => !v)} tabIndex={-1}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition">
                      {showPw ? <EyeOff /> : <EyeOpen />}
                    </button>
                  </div>
                  <StrengthBar password={form.newPassword} />
                </div>

                {/* Confirm password */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showCon ? "text" : "password"} value={form.confirm} onChange={f("confirm")}
                      required autoComplete="new-password" placeholder="Re-enter new password"
                      className={`w-full border-2 rounded-2xl px-4 py-3.5 pr-12 text-sm text-gray-900 placeholder-gray-400 bg-white focus:outline-none focus:ring-4 transition ${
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

                <button
                  type="submit" disabled={loading}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 transition shadow-lg shadow-indigo-200 text-sm"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                      </svg>
                      Resetting password…
                    </>
                  ) : "Reset Password →"}
                </button>
              </form>

              <div className="text-center mt-6">
                <Link to="/login" className="text-sm text-indigo-600 font-semibold hover:text-indigo-700 transition">
                  ← Back to Sign In
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
