import { useCallback, useEffect, useState } from "react";
import {
  Truck,
  Plus,
  RefreshCw,
  Search,
  Ban,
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

const createPurchaseRow = (products = []) => {
  const first = products[0];
  return {
    productId: first?._id || "",
    quantity: 1,
    unitCost: first?.costPrice ?? first?.cost ?? "",
  };
};

export default function PurchasesPage() {
  const { role } = useAuth();
  const canManagePurchases = role === "admin" || role === "purchaser";

  const [purchases, setPurchases] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Create Purchase Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [supplierName, setSupplierName] = useState("");
  const [items, setItems] = useState([
    { productId: "", quantity: 1, unitCost: "" },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState("");

  const loadPurchasesAndProducts = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");

    try {
      const [purchasesRes, productsRes] = await Promise.all([
        api.get("/purchases"),
        api.get("/products"),
      ]);

      const purchaseList = Array.isArray(purchasesRes.data)
        ? purchasesRes.data
        : purchasesRes.data?.purchases || purchasesRes.data?.data || [];
      const productList = Array.isArray(productsRes.data)
        ? productsRes.data
        : productsRes.data?.products || productsRes.data?.data || [];

      setPurchases(purchaseList);
      setProducts(productList);
    } catch (err) {
      setErrorMsg(err?.message || "Failed to load purchase records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPurchasesAndProducts();
  }, [loadPurchasesAndProducts]);

  const openNewPurchaseModal = () => {
    setSupplierName("");
    setItems([createPurchaseRow(products)]);
    setErrorMsg("");
    setSuccessMsg("");
    setModalOpen(true);
  };

  const addPurchaseRow = () => {
    setItems((prev) => [...prev, createPurchaseRow(products)]);
  };

  const removePurchaseRow = (idx) => {
    setItems((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev,
    );
  };

  const updatePurchaseRow = (idx, field, value) => {
    setItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (field === "productId") {
          const found = products.find((p) => p._id === value);
          const defaultCost = found?.costPrice ?? found?.cost ?? row.unitCost;
          return { ...row, productId: value, unitCost: defaultCost };
        }
        return { ...row, [field]: value };
      }),
    );
  };

  const draftTotalCost = items.reduce((sum, row) => {
    const qty = Math.max(0, Number(row.quantity || 0));
    const cost = Math.max(0, Number(row.unitCost || 0));
    return sum + qty * cost;
  }, 0);

  const handleCreatePurchase = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    const payloadItems = items
      .filter((row) => row.productId && Number(row.quantity) > 0)
      .map((row) => ({
        productId: row.productId,
        quantity: Number(row.quantity),
        unitCost: Number(row.unitCost || 0),
      }));

    if (payloadItems.length === 0) {
      setErrorMsg("Please select at least one product and quantity.");
      setSubmitting(false);
      return;
    }

    try {
      await api.post("/purchases", {
        supplierName: supplierName.trim() || "Wholesale Supplier",
        items: payloadItems,
      });

      setSuccessMsg("Purchase restock recorded and inventory updated.");
      setModalOpen(false);
      await loadPurchasesAndProducts();
    } catch (err) {
      setErrorMsg(err?.message || "Failed to record purchase.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelPurchase = async (purchaseId, label) => {
    if (!purchaseId) return;
    setCancellingId(purchaseId);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await api.patch(`/purchases/${purchaseId}/cancel`);
      setSuccessMsg(`Purchase ${label} marked as cancelled.`);
      await loadPurchasesAndProducts();
    } catch (err) {
      setErrorMsg(err?.message || "Unable to cancel this purchase.");
    } finally {
      setCancellingId("");
    }
  };

  const filteredPurchases = purchases.filter((po) => {
    const st = (po.status || "completed").toLowerCase();
    const matchesStatus = statusFilter === "all" || st === statusFilter;

    const q = searchQuery.trim().toLowerCase();
    const ref = (
      po.purchaseNumber ||
      po.referenceNumber ||
      po._id ||
      ""
    ).toLowerCase();
    const supplier = (po.supplierName || "").toLowerCase();
    const matchesSearch = !q || ref.includes(q) || supplier.includes(q);

    return matchesStatus && matchesSearch;
  });

  const getPurchaseTotal = (po) => {
    if (typeof po.totalCost === "number") return po.totalCost;
    if (typeof po.totalAmount === "number") return po.totalAmount;
    if (Array.isArray(po.items)) {
      return po.items.reduce(
        (acc, it) =>
          acc +
          Number(it.unitCost ?? it.costPrice ?? it.cost ?? 0) *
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
            Supply & Restock Batches
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Purchases & Restock
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Log supplier inventory restocks, track unit costs, and handle
            cancellations.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadPurchasesAndProducts}
            disabled={loading}
            className="card-3d px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:text-slate-900 inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span>Sync</span>
          </button>

          {canManagePurchases && (
            <button
              type="button"
              onClick={openNewPurchaseModal}
              className="btn-3d-primary text-white px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Purchase</span>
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

      {/* Search & Filter Bar */}
      <div className="card-3d rounded-2xl p-4 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search supplier or batch ID..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2">
          {["all", "completed", "cancelled"].map((st) => (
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

      {/* Purchases Table Card */}
      <div className="card-3d rounded-3xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-bold text-slate-900">
              Purchase Orders
            </h3>
          </div>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold tabular-nums">
            {filteredPurchases.length} batches
          </span>
        </div>

        {loading ? (
          <div className="well-3d rounded-2xl p-8 text-center text-sm text-slate-500">
            Loading purchase batches...
          </div>
        ) : filteredPurchases.length === 0 ? (
          <div className="well-3d rounded-2xl p-8 text-center text-sm text-slate-500">
            No purchase batches match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Batch Ref</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4 text-right">Total Cost</th>
                  <th className="py-3 px-4">Status</th>
                  {canManagePurchases && (
                    <th className="py-3 pl-4 text-right">Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredPurchases.map((po) => {
                  const status = (po.status || "completed").toLowerCase();
                  const refLabel =
                    po.purchaseNumber ||
                    po.referenceNumber ||
                    po._id?.slice(-8);
                  const isCancelled = status === "cancelled";

                  return (
                    <tr key={po._id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 pr-4 font-bold text-slate-900 tabular-nums">
                        {refLabel}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {po.supplierName || "Wholesale Supplier"}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-900 tabular-nums">
                        {formatCurrency(getPurchaseTotal(po))}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold capitalize ${
                            isCancelled
                              ? "bg-rose-100 text-rose-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      {canManagePurchases && (
                        <td className="py-3.5 pl-4 text-right">
                          {!isCancelled ? (
                            <button
                              type="button"
                              disabled={cancellingId === po._id}
                              onClick={() =>
                                handleCancelPurchase(po._id, refLabel)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-semibold text-rose-700 transition disabled:opacity-50 cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>
                                {cancellingId === po._id
                                  ? "Cancelling..."
                                  : "Cancel"}
                              </span>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Cancelled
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

      {/* Create Purchase Modal */}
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
                  Inventory Restock
                </span>
                <h3 className="text-xl font-extrabold text-slate-900">
                  Record Purchase Batch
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

            <form onSubmit={handleCreatePurchase} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Supplier Name
                </label>
                <input
                  type="text"
                  required
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder="Lenovo Distribution Hub"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Restock Items
                  </label>
                  <button
                    type="button"
                    onClick={addPurchaseRow}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                  >
                    + Add Item Row
                  </button>
                </div>

                {items.map((row, idx) => (
                  <div
                    key={idx}
                    className="well-3d rounded-2xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                  >
                    <div className="sm:col-span-5">
                      <select
                        value={row.productId}
                        onChange={(e) =>
                          updatePurchaseRow(idx, "productId", e.target.value)
                        }
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm"
                      >
                        <option value="">Select product...</option>
                        {products.map((prod) => (
                          <option key={prod._id} value={prod._id}>
                            {prod.name} ({prod.sku || "SKU"})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <input
                        type="number"
                        min="1"
                        placeholder="Qty"
                        value={row.quantity}
                        onChange={(e) =>
                          updatePurchaseRow(idx, "quantity", e.target.value)
                        }
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm tabular-nums"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Cost"
                        value={row.unitCost}
                        onChange={(e) =>
                          updatePurchaseRow(idx, "unitCost", e.target.value)
                        }
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm tabular-nums"
                      />
                    </div>

                    <div className="sm:col-span-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removePurchaseRow(idx)}
                        disabled={items.length === 1}
                        className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                        title="Remove row"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="well-3d rounded-2xl p-4 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Total Batch Cost
                </span>
                <span className="text-xl font-extrabold text-slate-900 tabular-nums">
                  {formatCurrency(draftTotalCost)}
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
                  disabled={submitting}
                  className="btn-3d-primary text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? "Saving..." : "Record Purchase"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
