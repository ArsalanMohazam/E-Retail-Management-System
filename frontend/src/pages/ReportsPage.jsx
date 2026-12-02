import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  RefreshCw,
  DollarSign,
  TrendingUp,
  Package,
  ShieldAlert,
} from "lucide-react";
import api from "../api/axios";

const formatCurrency = (val) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));

export default function ReportsPage() {
  const [overview, setOverview] = useState(null);
  const [salesReport, setSalesReport] = useState(null);
  const [inventoryReport, setInventoryReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");

    try {
      const [overviewRes, salesRes, invRes] = await Promise.allSettled([
        api.get("/reports/overview"),
        api.get("/reports/sales"),
        api.get("/reports/inventory"),
      ]);

      if (overviewRes.status === "fulfilled") {
        setOverview(overviewRes.value.data);
      }
      if (salesRes.status === "fulfilled") {
        setSalesReport(salesRes.value.data);
      }
      if (invRes.status === "fulfilled") {
        setInventoryReport(invRes.value.data);
      }

      if (
        overviewRes.status === "rejected" &&
        salesRes.status === "rejected" &&
        invRes.status === "rejected"
      ) {
        setErrorMsg(
          overviewRes.reason?.message || "Failed to load report analytics.",
        );
      }
    } catch (err) {
      setErrorMsg(err?.message || "Unexpected error loading reports.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const kpis = overview?.kpis || {};
  const inventorySummary = overview?.inventory || {};

  const topProducts = Array.isArray(salesReport?.topProducts)
    ? salesReport.topProducts
    : Array.isArray(salesReport?.products)
      ? salesReport.products
      : [];

  const salesByPayment = Array.isArray(salesReport?.byPaymentMethod)
    ? salesReport.byPaymentMethod
    : Array.isArray(salesReport?.paymentBreakdown)
      ? salesReport.paymentBreakdown
      : [];

  const stockItems = Array.isArray(inventoryReport?.items)
    ? inventoryReport.items
    : Array.isArray(inventoryReport?.products)
      ? inventoryReport.products
      : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Aggregation & Audit Intelligence
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Reports & Analytics
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Consolidated revenue cashflow, payment breakdowns, and stock
            valuation metrics.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchReports}
          disabled={loading}
          className="btn-3d-primary text-white px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 self-start sm:self-auto disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          <span>{loading ? "Aggregating..." : "Refresh Reports"}</span>
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex items-center gap-2.5 text-rose-700 text-sm font-medium">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Top Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="card-3d rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Gross Revenue
            </span>
            <DollarSign className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
            {formatCurrency(kpis.totalRevenue)}
          </p>
          <p className="text-xs text-slate-500 mt-2 tabular-nums">
            Refunded Invoices:{" "}
            <strong className="text-rose-600">
              {kpis.refundedOrders ?? 0}
            </strong>
          </p>
        </div>

        <div className="card-3d rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Purchase Outflow
            </span>
            <TrendingUp className="w-5 h-5 text-amber-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
            {formatCurrency(kpis.totalPurchaseSpend)}
          </p>
          <p className="text-xs text-slate-500 mt-2 tabular-nums">
            Cancelled POs:{" "}
            <strong className="text-slate-700">
              {kpis.cancelledPurchasesCount ?? 0}
            </strong>
          </p>
        </div>

        <div className="card-3d rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Net Operating Cashflow
            </span>
            <BarChart3 className="w-5 h-5 text-indigo-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
            {formatCurrency(kpis.netOperatingCashflow)}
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
              Stock Retail Value
            </span>
            <Package className="w-5 h-5 text-purple-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
            {formatCurrency(inventorySummary.inventoryRetailValue)}
          </p>
          <p className="text-xs text-slate-500 mt-2 tabular-nums">
            Cost Basis:{" "}
            <strong className="text-slate-700">
              {formatCurrency(inventorySummary.inventoryCostValue)}
            </strong>
          </p>
        </div>
      </div>

      {/* Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Payment Method Breakdown (5 cols) */}
        <div className="lg:col-span-5 card-3d rounded-3xl p-6 space-y-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Payment Methods
            </h3>
            <p className="text-xs text-slate-500">
              Volume & totals grouped by settlement channel
            </p>
          </div>

          {salesByPayment.length === 0 ? (
            <div className="well-3d rounded-2xl p-6 text-sm text-slate-500 text-center">
              No payment method breakdown data returned yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {salesByPayment.map((entry, idx) => (
                <div
                  key={entry._id || entry.method || idx}
                  className="well-3d rounded-2xl p-3.5 flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      {entry._id || entry.method || "Method"}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      Orders: {entry.count ?? entry.orders ?? 0}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                    {formatCurrency(entry.total ?? entry.totalAmount ?? 0)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Products / Stock Valuation (7 cols) */}
        <div className="lg:col-span-7 card-3d rounded-3xl p-6 space-y-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {topProducts.length > 0
                ? "Top Performing Products"
                : "Inventory Valuation Ledger"}
            </h3>
            <p className="text-xs text-slate-500">
              {topProducts.length > 0
                ? "Highest unit volume & revenue contributors"
                : "Current SKU stock counts and retail valuation"}
            </p>
          </div>

          {topProducts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 pr-3">Product</th>
                    <th className="py-2.5 px-3 text-right">Units Sold</th>
                    <th className="py-2.5 pl-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {topProducts.map((prod, i) => (
                    <tr key={prod._id || prod.productId || i}>
                      <td className="py-3 pr-3 font-semibold text-slate-900">
                        {prod.name || prod.productName || "Item"}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-slate-700 tabular-nums">
                        {prod.totalQuantity ?? prod.quantitySold ?? 0}
                      </td>
                      <td className="py-3 pl-3 text-right font-bold text-slate-900 tabular-nums">
                        {formatCurrency(prod.totalRevenue ?? prod.revenue ?? 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : stockItems.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 pr-3">Product</th>
                    <th className="py-2.5 px-3 text-right">Stock</th>
                    <th className="py-2.5 pl-3 text-right">Retail Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {stockItems.map((it, i) => {
                    const qty = Number(it.stock ?? it.quantity ?? 0);
                    const price = Number(it.retailPrice ?? it.price ?? 0);
                    return (
                      <tr key={it._id || i}>
                        <td className="py-3 pr-3 font-semibold text-slate-900">
                          {it.name}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-slate-700 tabular-nums">
                          {qty}
                        </td>
                        <td className="py-3 pl-3 text-right font-bold text-slate-900 tabular-nums">
                          {formatCurrency(qty * price)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="well-3d rounded-2xl p-6 text-sm text-slate-500 text-center">
              All overview KPIs are active above. Add more completed sales or
              stock items to expand breakdown tables.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
