import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Edit3,
  Package,
  AlertTriangle,
  CheckCircle2,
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

const EMPTY_FORM = {
  name: "",
  sku: "",
  category: "General",
  costPrice: "",
  retailPrice: "",
  stock: "",
  lowStockThreshold: "5",
};

export default function ProductsPage() {
  const { role } = useAuth();
  const canManageProducts = role === "admin" || role === "purchaser";

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Modal state for Create / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await api.get("/products");
      const list = Array.isArray(res.data)
        ? res.data
        : res.data?.products || res.data?.data || [];
      setProducts(list);
    } catch (err) {
      setErrorMsg(err?.message || "Unable to load products.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormData(EMPTY_FORM);
    setErrorMsg("");
    setSuccessMsg("");
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name || "",
      sku: product.sku || "",
      category: product.category || "General",
      costPrice: product.costPrice ?? product.cost ?? "",
      retailPrice: product.retailPrice ?? product.price ?? "",
      stock: product.stock ?? product.quantity ?? 0,
      lowStockThreshold: product.lowStockThreshold ?? 5,
    });
    setErrorMsg("");
    setSuccessMsg("");
    setModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    setSuccessMsg("");

    const payload = {
      name: formData.name.trim(),
      sku: formData.sku.trim().toUpperCase(),
      category: formData.category.trim() || "General",
      costPrice: Number(formData.costPrice),
      retailPrice: Number(formData.retailPrice),
      stock: Number(formData.stock),
      lowStockThreshold: Number(formData.lowStockThreshold || 5),
    };

    try {
      if (editingProduct?._id) {
        await api.patch(`/products/${editingProduct._id}`, payload);
        setSuccessMsg(`Updated "${payload.name}" successfully.`);
      } else {
        await api.post("/products", payload);
        setSuccessMsg(`Created product "${payload.name}" successfully.`);
      }
      setModalOpen(false);
      await fetchProducts();
    } catch (err) {
      setErrorMsg(err?.message || "Failed to save product.");
    } finally {
      setSaving(false);
    }
  };

  const filteredProducts = products.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    const name = (item.name || "").toLowerCase();
    const sku = (item.sku || "").toLowerCase();
    const category = (item.category || "").toLowerCase();
    const matchesSearch =
      !q || name.includes(q) || sku.includes(q) || category.includes(q);

    const stockQty = Number(item.stock ?? item.quantity ?? 0);
    const threshold = Number(item.lowStockThreshold ?? 5);
    const matchesLowStock = !lowStockOnly || stockQty <= threshold;

    return matchesSearch && matchesLowStock;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Catalog & Stock Control
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Products & Inventory
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Track SKU availability, retail & cost pricing, and low-stock
            thresholds.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchProducts}
            disabled={loading}
            className="card-3d px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:text-slate-900 inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span>Sync</span>
          </button>

          {canManageProducts && (
            <button
              type="button"
              onClick={openCreateModal}
              className="btn-3d-primary text-white px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Product</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banners */}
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
            placeholder="Search by name, SKU, or category..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
        </div>

        <button
          type="button"
          onClick={() => setLowStockOnly((prev) => !prev)}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition cursor-pointer ${
            lowStockOnly
              ? "bg-amber-100 border-amber-300 text-amber-800"
              : "well-3d border-slate-200/70 text-slate-600 hover:text-slate-900"
          }`}
        >
          {lowStockOnly ? "Showing Low Stock" : "Filter Low Stock"}
        </button>
      </div>

      {/* Products Table Card */}
      <div className="card-3d rounded-3xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-bold text-slate-900">Catalog Items</h3>
          </div>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold tabular-nums">
            {filteredProducts.length} items
          </span>
        </div>

        {loading ? (
          <div className="well-3d rounded-2xl p-8 text-center text-sm text-slate-500">
            Loading catalog items...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="well-3d rounded-2xl p-8 text-center text-sm text-slate-500">
            No matching products found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Product</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Retail</th>
                  <th className="py-3 px-4 text-right">Stock</th>
                  <th className="py-3 px-4">Status</th>
                  {canManageProducts && (
                    <th className="py-3 pl-4 text-right">Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredProducts.map((item) => {
                  const stockQty = Number(item.stock ?? item.quantity ?? 0);
                  const threshold = Number(item.lowStockThreshold ?? 5);
                  const isOut = stockQty <= 0;
                  const isLow = !isOut && stockQty <= threshold;

                  return (
                    <tr key={item._id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 pr-4 font-bold text-slate-900">
                        {item.name}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                        {item.sku || "—"}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {item.category || "General"}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(item.retailPrice ?? item.price)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-900 tabular-nums">
                        {stockQty}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${
                            isOut
                              ? "bg-rose-100 text-rose-700"
                              : isLow
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {isOut
                            ? "Out of Stock"
                            : isLow
                              ? "Low Stock"
                              : "In Stock"}
                        </span>
                      </td>
                      {canManageProducts && (
                        <td className="py-3.5 pl-4 text-right">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:text-indigo-700 transition cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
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

      {/* Create / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg card-3d rounded-3xl p-6 sm:p-7">
            <div className="flex items-center justify-between mb-5">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  {editingProduct ? "Update SKU" : "Add New SKU"}
                </span>
                <h3 className="text-xl font-extrabold text-slate-900">
                  {editingProduct ? "Edit Product" : "Create Product"}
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

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="ThinkPad T14 Gen 4"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    SKU Code
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.sku}
                    onChange={(e) =>
                      setFormData({ ...formData, sku: e.target.value })
                    }
                    placeholder="LNV-T14-G4"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value })
                    }
                    placeholder="Laptops"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Cost Price ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.costPrice}
                    onChange={(e) =>
                      setFormData({ ...formData, costPrice: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Retail Price ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.retailPrice}
                    onChange={(e) =>
                      setFormData({ ...formData, retailPrice: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.stock}
                    onChange={(e) =>
                      setFormData({ ...formData, stock: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Low Stock Alert At
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.lowStockThreshold}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        lowStockThreshold: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-3d-primary text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Save Changes"
                      : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
