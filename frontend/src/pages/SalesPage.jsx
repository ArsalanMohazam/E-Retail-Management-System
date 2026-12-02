import { useCallback, useEffect, useState } from "react";
import {
  ShoppingBag,
  Plus,
  RefreshCw,
  Search,
  RotateCcw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  X,
} from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const formatCurrency = (val) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(val || 0));

const createEmptyLineItem = (products = []) => {
  const firstAvailable = products.find(
    (p) => Number(p.stock ?? p.quantity ?? 0) > 0,
  );
  return {
    productId: firstAvailable?._id || products[0]?._id || "",
    quantity: 1,
  };
};

export default function SalesPage() {
  const { role } = useAuth();
  const canCreateSale = role === "admin" || role === "seller";
  const canRefundSale = role === "admin" || role === "seller";

  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Create Sale Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [items, setItems] = useState([{ productId: "", quantity: 1 }]);
  const [submittingSale, setSubmittingSale] = useState(false);
  const [refundingId, setRefundingId] = useState("");

  const loadSalesAndProducts = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");

    try {
      const [salesRes, productsRes] = await Promise.all([
        api.get("/sales"),
        api.get("/products"),
      ]);

      const salesList = Array.isArray(salesRes.data)
        ? salesRes.data
        : salesRes.data?.sales || salesRes.data?.data || [];
      const productsList = Array.isArray(productsRes.data)
        ? productsRes.data
        : productsRes.data?.products || productsRes.data?.data || [];

      setSales(salesList);
      setProducts(productsList);
    } catch (err) {
      setErrorMsg(err?.message || "Failed to load sales records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSalesAndProducts();
  }, [loadSalesAndProducts]);

  const openNewSaleModal = () => {
    setCustomerName("Walk-in Customer");
    setPaymentMethod("cash");
    setItems([createEmptyLineItem(products)]);
    setErrorMsg("");
    setSuccessMsg("");
    setModalOpen(true);
  };

  const addLineItem = () => {
    setItems((prev) => [...prev, createEmptyLineItem(products)]);
  };

  const removeLineItem = (idx) => {
    setItems((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev,
    );
  };

  const updateLineItem = (idx, field, value) => {
    setItems((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row)),
    );
  };

  const getProductUnitPrice = (product) =>
    Number(product?.retailPrice ?? product?.price ?? 0);

  const draftSubtotal = items.reduce((sum, row) => {
    const prod = products.find((p) => p._id === row.productId);
    const qty = Math.max(0, Number(row.quantity || 0));
    return sum + getProductUnitPrice(prod) * qty;
  }, 0);

  const handleCreateSale = async (e) => {
    e.preventDefault();
    setSubmittingSale(true);
    setErrorMsg("");
    setSuccessMsg("");

    const payloadItems = items
      .filter((row) => row.productId && Number(row.quantity) > 0)
      .map((row) => ({
        productId: row.productId,
        quantity: Number(row.quantity),
      }));

    if (payloadItems.length === 0) {
      setErrorMsg("Please select at least one product with valid quantity.");
      setSubmittingSale(false);
      return;
    }

    try {
      await api.post("/sales", {
        customerName: customerName.trim() || "Walk-in Customer",
        paymentMethod,
        items: payloadItems,
      });

      setSuccessMsg("Sale invoice recorded and inventory updated.");
      setModalOpen(false);
      await loadSalesAndProducts();
    } catch (err) {
      setErrorMsg(err?.message || "Failed to record sale.");
    } finally {
      setSubmittingSale(false);
    }
  };

  const handleRefundSale = async (saleId, invoiceLabel) => {
    if (!saleId) return;
    setRefundingId(saleId);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await api.post(`/sales/${saleId}/refund`);
      setSuccessMsg(`Refunded invoice ${invoiceLabel} and restored stock.`);
      await loadSalesAndProducts();
    } catch (err) {
      setErrorMsg(err?.message || "Unable to refund this sale.");
    } finally {
      setRefundingId("");
    }
  };

  const filteredSales = sales.filter((sale) => {
    const matchesStatus =
      statusFilter === "all" || (sale.status || "completed") === statusFilter;

    const q = searchQuery.trim().toLowerCase();
    const invoice = (sale.invoiceNumber || sale._id || "").toLowerCase();
    const customer = (sale.customerName || "").toLowerCase();
    const matchesSearch = !q || invoice.includes(q) || customer.includes(q);

    return matchesStatus && matchesSearch;
  });

  const getSaleTotal = (sale) => {
    if (typeof sale.totalAmount === "number") return sale.totalAmount;
    if (typeof sale.total === "number") return sale.total;
    if (Array.isArray(sale.items)) {
      return sale.items.reduce(
        (acc, it) =>
          acc +
          Number(it.unitPrice ?? it.price ?? it.retailPrice ?? 0) *
            Number(it.quantity ?? 0),
        0,
      );
    }
    return 0;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Checkout & Order Ledger
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Sales & Refunds
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Create retail invoices, monitor payment methods, and process stock
            refunds.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadSalesAndProducts}
            disabled={loading}
            className="card-3d px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:text-slate-900 inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span>Sync</span>
          </button>

          {canCreateSale && (
            <button
              type="button"
              onClick={openNewSaleModal}
              className="btn-3d-primary text-white px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Sale</span>
            </button>
          )}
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

      {/* Search & Status Filter */}
      <div className="card-3d rounded-2xl p-4 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search invoice or customer..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2">
          {["all", "completed", "refunded"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition cursor-pointer ${
                statusFilter === st
                  ? "btn-3d-primary text-white border-transparent"
                  : "well-3d border-slate-200/70 text-slate-600 hover:text-slate-900"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Sales Table Card */}
      <div className="card-3d rounded-3xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-bold text-slate-900">Sales Invoices</h3>
          </div>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold tabular-nums">
            {filteredSales.length} invoices
          </span>
        </div>

        {loading ? (
          <div className="well-3d rounded-2xl p-8 text-center text-sm text-slate-500">
            Loading sales invoices...
          </div>
        ) : filteredSales.length === 0 ? (
          <div className="well-3d rounded-2xl p-8 text-center text-sm text-slate-500">
            No sales records match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Invoice</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4">Status</th>
                  {canRefundSale && (
                    <th className="py-3 pl-4 text-right">Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredSales.map((sale) => {
                  const status = sale.status || "completed";
                  const invoiceLabel =
                    sale.invoiceNumber || sale._id?.slice(-8);
                  return (
                    <tr key={sale._id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 pr-4 font-bold text-slate-900 tabular-nums">
                        {invoiceLabel}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {sale.customerName || "Walk-in Customer"}
                      </td>
                      <td className="py-3.5 px-4 uppercase text-xs font-semibold text-slate-600">
                        {sale.paymentMethod || "cash"}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-900 tabular-nums">
                        {formatCurrency(getSaleTotal(sale))}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold capitalize ${
                            status === "refunded"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      {canRefundSale && (
                        <td className="py-3.5 pl-4 text-right">
                          {status !== "refunded" ? (
                            <button
                              type="button"
                              disabled={refundingId === sale._id}
                              onClick={() =>
                                handleRefundSale(sale._id, invoiceLabel)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-semibold text-rose-700 transition disabled:opacity-50 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>
                                {refundingId === sale._id
                                  ? "Refunding..."
                                  : "Refund"}
                              </span>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Refunded
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create New Sale Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-2xl card-3d rounded-3xl p-6 sm:p-7 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  Point of Sale Checkout
                </span>
                <h3 className="text-xl font-extrabold text-slate-900">
                  Create Sale Invoice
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

            <form onSubmit={handleCreateSale} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Walk-in Customer"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  >
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="bank_transfer">Bank Transfer</option>
                  </select>
                </div>
              </div>

              {/* Line Items */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Line Items
                  </label>
                  <button
                    type="button"
                    onClick={addLineItem}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                  >
                    + Add Item Row
                  </button>
                </div>

                {items.map((row, idx) => {
                  const selectedProd = products.find(
                    (p) => p._id === row.productId,
                  );
                  const availStock = Number(
                    selectedProd?.stock ?? selectedProd?.quantity ?? 0,
                  );

                  return (
                    <div
                      key={idx}
                      className="well-3d rounded-2xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                    >
                      <div className="sm:col-span-7">
                        <select
                          value={row.productId}
                          onChange={(e) =>
                            updateLineItem(idx, "productId", e.target.value)
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm"
                        >
                          <option value="">Select product...</option>
                          {products.map((prod) => {
                            const st = Number(prod.stock ?? prod.quantity ?? 0);
                            return (
                              <option key={prod._id} value={prod._id}>
                                {prod.name} ({st} in stock •{" "}
                                {formatCurrency(getProductUnitPrice(prod))})
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <input
                          type="number"
                          min="1"
                          max={availStock > 0 ? availStock : undefined}
                          value={row.quantity}
                          onChange={(e) =>
                            updateLineItem(idx, "quantity", e.target.value)
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm tabular-nums"
                        />
                      </div>

                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeLineItem(idx)}
                          disabled={items.length === 1}
                          className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Estimated Total */}
              <div className="well-3d rounded-2xl p-4 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Estimated Invoice Total
                </span>
                <span className="text-xl font-extrabold text-slate-900 tabular-nums">
                  {formatCurrency(draftSubtotal)}
                </span>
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
                  disabled={submittingSale}
                  className="btn-3d-primary text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {submittingSale ? "Processing..." : "Complete Sale"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
