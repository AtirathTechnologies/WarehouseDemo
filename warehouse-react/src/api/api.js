// api.js - Frontend API layer

const BASE_URL = "http://localhost:5050/api";

export const api = {
  // ================= PRODUCTS =================
  getProducts: async () => {
    const res = await fetch(`${BASE_URL}/products`);
    if (!res.ok) throw new Error("Failed to fetch products");
    return res.json();
  },

  // NEW FUNCTION ADDED HERE
  getProductsForPO: async () => {
    const res = await fetch(`${BASE_URL}/products`);
    if (!res.ok) throw new Error("Failed to fetch products");
    return res.json();
  },

  getProductById: async (id) => {
    const res = await fetch(`${BASE_URL}/products/${id}`);
    if (!res.ok) {
      if (res.status === 404) throw new Error("Product not found");
      throw new Error("Failed to fetch product");
    }
    return res.json();
  },

  addProduct: async (data) => {
    const res = await fetch(`${BASE_URL}/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (res.status === 409) {
      const error = await res.json();
      throw new Error(error.message || "Product with this SKU already exists");
    }
    if (!res.ok) throw new Error("Failed to add product");
    return res.json();
  },

  updateProduct: async (id, data) => {
    const res = await fetch(`${BASE_URL}/products/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (res.status === 409) {
      const error = await res.json();
      throw new Error(error.message || "Product with this SKU already exists");
    }
    if (!res.ok) throw new Error("Failed to update product");
    return res.json();
  },

  deleteProduct: async (id) => {
    const res = await fetch(`${BASE_URL}/products/${id}`, {
      method: "DELETE",
    });

    if (res.status === 409) {
      const error = await res.json();
      throw new Error(error.message || "Cannot delete product - it may be in use");
    }
    if (!res.ok) throw new Error("Failed to delete product");
    return res.json();
  },

  getProductsByCategory: async (category) => {
    const res = await fetch(`${BASE_URL}/products/category/${encodeURIComponent(category)}`);
    if (!res.ok) throw new Error("Failed to fetch products by category");
    return res.json();
  },

  getProductsByBrand: async (brand) => {
    const res = await fetch(`${BASE_URL}/products/brand/${encodeURIComponent(brand)}`);
    if (!res.ok) throw new Error("Failed to fetch products by brand");
    return res.json();
  },

  searchProducts: async (term) => {
    const res = await fetch(`${BASE_URL}/products/search/${encodeURIComponent(term)}`);
    if (!res.ok) throw new Error("Failed to search products");
    return res.json();
  },

  checkSKUExists: async (sku) => {
    const res = await fetch(`${BASE_URL}/products/check-sku/${encodeURIComponent(sku)}`);
    if (!res.ok) throw new Error("Failed to check SKU");
    return res.json();
  },

  getLowStockProducts: async () => {
  const res = await fetch(`${BASE_URL}/lowstock`);
  if (!res.ok) throw new Error("Failed to fetch low stock products");
  return res.json();
},

  updateProductStock: async (id, quantity) => {
    const res = await fetch(`${BASE_URL}/products/${id}/stock`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity }),
    });
    if (!res.ok) throw new Error("Failed to update stock");
    return res.json();
  },

  bulkImportProducts: async (products) => {
    const res = await fetch(`${BASE_URL}/products/bulk`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ products }),
    });
    if (!res.ok) throw new Error("Failed to bulk import products");
    return res.json();
  },

  // ================= CATEGORIES =================
  getCategories: async () => {
    const res = await fetch(`${BASE_URL}/categories`);
    if (!res.ok) throw new Error("Failed to fetch categories");
    return res.json();
  },

  getCategoryById: async (id) => {
    const res = await fetch(`${BASE_URL}/categories/${id}`);
    if (!res.ok) {
      if (res.status === 404) throw new Error("Category not found");
      throw new Error("Failed to fetch category");
    }
    return res.json();
  },

  addCategory: async (data) => {
    const res = await fetch(`${BASE_URL}/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (res.status === 409) {
      const error = await res.json();
      throw new Error(error.message || "Category already exists");
    }
    if (!res.ok) throw new Error("Failed to add category");
    return res.json();
  },

  updateCategory: async (id, data) => {
    const res = await fetch(`${BASE_URL}/categories/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (res.status === 409) {
      const error = await res.json();
      throw new Error(error.message || "Category name already exists");
    }
    if (!res.ok) throw new Error("Failed to update category");
    return res.json();
  },

  deleteCategory: async (id) => {
    const res = await fetch(`${BASE_URL}/categories/${id}`, {
      method: "DELETE",
    });

    if (res.status === 409) {
      const error = await res.json();
      throw new Error(error.message || "Cannot delete category - it is used by products");
    }
    if (!res.ok) throw new Error("Failed to delete category");
    return res.json();
  },

  // ================= BRANDS =================
  getBrands: async () => {
    const res = await fetch(`${BASE_URL}/brands`);
    if (!res.ok) throw new Error("Failed to fetch brands");
    return res.json();
  },

  getBrandById: async (id) => {
    const res = await fetch(`${BASE_URL}/brands/${id}`);
    if (!res.ok) {
      if (res.status === 404) throw new Error("Brand not found");
      throw new Error("Failed to fetch brand");
    }
    return res.json();
  },

  addBrand: async (data) => {
    const res = await fetch(`${BASE_URL}/brands`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (res.status === 409) {
      const error = await res.json();
      throw new Error(error.message || "Brand already exists");
    }
    if (!res.ok) throw new Error("Failed to add brand");
    return res.json();
  },

  updateBrand: async (id, data) => {
    const res = await fetch(`${BASE_URL}/brands/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (res.status === 409) {
      const error = await res.json();
      throw new Error(error.message || "Brand name already exists");
    }
    if (!res.ok) throw new Error("Failed to update brand");
    return res.json();
  },

  deleteBrand: async (id) => {
    const res = await fetch(`${BASE_URL}/brands/${id}`, {
      method: "DELETE",
    });

    if (res.status === 409) {
      const error = await res.json();
      throw new Error(error.message || "Cannot delete brand - it is used by products");
    }
    if (!res.ok) throw new Error("Failed to delete brand");
    return res.json();
  },

  // ================= WAREHOUSES =================
  getWarehouses: async () => {
    const res = await fetch(`${BASE_URL}/warehouses`);
    if (!res.ok) throw new Error("Failed to fetch warehouses");
    return res.json();
  },

  getWarehouseById: async (id) => {
    const res = await fetch(`${BASE_URL}/warehouses/${id}`);
    if (!res.ok) {
      if (res.status === 404) throw new Error("Warehouse not found");
      throw new Error("Failed to fetch warehouse");
    }
    return res.json();
  },

  addWarehouse: async (data) => {
    const res = await fetch(`${BASE_URL}/warehouses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (res.status === 409) {
      const error = await res.json();
      throw new Error(error.message || "Warehouse already exists");
    }
    if (!res.ok) throw new Error("Failed to add warehouse");
    return res.json();
  },

  updateWarehouse: async (id, data) => {
    const res = await fetch(`${BASE_URL}/warehouses/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (res.status === 409) {
      const error = await res.json();
      throw new Error(error.message || "Warehouse name already exists");
    }
    if (!res.ok) throw new Error("Failed to update warehouse");
    return res.json();
  },

  deleteWarehouse: async (id) => {
    const res = await fetch(`${BASE_URL}/warehouses/${id}`, {
      method: "DELETE",
    });

    if (res.status === 409) {
      const error = await res.json();
      throw new Error(error.message || "Cannot delete warehouse - it is used by products");
    }
    if (!res.ok) throw new Error("Failed to delete warehouse");
    return res.json();
  },

  // ================= REPORTS =================
  getLowStock: async () => {
    const res = await fetch(`${BASE_URL}/reports/low-stock`);
    if (!res.ok) throw new Error("Failed to fetch low stock report");
    return res.json();
  },

  getStockValue: async () => {
    const res = await fetch(`${BASE_URL}/reports/stock-value`);
    if (!res.ok) throw new Error("Failed to fetch stock value report");
    return res.json();
  },

  getCategorySummary: async () => {
    const res = await fetch(`${BASE_URL}/reports/category-summary`);
    if (!res.ok) throw new Error("Failed to fetch category summary");
    return res.json();
  },

  getBrandSummary: async () => {
    const res = await fetch(`${BASE_URL}/reports/brand-summary`);
    if (!res.ok) throw new Error("Failed to fetch brand summary");
    return res.json();
  },

  getWarehouseSummary: async () => {
    const res = await fetch(`${BASE_URL}/reports/warehouse-summary`);
    if (!res.ok) throw new Error("Failed to fetch warehouse summary");
    return res.json();
  },

  // ================= SKU GENERATION =================
  generateSKU: async (warehouse, category) => {
    const res = await fetch(`${BASE_URL}/sku?warehouse=${encodeURIComponent(warehouse)}&category=${encodeURIComponent(category)}`);
    if (!res.ok) throw new Error("Failed to generate SKU");
    return res.json();
  },

  // ================= STOCK IN =================
  getStockIn: async () => {
    const res = await fetch(`${BASE_URL}/stock-in`);
    if (!res.ok) throw new Error("Failed to fetch stock in");
    return res.json();
  },

  getStockInById: async (id) => {
    const res = await fetch(`${BASE_URL}/stock-in/${id}`);
    if (!res.ok) {
      if (res.status === 404) throw new Error("Stock in entry not found");
      throw new Error("Failed to fetch stock in entry");
    }
    return res.json();
  },

  // MODIFIED FUNCTION - NOW USING FETCH INSTEAD OF AXIOS
  getStockInByBarcode: async (barcode) => {
    console.log("🌐 [DEBUG] API calling barcode:", barcode);
    
    const res = await fetch(`${BASE_URL}/stock-in/barcode/${barcode}`);
    
    if (!res.ok) {
      if (res.status === 404) {
        console.log("🌐 [DEBUG] No stock in found for barcode:", barcode);
        return null;
      }
      throw new Error("Failed to fetch stock in by barcode");
    }
    
    const data = await res.json();
    console.log("🌐 [DEBUG] API response:", data);
    return data;
  },

  addStockIn: async (data) => {
    const res = await fetch(`${BASE_URL}/stock-in`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Failed to add stock in");
    }

    return res.json();
  },

  updateStockIn: async (id, data) => {
    const res = await fetch(`${BASE_URL}/stock-in/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Failed to update stock in");
    }

    return res.json();
  },

  deleteStockIn: async (id) => {
    const res = await fetch(`${BASE_URL}/stock-in/${id}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Failed to delete stock in");
    }

    return res.json();
  },

  getStockInByProduct: async (productId) => {
    const res = await fetch(`${BASE_URL}/stock-in/product/${productId}`);
    if (!res.ok) throw new Error("Failed to fetch stock in by product");
    return res.json();
  },

  getStockInBySupplier: async (supplier) => {
    const res = await fetch(`${BASE_URL}/stock-in/supplier/${encodeURIComponent(supplier)}`);
    if (!res.ok) throw new Error("Failed to fetch stock in by supplier");
    return res.json();
  },

  getStockInByWarehouse: async (warehouse) => {
    const res = await fetch(`${BASE_URL}/stock-in/warehouse/${encodeURIComponent(warehouse)}`);
    if (!res.ok) throw new Error("Failed to fetch stock in by warehouse");
    return res.json();
  },

  getStockInByDateRange: async (startDate, endDate) => {
    const res = await fetch(`${BASE_URL}/stock-in/range?startDate=${startDate}&endDate=${endDate}`);
    if (!res.ok) throw new Error("Failed to fetch stock in by date range");
    return res.json();
  },

  // ================= STOCK OUT =================
  getStockOut: async () => {
    const res = await fetch(`${BASE_URL}/stock-out`);
    if (!res.ok) throw new Error("Failed to fetch stock out");
    return res.json();
  },

  getStockOutById: async (id) => {
    const res = await fetch(`${BASE_URL}/stock-out/${id}`);
    if (!res.ok) {
      if (res.status === 404) throw new Error("Stock out entry not found");
      throw new Error("Failed to fetch stock out entry");
    }
    return res.json();
  },

  addStockOut: async (data) => {
    const res = await fetch(`${BASE_URL}/stock-out`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Failed to add stock out");
    }

    return res.json();
  },

  updateStockOut: async (id, data) => {
    const res = await fetch(`${BASE_URL}/stock-out/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Failed to update stock out");
    }

    return res.json();
  },

  deleteStockOut: async (id) => {
    const res = await fetch(`${BASE_URL}/stock-out/${id}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Failed to delete stock out");
    }

    return res.json();
  },

  getStockOutByProduct: async (productId) => {
    const res = await fetch(`${BASE_URL}/stock-out/product/${productId}`);
    if (!res.ok) throw new Error("Failed to fetch stock out by product");
    return res.json();
  },

  getStockOutByCustomer: async (customer) => {
    const res = await fetch(`${BASE_URL}/stock-out/customer/${encodeURIComponent(customer)}`);
    if (!res.ok) throw new Error("Failed to fetch stock out by customer");
    return res.json();
  },

  getStockOutByWarehouse: async (warehouse) => {
    const res = await fetch(`${BASE_URL}/stock-out/warehouse/${encodeURIComponent(warehouse)}`);
    if (!res.ok) throw new Error("Failed to fetch stock out by warehouse");
    return res.json();
  },

  getStockOutByDateRange: async (startDate, endDate) => {
    const res = await fetch(`${BASE_URL}/stock-out/range?startDate=${startDate}&endDate=${endDate}`);
    if (!res.ok) throw new Error("Failed to fetch stock out by date range");
    return res.json();
  },

  // ================= STOCK TRANSFERS =================
  getStockTransfers: async () => {
    const res = await fetch(`${BASE_URL}/stock-transfers`);
    if (!res.ok) throw new Error("Failed to fetch stock transfers");
    return res.json();
  },

  getStockTransferById: async (id) => {
    const res = await fetch(`${BASE_URL}/stock-transfers/${id}`);
    if (!res.ok) {
      if (res.status === 404) throw new Error("Stock transfer not found");
      throw new Error("Failed to fetch stock transfer");
    }
    return res.json();
  },

  addStockTransfer: async (data) => {
    const res = await fetch(`${BASE_URL}/stock-transfers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Failed to create stock transfer");
    }

    return res.json();
  },

  updateStockTransfer: async (id, data) => {
    const res = await fetch(`${BASE_URL}/stock-transfers/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Failed to update stock transfer");
    }

    return res.json();
  },

  deleteStockTransfer: async (id) => {
    const res = await fetch(`${BASE_URL}/stock-transfers/${id}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Failed to delete stock transfer");
    }

    return res.json();
  },

  updateTransferStatus: async (id, status) => {
    const res = await fetch(`${BASE_URL}/stock-transfers/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Failed to update transfer status");
    }

    return res.json();
  },

  getStockTransfersByFromWarehouse: async (warehouseId) => {
    const res = await fetch(`${BASE_URL}/stock-transfers/from/${warehouseId}`);
    if (!res.ok) throw new Error("Failed to fetch stock transfers by source warehouse");
    return res.json();
  },

  getStockTransfersByToWarehouse: async (warehouseId) => {
    const res = await fetch(`${BASE_URL}/stock-transfers/to/${warehouseId}`);
    if (!res.ok) throw new Error("Failed to fetch stock transfers by destination warehouse");
    return res.json();
  },

  getStockTransfersByStatus: async (status) => {
    const res = await fetch(`${BASE_URL}/stock-transfers/status/${encodeURIComponent(status)}`);
    if (!res.ok) throw new Error("Failed to fetch stock transfers by status");
    return res.json();
  },

  getStockTransfersByDateRange: async (startDate, endDate) => {
    const res = await fetch(`${BASE_URL}/stock-transfers/range?startDate=${startDate}&endDate=${endDate}`);
    if (!res.ok) throw new Error("Failed to fetch stock transfers by date range");
    return res.json();
  },

  // ================= DASHBOARD =================
  getDashboardStats: async () => {
    const res = await fetch(`${BASE_URL}/dashboard/stats`);
    if (!res.ok) throw new Error("Failed to fetch dashboard stats");
    return res.json();
  },

  getRecentActivities: async (limit = 10) => {
    const res = await fetch(`${BASE_URL}/dashboard/activities?limit=${limit}`);
    if (!res.ok) throw new Error("Failed to fetch recent activities");
    return res.json();
  },

  getTopProducts: async (limit = 5) => {
    const res = await fetch(`${BASE_URL}/dashboard/top-products?limit=${limit}`);
    if (!res.ok) throw new Error("Failed to fetch top products");
    return res.json();
  },

  // ================= USERS =================
  getUsers: async () => {
    const res = await fetch(`${BASE_URL}/users`);
    if (!res.ok) throw new Error("Failed to fetch users");
    return res.json();
  },

  addUser: async (data) => {
    const res = await fetch(`${BASE_URL}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to create user");
    }

    return res.json();
  },

  updateUser: async (id, data) => {
    const res = await fetch(`${BASE_URL}/users/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to update user");
    }

    return res.json();
  },

  deleteUser: async (id) => {
    const res = await fetch(`${BASE_URL}/users/${id}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to delete user");
    }

    return res.json();
  },

  // ================= SUPPLIERS =================
  getSuppliers: async () => {
    const res = await fetch(`${BASE_URL}/suppliers`);
    if (!res.ok) throw new Error("Failed to fetch suppliers");
    return res.json();
  },

  getSupplierById: async (id) => {
    const res = await fetch(`${BASE_URL}/suppliers/${id}`);
    if (!res.ok) {
      if (res.status === 404) throw new Error("Supplier not found");
      throw new Error("Failed to fetch supplier");
    }
    return res.json();
  },

  addSupplier: async (data) => {
    const res = await fetch(`${BASE_URL}/suppliers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });

    if (res.status === 409) {
      const error = await res.json();
      throw new Error(error.message || "Supplier already exists");
    }
    if (!res.ok) throw new Error("Failed to add supplier");
    return res.json();
  },

  updateSupplier: async (id, data) => {
    const res = await fetch(`${BASE_URL}/suppliers/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });

    if (res.status === 409) {
      const error = await res.json();
      throw new Error(error.message || "Supplier name already exists");
    }
    if (!res.ok) throw new Error("Failed to update supplier");
    return res.json();
  },

  deleteSupplier: async (id) => {
    const res = await fetch(`${BASE_URL}/suppliers/${id}`, {
      method: "DELETE"
    });

    if (res.status === 409) {
      const error = await res.json();
      throw new Error(error.message || "Cannot delete supplier - it may have associated products or orders");
    }
    if (!res.ok) throw new Error("Failed to delete supplier");
    return res.json();
  },

  getSupplierProducts: async (supplierId) => {
    const res = await fetch(`${BASE_URL}/suppliers/${supplierId}/products`);
    if (!res.ok) throw new Error("Failed to fetch supplier products");
    return res.json();
  },

  // ================= SUPPLIER PURCHASE ORDERS =================
  getSupplierPurchaseOrders: async () => {
    const res = await fetch(`${BASE_URL}/suppliers/purchase-orders`);
    if (!res.ok) throw new Error("Failed to fetch purchase orders");
    return res.json();
  },

  getSupplierPurchaseOrderById: async (id) => {
    const res = await fetch(`${BASE_URL}/suppliers/purchase-orders/${id}`);
    if (!res.ok) {
      if (res.status === 404) throw new Error("Purchase order not found");
      throw new Error("Failed to fetch purchase order");
    }
    return res.json();
  },

  addSupplierPurchaseOrder: async (data) => {
    const res = await fetch(`${BASE_URL}/suppliers/purchase-orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Failed to create purchase order");
    }
    return res.json();
  },

  updateSupplierPurchaseOrder: async (id, data) => {
    const res = await fetch(`${BASE_URL}/suppliers/purchase-orders/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Failed to update purchase order");
    }
    return res.json();
  },

  deleteSupplierPurchaseOrder: async (id) => {
    const res = await fetch(`${BASE_URL}/suppliers/purchase-orders/${id}`, {
      method: "DELETE"
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Failed to delete purchase order");
    }
    return res.json();
  },

  updatePurchaseOrderStatus: async (id, status) => {
    const res = await fetch(`${BASE_URL}/suppliers/purchase-orders/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Failed to update purchase order status");
    }
    return res.json();
  },

  // NEW FUNCTION ADDED HERE
  completeSupplierPurchaseOrder: async (poId) => {
    const res = await fetch(
      `${BASE_URL}/suppliers/purchase-orders/${poId}/complete`,
      { method: "PUT" }
    );

    if (!res.ok) throw new Error("Failed to complete purchase order");
    return res.json();
  },

  getPurchaseOrdersBySupplier: async (supplierId) => {
    const res = await fetch(`${BASE_URL}/suppliers/${supplierId}/purchase-orders`);
    if (!res.ok) throw new Error("Failed to fetch purchase orders by supplier");
    return res.json();
  },

  getPurchaseOrdersByStatus: async (status) => {
    const res = await fetch(`${BASE_URL}/suppliers/purchase-orders/status/${encodeURIComponent(status)}`);
    if (!res.ok) throw new Error("Failed to fetch purchase orders by status");
    return res.json();
  },

  getPurchaseOrdersByDateRange: async (startDate, endDate) => {
    const res = await fetch(`${BASE_URL}/suppliers/purchase-orders/range?startDate=${startDate}&endDate=${endDate}`);
    if (!res.ok) throw new Error("Failed to fetch purchase orders by date range");
    return res.json();
  },

  // ================= LOW STOCK =================
  getLowStockItems: async () => {
    const res = await fetch(`${BASE_URL}/low-stock`);
    if (!res.ok) throw new Error("Failed to fetch low stock");
    return res.json();
  },

  // ================= SETTINGS =================
  getSetting: async (key) => {
    const res = await fetch(`${BASE_URL}/settings/${key}`);
    if (!res.ok) throw new Error("Failed to fetch setting");
    return res.json();
  },

  saveSetting: async (key, data) => {
    const res = await fetch(`${BASE_URL}/settings/${key}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error("Failed to save setting");
    return res.json();
  },

  // ================= WEBSITE INTEGRATION =================
  getWebsiteIntegration: async () => {
    const res = await fetch(`${BASE_URL}/settings/websiteIntegration`);
    if (!res.ok) throw new Error("Failed to fetch website integration setting");
    return res.json();
  },

  saveWebsiteIntegration: async (data) => {
  const res = await fetch(`${BASE_URL}/settings/websiteIntegration`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });

  if (!res.ok) throw new Error("Failed to save website integration setting");
  return res.json();
},

  // ================= REPORTS STORAGE =================
  getGeneratedReports: async () => {
    const res = await fetch(`${BASE_URL}/reports`);
    if (!res.ok) throw new Error("Failed to fetch reports");
    return res.json();
  },

  addGeneratedReport: async (data) => {
    const res = await fetch(`${BASE_URL}/reports`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error("Failed to add report");
    return res.json();
  },

  deleteGeneratedReport: async (id) => {
    const res = await fetch(`${BASE_URL}/reports/${id}`, {
      method: "DELETE"
    });
    if (!res.ok) throw new Error("Failed to delete report");
    return res.json();
  },

  // ================= AUDIT LOGS =================
  getAuditLogs: async () => {
    const res = await fetch(`${BASE_URL}/audit-logs`);
    if (!res.ok) throw new Error("Failed to fetch audit logs");
    return res.json();
  },

  addAuditLog: async (data) => {
    const res = await fetch(`${BASE_URL}/audit-logs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error("Failed to create audit log");
    return res.json();
  },

  getAuditLogsByUser: async (userId) => {
    const res = await fetch(`${BASE_URL}/audit-logs/user/${userId}`);
    if (!res.ok) throw new Error("Failed to fetch audit logs by user");
    return res.json();
  },

  getAuditLogsByDateRange: async (startDate, endDate) => {
    const res = await fetch(`${BASE_URL}/audit-logs/range?startDate=${startDate}&endDate=${endDate}`);
    if (!res.ok) throw new Error("Failed to fetch audit logs by date range");
    return res.json();
  },

  // ================= NOTIFICATIONS =================
  getNotifications: async (userId) => {
    const res = await fetch(`${BASE_URL}/notifications/${userId}`);
    if (!res.ok) throw new Error("Failed to fetch notifications");
    return res.json();
  },

  createNotification: async (data) => {
    const res = await fetch(`${BASE_URL}/notifications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error("Failed to create notification");
    return res.json();
  },

  markNotificationRead: async (id) => {
    const res = await fetch(`${BASE_URL}/notifications/${id}/read`, {
      method: "PUT"
    });
    if (!res.ok) throw new Error("Failed to mark notification as read");
    return res.json();
  },

  markAllNotificationsRead: async (userId) => {
    const res = await fetch(`${BASE_URL}/notifications/${userId}/read-all`, {
      method: "PUT"
    });
    if (!res.ok) throw new Error("Failed to mark all notifications as read");
    return res.json();
  },

  deleteNotification: async (id) => {
    const res = await fetch(`${BASE_URL}/notifications/${id}`, {
      method: "DELETE"
    });
    if (!res.ok) throw new Error("Failed to delete notification");
    return res.json();
  },

  getUnreadCount: async (userId) => {
    const res = await fetch(`${BASE_URL}/notifications/${userId}/unread-count`);
    if (!res.ok) throw new Error("Failed to fetch unread count");
    return res.json();
  },

  // ================= EXPIRY ALERTS =================
  // NEW FUNCTION ADDED HERE
  getExpiryAlerts: async () => {
    const res = await fetch(`${BASE_URL}/expiry-alerts`);
    if (!res.ok) throw new Error("Failed to fetch expiry alerts");
    return res.json();
  }
};

// ================= INVENTORY API FUNCTIONS =================
// Standalone export for inventory functions

export const getInventory = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${BASE_URL}/inventory?${query}`);

  if (!res.ok) {
    throw new Error("Failed to fetch inventory");
  }

  return res.json();
};

// ================= INVENTORY HELPERS =================
export const getInventoryWarehouses = async () => {
  const res = await fetch(`${BASE_URL}/inventory/warehouses`);
  if (!res.ok) throw new Error("Failed to fetch inventory warehouses");
  return res.json(); // ["Warehouse A", "Warehouse B"]
};