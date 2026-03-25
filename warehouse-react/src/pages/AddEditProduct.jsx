// pages/AddEditProduct.jsx
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api/api"; // ✅ MySQL backend API

export default function AddEditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();

  // State
  const [product, setProduct] = useState({
    sku: "",
    name: "",
    category: "",     // This will store category ID
    brand: "",        // This will store brand ID
    unit: "kg",
    stock: 0,
    minStock: 10,
    warehouse: "",
    description: "",
    status: "Active"
  });

  // ✅ Dropdown data states
  const [warehouses, setWarehouses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  
  // UI states
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // ✅ STEP 1: Fetch warehouses
  useEffect(() => {
    let isMounted = true;

    const fetchWarehouses = async () => {
      try {
        const data = await api.getWarehouses();
        if (isMounted) {
          setWarehouses(data);
        }
      } catch (err) {
        console.error("Failed to fetch warehouses", err);
        if (isMounted) {
          setError("Failed to load warehouses");
        }
      }
    };

    fetchWarehouses();

    return () => {
      isMounted = false;
    };
  }, []);

  // ✅ STEP 2: Fetch categories & brands together
  useEffect(() => {
    let isMounted = true;

    const fetchCategoriesAndBrands = async () => {
      try {
        const [catData, brandData] = await Promise.all([
          api.getCategories(),
          api.getBrands()
        ]);

        if (isMounted) {
          setCategories(catData);
          setBrands(brandData);
        }
      } catch (err) {
        console.error("Failed to fetch categories/brands", err);
        if (isMounted) {
          setError("Failed to load categories or brands");
        }
      }
    };

    fetchCategoriesAndBrands();

    return () => {
      isMounted = false;
    };
  }, []);

  // ✅ STEP 3: Fetch product for edit mode
  useEffect(() => {
    if (!id) return;

    let isMounted = true;
    setIsLoading(true);

    const fetchProduct = async () => {
      try {
        const data = await api.getProductById(id);
        if (isMounted) {
          // ✅ Data from backend has category and brand as IDs
          setProduct({
            sku: data.sku || "",
            name: data.name || "",
            category: data.category_id || "",  // This should be the category ID
            brand: data.brand_id || "",        // This should be the brand ID
            unit: data.unit || "kg",
            stock: data.stock || 0,
            minStock: data.minStock || 10,
            warehouse: data.warehouse || "",
            description: data.description || "",
            status: data.status || "Active"
          });
        }
      } catch (err) {
        console.error("Error loading product:", err);
        if (isMounted) {
          setError("Failed to load product");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchProduct();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProduct(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // ✅ STEP 4: Save product
  const saveProduct = async (e) => {
    e.preventDefault();
    setError("");

    // Validation
    if (!product.name?.trim()) {
      setError("Product name is required");
      return;
    }

    if (!product.category) {
      setError("Please select a category");
      return;
    }

    if (!product.brand) {
      setError("Please select a brand");
      return;
    }

    if (!product.warehouse) {
      setError("Please select a warehouse");
      return;
    }

    if (product.stock < 0) {
      setError("Stock cannot be negative");
      return;
    }

    if (product.minStock < 0) {
      setError("Minimum stock cannot be negative");
      return;
    }

    try {
      setIsLoading(true);

      // ✅ Prepare product data for API - SENDING IDs for category and brand
      const productData = {
  name: product.name.trim(),
  category_id: product.category,   // ✅ FIXED
  brand_id: product.brand,         // ✅ FIXED
  unit: product.unit,
  stock: Number(product.stock),
  minStock: Number(product.minStock),
  warehouse: product.warehouse,
  description: product.description?.trim() || '',
  status: product.status || "Active"
};

      if (id) {
        // Update existing product
        await api.updateProduct(id, {
          ...productData,
          sku: product.sku // ✅ Include SKU for updates
        });
        alert("Product updated successfully!");
      } else {
        // Add new product (SKU generated on backend)
        await api.addProduct(productData);
        alert("Product added successfully!");
      }

      navigate("/products");
    } catch (error) {
      console.error("Error saving product:", error);
      setError(error.message || "Failed to save product. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading && id) {
    return (
      <div className="max-w-4xl mx-auto bg-white p-6 rounded-xl shadow-md">
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Loading product...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <form onSubmit={saveProduct} className="bg-white p-6 rounded-xl shadow-md space-y-4">
        <h1 className="text-2xl font-bold text-gray-800">
          {id ? "Edit Product" : "Add New Product"}
        </h1>

        {/* SKU Display (Read-only) - Only in edit mode */}
        {id && product.sku && (
          <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              SKU (Auto-generated)
            </label>
            <input
              type="text"
              value={product.sku}
              className="w-full px-4 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-600"
              disabled
              readOnly
            />
            <p className="text-xs text-gray-500 mt-1">SKU is auto-generated and cannot be changed</p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg border border-red-200">
            {error}
          </div>
        )}

        {/* Form Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Product Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Product Name <span className="text-red-500">*</span>
            </label>
            <input
              name="name"
              type="text"
              value={product.name || ""}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              placeholder="e.g., Basmati Rice"
              required
            />
          </div>

          {/* ============================================== */}
          {/* ✅ FIXED: Category Dropdown - Sends ID */}
          {/* ============================================== */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Category <span className="text-red-500">*</span>
            </label>
            <select
              name="category"  // ✅ Maps to product.category (stores ID)
              value={product.category || ""}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              required
            >
              <option value="">Select Category</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}> {/* ✅ value is ID */}
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* ============================================== */}
          {/* ✅ FIXED: Brand Dropdown - Sends ID */}
          {/* ============================================== */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Brand <span className="text-red-500">*</span>
            </label>
            <select
              name="brand"  // ✅ Maps to product.brand (stores ID)
              value={product.brand || ""}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              required
            >
              <option value="">Select Brand</option>
              {brands.map(brand => (
                <option key={brand.id} value={brand.id}> {/* ✅ value is ID */}
                  {brand.name}
                </option>
              ))}
            </select>
          </div>

          {/* Unit */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Unit <span className="text-red-500">*</span>
            </label>
            <select
              name="unit"
              value={product.unit || "kg"}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              required
            >
              <option value="kg">Kilogram (kg)</option>
              <option value="g">Gram (g)</option>
              <option value="pcs">Pieces (pcs)</option>
              <option value="liter">Liter (L)</option>
              <option value="ml">Milliliter (ml)</option>
              <option value="pack">Pack</option>
              <option value="box">Box</option>
              <option value="carton">Carton</option>
            </select>
          </div>

          {/* Stock */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Current Stock <span className="text-red-500">*</span>
            </label>
            <input
              name="stock"
              type="number"
              value={product.stock || 0}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              min="0"
              step="1"
              required
            />
          </div>

          {/* Min Stock */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Minimum Stock <span className="text-red-500">*</span>
            </label>
            <input
              name="minStock"
              type="number"
              value={product.minStock || 10}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              min="0"
              step="1"
              required
            />
          </div>

          {/* Warehouse Dropdown */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Warehouse <span className="text-red-500">*</span>
            </label>
            <select
              name="warehouse"
              value={product.warehouse || ""}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              required
            >
              <option value="">Select Warehouse</option>
              {warehouses.map(warehouse => (
                <option key={warehouse.id} value={warehouse.name}> {/* ✅ value is name */}
                  {warehouse.name} ({warehouse.code})
                </option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              name="status"
              value={product.status || "Active"}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Discontinued">Discontinued</option>
            </select>
          </div>
        </div>

        {/* Description - Full Width */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            name="description"
            rows="3"
            value={product.description || ""}
            onChange={handleInputChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
            placeholder="Enter product description, specifications, or notes..."
          />
        </div>

        {/* Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <button
            type="button"
            onClick={() => navigate("/products")}
            className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium text-gray-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className={`px-6 py-2 rounded-lg font-medium transition ${
              isLoading
                ? 'bg-blue-400 cursor-not-allowed text-white'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {isLoading ? (
              <span className="flex items-center">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Saving...
              </span>
            ) : (
              id ? 'Update Product' : 'Save Product'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}