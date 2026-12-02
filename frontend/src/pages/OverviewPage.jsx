import { useCallback, useEffect, useState } from "react";
import {
  DollarSign,
  PackageCheck,
  TrendingUp,
  RotateCcw,
  RefreshCw,
  Boxes,
  ShoppingCart,
  ShieldAlert,
} from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const formatCurrency = (num) => {
  const value = Number(num || 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
};

export default function OverviewPage() {
  const { role } = useAuth();
  const canViewReports = role === "admin" || role === "auditor";

  const [overview, setOverview] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");

    try {
      if (canViewReports) {
        const res = await api.get("/reports/overview");
        setOverview(res.data);
      } else {
        const prodRes = await api.get("/products");
        const list = Array.isArray(prodRes.data)
          ? prodRes.data
          : prodRes.data?.products || prodRes.data?.data || [];
        setProducts(list);
      }
    } catch (err) {
      setErrorMsg(err?.message || "Failed to load overview metrics.");
    } finally {
      setLoading(false);
    }
  }, [canViewReports]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const kpis = overview?.kpis || {};
  const inventory = overview?.inventory || {};
  const recentSales = Array.isArray(overview?.recentSales)
    ? overview.recentSales
    : [];

  const totalCatalogUnits = products.reduce(
    (sum, item) => sum + Number(item.stock ?? item.quantity ?? 0),
    0,
  );
  const totalCatalogRetail = products.reduce(
    (sum, item) =>
      sum +
      Number(item.price ?? item.retailPrice ?? 0) *
        Number(item.stock ?? item.quantity ?? 0),
    0,
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Executive Snapshot
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Command Overview
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time financial aggregates, stock valuation, and recent store
            activity.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboardData}
          disabled={loading}
          className="btn-3d-primary text-white text-sm font-semibold px-4 py-2.5 rounded-xl inline-flex items-center justify-center gap-2 self-start sm:self-auto disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          <span>{loading ? "Syncing..." : "Refresh Data"}</span>
        </button>
      </div>

      {errorMsg && (
        <div className="card-3d rounded-2xl p-4 border-rose-200 bg-rose-50/80 text-rose-700 flex items-center gap-3 text-sm">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 12-Column KPI Row */}
      {canViewReports ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <div className="card-3d rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Total Revenue
              </span>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <DollarSign className="w-5 h-5" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
              {formatCurrency(kpis.totalRevenue)}
            </p>
            <p className="text-xs text-slate-500 mt-2 tabular-nums">
              Completed Orders:{" "}
              <strong className="text-slate-700">
                {kpis.completedOrders ?? 0}
              </strong>
            </p>
          </div>

          <div className="card-3d rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Net Cashflow
              </span>
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
              {formatCurrency(kpis.netOperatingCashflow)}
            </p>
            <p className="text-xs text-slate-500 mt-2 tabular-nums">
              Purchase Spend:{" "}
              <strong className="text-slate-700">
                {formatCurrency(kpis.totalPurchaseSpend)}
              </strong>
            </p>
          </div>

          <div className="card-3d rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Inventory Retail Value
              </span>
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <PackageCheck className="w-5 h-5" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
              {formatCurrency(inventory.inventoryRetailValue)}
            </p>
            <p className="text-xs text-slate-500 mt-2 tabular-nums">
              Cost Value:{" "}
              <strong className="text-slate-700">
                {formatCurrency(inventory.inventoryCostValue)}
              </strong>
            </p>
          </div>

          <div className="card-3d rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Stock Units & Refunds
              </span>
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <RotateCcw className="w-5 h-5" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
              {inventory.totalUnitsInStock ?? 0}{" "}
              <span className="text-sm font-semibold text-slate-500">
                units
              </span>
            </p>
            <p className="text-xs text-slate-500 mt-2 tabular-nums">
              Refunded Orders:{" "}
              <strong className="text-rose-600">
                {kpis.refundedOrders ?? 0}
              </strong>{" "}
              • Active SKUs:{" "}
              <strong className="text-slate-700">
                {inventory.activeProducts ?? 0}
              </strong>
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="card-3d rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Active Products
              </span>
              <Boxes className="w-5 h-5 text-indigo-600" />
            </div>
            <p className="text-3xl font-extrabold text-slate-900 tabular-nums">
              {products.length}
            </p>
          </div>

          <div className="card-3d rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Total Units Available
              </span>
              <ShoppingCart className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-3xl font-extrabold text-slate-900 tabular-nums">
              {totalCatalogUnits}
            </p>
          </div>

          <div className="card-3d rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Catalog Retail Value
              </span>
              <DollarSign className="w-5 h-5 text-amber-600" />
            </div>
            <p className="text-3xl font-extrabold text-slate-900 tabular-nums">
              {formatCurrency(totalCatalogRetail)}
            </p>
          </div>
        </div>
      )}

      {/* Lower 12-Column Detail Section */}
      {canViewReports ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Recent Sales Table (8 cols) */}
          <div className="lg:col-span-8 card-3d rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Recent Transactions
                </h3>
                <p className="text-xs text-slate-500">
                  Latest invoices and refund statuses from aggregation pipeline
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold tabular-nums">
                {recentSales.length} records
              </span>
            </div>

            {recentSales.length === 0 ? (
              <div className="well-3d rounded-2xl p-8 text-center text-sm text-slate-500">
                No recent transactions found yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 pr-4">Invoice</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Method</th>
                      <th className="py-3 px-4">Sold By</th>
                      <th className="py-3 pl-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {recentSales.map((sale) => (
                      <tr key={sale._id} className="hover:bg-slate-50/80">
                        <td className="py-3.5 pr-4 font-semibold text-slate-900 tabular-nums">
                          {sale.invoiceNumber || sale._id?.slice(-8)}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {sale.customerName || "Walk-in Customer"}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 uppercase text-xs font-semibold">
                          {sale.paymentMethod || "cash"}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {sale.soldBy?.name || sale.soldBy?.role || "Staff"}
                        </td>
                        <td className="py-3.5 pl-4 text-right">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold capitalize ${
                              sale.status === "refunded"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {sale.status || "completed"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Operational Health Panel (4 cols) */}
          <div className="lg:col-span-4 card-3d rounded-3xl p-6 flex flex-col justify-between space-y-5">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Operational Health
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Stock thresholds, purchases, and staff overview
              </p>

              <div className="mt-5 space-y-3">
                <div className="well-3d rounded-2xl p-3.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">
                    Low Stock Items
                  </span>
                  <span className="text-sm font-extrabold text-amber-600 tabular-nums">
                    {inventory.lowStockCount ?? 0}
                  </span>
                </div>

                <div className="well-3d rounded-2xl p-3.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">
                    Out of Stock SKUs
                  </span>
                  <span className="text-sm font-extrabold text-rose-600 tabular-nums">
                    {inventory.outOfStockCount ?? 0}
                  </span>
                </div>

                <div className="well-3d rounded-2xl p-3.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">
                    Cancelled Purchases
                  </span>
                  <span className="text-sm font-extrabold text-slate-800 tabular-nums">
                    {kpis.cancelledPurchasesCount ?? 0}
                  </span>
                </div>

                <div className="well-3d rounded-2xl p-3.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">
                    Active Team Users
                  </span>
                  <span className="text-sm font-extrabold text-indigo-600 tabular-nums">
                    {kpis.activeUsers ?? 0}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200/70 text-xs text-slate-500">
              RBAC Enforced: Financial & overview reports are restricted to{" "}
              <strong className="text-slate-700">admin</strong> and{" "}
              <strong className="text-slate-700">auditor</strong> roles.
            </div>
          </div>
        </div>
      ) : (
        <div className="card-3d rounded-3xl p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-1">
            Role Workspace Active ({role})
          </h3>
          <p className="text-sm text-slate-500">
            Use the left navigation sidebar to manage your permitted retail
            workflows. Executive financial aggregates are protected by backend
            RBAC policies.
          </p>
        </div>
      )}
    </div>
  );
}
