import { api } from "../api/api";

/* ===============================
   PRODUCTS
================================ */

// Listen Products (MySQL version uses polling instead of realtime)
export const listenProducts = async (callback) => {
  try {
    const res = await api.get("/products");
    callback(res.data);
  } catch (err) {
    console.error("Error fetching products:", err);
  }
};

// Get product by ID
export const getProductById = async (id) => {
  try {
    const res = await api.get(`/products/${id}`);
    return res.data;
  } catch (err) {
    console.error("Error getting product:", err);
  }
};

// Add product
export const addProduct = async (data) => {
  try {
    const res = await api.post("/products", data);
    return res.data;
  } catch (err) {
    console.error("Error adding product:", err);
    throw err;
  }
};

// Update product
export const updateProduct = async (id, data) => {
  try {
    const res = await api.put(`/products/${id}`, data);
    return res.data;
  } catch (err) {
    console.error("Error updating product:", err);
    throw err;
  }
};

// Delete product
export const deleteProduct = async (id) => {
  try {
    const res = await api.delete(`/products/${id}`);
    return res.data;
  } catch (err) {
    console.error("Error deleting product:", err);
    throw err;
  }
};


/* ===============================
   GENERIC COLLECTION FETCH
================================ */

export const listenCollection = async (name, cb) => {
  try {
    const res = await api.get(`/${name}`);
    cb(res.data);
  } catch (err) {
    console.error(`Error fetching ${name}:`, err);
  }
};


/* ===============================
   SKU GENERATOR
   Backend already generates SKU
================================ */

export const generateSKU = async (warehouse, category) => {
  try {
    // Backend generates SKU automatically when adding product
    // So no need frontend SKU generation

    const res = await api.get("/products");

    const whCode = warehouse.substring(0, 3).toUpperCase();
    const catCode = category.substring(0, 3).toUpperCase();

    const filtered = res.data.filter(p =>
      p.sku &&
      p.sku.startsWith(`${whCode}-${catCode}`)
    );

    let next = 1;

    if (filtered.length > 0) {
      const lastSku = filtered[filtered.length - 1].sku;
      const lastNumber = parseInt(lastSku.split("-").pop());
      next = lastNumber + 1;
    }

    return `${whCode}-${catCode}-${String(next).padStart(4, "0")}`;

  } catch (err) {
    console.error("Error generating SKU:", err);
    return null;
  }
};