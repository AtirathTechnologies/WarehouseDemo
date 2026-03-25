import { useEffect, useMemo, useState, useRef } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { api } from "../api/api";

/* ===============================
   CONSTANTS
================================ */
const PER_PAGE = 4;

/* ===============================
   MAIN COMPONENT
================================ */
export default function StockOut() {
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [stockOut, setStockOut] = useState([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);

  // Track which rows are expanded
  const [expandedRows, setExpandedRows] = useState({});

  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  // Scanner states
  const videoRef = useRef(null);
  const codeReader = useRef(null);
  const [scannerActive, setScannerActive] = useState(false);

  const [availableQty, setAvailableQty] = useState(0);

  const [form, setForm] = useState({
    productId: "",
    brand: "",
    warehouse: "",
    quantity: "",
    batch: "",
    invoice: "",
    reason: "",
    remarks: ""
  });

  /* ===============================
     REALTIME LISTENERS
  ================================ */
  useEffect(() => {
    loadProducts();
    loadWarehouses();
    loadStockOut();
  }, []);

  const loadProducts = async () => {
    try {
      const data = await api.getProducts();
      setProducts(data.sort((a, b) => a.name.localeCompare(b.name)));
    } catch (err) {
      console.error("Failed to load products:", err);
    }
  };

  const loadWarehouses = async () => {
    try {
      const data = await api.getWarehouses();
      setWarehouses(data.sort((a, b) => a.name.localeCompare(b.name)));
    } catch (err) {
      console.error("Failed to load warehouses:", err);
    }
  };

  const loadStockOut = async () => {
    try {
      const data = await api.getStockOut();
      console.log("📦 STOCK OUT TABLE DATA:", data);
      setStockOut(data);
    } catch (err) {
      console.error("Failed to load stock out:", err);
    }
  };

  /* ===============================
     BARCODE SCANNER FUNCTIONS
  ================================ */
  const fetchStockByBarcode = async (barcode) => {

    console.log("📦 Barcode scanned:", barcode);

    const data = await api.getStockInByBarcode(barcode);

    console.log("📦 Barcode API response:", data);

    if (!data) {
      alert("Barcode not found");
      return;
    }

    console.log("📦 Category from API:", data.category);

    setForm({
      productId: data.product_id,
      productName: data.product_name,
      brand: data.brand_name,
      sku: data.sku,
      category: data.category,
      warehouse: data.warehouse,
      unit: data.unit,
      batch: data.batch,
      invoice: data.invoice,
      quantity: "",
      reason: "",
      remarks: ""
    });

    console.log("📦 Form state after barcode:", {
      category: data.category,
      batch: data.batch,
      invoice: data.invoice
    });

    setAvailableQty(data.quantity);
  };

  const startCameraScanner = async () => {
    codeReader.current = new BrowserMultiFormatReader();

    try {
      const devices = await BrowserMultiFormatReader.listVideoInputDevices();

      if (!devices.length) {
        alert("No camera found");
        return;
      }

      setScannerActive(true);

      codeReader.current.decodeFromVideoDevice(
        devices[0].deviceId,
        videoRef.current,
        (result) => {
          if (!result) return;

          const barcodeText = result.getText();
          fetchStockByBarcode(barcodeText);
          stopCameraScanner();
        }
      );
    } catch (err) {
      console.error("Camera error:", err);
      alert("Failed to access camera");
      setScannerActive(false);
    }
  };

  const stopCameraScanner = () => {
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    }
    setScannerActive(false);
  };

  /* ===============================
     AUTO PRODUCT FILL
  ================================ */
  useEffect(() => {
  const product = products.find(p => p.id === form.productId);

  if (!product) return;

  setForm(prev => ({
    ...prev,
    category: product.category || "",
    unit: product.unit || ""
  }));

}, [form.productId]);

  /* ===============================
     TOGGLE ROW EXPANSION
  ================================ */
  const toggleRowExpansion = (id) => {
    setExpandedRows(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  /* ===============================
     FILTER + PAGINATION
  ================================ */
  const filtered = useMemo(() => {
    let data = [...stockOut];

    if (search) {
      data = data.filter(d =>
        [d.productName, d.sku, d.reference, d.reason]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase())
      );
    }

    if (category !== "all") {
      data = data.filter(d => d.category === category);
    }

    return data;
  }, [stockOut, search, category]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const pageData = filtered.slice(
    (page - 1) * PER_PAGE,
    page * PER_PAGE
  );

  /* ===============================
     SAVE STOCK OUT
  ================================ */
  const saveStockOut = async () => {
    if (!form.productId || !form.warehouse || !form.quantity || !form.reason) {
      alert("Please fill required fields");
      return;
    }

    try {
      setSaving(true);

      const product = products.find(p => String(p.id) === String(form.productId));

      const payload = {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        category: product.category,
        brand: form.brand,
        warehouse: form.warehouse,
        quantity: Number(form.quantity),
        unit: form.unit,
        reason: form.reason,
        batch: form.batch,
        invoice: form.invoice,
        remarks: form.remarks
      };

      await api.addStockOut(payload);

      alert("Stock Out saved successfully");

      setShowModal(false);
      setForm({
        productId: "",
        brand: "",
        category: "",
        warehouse: "",
        quantity: "",
        unit: "",
        reason: "",
        batch: "",
        invoice: "",
        remarks: ""
      });

      loadStockOut();

    } catch (err) {
      console.error(err);
      alert("Failed to save stock out");
    } finally {
      setSaving(false);
    }
  };

  /* ===============================
     RENDER
  ================================ */
  return (
    <div className="space-y-6 p-4">
      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Stock Out</h1>
        <p className="text-gray-600 mt-1">Track outgoing inventory and issues</p>
      </div>

      {/* FIXED TOOLBAR - StockOut Version */}
      <div className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">

          {/* SEARCH */}
          <div className="flex-1">
            <div className="relative">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <input
                className="w-full pl-10 pr-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Search products, SKU, reason..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* ACTIONS */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3 lg:flex-nowrap">
            <select
              className="w-full sm:w-auto px-4 py-2.5 border rounded-lg bg-white"
              value={category}
              onChange={e => setCategory(e.target.value)}
            >
              <option value="all">All Categories</option>
              {[...new Set(stockOut.map(s => s.category))].map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <button className="w-full sm:w-auto px-4 py-2.5 border rounded-lg hover:bg-gray-50">
              Filter
            </button>

            <button className="w-full sm:w-auto px-4 py-2.5 border rounded-lg hover:bg-gray-50">
              Export
            </button>

            <button
              onClick={() => setShowModal(true)}
              className="col-span-2 sm:col-span-1 w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-lg flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              </svg>
              Stock Out
            </button>
          </div>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[1000px]">
            <table className="w-full">
              <thead className="bg-blue-600">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase">DATE</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase">PRODUCT NAME</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase">BRAND</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase">SKU</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase">WAREHOUSE</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase">QUANTITY</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase">UNIT</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase">REASON</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase">DETAILS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {pageData.length > 0 ? (
                  pageData.map(s => (
                    <>
                      <tr key={s.id} className="hover:bg-blue-50">

                        <td className="px-5 py-4">
                          {new Date(s.created_at).toLocaleDateString("en-IN")}
                        </td>

                        <td className="px-5 py-4 font-medium">
                          {s.productName}
                        </td>

                        <td className="px-5 py-4">
                          {s.brand || "—"}
                        </td>

                        <td className="px-5 py-4 font-mono">
                          {s.sku}
                        </td>

                        <td className="px-5 py-4">
                          {s.warehouse}
                        </td>

                        <td className="px-5 py-4 font-medium">
                          {s.quantity}
                        </td>

                        <td className="px-5 py-4">
                          {s.unit}
                        </td>

                        <td className="px-5 py-4">
                          {s.reason}
                        </td>

                        <td className="px-5 py-4">
                          <button
                            onClick={() => toggleRowExpansion(s.id)}
                            className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center gap-1"
                          >
                            {expandedRows[s.id] ? "Hide details" : "Load more"}

                            <svg
                              className={`w-4 h-4 transform transition-transform ${expandedRows[s.id] ? "rotate-180" : ""}`}
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                        </td>

                      </tr>

                      {/* EXPANDED DETAILS ROW */}
                      {expandedRows[s.id] && (
                        <tr className="bg-gray-50">
                          <td colSpan="9" className="px-5 py-4">

                            <div className="bg-white p-5 rounded-lg border">

                              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">

                                <div>
                                  <span className="text-xs text-gray-500">Category</span>
                                  <p className="text-sm font-medium">{s.category || "N/A"}</p>
                                </div>

                                <div>
                                  <span className="text-xs text-gray-500">Batch</span>
                                  <p className="text-sm font-medium">{s.batch || "N/A"}</p>
                                </div>

                                <div>
                                  <span className="text-xs text-gray-500">Invoice</span>
                                  <p className="text-sm font-medium">{s.invoice || "N/A"}</p>
                                </div>

                                <div>
                                  <span className="text-xs text-gray-500">Remarks</span>
                                  <p className="text-sm font-medium">{s.remarks || "N/A"}</p>
                                </div>

                              </div>

                            </div>

                          </td>
                        </tr>
                      )}
                    </>
                  ))
                ) : (
                  <tr>
                    <td colSpan="9" className="px-5 py-8 text-center">
                      <div className="flex flex-col items-center justify-center text-gray-500">
                        <svg className="w-12 h-12 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-lg font-medium">No stock out records found</p>
                        <p className="text-sm mt-1">Try adjusting your search or add a new stock out</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* PAGINATION */}
      <div className="flex justify-between items-center">
        <div className="text-sm text-gray-600">
          Showing {(page - 1) * PER_PAGE + 1} to {Math.min(page * PER_PAGE, filtered.length)} of {filtered.length} entries
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className={`px-3 py-1.5 rounded-lg border ${page === 1 ? 'text-gray-400 cursor-not-allowed' : 'text-gray-700 hover:bg-gray-50'}`}
          >
            Previous
          </button>

          {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
            let pageNum;
            if (totalPages <= 5) {
              pageNum = i + 1;
            } else if (page <= 3) {
              pageNum = i + 1;
            } else if (page >= totalPages - 2) {
              pageNum = totalPages - 4 + i;
            } else {
              pageNum = page - 2 + i;
            }

            return (
              <button
                key={pageNum}
                onClick={() => setPage(pageNum)}
                className={`px-3 py-1.5 rounded-lg border ${page === pageNum
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'text-gray-700 hover:bg-gray-50'
                  }`}
              >
                {pageNum}
              </button>
            );
          })}

          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className={`px-3 py-1.5 rounded-lg border ${page === totalPages ? 'text-gray-400 cursor-not-allowed' : 'text-gray-700 hover:bg-gray-50'}`}
          >
            Next
          </button>
        </div>
      </div>

      {/* ADD STOCK OUT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true" onClick={() => setShowModal(false)}>
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>

            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div className="bg-white px-6 pt-5 pb-6 sm:p-8">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-semibold text-gray-900">Stock Out</h3>
                  <button
                    onClick={() => setShowModal(false)}
                    className="text-gray-400 hover:text-gray-500 p-1 rounded-full hover:bg-gray-100"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {/* SCANNER SECTION */}
                <div className="bg-gray-50 p-4 rounded-lg border mb-4">
                  <button
                    onClick={startCameraScanner}
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
                  >
                    Scan Barcode
                  </button>

                  {scannerActive && (
                    <div className="mt-3">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full max-w-md border rounded"
                      />

                      <button
                        onClick={stopCameraScanner}
                        className="bg-red-600 text-white px-4 py-2 mt-2 rounded hover:bg-red-700 transition-colors"
                      >
                        Stop Scanner
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Product *</label>
                    <select
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                      value={form.productId}
                      onChange={e => setForm({ ...form, productId: e.target.value })}
                      required
                    >
                      <option value="">Select Product</option>
                      {products.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-sm font-medium">Brand</label>
                    <input
                      type="text"
                      value={form.brand || ""}
                      readOnly
                      className="w-full border rounded px-3 py-2 bg-gray-100"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                      <input
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-gray-50"
                        value={form.category}
                        readOnly
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                      <input
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-gray-50"
                        value={form.unit}
                        readOnly
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Warehouse *</label>
                      <select
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                        value={form.warehouse}
                        onChange={e => setForm({ ...form, warehouse: e.target.value })}
                        required
                      >
                        <option value="">Select Warehouse</option>
                        {warehouses.map(w => (
                          <option key={w.id} value={w.name}>{w.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-sm font-medium">Quantity</label>

                      <input
                        type="number"
                        value={form.quantity}
                        onChange={e =>
                          setForm({ ...form, quantity: e.target.value })
                        }
                        className="w-full border rounded px-3 py-2 no-spinner"
                      />

                      <p className="text-xs text-gray-500 mt-1">
                        Available in inventory: {availableQty}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
                      <select
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                        value={form.reason}
                        onChange={e => setForm({ ...form, reason: e.target.value })}
                        required
                      >
                        <option value="">Select Reason</option>
                        <option value="Sales Order">Sales Order</option>
                        <option value="Internal Transfer">Internal Transfer</option>
                        <option value="Damaged">Damaged</option>
                        <option value="Expired">Expired</option>
                        <option value="Sample">Sample</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-sm font-medium">Batch</label>
                      <input
                        type="text"
                        value={form.batch || ""}
                        readOnly
                        className="w-full border rounded px-3 py-2 bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="text-sm font-medium">Invoice</label>
                      <input
                        type="text"
                        value={form.invoice || ""}
                        readOnly
                        className="w-full border rounded px-3 py-2 bg-gray-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
                    <textarea
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Additional notes or remarks"
                      rows="3"
                      value={form.remarks}
                      onChange={e => setForm({ ...form, remarks: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors w-full sm:w-auto"
                    onClick={() => setShowModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={saveStockOut}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors shadow-sm hover:shadow-md w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {saving ? "Processing..." : "Submit Stock Out"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}