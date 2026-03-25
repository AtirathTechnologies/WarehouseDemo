import { useState, useRef, useEffect } from "react";
import { api } from "../api/api";

/* ===============================
   RACK CARD (DYNAMIC)
================================ */
function RackCard({ zone, rack, status = "Available" }) {
  const statusColors = {
    Available: "text-green-600",
    Occupied: "text-orange-600",
    Maintenance: "text-red-600",
    Reserved: "text-blue-600"
  };

  return (
    <div className="border border-gray-200 rounded-lg p-2.5 text-center bg-gray-50 min-w-[200px] hover:shadow-md transition">
      <p className="text-[11px] text-gray-500">{zone}</p>
      <h4 className="text-sm font-semibold text-gray-900">{rack}</h4>
      <p className={`text-[11px] ${statusColors[status] || "text-green-600"}`}>
        {status}
      </p>
    </div>
  );
}

/* ===============================
   WAREHOUSE CARD
================================ */
function WarehouseCard({ w, onSelect, isSelected, onEdit }) {
  if (!w) return null;

  return (
    <div
      className={`bg-white rounded-xl shadow-sm border hover:shadow-md transition p-5 ${
        isSelected ? "ring-2 ring-blue-500 border-blue-500" : "border-gray-200"
      }`}
    >
      <div className="flex justify-between items-start">
        <div className="flex-1 cursor-pointer" onClick={() => onSelect(w)}>
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-semibold text-gray-900">
              {w.name || "No Name"}
            </h3>
            <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-mono rounded">
              {w.code || "No Code"}
            </span>
          </div>
          <p className="text-base text-gray-600 mt-1">
            📍 {w.location || "No Location"}
          </p>
        </div>

        <button
          onClick={() => onEdit(w)}
          className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          Edit
        </button>
      </div>
    </div>
  );
}

