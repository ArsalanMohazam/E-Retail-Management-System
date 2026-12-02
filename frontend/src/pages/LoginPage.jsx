import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Boxes,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      await login(email.trim(), password);
      navigate("/", { replace: true });
    } catch (err) {
      setErrorMsg(err?.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  const applyDemoCredentials = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrorMsg("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-indigo-50/70 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 3D Brand & Security Showcase Panel */}
        <div className="lg:col-span-6 card-3d rounded-3xl p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl btn-3d-primary flex items-center justify-center text-white">
                <Boxes className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  Enterprise Retail OS
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  E-Retail Pro
                </h2>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
                Precision control over{" "}
                <span className="text-indigo-600">
                  inventory, sales & margins.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Role-based access control, real-time stock tracking, purchase
                restocks, and aggregated financial analytics unified in one
                tactile workspace.
              </p>
            </div>
          </div>

          <div className="mt-8 space-y-3">
            <div className="well-3d rounded-2xl p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white shadow-sm border border-slate-200/80 flex items-center justify-center text-indigo-600 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Cookie-Secured JWT & RBAC
                </p>
                <p className="text-xs text-slate-500">
                  Granular permissions for Admin, Seller, Purchaser & Auditor
                  roles
                </p>
              </div>
            </div>

            <div className="well-3d rounded-2xl p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white shadow-sm border border-slate-200/80 flex items-center justify-center text-emerald-600 shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Live Aggregation Insights
                </p>
                <p className="text-xs text-slate-500">
                  Instant cashflow, stock valuation, refund tracking & sales
                  trends
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Login Form Card */}
        <div className="lg:col-span-6 card-3d rounded-3xl p-7 sm:p-9 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900">
              Sign in to your account
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter your workspace credentials to access your dashboard.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-rose-700 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@eretail.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-slate-400 hover:text-slate-700 absolute right-3.5 top-1/2 -translate-y-1/2 transition"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-xl btn-3d-primary text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer mt-2"
            >
              {submitting ? "Authenticating..." : "Sign In to Workspace"}
            </button>
          </form>

          {/* Quick Demo Role Fill */}
          <div className="mt-7 pt-5 border-t border-slate-200/80">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Quick Test Credentials
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  applyDemoCredentials("admin@eretail.com", "password123")
                }
                className="well-3d hover:bg-indigo-50/70 text-left px-3.5 py-2.5 rounded-xl border border-slate-200/70 transition cursor-pointer"
              >
                <p className="text-xs font-bold text-slate-800">
                  Admin Account
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  admin@eretail.com
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  applyDemoCredentials("seller@eretail.com", "password123")
                }
                className="well-3d hover:bg-indigo-50/70 text-left px-3.5 py-2.5 rounded-xl border border-slate-200/70 transition cursor-pointer"
              >
                <p className="text-xs font-bold text-slate-800">
                  Seller Account
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  seller@eretail.com
                </p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
