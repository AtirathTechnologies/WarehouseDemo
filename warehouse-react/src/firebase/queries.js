import { api } from "../api/api";

/* ===============================
   PRODUCTS
================================ */

// Get all products
export const getProducts = async () => {
  try {
    const res = await api.get("/products");
    return res.data;
  } catch (err) {
    console.error("Error fetching products:", err);
    return [];
  }
};

// Add new product
export const addProduct = async (data) => {
  try {
    const res = await api.post("/products", data);
    return res.data;
  } catch (err) {
    console.error("Error adding product:", err);
    throw err;
  }
};


/* ===============================
   INVENTORY (mapped to products or stock)
================================ */

export const getInventory = async () => {
  try {
    // assuming inventory is products list
    const res = await api.get("/products");
    return res.data;
  } catch (err) {
    console.error("Error fetching inventory:", err);
    return [];
  }
};


/* ===============================
   USERS
================================ */

export const getUsersRealtime = async (callback) => {
  try {
    const res = await api.get("/users");
    callback(res.data);
  } catch (err) {
    console.error("Error fetching users:", err);
  }
};