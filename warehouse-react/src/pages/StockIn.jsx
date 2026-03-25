import React, { useEffect, useMemo, useState, useRef } from "react";
import { api } from "../api/api";
import Barcode from "react-barcode";
import { BrowserMultiFormatReader } from "@zxing/browser";

/* ===============================
   CONSTANTS
================================ */
const PER_PAGE = 4;

/* ===============================
   LOCATION FORMATTING HELPERS
================================ */
const zoneNumberToLetter = (zone) => {
  const n = Number(zone);
  if (isNaN(n)) return zone;
  return String.fromCharCode(64 + n); // 1→A, 2→B, 3→C
};

const formatLocation = (location) => {
  if (!location) return "Not specified";

  const parts = location.split("-").map(p => p.trim());
  if (parts.length !== 3) return location;

  let [zone, rack, bin] = parts;

  zone = zone.replace("ZONE", "");
  rack = rack.replace("RACK", "");
  bin = bin.replace("BIN", "");

  return `Zone ${zone} - Rack ${rack} - Bin ${bin}`;
};

/* ===============================
   BARCODE COMPONENT (ONLY GENERATION)
================================ */
function StockInBarcode({ value }) {
  if (!value) return null;

  return (
    <div className="flex flex-col items-center gap-1">
      <Barcode
        value={value}
        format="CODE128"
        width={1.6}
        height={45}
        displayValue={false}
      />
      <span className="text-[10px] text-gray-500 font-mono">
        {value}
      </span>
    </div>
  );
}

