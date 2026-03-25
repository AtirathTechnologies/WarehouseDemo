import { useEffect, useState } from "react";
import { getInventory, getInventoryWarehouses } from "../api/api";

/* ===============================
   INVENTORY COMPONENT
================================ */
const INVENTORY_PER_PAGE = 5;

export default function Inventory() {
  const [search, setSearch] = useState("");
  const [warehouse, setWarehouse] = useState("all");
  const [page, setPage] = useState(1);
  const [inventoryData, setInventoryData] = useState([]);
  const [warehousesList, setWarehousesList] = useState([]);
  const [loading, setLoading] = useState(false);

  /* ===============================
     FETCH WAREHOUSES (ONCE ON MOUNT)
  ================================ */
  useEffect(() => {
    const loadWarehouses = async () => {
      try {
        const data = await getInventoryWarehouses();
        setWarehousesList(data);
      } catch (err) {
        console.error("Failed to load warehouses", err);
      }
    };
    loadWarehouses();
  }, []);

  /* ===============================
     FETCH INVENTORY (REALTIME)
  ================================ */
  useEffect(() => {
    const loadInventory = async () => {
      try {
        setLoading(true);
        const data = await getInventory({
          search,
          warehouse,
        });
        console.log("INVENTORY DATA:", data);
        setInventoryData(data);
        setPage(1);
      } catch (err) {
        console.error(err);
        alert("Failed to load inventory");
      } finally {
        setLoading(false);
      }
    };
    loadInventory();
  }, [search, warehouse]);

  /* ===============================
     PAGINATION
  ================================ */
  const totalPages = Math.ceil(inventoryData.length / INVENTORY_PER_PAGE);
  const pageData = inventoryData.slice(
    (page - 1) * INVENTORY_PER_PAGE,
    page * INVENTORY_PER_PAGE
  );
  const start = inventoryData.length === 0 ? 0 : (page - 1) * INVENTORY_PER_PAGE + 1;
  const end = Math.min(page * INVENTORY_PER_PAGE, inventoryData.length);

  /* ===============================
     CSV EXPORT
  ================================ */
  const exportCSV = () => {
    if (inventoryData.length === 0) {
      alert("No data to export");
      return;
    }
    const csv = [
      "SKU,Product,Warehouse,Batch,Quantity,Unit,Expiry,Status",
      ...inventoryData.map(i =>
        `"${i.sku}","${i.name}","${i.warehouse}","${i.batch}","${i.qty}","${i.unit}","${i.expiry}","${i.qty < 50 ? "Low Stock" : "Available"}"`
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inventory-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 fade-in">
      {/* HEADER */}
      <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>

      {/* SEARCH + FILTER */}
      <div className="flex flex-col md:flex-row md:justify-between gap-4">
        <div className="flex gap-3">
          <input
            placeholder="Search..."
            className="px-4 py-2 border rounded-lg w-full md:w-64"
            value={search}
            onChange={e => setSearch(e.target.value.toLowerCase())}
          />
          <select
            className="px-4 py-2 border rounded-lg"
            value={warehouse}
            onChange={e => setWarehouse(e.target.value)}
          >
            <option value="all">All Warehouses</option>
            {warehousesList.map(w => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <button
            onClick={exportCSV}
            className="px-4 py-2 border rounded-lg hover:bg-gray-50 transition-colors"
          >
            Export
          </button>
          <button
            onClick={() => setSearch(search)} // triggers useEffect
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="bg-blue-600 text-white md:sticky md:top-0 z-10">
              <tr>
                {["SKU", "Product", "Brand", "Warehouse", "Qty", "Unit", "Status"].map(h => (
                  <th
                    key={h}
                    className="px-6 py-3 text-left text-xs font-medium uppercase whitespace-nowrap"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                    Loading inventory...
                  </td>
                </tr>
              ) : pageData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                    No inventory items found
                  </td>
                </tr>
              ) : (
                pageData.map(item => (
                  <tr key={item.sku} className="hover:bg-gray-50">
                    <td className="px-6 py-4">{item.sku}</td>
                    <td className="px-6 py-4 font-sans">
                      {item.name?.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}
                    </td>
                    <td className="px-6 py-4">{item.brand || "—"}</td>
                    <td className="px-6 py-4">{item.warehouse}</td>
                    <td className="px-6 py-4">{item.qty}</td>
                    <td className="px-6 py-4">{item.unit}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${item.qty < 50
                          ? "bg-red-100 text-red-700"
                          : "bg-green-100 text-green-700"
                          }`}
                      >
                        {item.qty < 50 ? "Low Stock" : "Available"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION FOOTER */}
        {!loading && inventoryData.length > 0 && (
          <div className="px-6 py-4 flex flex-col sm:flex-row justify-between items-center text-sm text-gray-600 border-t">
            <span className="mb-2 sm:mb-0">
              Showing {start}–{end} of {inventoryData.length} entries
            </span>
            <div className="flex gap-1">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="w-8 h-8 border rounded disabled:text-gray-400 hover:bg-gray-50 transition-colors disabled:hover:bg-transparent"
              >
                ‹
              </button>

              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setPage(i + 1)}
                  className={`w-8 h-8 border rounded ${page === i + 1
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "hover:bg-gray-50"
                    } transition-colors`}
                >
                  {i + 1}
                </button>
              ))}

              <button
                disabled={page === totalPages || totalPages === 0}
                onClick={() => setPage(p => p + 1)}
                className="w-8 h-8 border rounded disabled:text-gray-400 hover:bg-gray-50 transition-colors disabled:hover:bg-transparent"
              >
                ›
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}