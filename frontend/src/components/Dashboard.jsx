import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createItem, deleteItem, getItems, getStats, updateItem } from "../api/itemApi";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

/* ─── constants ─────────────────────────────────────────────────────────── */
const EMPTY = { title: "", description: "", status: "active" };

const STATUS_COLOR = {
  active:    { bg: "bg-emerald-100", text: "text-emerald-700", dot: "bg-emerald-500", btn: "bg-emerald-600 border-emerald-600 text-white" },
  pending:   { bg: "bg-amber-100",   text: "text-amber-700",   dot: "bg-amber-500",   btn: "bg-amber-500   border-amber-500   text-white" },
  completed: { bg: "bg-blue-100",    text: "text-blue-700",    dot: "bg-blue-500",    btn: "bg-blue-600   border-blue-600   text-white" },
};

const STAT_META = [
  { key: "total",     label: "Total",     color: "text-indigo-600", bg: "bg-indigo-50",  border: "border-indigo-100" },
  { key: "active",    label: "Active",    color: "text-emerald-600",bg: "bg-emerald-50", border: "border-emerald-100" },
  { key: "pending",   label: "Pending",   color: "text-amber-600",  bg: "bg-amber-50",   border: "border-amber-100" },
  { key: "completed", label: "Completed", color: "text-blue-600",   bg: "bg-blue-50",    border: "border-blue-100" },
];