/* ===============================
   WAREHOUSE LAYOUT
================================ */
function WarehouseLayout({ warehouse }) {
  const [selectedZone, setSelectedZone] = useState("all");

  if (!warehouse) return null;

  const getZoneLetters = (num) => {
    const letters = [];
    for (let i = 0; i < num; i++) {
      letters.push(String.fromCharCode(65 + i));
    }
    return letters;
  };

  const zones = warehouse.zones
    ? Array.isArray(warehouse.zones)
      ? warehouse.zones
      : getZoneLetters(warehouse.zones)
    : getZoneLetters(3);

  const racksPerZone = warehouse.racksPerZone || 4;
  const rackStatuses = warehouse.rackStatuses || {};

  const filteredZones =
    selectedZone === "all" ? zones : [selectedZone];

  const isSingleZone = selectedZone !== "all";

  return (
    <div className="bg-white rounded-xl shadow-md p-6 mt-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-semibold">
            {warehouse.name} - Layout
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Code: {warehouse.code}
          </p>
        </div>
        <span className="text-sm text-gray-500">
          Last updated:{" "}
          {warehouse.updatedAt
            ? new Date(warehouse.updatedAt).toLocaleDateString()
            : "N/A"}
        </span>
      </div>

      <div className="mb-4 p-4 bg-blue-50 rounded-lg grid grid-cols-3 gap-4">
        <div className="text-sm">
          <span className="font-semibold">Zones:</span> {zones.length}
        </div>
        <div className="text-sm">
          <span className="font-semibold">Racks:</span> {racksPerZone}
        </div>
        <div className="text-sm">
          <span className="font-semibold">Bins:</span> {warehouse.bins || 0}
        </div>
      </div>

      <div className="mb-6 flex items-center gap-4">
        <label className="text-sm font-medium text-gray-700">
          Select Zone:
        </label>
        <select
          value={selectedZone}
          onChange={(e) => setSelectedZone(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
        >
          <option value="all">All Zones</option>
          {zones.map((zone, index) => (
            <option key={`zone-${zone}-${index}`} value={zone}>
              Zone {zone}
            </option>
          ))}
        </select>
      </div>

      {isSingleZone ? (
        <div className="border border-gray-100 rounded-lg p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: racksPerZone }, (_, i) => i + 1).map(
              (rack) => (
                <RackCard
                  key={`rack-${selectedZone}-${rack}`}
                  zone={`Zone ${selectedZone}`}
                  rack={`Rack ${rack}`}
                  status={
                    rackStatuses[`${selectedZone}${rack}`] ||
                    "Available"
                  }
                />
              )
            )}
          </div>
        </div>
      ) : (
        <div className="border border-gray-100 rounded-lg p-4">
          <div className="overflow-x-auto pb-4">
            <div className="flex flex-col min-w-min gap-6">
              {filteredZones.map((zone, zIndex) => (
                <div
                  key={`zone-row-${zone}-${zIndex}`}
                  className="flex gap-4"
                >
                  {Array.from(
                    { length: racksPerZone },
                    (_, i) => i + 1
                  ).map((rack) => (
                    <RackCard
                      key={`rack-${zone}-${rack}`}
                      zone={`Zone ${zone}`}
                      rack={`Rack ${rack}`}
                      status={
                        rackStatuses[`${zone}${rack}`] ||
                        "Available"
                      }
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ===============================
   MAIN PAGE
================================ */
export default function Warehouses() {
  const [warehouses, setWarehouses] = useState([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  
  // Ref for scrolling to layout
  const layoutRef = useRef(null);

  // Form state
  const [form, setForm] = useState({
    name: "",
    code: "",
    location: "",
    zones: 3,
    racks: 4,
    bins: 0,
    rackStatuses: {}
  });

  /* ===============================
     LOAD DATA FROM MYSQL
  ================================ */
  useEffect(() => {
    loadWarehouses();
  }, []);

  const loadWarehouses = async () => {
    console.log("🔄 Loading warehouses...");
    try {
      const data = await api.getWarehouses();

      console.log("📦 RAW API response:", data);
      console.log("📦 RAW API response type:", typeof data);
      console.log("📦 RAW API response isArray:", Array.isArray(data));

      data.forEach((w, index) => {
        console.log(`🏭 Warehouse[${index}] DETAILS:`, {
          id: w.id,
          idType: typeof w.id,
          idValue: JSON.stringify(w.id),
          name: w.name,
          code: w.code,
          location: w.location,
          zones: w.zones,
          racksPerZone: w.racksPerZone,
          bins: w.bins,
          fullObject: w
        });
      });

      setWarehouses(data);

      if (selectedWarehouse) {
        const updated = data.find(w => {
          const match = Number(w.id) === Number(selectedWarehouse.id);
          console.log(`🔄 Comparing: DB ${w.id} (${typeof w.id}) vs Selected ${selectedWarehouse.id} (${typeof selectedWarehouse.id}) = ${match}`);
          return match;
        });
        console.log("🔄 Selected warehouse after refresh:", updated);
        setSelectedWarehouse(updated || null);
      }
    } catch (err) {
      console.error("❌ Failed to load warehouses", err);
    }
  };

  /* ===============================
     SCROLL TO LAYOUT
  ================================ */
  const handleSelectWarehouse = (warehouse) => {
    console.log("👆 Warehouse selected:", warehouse.name, "ID:", warehouse.id, "Type:", typeof warehouse.id);
    setSelectedWarehouse(warehouse);
    
    // Scroll to layout after state update
    setTimeout(() => {
      if (layoutRef.current) {
        console.log("📜 Scrolling to layout");
        layoutRef.current.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'start' 
        });
      }
    }, 100);
  };

  /* ===============================
     OPEN CREATE MODAL
  ================================ */
  const openCreateModal = () => {
    console.log("➕ Opening create modal");
    setEditingWarehouse(null);
    setForm({
      name: "",
      code: "",
      location: "",
      zones: 3,
      racks: 4,
      bins: 0,
      rackStatuses: {}
    });
    setShowModal(true);
  };

  /* ===============================
     OPEN EDIT MODAL
  ================================ */
  const openEditModal = (warehouse) => {
    console.log("✏️ Opening edit modal for:", warehouse.name, "ID:", warehouse.id);
    setEditingWarehouse(warehouse);
    
    setForm({
      name: warehouse.name || "",
      code: warehouse.code || "",
      location: warehouse.location || "",
      zones: warehouse.zones || 3,
      racks: warehouse.racksPerZone || 4,
      bins: warehouse.bins || 0,
      rackStatuses: warehouse.rackStatuses || {}
    });
    setShowModal(true);
  };

  /* ===============================
     HANDLE DELETE
  ================================ */
  const handleDelete = async (id) => {
    console.log("🗑️ Attempting to delete warehouse ID:", id, "Type:", typeof id);
    if (!confirm("Are you sure you want to delete this warehouse?")) {
      console.log("❌ Delete cancelled");
      return;
    }
    
    try {
      setDeleting(true);
      await api.deleteWarehouse(id);
      console.log("✅ Delete successful");
      
      await loadWarehouses();
      
      if (selectedWarehouse?.id === id) {
        console.log("🗑️ Cleared selected warehouse (was deleted)");
        setSelectedWarehouse(null);
      }
    } catch (error) {
      console.error("❌ Delete error:", error);
      alert("Failed to delete warehouse: " + (error.message || "Unknown error"));
    } finally {
      setDeleting(false);
    }
  };

  /* ===============================
     SUBMIT HANDLER
  ================================ */
  const handleSubmit = async (e) => {
    e.preventDefault();

    console.log("📝 Form submitted:", form);

    if (!form.name.trim() || !form.location.trim() || !form.code) {
      console.warn("⚠️ Required fields missing");
      alert("Please fill all required fields");
      return;
    }

    if (!/^[A-Z]{3}$/.test(form.code)) {
      console.warn("⚠️ Invalid code format:", form.code);
      alert("Warehouse code must be exactly 3 uppercase letters");
      return;
    }

    try {
      setSaving(true);

      const warehouseData = {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        location: form.location.trim(),
        zones: Number(form.zones) || 3,
        racksPerZone: Number(form.racks) || 4,
        bins: Number(form.bins) || 0,
        rackStatuses: form.rackStatuses || {}
      };

      console.log("📤 Sending data to API:", warehouseData);

      if (editingWarehouse) {
        await api.updateWarehouse(editingWarehouse.id, warehouseData);
        console.log("✅ Update successful");
        alert("Warehouse updated successfully!");
      } else {
        await api.addWarehouse(warehouseData);
        console.log("✅ Create successful");
        alert("Warehouse created successfully!");
      }

      await loadWarehouses();
      setShowModal(false);
      setEditingWarehouse(null);
      
    } catch (error) {
      console.error("❌ Save error:", error);
      
      if (error.message?.includes("already exists") || error.status === 409) {
        alert("A warehouse with this name or code already exists");
      } else {
        alert(`Failed to ${editingWarehouse ? 'update' : 'save'} warehouse: ${error.message || "Unknown error"}`);
      }
    } finally {
      setSaving(false);
    }
  };

  // Code validation helpers
  const isCodeValid = form.code.length === 3;
  const codeError = form.code && form.code.length !== 3 ? "Code must be exactly 3 letters" : "";

  return (
    <div className="space-y-8">
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">Warehouses</h1>
        <button
          onClick={openCreateModal}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 transition-colors"
        >
          <span className="text-lg">+</span> Add Warehouse
        </button>
      </div>

      {/* WAREHOUSE CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {warehouses.length === 0 ? (
          <div className="col-span-full text-center text-gray-500 py-12 bg-gray-50 rounded-lg">
            No warehouses added yet. Click "Add Warehouse" to create one.
          </div>
        ) : (
          warehouses.map((w, index) => {
            const keyValue = Number(w.id);
            console.log("🧩 Rendering card:", {
              index,
              originalId: w.id,
              originalIdType: typeof w.id,
              keyUsed: keyValue,
              keyUsedType: typeof keyValue,
              isNaN: isNaN(keyValue),
              name: w.name
            });

            return (
              <WarehouseCard 
                key={Number(w.id)} 
                w={w} 
                onSelect={handleSelectWarehouse}
                onEdit={openEditModal}
                isSelected={Number(selectedWarehouse?.id) === Number(w.id)}
              />
            );
          })
        )}
      </div>

      {/* SELECTED WAREHOUSE LAYOUT */}
      {selectedWarehouse && (
        <div ref={layoutRef}>
          <WarehouseLayout warehouse={selectedWarehouse} />
        </div>
      )}

      {/* MODAL - CREATE/EDIT */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold text-gray-900">
                  {editingWarehouse ? 'Edit Warehouse' : 'Add New Warehouse'}
                </h2>
                {editingWarehouse && (
                  <button
                    type="button"
                    onClick={() => handleDelete(editingWarehouse.id)}
                    disabled={deleting}
                    className="px-3 py-1 text-sm bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                  >
                    {deleting ? 'Deleting...' : 'Delete'}
                  </button>
                )}
              </div>

              {/* Warehouse Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. North Distribution Center"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={form.name}
                  onChange={e => {
                    console.log("📝 Name changed:", e.target.value);
                    setForm({ ...form, name: e.target.value });
                  }}
                  required
                />
              </div>

              {/* Warehouse Code Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Warehouse Code <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  placeholder="e.g. WHA"
                  maxLength={3}
                  className={`w-full px-4 py-2 border rounded-lg uppercase outline-none
                    ${
                      form.code && !isCodeValid
                        ? "border-red-500 focus:ring-2 focus:ring-red-500"
                        : "border-gray-300 focus:ring-2 focus:ring-blue-500"
                    }`}
                  value={form.code}
                  onChange={(e) => {
                    const value = e.target.value
                      .toUpperCase()
                      .replace(/[^A-Z]/g, "");
                    console.log("📝 Code changed:", value);
                    setForm({ ...form, code: value });
                  }}
                  required
                />

                <p className="text-xs text-gray-500 mt-1">
                  Exactly <b>3 letters (A–Z)</b>. No numbers or special characters.
                </p>

                {codeError && (
                  <p className="text-xs text-red-500 mt-1">
                    {codeError}
                  </p>
                )}
              </div>

              {/* Location */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Location <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. 123 Industrial Ave, City"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={form.location}
                  onChange={e => {
                    console.log("📝 Location changed:", e.target.value);
                    setForm({ ...form, location: e.target.value });
                  }}
                  required
                />
              </div>

              {/* ZONES */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Zones <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  placeholder="e.g. 3"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={form.zones}
                  onChange={e => {
                    console.log("📝 Zones changed:", e.target.value);
                    setForm({ ...form, zones: e.target.value });
                  }}
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Number of zones in the warehouse (A, B, C, etc.)
                </p>
              </div>

              {/* RACKS PER ZONE */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Racks per Zone <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  placeholder="e.g. 4"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={form.racks}
                  onChange={e => {
                    console.log("📝 Racks changed:", e.target.value);
                    setForm({ ...form, racks: e.target.value });
                  }}
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Number of racks in each zone
                </p>
              </div>

              {/* BINS */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Bins
                </label>
                <input
                  type="number"
                  min="0"
                  max="1000"
                  placeholder="e.g. 48"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={form.bins}
                  onChange={e => {
                    console.log("📝 Bins changed:", e.target.value);
                    setForm({ ...form, bins: e.target.value });
                  }}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Total number of bins in the warehouse
                </p>
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => {
                    console.log("❌ Modal closed");
                    setShowModal(false);
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {saving ? 'Saving...' : (editingWarehouse ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}