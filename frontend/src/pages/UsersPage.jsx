import { useCallback, useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  RefreshCw,
  Search,
  Shield,
  CheckCircle2,
  AlertTriangle,
  X,
} from "lucide-react";
import api from "../api/axios";

const ROLES = ["admin", "seller", "purchaser", "auditor"];

const EMPTY_USER_FORM = {
  name: "",
  email: "",
  password: "",
  role: "seller",
  isActive: true,
};

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Create User Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState(EMPTY_USER_FORM);
  const [creating, setCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState("");

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await api.get("/users");
      const list = Array.isArray(res.data)
        ? res.data
        : res.data?.users || res.data?.data || [];
      setUsers(list);
    } catch (err) {
      setErrorMsg(err?.message || "Failed to load team users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreating(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await api.post("/users", {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        role: formData.role,
        isActive: Boolean(formData.isActive),
      });

      setSuccessMsg(`Account created for ${formData.email.trim()}.`);
      setFormData(EMPTY_USER_FORM);
      setModalOpen(false);
      await fetchUsers();
    } catch (err) {
      setErrorMsg(err?.message || "Unable to create user.");
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateUser = async (userId, updates) => {
    if (!userId) return;
    setUpdatingId(userId);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await api.patch(`/users/${userId}`, updates);
      setSuccessMsg("User permissions updated.");
      await fetchUsers();
    } catch (err) {
      setErrorMsg(err?.message || "Failed to update user.");
    } finally {
      setUpdatingId("");
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesRole = roleFilter === "all" || u.role === roleFilter;
    const q = searchQuery.trim().toLowerCase();
    const name = (u.name || "").toLowerCase();
    const email = (u.email || "").toLowerCase();
    const matchesSearch = !q || name.includes(q) || email.includes(q);
    return matchesRole && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Identity & Access Governance
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Users & RBAC
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Provision staff accounts, assign role-based access levels, and
            toggle account status.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchUsers}
            disabled={loading}
            className="card-3d px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:text-slate-900 inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span>Sync</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFormData(EMPTY_USER_FORM);
              setErrorMsg("");
              setSuccessMsg("");
              setModalOpen(true);
            }}
            className="btn-3d-primary text-white px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>New User</span>
          </button>
        </div>
      </div>

      {/* Banners */}
      {successMsg && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center gap-2.5 text-emerald-800 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && !modalOpen && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex items-center gap-2.5 text-rose-700 text-sm font-medium">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Search & Role Filter */}
      <div className="card-3d rounded-2xl p-4 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {["all", ...ROLES].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition cursor-pointer ${
                roleFilter === r
                  ? "btn-3d-primary text-white border-transparent"
                  : "well-3d border-slate-200/70 text-slate-600 hover:text-slate-900"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="card-3d rounded-3xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-bold text-slate-900">Team Directory</h3>
          </div>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold tabular-nums">
            {filteredUsers.length} accounts
          </span>
        </div>

        {loading ? (
          <div className="well-3d rounded-2xl p-8 text-center text-sm text-slate-500">
            Loading workspace accounts...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="well-3d rounded-2xl p-8 text-center text-sm text-slate-500">
            No user accounts match your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 pl-4 text-right">Access Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredUsers.map((u) => {
                  const active = u.isActive !== false;
                  const busy = updatingId === u._id;

                  return (
                    <tr key={u._id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 pr-4">
                        <p className="font-bold text-slate-900">
                          {u.name || "User"}
                        </p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={u.role || "seller"}
                          disabled={busy}
                          onChange={(e) =>
                            handleUpdateUser(u._id, { role: e.target.value })
                          }
                          className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold uppercase text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 cursor-pointer"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${
                            active
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {active ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="py-3.5 pl-4 text-right">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleUpdateUser(u._id, { isActive: !active })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 transition disabled:opacity-50 cursor-pointer"
                        >
                          <Shield className="w-3.5 h-3.5" />
                          <span>{active ? "Disable" : "Enable"}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create User Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md card-3d rounded-3xl p-6 sm:p-7">
            <div className="flex items-center justify-between mb-5">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  Provision Account
                </span>
                <h3 className="text-xl font-extrabold text-slate-900">
                  Create Team User
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Tariq Mahmood"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="tariq@eretail.com"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Temporary Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Assigned Role
                </label>
                <select
                  value={formData.role}
                  onChange={(e) =>
                    setFormData({ ...formData, role: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm uppercase font-semibold"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="btn-3d-primary text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {creating ? "Creating..." : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