/* ─── Spinner ────────────────────────────────────────────────────────────── */
function Spin({ white }) {
  return (
    <svg className={`animate-spin h-4 w-4 ${white ? "text-white" : "text-indigo-600"}`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );
}

/* ─── Badge ──────────────────────────────────────────────────────────────── */
function Badge({ status }) {
  const c = STATUS_COLOR[status] || STATUS_COLOR.active;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${c.bg} ${c.text}`}>
      {status}
    </span>
  );
}

/* ─── Delete Modal ───────────────────────────────────────────────────────── */
function DeleteModal({ title, onConfirm, onCancel, busy }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/50" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm">
        <div className="flex items-center justify-center w-12 h-12 bg-red-100 rounded-full mx-auto mb-4">
          <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </div>
        <h3 className="text-center text-lg font-bold text-gray-900 mb-1">Delete Item?</h3>
        <p className="text-center text-sm text-gray-500 mb-6">
          <span className="font-semibold text-gray-700">"{title}"</span> will be permanently removed.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition">
            Cancel
          </button>
          <button onClick={onConfirm} disabled={busy}
            className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition">
            {busy ? <><Spin white />Deleting…</> : "Yes, Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Dashboard ──────────────────────────────────────────────────────────── */
export default function Dashboard() {
  const { user, logout } = useAuth();
  const { addToast }     = useToast();
  const navigate         = useNavigate();

  /* state */
  const [items,        setItems]        = useState([]);
  const [stats,        setStats]        = useState({ total: 0, active: 0, pending: 0, completed: 0 });
  const [form,         setForm]         = useState(EMPTY);
  const [editId,       setEditId]       = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [search,       setSearch]       = useState("");
  const [formErr,      setFormErr]      = useState("");
  const [initLoading,  setInitLoading]  = useState(true);
  const [saving,       setSaving]       = useState(false);
  const [delTarget,    setDelTarget]    = useState(null);   // { id, title }
  const [delBusy,      setDelBusy]      = useState(false);
  const [showProfile,  setShowProfile]  = useState(false);

  const debounce = useRef(null);
  const formRef  = useRef(null);

  /* ── fetch items + stats ─────────────────────────────────────────────── */
  async function load(q, s) {
    try {
      const qs = new URLSearchParams();
      if (q && q.trim()) qs.set("search", q.trim());
      if (s && s !== "all") qs.set("status", s);

      const [iRes, sRes] = await Promise.all([
        getItems(qs.toString()),
        getStats(),
      ]);
      setItems(iRes.data.data  ?? []);
      setStats(sRes.data.data  ?? { total: 0, active: 0, pending: 0, completed: 0 });
    } catch (err) {
      addToast(err?.response?.data?.message || "Could not load items.", "error");
    }
  }

  /* initial load */
  useEffect(() => {
    load("", "all").finally(() => setInitLoading(false));
  }, []); // eslint-disable-line

  /* ── search (debounced 350 ms) ───────────────────────────────────────── */
  function handleSearch(val) {
    setSearch(val);
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => load(val, filterStatus), 350);
  }

  /* ── filter ──────────────────────────────────────────────────────────── */
  function handleFilter(val) {
    setFilterStatus(val);
    load(search, val);
  }

  /* ── form field helper ───────────────────────────────────────────────── */
  function field(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  /* ── start editing ───────────────────────────────────────────────────── */
  function startEdit(item) {
    setEditId(item.id);
    setForm({ title: item.title, description: item.description || "", status: item.status });
    setFormErr("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ── cancel edit ─────────────────────────────────────────────────────── */
  function cancelEdit() {
    setEditId(null);
    setForm(EMPTY);
    setFormErr("");
  }

  /* ── submit (create or update) ───────────────────────────────────────── */
  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) { setFormErr("Title is required."); return; }
    setFormErr("");
    setSaving(true);
    try {
      if (editId) {
        await updateItem(editId, form);
        addToast("Item updated!");
        setEditId(null);
      } else {
        await createItem(form);
        addToast("Item created!");
      }
      setForm(EMPTY);
      await load(search, filterStatus);
    } catch (err) {
      setFormErr(err?.response?.data?.message || "Failed to save item.");
    } finally {
      setSaving(false);
    }
  }

  /* ── delete ──────────────────────────────────────────────────────────── */
  async function confirmDelete() {
    setDelBusy(true);
    try {
      await deleteItem(delTarget.id);
      addToast("Item deleted.");
      setDelTarget(null);
      await load(search, filterStatus);
    } catch (err) {
      addToast(err?.response?.data?.message || "Delete failed.", "error");
    } finally {
      setDelBusy(false);
    }
  }

  /* ── logout ──────────────────────────────────────────────────────────── */
  function handleLogout() { logout(); navigate("/login"); }

  /* ── render ──────────────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-gray-50 font-sans">

      {/* Delete modal */}
      {delTarget && (
        <DeleteModal
          title={delTarget.title}
          onConfirm={confirmDelete}
          onCancel={() => setDelTarget(null)}
          busy={delBusy}
        />
      )}

      {/* Profile dropdown */}
      {showProfile && (
        <div className="fixed inset-0 z-40" onClick={() => setShowProfile(false)}>
          <div
            className="absolute top-16 right-4 bg-white rounded-2xl shadow-xl border border-gray-100 p-5 w-72"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center shrink-0">
                <span className="text-indigo-700 font-bold text-xl">
                  {user?.name?.[0]?.toUpperCase()}
                </span>
              </div>
              <div className="min-w-0">
                <p className="font-bold text-gray-900 truncate">{user?.name}</p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
            </div>
            {user?.phone && (
              <p className="text-sm text-gray-600 mb-1">📞 {user.phone}</p>
            )}
            {user?.created_at && (
              <p className="text-xs text-gray-400">
                Joined {new Date(user.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
              </p>
            )}
            <hr className="my-3 border-gray-100" />
            <button
              onClick={handleLogout}
              className="w-full text-left text-sm text-red-600 font-semibold hover:bg-red-50 px-3 py-2 rounded-xl transition"
            >
              Sign out
            </button>
          </div>
        </div>
      )}

      {/* ── Navbar ─────────────────────────────────────────────────────── */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-black text-sm">M</span>
            </div>
            <span className="font-bold text-gray-900 text-base tracking-tight">MERN CRUD</span>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowProfile((v) => !v)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-gray-100 transition"
            >
              <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
                <span className="text-indigo-700 font-bold text-sm">{user?.name?.[0]?.toUpperCase()}</span>
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-sm font-semibold text-gray-800">{user?.name}</p>
                <p className="text-xs text-gray-400">{user?.email}</p>
              </div>
              <svg className="w-4 h-4 text-gray-400 hidden sm:block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            <button
              onClick={handleLogout}
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* ── Main ───────────────────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* Page title */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Welcome back, {user?.name}. Manage your items below.</p>
        </div>

        {/* ── Stats row ──────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {STAT_META.map(({ key, label, color, bg, border }) => (
            <div key={key} className={`bg-white rounded-2xl border ${border} p-5 flex flex-col gap-1`}>
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{label}</span>
              <span className={`text-3xl font-black ${color}`}>{stats[key]}</span>
            </div>
          ))}
        </div>

        {/* ── Two-column layout ──────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Form panel ─────────────────────────────────────────── */}
          <div ref={formRef} className="lg:col-span-1">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 sticky top-24">

              {/* Form header */}
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-bold text-gray-900 text-base">
                  {editId ? "✏️  Edit Item" : "➕  New Item"}
                </h2>
                {editId && (
                  <button onClick={cancelEdit} className="text-xs text-gray-400 hover:text-gray-600 transition">
                    ✕ Cancel
                  </button>
                )}
              </div>

              {/* Error */}
              {formErr && (
                <div className="mb-4 px-3 py-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
                  ⚠ {formErr}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">

                {/* Title */}
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1.5">
                    Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={field("title")}
                    placeholder="Enter item title…"
                    maxLength={255}
                    required
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition bg-white"
                  />
                  <p className="text-right text-xs text-gray-300 mt-1">{form.title.length}/255</p>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1.5">Description</label>
                  <textarea
                    value={form.description}
                    onChange={field("description")}
                    placeholder="Optional description…"
                    rows={3}
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition bg-white resize-none"
                  />
                </div>

                {/* Status */}
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-2">Status</label>
                  <div className="grid grid-cols-3 gap-2">
                    {["active", "pending", "completed"].map((s) => {
                      const active = form.status === s;
                      const c = STATUS_COLOR[s];
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, status: s }))}
                          className={`py-2 rounded-xl text-xs font-bold border-2 transition capitalize ${
                            active ? c.btn : "bg-white border-gray-200 text-gray-500 hover:border-gray-300"
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition text-sm mt-1"
                >
                  {saving ? <><Spin white />{editId ? "Updating…" : "Creating…"}</> : (editId ? "Update Item" : "Add Item")}
                </button>

              </form>
            </div>
          </div>

          {/* ── Items panel ────────────────────────────────────────── */}
          <div className="lg:col-span-2 space-y-4">

            {/* Search + filter bar */}
            <div className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-col sm:flex-row gap-3">

              {/* Search input */}
              <div className="relative flex-1">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Search items…"
                  className="w-full border border-gray-200 rounded-xl pl-9 pr-9 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition bg-white"
                />
                {search && (
                  <button
                    onClick={() => handleSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>

              {/* Filter buttons */}
              <div className="flex gap-1.5 flex-wrap">
                {["all", "active", "pending", "completed"].map((s) => {
                  const active = filterStatus === s;
                  const c = s !== "all" ? STATUS_COLOR[s] : null;
                  return (
                    <button
                      key={s}
                      onClick={() => handleFilter(s)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border-2 transition capitalize ${
                        active
                          ? s === "all"
                            ? "bg-indigo-600 border-indigo-600 text-white"
                            : c.btn
                          : "bg-white border-gray-200 text-gray-500 hover:border-gray-300"
                      }`}
                    >
                      {s === "all" ? "All" : s}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Items list */}
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">

              {/* List header */}
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
                <span className="font-bold text-gray-900 text-sm">Items</span>
                <span className="text-xs font-semibold text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
                  {items.length} {items.length === 1 ? "item" : "items"}
                </span>
              </div>

              {/* Loading */}
              {initLoading && (
                <div className="flex flex-col items-center justify-center py-20 gap-3">
                  <Spin />
                  <p className="text-sm text-gray-400">Loading your items…</p>
                </div>
              )}

              {/* Empty */}
              {!initLoading && items.length === 0 && (
                <div className="flex flex-col items-center justify-center py-20 text-center px-6">
                  <div className="text-5xl mb-4">{search || filterStatus !== "all" ? "🔍" : "📋"}</div>
                  <p className="font-bold text-gray-700 mb-1">
                    {search || filterStatus !== "all" ? "No matching items" : "No items yet"}
                  </p>
                  <p className="text-sm text-gray-400">
                    {search || filterStatus !== "all"
                      ? "Try clearing your search or filter"
                      : "Use the form on the left to create your first item"}
                  </p>
                </div>
              )}

              {/* Item rows */}
              {!initLoading && items.length > 0 && (
                <ul className="divide-y divide-gray-100">
                  {items.map((item) => {
                    const c = STATUS_COLOR[item.status] || STATUS_COLOR.active;
                    const isEditing = editId === item.id;
                    return (
                      <li
                        key={item.id}
                        className={`flex items-start gap-3 px-5 py-4 transition ${isEditing ? "bg-indigo-50" : "hover:bg-gray-50"}`}
                      >
                        {/* Status dot */}
                        <span className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${c.dot}`} />

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start gap-2 flex-wrap">
                            <span className="font-semibold text-gray-900 text-sm break-words">{item.title}</span>
                            <Badge status={item.status} />
                          </div>
                          {item.description && (
                            <p className="text-xs text-gray-500 mt-1 leading-relaxed line-clamp-2">{item.description}</p>
                          )}
                          <p className="text-xs text-gray-300 mt-1.5">
                            {new Date(item.created_at).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}
                          </p>
                        </div>

                        {/* Action buttons */}
                        <div className="flex gap-1.5 shrink-0 mt-0.5">
                          <button
                            onClick={() => startEdit(item)}
                            title="Edit"
                            className="w-8 h-8 flex items-center justify-center rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-600 transition"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => setDelTarget({ id: item.id, title: item.title })}
                            title="Delete"
                            className="w-8 h-8 flex items-center justify-center rounded-lg bg-red-50 hover:bg-red-100 text-red-500 transition"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