/* ===============================
   MAIN COMPONENT
================================ */
export default function StockIn() {
  const emptyForm = {
    productId: "",
    brand: "",
    category: "",
    warehouse: "",
    quantity: "",
    unit: "",
    supplier: "",
    invoice: "",
    batch: "",
    expiry: "",
    zone: "",
    rack: "",
    bin: "",
    remarks: ""
  };
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [warehouses, setWarehouses] = useState([]);

  const [stockIn, setStockIn] = useState([]);
  const [allSuppliers, setAllSuppliers] = useState([]);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [page, setPage] = useState(1);

  // Track which rows are expanded
  const [expandedRows, setExpandedRows] = useState({});

  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [scannedStock, setScannedStock] = useState(null);
  const videoRef = useRef(null);
  const codeReader = useRef(null);
  const [scannerActive, setScannerActive] = useState(false);

  const uniqueProducts = useMemo(() => {
    const map = new Map();

    products.forEach(p => {
      const key = p.name.toLowerCase().trim(); // duplicate check

      if (!map.has(key)) {
        map.set(key, {
          ...p,
          name: p.name.toUpperCase() // display always uppercase
        });
      }
    });

    return Array.from(map.values());
  }, [products]);

  const filteredBrands = useMemo(() => {
    if (!form.productId) return [];

    const selectedProduct = products.find(
      p => String(p.id) === String(form.productId)
    );

    if (!selectedProduct) return [];

    const normalizedName = selectedProduct.name.toLowerCase().trim();

    const matchingProducts = products.filter(
      p => p.name.toLowerCase().trim() === normalizedName
    );

    const brandNames = [...new Set(matchingProducts.map(p => p.brand))];

    const result = brands.filter(b =>
      brandNames.includes(b.name)
    );

    return result;
  }, [form.productId, products, brands]);

  const filteredWarehouses = useMemo(() => {
    if (!form.productId || !form.brand) return [];

    const selectedProduct = products.find(
      p => String(p.id) === String(form.productId)
    );

    if (!selectedProduct) return [];

    // convert brand id → brand name
    const selectedBrand = brands.find(
      b => String(b.id) === String(form.brand)
    );

    if (!selectedBrand) return [];

    const matchingProducts = products.filter(
      p =>
        p.name.toLowerCase().trim() ===
        selectedProduct.name.toLowerCase().trim() &&
        p.brand === selectedBrand.name
    );

    return warehouses.filter(w =>
      matchingProducts.some(p =>
        (p.warehouse || "").toLowerCase().trim() ===
        (w.name || "").toLowerCase().trim()
      )
    );
  }, [form.productId, form.brand, products, warehouses, brands]);

  /* ===============================
     LOAD DATA FROM MYSQL
  ================================ */
  useEffect(() => {
    loadProducts();
    loadWarehouses();
    loadBrands();
    loadSuppliers();
    loadStockIn();
  }, []);

  const loadProducts = async () => {
    try {
      const data = await api.getProducts();
      setProducts(data.sort((a, b) => a.name.localeCompare(b.name)));
    } catch (err) {
      console.error("Failed to load products:", err);
    }
  };

  const loadBrands = async () => {
    try {
      const data = await api.getBrands();
      console.log("Brands loaded:", data);
      setBrands(data);
    } catch (err) {
      console.error("Failed to load brands:", err);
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

  const loadSuppliers = async () => {
    try {
      const data = await api.getSuppliers();
      console.log("Suppliers loaded:", data);
      setAllSuppliers(data);
    } catch (err) {
      console.error("Failed to load suppliers:", err);
    }
  };

  useEffect(() => {
    const loadSuppliers = async () => {
      try {
        const data = await api.getSuppliers();
        console.log("Suppliers loaded:", data);
        setAllSuppliers(data);
      } catch (err) {
        console.error("Failed to load suppliers:", err);
      }
    };
    loadSuppliers();
  }, []);

  const loadStockIn = async () => {
    try {
      const data = await api.getStockIn();
      console.log("🔥 FULL STOCK IN RESPONSE:", data);
      setStockIn(data);
    } catch (err) {
      console.error("Failed to load stock in:", err);
      alert("Failed to load stock in data");
    }
  };

  /* ===============================
     AUTO PRODUCT FILL
  ================================ */
  useEffect(() => {
    const product = products.find(p => String(p.id) === String(form.productId));
    if (product) {
      setForm(f => ({
        ...f,
        category: product.category,
        unit: product.unit
      }));
    }
  }, [form.productId, products]);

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
     GET UNIQUE CATEGORIES FOR FILTER
  ================================ */
  const categories = useMemo(() => {
    const cats = new Set();
    products.forEach(p => {
      if (p.category) cats.add(p.category);
    });
    return Array.from(cats).sort();
  }, [products]);

  /* ===============================
     FILTER + PAGINATION
  ================================ */
  const filtered = useMemo(() => {
    let data = [...stockIn];

    if (search) {
      data = data.filter(d =>
        [
          d.productName,
          d.sku,
          d.invoice,
          d.batch,
          d.supplier_name
        ]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase())
      );
    }

    if (categoryFilter !== "all") {
      data = data.filter(d => d.category === categoryFilter);
    }

    return data;
  }, [stockIn, search, categoryFilter]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const pageData = filtered.slice(
    (page - 1) * PER_PAGE,
    page * PER_PAGE
  );

  const handleScanBarcode = async (barcode) => {
    if (!barcode) return;

    try {
      const data = await api.getStockInByBarcode(barcode);
      console.log("Scanned data:", data);

      const [zone, rack, bin] = (data.location || "").split(" - ");

      setForm({
        productId: data.product_id,
        warehouse: warehouses.find(w => w.name === data.warehouse)?.id || "",
        quantity: data.quantity,
        supplier: data.supplier,
        invoice: data.invoice,
        batch: data.batch,
        expiry: data.expiry,
        zone: zone || "",
        rack: rack || "",
        bin: bin || "",
        remarks: data.remarks
      });
    } catch (err) {
      console.error(err);
      alert("Barcode not found");
    }
  };

  const handleBarcodeScan = async (barcode) => {
    try {
      const location = await api.getLocationByBarcode(barcode);
      const warehouseObj = warehouses.find(
        w => w.code === location.warehouse_code
      );

      setForm(prev => ({
        ...prev,
        warehouse: warehouseObj.id,
        zone: location.zone,
        rack: location.rack,
        bin: location.bin
      }));
    } catch (err) {
      console.error(err);
      alert("Invalid barcode");
    }
  };

  const handleBarcodeUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const reader = new BrowserMultiFormatReader();
      const imageUrl = URL.createObjectURL(file);
      const img = new Image();
      img.src = imageUrl;

      img.onload = async () => {
        try {
          const result = await reader.decodeFromImageElement(img);
          const barcodeText = result.getText();
          console.log("Barcode text:", barcodeText);

          // Expected format: ZONE1-RACK1-BIN1
          const parts = barcodeText.split("-");

          if (parts.length !== 3) {
            alert("Invalid barcode format. Example: ZONE1-RACK1-BIN1");
            return;
          }

          setForm(prev => ({
            ...prev,
            zone: parts[0],
            rack: parts[1],
            bin: parts[2]
          }));
        } catch (err) {
          console.error(err);
          alert("Barcode decode failed");
        }
      };
    } catch (err) {
      console.error(err);
      alert("Barcode read error");
    }
  };

  const handleLocationBarcodeUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const { BrowserMultiFormatReader } = await import("@zxing/browser");
    const reader = new BrowserMultiFormatReader();
    const img = new Image();
    img.src = URL.createObjectURL(file);

    img.onload = async () => {
      try {
        const result = await reader.decodeFromImageElement(img);
        const text = result.getText().toUpperCase();
        console.log("Barcode text:", text);

        const zoneMatch = text.match(/ZONE([A-Z0-9]+)/);
        const rackMatch = text.match(/RACK([A-Z0-9]+)/);
        const binMatch = text.match(/BIN([A-Z0-9]+)/);

        if (!zoneMatch || !rackMatch || !binMatch) {
          alert("Invalid barcode format");
          setForm(emptyForm);
          return;
        }

        setForm(prev => ({
          ...prev,
          zone: zoneMatch[1],
          rack: rackMatch[1],
          bin: binMatch[1]
        }));
      } catch {
        alert("Barcode decode failed");
        setForm(emptyForm);
      }
    };
  };

  /* ===============================
     DEBUG ENHANCED FETCH STOCK BY BARCODE
  ================================ */
  const fetchStockByBarcode = async (barcode) => {
    const cleanBarcode = barcode.trim();

    console.log("📦 [DEBUG] Raw barcode:", barcode);
    console.log("📦 [DEBUG] Trimmed barcode:", cleanBarcode);
    console.log("📦 [DEBUG] Length:", cleanBarcode.length);

    try {
      const data = await api.getStockInByBarcode(cleanBarcode);
      console.log("✅ [DEBUG] API returned data:", data);
      setScannedStock(data);
    } catch (err) {
      console.error("❌ [DEBUG] API error:", err);
      console.log("❌ [DEBUG] API response:", err?.response);
      alert("Stock not found");
    }
  };

  const startCameraScanner = async () => {
    try {
      codeReader.current = new BrowserMultiFormatReader();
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

          console.log("📷 [DEBUG] Camera detected raw:", barcodeText);
          console.log("📷 [DEBUG] Camera detected trimmed:", barcodeText.trim());

          fetchStockByBarcode(barcodeText.trim());
          stopCameraScanner();
        }
      );
    } catch (err) {
      console.error("Scanner error:", err);
      alert("Scanner failed");
    }
  };

  const stopCameraScanner = () => {
    try {
      if (codeReader.current) {
        // Stop video stream manually
        const video = videoRef.current;
        if (video && video.srcObject) {
          video.srcObject.getTracks().forEach(track => track.stop());
        }
        codeReader.current = null;
      }
    } catch (err) {
      console.error(err);
      console.log("Scanner already stopped");
    }
    setScannerActive(false);
  };

  const handleBarcodeImageUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const codeReader = new BrowserMultiFormatReader();
      const result = await codeReader.decodeFromImageUrl(
        URL.createObjectURL(file)
      );
      const barcodeText = result.getText();
      console.log("IMAGE SCANNED:", barcodeText);
      await fetchStockByBarcode(barcodeText);
    } catch (error) {
      console.error(error);
      alert("Barcode not detected. Try clearer image.");
    }
  };

  console.log(form);

  const validateForm = () => {
    let newErrors = {};

    if (!form.productId) newErrors.productId = "Product is required";
    if (!form.brand) newErrors.brand = "Brand is required";
    if (!form.warehouse) newErrors.warehouse = "Warehouse is required";
    if (!form.quantity) newErrors.quantity = "Quantity is required";
    if (!form.supplier) newErrors.supplier = "Supplier is required";
    if (!form.invoice) newErrors.invoice = "Invoice number is required";
    if (!form.batch) newErrors.batch = "Batch number is required";
    if (!form.expiry) newErrors.expiry = "Expiry date is required";
    if (!form.zone || !form.rack || !form.bin)
      newErrors.location = "Location barcode is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const saveStockIn = async () => {
    if (!validateForm()) {
      return;
    }

    const location = `${form.zone} - ${form.rack} - ${form.bin}`;

    // 🔴 LOCATION OCCUPIED CHECK
    const locationExists = stockIn.some(
      s => (s.location || "").toLowerCase().trim() === location.toLowerCase().trim()
    );

    if (locationExists) {
      alert("⚠️ Location already occupied. Please choose another location.");
      return;
    }

    try {
      setSaving(true);

      const product = products.find(p => String(p.id) === String(form.productId));
      const warehouseObj = warehouses.find(w => w.id === form.warehouse);

      const payload = {
        productId: product.id,
        productName: product.name,
        brand: Number(form.brand) || null,
        sku: product.sku,
        category: product.category,
        warehouse: warehouseObj ? warehouseObj.name : null,
        quantity: Number(form.quantity),
        unit: form.unit,
        supplier: form.supplier,
        invoice: form.invoice,
        batch: form.batch || `BATCH-${Date.now().toString().slice(-6)}`,
        expiry: form.expiry,
        location: location,
        remarks: form.remarks,
        date: new Date().toISOString().split("T")[0]
      };

      console.log("PAYLOAD SENT TO BACKEND:", payload);

      const result = await api.addStockIn(payload);
      alert(`Stock In saved! Barcode: ${result.barcode}`);

      setShowModal(false);
      setForm(emptyForm);
      loadStockIn();
    } catch (error) {
      console.error("Error saving stock in:", error);
      alert(error.message || "Failed to save Stock In");
    } finally {
      setSaving(false);
    }
  };

  const handleFieldChange = (field, value) => {
    setForm(prev => ({
      ...prev,
      [field]: value
    }));

    // clear error automatically
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ""
      }));
    }
    setErrors(prev => ({
      ...prev,
      location: ""
    }));
  };

  /* ===============================
     RENDER
  ================================ */
  return (
    <div className="space-y-6 p-4">
      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Stock In</h1>
        <p className="text-gray-600 mt-1">Track incoming inventory from suppliers</p>
      </div>

      {/* CAMERA SCANNER UI */}
      <div className="bg-white p-4 rounded-xl shadow border mt-4">
        <button
          onClick={startCameraScanner}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Start Barcode Scanner
        </button>

        {scannerActive && (
          <div className="mt-4">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                width: "500px",
                height: "350px",
                objectFit: "cover",
                border: "2px solid black"
              }}
            />
            <br />
            <button
              onClick={stopCameraScanner}
              className="bg-red-600 text-white px-4 py-2 mt-2 rounded"
            >
              Stop Scanner
            </button>

            <div className="mt-6 border-t pt-4">
              <label className="block text-sm font-medium mb-2">
                Upload Barcode Image
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleBarcodeImageUpload}
                className="border px-3 py-2 rounded w-full"
              />
            </div>
          </div>
        )}
      </div>

      {/* TOOLBAR */}
      <div className="bg-white p-4 rounded-xl shadow border">
        <div className="flex flex-wrap items-center gap-4">
          {/* SEARCH */}
          <div className="relative flex-1 min-w-[250px]">
            <span className="absolute left-3 top-2.5 text-gray-400">🔍</span>
            <input
              className="w-full pl-10 pr-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Search products, SKU, invoice, batch, supplier..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {/* CATEGORY FILTER */}
          <select
            className="px-4 py-2.5 border rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          {/* ACTION BUTTONS */}
          <div className="flex gap-2 ml-auto">
            <button className="px-4 py-2.5 border rounded-lg hover:bg-gray-50 transition">
              Export
            </button>
            <button
              onClick={() => {
                setForm(emptyForm);
                setErrors({});
                setShowModal(true);
              }}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition shadow-sm hover:shadow"
            >
              Stock In
            </button>
          </div>
        </div>
      </div>

      {/* DISPLAY SCANNED STOCK */}
      {scannedStock && (
        <div className="bg-green-100 p-4 rounded-lg border mb-4">
          <h3 className="font-bold mb-2">
            Barcode: {scannedStock.barcode}
          </h3>

          <p>Product: {scannedStock.product_name}</p>

          <p>
            Brand: {scannedStock.brand_name || "N/A"}
          </p>

          <p>SKU: {scannedStock.sku}</p>

          <p>Warehouse: {scannedStock.warehouse}</p>

          <p>Quantity: {scannedStock.quantity}</p>

          <p>Supplier: {scannedStock.supplier_name}</p>

          <p>Invoice: {scannedStock.invoice}</p>

          <p>Batch: {scannedStock.batch}</p>

          <p>
            Expiry: {scannedStock.expiry
              ? new Date(scannedStock.expiry).toISOString().split("T")[0]
              : "N/A"}
          </p>

          <p>
            Location: {formatLocation(scannedStock.location) || "Not available"}
          </p>
        </div>
      )}

      {/* TABLE CONTAINER */}
      <div className="bg-white rounded-xl shadow border overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[1000px]">
            <table className="w-full">
              {/* HEADER - BLUE BACKGROUND */}
              <thead className="bg-blue-600">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase tracking-wider">DATE</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase tracking-wider">PRODUCT NAME</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase tracking-wider">BRAND</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase tracking-wider">SKU</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase tracking-wider">WAREHOUSE</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase tracking-wider">QUANTITY</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase tracking-wider">UNIT</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase tracking-wider">SUPPLIER</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase tracking-wider">LOCATION</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-white uppercase tracking-wider">DETAILS</th>
                </tr>
              </thead>
              <tbody
                className="divide-y divide-gray-200"
                style={{ fontFamily: "Inter, sans-serif" }}
              >
                {pageData.length > 0 ? (
                  pageData.map(s => (
                    <React.Fragment key={s.id}>
                      <tr className="hover:bg-blue-50 transition-colors duration-150 font-sans">
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 font-medium">{s.created_at 
  ? new Date(s.created_at).toLocaleDateString("en-IN") 
  : "Invalid Date"}</div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="text-sm font-medium text-gray-900 ">{s.product_name || "No Product"}</div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="text-sm text-gray-900">
                            {s.brand_name || "—"}
                          </div>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 font-sans">{s.sku}</div>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{s.warehouse || 'N/A'}</div>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 font-medium">{s.quantity}</div>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{s.unit}</div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="text-sm text-gray-900">
                            {s.supplier_name || "Unknown Supplier"}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="text-sm text-gray-900">{formatLocation(s.location)}</div>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <button
                            onClick={() => toggleRowExpansion(s.id)}
                            className="text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors duration-150 flex items-center gap-1"
                          >
                            {expandedRows[s.id] ? 'Hide details' : 'Load more'}
                            <svg
                              className={`w-4 h-4 transform transition-transform duration-200 ${expandedRows[s.id] ? 'rotate-180' : ''}`}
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
                          <td colSpan="10" className="px-5 py-4">
                            <div className="bg-white p-5 rounded-lg border border-gray-200">
                              <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                                {/* Document Details */}
                                <div className="space-y-4">
                                  <h4 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-2">
                                    Document Details
                                  </h4>
                                  <div className="space-y-3">
                                    <div>
                                      <span className="text-xs text-gray-500 block">Invoice Number</span>
                                      <p className="text-sm font-medium text-gray-900 mt-1">{s.invoice}</p>
                                    </div>
                                    <div>
                                      <span className="text-xs text-gray-500 block">Batch Number</span>
                                      <p className="text-sm font-medium text-gray-900 mt-1">{s.batch || 'N/A'}</p>
                                    </div>
                                  </div>
                                </div>

                                {/* Inventory Info */}
                                <div className="space-y-4">
                                  <h4 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-2">
                                    Inventory Info
                                  </h4>
                                  <div className="space-y-3">
                                    <div>
                                      <span className="text-xs text-gray-500 block">Expiry Date</span>
                                      <p className={`text-sm font-medium mt-1 ${s.expiry ? 'text-gray-900' : 'text-gray-500'}`}>
                                        {s.expiry || 'N/A'}
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                {/* Barcode Section */}
                                <div className="space-y-4">
                                  <h4 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-2">
                                    Barcode
                                  </h4>
                                  <StockInBarcode value={s.barcode} />
                                </div>

                                {/* Remarks */}
                                <div className="space-y-4">
                                  <h4 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-2">
                                    Remarks
                                  </h4>
                                  <div className="bg-gray-50 p-3 rounded-lg min-h-[80px]">
                                    <p className="text-sm text-gray-700">
                                      {s.remarks || 'No remarks added'}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))
                ) : (
                  <tr>
                    <td colSpan="10" className="px-5 py-8 text-center">
                      <div className="flex flex-col items-center justify-center text-gray-500">
                        <svg className="w-12 h-12 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-lg font-medium">No stock in records found</p>
                        <p className="text-sm mt-1">Try adjusting your search or add a new stock in</p>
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

      {/* ADD STOCK IN MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true" onClick={() => {
              setForm(emptyForm);
              setErrors({});
              setShowModal(false);
            }}>
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>

            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div className="bg-white px-6 pt-5 pb-6 sm:p-8">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-semibold text-gray-900">Add Stock</h3>
                  <button
                    onClick={() => setShowModal(false)}
                    className="text-gray-400 hover:text-gray-500 p-1 rounded-full hover:bg-gray-100"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Product *</label>
                    <select
                      className={`w-full px-3 py-2.5 border rounded-lg ${errors.productId ? "border-red-500" : "border-gray-300"}`}
                      value={form.productId}
                      onChange={e => {
                        handleFieldChange("productId", e.target.value);
                        handleFieldChange("brand", "");
                        handleFieldChange("warehouse", "");
                      }}
                      required
                    >
                      <option value="">Select Product</option>
                      {uniqueProducts.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    {errors.productId && (
                      <p className="text-red-500 text-sm mt-1">{errors.productId}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Brand *
                    </label>
                    <select
                      className={`w-full px-3 py-2.5 border rounded-lg ${errors.brand ? "border-red-500" : "border-gray-300"
                        }`}
                      value={form.brand}
                      onChange={e => {
                        handleFieldChange("brand", Number(e.target.value));
                        handleFieldChange("warehouse", "");
                      }}
                    >
                      <option value="">Select Brand</option>
                      {filteredBrands.map(b => (
                        <option key={b.id} value={b.id}>
                          {b.name.toUpperCase()}
                        </option>
                      ))}
                    </select>

                    {errors.brand && (
                      <p className="text-red-500 text-sm mt-1">{errors.brand}</p>
                    )}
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
                        className={`w-full px-3 py-2.5 border rounded-lg ${errors.warehouse ? "border-red-500" : "border-gray-300"}`}
                        value={form.warehouse}
                        onChange={e => handleFieldChange("warehouse", Number(e.target.value))}
                        required
                      >
                        <option value="">Select Warehouse</option>
                        {filteredWarehouses.map(w => (
                          <option key={w.id} value={w.id}>{w.name}</option>
                        ))}
                      </select>
                      {errors.warehouse && (
                        <p className="text-red-500 text-sm mt-1">{errors.warehouse}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Quantity *</label>
                      <input
                        type="number"
                        min="1"
                        className={`w-full px-3 py-2.5 border rounded-lg ${errors.quantity ? "border-red-500" : "border-gray-300"}`}
                        placeholder="Enter quantity"
                        value={form.quantity}
                        onChange={e => handleFieldChange("quantity", e.target.value)}
                        required
                      />
                      {errors.quantity && (
                        <p className="text-red-500 text-sm mt-1">{errors.quantity}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Supplier *</label>
                      <select
                        value={form.supplier || ""}
                        onChange={e => handleFieldChange("supplier", Number(e.target.value))}
                        className={`w-full border rounded px-3 py-2 ${errors.supplier ? "border-red-500" : "border-gray-300"}`}
                      >
                        <option value="">Select Supplier</option>
                        {allSuppliers.map((supplier) => (
                          <option key={supplier.id} value={supplier.id}>
                            {supplier.name}
                          </option>
                        ))}
                      </select>
                      {errors.supplier && (
                        <p className="text-red-500 text-sm mt-1">{errors.supplier}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Number *</label>
                      <input
                        className={`w-full px-3 py-2.5 border rounded-lg ${errors.invoice ? "border-red-500" : "border-gray-300"}`}
                        placeholder="e.g., INV-5001"
                        value={form.invoice}
                        onChange={e => handleFieldChange("invoice", e.target.value)}
                        required
                      />
                      {errors.invoice && (
                        <p className="text-red-500 text-sm mt-1">{errors.invoice}</p>
                      )}
                    </div>
                  </div>

                  {/* BARCODE UPLOAD */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Upload Location Barcode
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBarcodeUpload}
                      className={`w-full border px-3 py-2 rounded-lg ${errors.location ? "border-red-500" : "border-gray-300"}`}
                    />
                    {errors.location && (
                      <p className="text-red-500 text-sm mt-1">{errors.location}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Batch Number</label>
                      <input
                        className={`w-full px-3 py-2.5 border rounded-lg ${errors.batch ? "border-red-500" : "border-gray-300"}`}
                        placeholder="e.g., BATCH-001"
                        value={form.batch}
                        onChange={e => handleFieldChange("batch", e.target.value)}
                      />
                      {errors.batch && (
                        <p className="text-red-500 text-sm mt-1">{errors.batch}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date</label>
                      <input
                        type="date"
                        className={`w-full px-3 py-2.5 border rounded-lg ${errors.expiry ? "border-red-500" : "border-gray-300"}`}
                        value={form.expiry}
                        onChange={e => handleFieldChange("expiry", e.target.value)}
                      />
                      {errors.expiry && (
                        <p className="text-red-500 text-sm mt-1">{errors.expiry}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Zone</label>
                        <input
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Zone A"
                          value={form.zone}
                          readOnly
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Rack</label>
                        <input
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Rack 3"
                          value={form.rack}
                          onChange={e => setForm({ ...form, rack: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Bin</label>
                      <input
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Bin 1"
                        value={form.bin}
                        onChange={e => setForm({ ...form, bin: e.target.value })}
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
                    onClick={() => {
                      setForm(emptyForm);
                      setErrors({});
                      setShowModal(false);
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={saveStockIn}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors shadow-sm hover:shadow-md w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {saving ? "Processing..." : "Submit Stock In"}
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