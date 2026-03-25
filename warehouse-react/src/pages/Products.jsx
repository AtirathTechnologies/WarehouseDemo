// pages/Products.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from "../api/api";
import { useNavigate } from "react-router-dom";

// ✅ FIX: ESLint unused variable warning - motion is used in JSX as <motion.div>
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';

const Products = () => {
  const navigate = useNavigate();

  // ===============================
  // STATE VARIABLES
  // ===============================
  const [allProducts, setAllProducts] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [allBrands, setAllBrands] = useState([]);

  // UI State
  const [currentPageNumber, setCurrentPageNumber] = useState(1);
  const [currentCategoryFilter, setCurrentCategoryFilter] = useState('all');
  const [currentSearchTerm, setCurrentSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Modal States
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCategoryDeleteModal, setShowCategoryDeleteModal] = useState(false);
  const [showBrandDeleteModal, setShowBrandDeleteModal] = useState(false);

  // Add Modal States
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [showAddBrandModal, setShowAddBrandModal] = useState(false);

  // Edit Modal States
  const [showEditCategoryModal, setShowEditCategoryModal] = useState(false);
  const [showEditBrandModal, setShowEditBrandModal] = useState(false);

  // Form States
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newBrandName, setNewBrandName] = useState('');
  const [editingCategory, setEditingCategory] = useState({ id: '', name: '' });
  const [editingBrand, setEditingBrand] = useState({ id: '', name: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Modal State
  const [deleteModal, setDeleteModal] = useState({
    type: 'product',
    id: '',
    name: ''
  });

  // Toast State
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  // Constants
  const ITEMS_PER_PAGE = 5;

  // ===============================
  // ✅ SAFETY MAPPING FUNCTIONS
  // ===============================
  const getCategoryName = (category) => {
    // If category is already a string name, return it
    if (typeof category === 'string' && !category.match(/^\d+$/)) {
      return category;
    }
    
    // Try to find by ID (for safety if backend sends ID)
    const found = allCategories.find(c => c.id === category || c.id === parseInt(category));
    return found ? found.name : category;
  };

  const getBrandName = (brand) => {
    // If brand is already a string name, return it
    if (typeof brand === 'string' && !brand.match(/^\d+$/)) {
      return brand;
    }
    
    // Try to find by ID (for safety if backend sends ID)
    const found = allBrands.find(b => b.id === brand || b.id === parseInt(brand));
    return found ? found.name : brand;
  };

  // ===============================
  // TOAST NOTIFICATION
  // ===============================
  const showToast = useCallback((message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: '', type: 'success' });
    }, 3000);
  }, []);

  // ===============================
  // EXPORT TO CSV FUNCTION
  // ===============================
  const exportToCSV = (data) => {
    if (!data || data.length === 0) {
      showToast("No data to export", "error");
      return;
    }

    const headers = [
      "SKU", "Product Name", "Category", "Brand",
      "Unit", "Stock", "Min Stock", "Warehouse", "Status"
    ];

    const rows = data.map(p => [
      p.sku || "",
      p.name || "",
      getCategoryName(p.category) || "",
      getBrandName(p.brand) || "",
      p.unit || "",
      p.stock || 0,
      p.minStock || 0,
      p.warehouse || "",
      p.status || ""
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.setAttribute("download", `products_export_${new Date().getTime()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast(`Exported ${data.length} products successfully!`, "success");
  };

  // ===============================
  // LOAD DATA FROM MYSQL
  // ===============================
  useEffect(() => {
    const loadAllData = async () => {
      try {
        setIsLoading(true);
        const [products, categories, brands] = await Promise.all([
          api.getProducts(),
          api.getCategories(),
          api.getBrands().catch(() => [])
        ]);

        setAllProducts(Array.isArray(products) ? products : []);
        setAllCategories(Array.isArray(categories) ? categories : []);
        setAllBrands(Array.isArray(brands) ? brands : []);
      } catch (error) {
        console.error('Error loading data from MySQL:', error);
        showToast("Failed to load data from MySQL", "error");
      } finally {
        setIsLoading(false);
      }
    };

    loadAllData();
  }, [showToast]);

  // ===============================
  // FILTERED PRODUCTS
  // ===============================
  const filteredProducts = useMemo(() => {
    let filtered = [...allProducts];

    if (currentSearchTerm) {
      const searchLower = currentSearchTerm.toLowerCase();
      filtered = filtered.filter(p =>
        (p.name || '').toLowerCase().includes(searchLower) ||
        (p.sku || '').toLowerCase().includes(searchLower) ||
        getBrandName(p.brand || '').toLowerCase().includes(searchLower) ||
        getCategoryName(p.category || '').toLowerCase().includes(searchLower)
      );
    }

    if (currentCategoryFilter !== 'all') {
      filtered = filtered.filter(p => 
        getCategoryName(p.category) === currentCategoryFilter
      );
    }

    return filtered;
  }, [allProducts, currentSearchTerm, currentCategoryFilter, allCategories, allBrands]);

  // ===============================
  // PAGINATION CALCULATIONS
  // ===============================
  const totalItems = filteredProducts.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
  const currentPage = totalPages === 0 ? 1 : Math.min(currentPageNumber, totalPages);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const pageItems = filteredProducts.slice(startIndex, endIndex);

  // ===============================
  // ADD CATEGORY HANDLER
  // ===============================
  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      showToast("Category name is required", "error");
      return;
    }

    try {
      setIsSubmitting(true);
      await api.addCategory({ name: newCategoryName.trim() });
      const categories = await api.getCategories();
      setAllCategories(categories);
      showToast("Category added successfully", "success");
      setShowAddCategoryModal(false);
      setNewCategoryName('');
    } catch (error) {
      console.error('Error adding category:', error);
      showToast("Failed to add category", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ===============================
  // EDIT CATEGORY HANDLER
  // ===============================
  const handleEditCategory = async () => {
    if (!editingCategory.name.trim()) {
      showToast("Category name is required", "error");
      return;
    }

    try {
      setIsSubmitting(true);
      await api.updateCategory(editingCategory.id, { name: editingCategory.name.trim() });
      const categories = await api.getCategories();
      setAllCategories(categories);
      showToast("Category updated successfully", "success");
      setShowEditCategoryModal(false);
      setEditingCategory({ id: '', name: '' });
    } catch (error) {
      console.error('Error updating category:', error);
      showToast("Failed to update category", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ===============================
  // ADD BRAND HANDLER
  // ===============================
  const handleAddBrand = async () => {
    if (!newBrandName.trim()) {
      showToast("Brand name is required", "error");
      return;
    }

    try {
      setIsSubmitting(true);
      await api.addBrand({ name: newBrandName.trim() });

      const [updatedProducts, updatedBrands] = await Promise.all([
        api.getProducts(),
        api.getBrands().catch(() => [])
      ]);

      setAllProducts(updatedProducts);
      setAllBrands(updatedBrands || []);
      showToast("Brand added successfully", "success");
      setShowAddBrandModal(false);
      setNewBrandName('');
    } catch (error) {
      console.error('Error adding brand:', error);
      showToast("Failed to add brand", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ===============================
  // EDIT BRAND HANDLER
  // ===============================
  const handleEditBrand = async () => {
    if (!editingBrand.name.trim()) {
      showToast("Brand name is required", "error");
      return;
    }

    try {
      setIsSubmitting(true);
      await api.updateBrand(editingBrand.id, { name: editingBrand.name.trim() });

      const [updatedProducts, updatedBrands] = await Promise.all([
        api.getProducts(),
        api.getBrands().catch(() => [])
      ]);

      setAllProducts(updatedProducts);
      setAllBrands(updatedBrands || []);
      showToast("Brand updated successfully", "success");
      setShowEditBrandModal(false);
      setEditingBrand({ id: '', name: '' });
    } catch (error) {
      console.error('Error updating brand:', error);
      showToast("Failed to update brand", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ===============================
  // DELETE HANDLERS - ✅ MODIFIED: Closes modal and shows only toast
  // ===============================
  const handleDelete = async () => {
    try {
      if (deleteModal.type === 'product') {
        await api.deleteProduct(deleteModal.id);
        const products = await api.getProducts();
        setAllProducts(products);
        showToast(`${deleteModal.name} deleted successfully`, 'success');
        setShowDeleteModal(false);
      } else if (deleteModal.type === 'category') {
        await api.deleteCategory(deleteModal.id);
        const [products, categories] = await Promise.all([
          api.getProducts(),
          api.getCategories()
        ]);
        setAllProducts(products);
        setAllCategories(categories);
        showToast(`Category "${deleteModal.name}" deleted successfully`, 'success');
        setShowCategoryDeleteModal(false);
      } else if (deleteModal.type === 'brand') {
        await api.deleteBrand(deleteModal.id);
        const [updatedProducts, updatedBrands] = await Promise.all([
          api.getProducts(),
          api.getBrands().catch(() => [])
        ]);
        setAllProducts(updatedProducts);
        setAllBrands(updatedBrands || []);
        showToast(`Brand "${deleteModal.name}" deleted successfully`, 'success');
        setShowBrandDeleteModal(false);
      }
      
      setDeleteModal({ type: 'product', id: '', name: '' });
    } catch (error) {
      console.error(`Error deleting ${deleteModal.type}:`, error);

      // ✅ Get backend error message
      const backendMessage =
        error?.response?.data?.message ||
        `This ${deleteModal.type} cannot be deleted because it is in use.`;

      // ✅ CLOSE MODAL IMMEDIATELY
      closeDeleteModal();

      // ✅ SHOW ONLY TOAST
      showToast(backendMessage, 'error');
    }
  };

  // ===============================
  // NAVIGATION
  // ===============================
  const navigateToAddProduct = (productId = null) => {
    if (productId) {
      navigate(`/products/edit/${productId}`);
    } else {
      navigate(`/products/add`);
    }
  };

  // Clear and close delete modal
  const openDeleteModal = (type, id, name) => {
    setDeleteModal({ type, id, name });
    if (type === 'product') setShowDeleteModal(true);
    if (type === 'category') setShowCategoryDeleteModal(true);
    if (type === 'brand') setShowBrandDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setShowCategoryDeleteModal(false);
    setShowBrandDeleteModal(false);
    setDeleteModal({ type: 'product', id: '', name: '' });
  };

  // ===============================
  // OPEN EDIT MODALS
  // ===============================
  const openEditCategoryModal = (category) => {
    setEditingCategory({ id: category.id, name: category.name });
    setShowEditCategoryModal(true);
  };

  const openEditBrandModal = (brand, id) => {
    setEditingBrand({ id: id || brand, name: brand });
    setShowEditBrandModal(true);
  };

  // ===============================
  // GET BRAND COUNTS
  // ===============================
  const getBrandCounts = useMemo(() => {
    const counts = {};
    allProducts.forEach(product => {
      const brandName = getBrandName(product.brand);
      if (brandName) {
        counts[brandName] = (counts[brandName] || 0) + 1;
      }
    });
    return counts;
  }, [allProducts, allBrands]);

  // ===============================
  // GET UNIQUE BRANDS LIST
  // ===============================
  const uniqueBrands = useMemo(() => {
    if (allBrands && allBrands.length > 0) {
      return allBrands;
    }
    const brandSet = new Set();
    allProducts.forEach(product => {
      const brandName = getBrandName(product.brand);
      if (brandName) {
        brandSet.add(brandName);
      }
    });
    return Array.from(brandSet).map(brand => ({ name: brand }));
  }, [allProducts, allBrands]);

  // ===============================
  // RENDER PRODUCTS TABLE
  // ===============================
  const renderProductsTable = () => {
    if (isLoading) {
      return (
        <tr>
          <td colSpan="8" className="px-6 py-8 text-center text-slate-500">
            Loading products...
          </td>
        </tr>
      );
    }

    if (totalItems === 0) {
      return (
        <tr>
          <td colSpan="8" className="px-6 py-8 text-center text-gray-500">
            No products found.
          </td>
        </tr>
      );
    }

    return pageItems.map(product => (
      <motion.tr
        key={product.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
      >
        <td className="px-4 py-3 text-sm font-medium text-gray-900 whitespace-nowrap">{product.sku || 'N/A'}</td>
        
        {/* ✅ OPTIONAL SAFETY: Display in UPPERCASE */}
        <td className="px-4 py-3 text-sm whitespace-nowrap">
          {product.name?.toUpperCase() || 'UNNAMED'}
        </td>
        
        <td className="px-4 py-3 text-sm whitespace-nowrap">
          {getCategoryName(product.category)?.toUpperCase() || "UNCATEGORIZED"}
        </td>
        
        <td className="px-4 py-3 text-sm whitespace-nowrap">
          {getBrandName(product.brand)?.toUpperCase() || "NO BRAND"}
        </td>
        
        <td className="px-4 py-3 text-sm whitespace-nowrap">{product.unit?.toUpperCase() || 'N/A'}</td>
        <td className="px-4 py-3 text-sm whitespace-nowrap">{product.minStock || 0}</td>
        <td className="px-4 py-3 whitespace-nowrap">
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
            product.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}>
            {product.status?.toUpperCase() || 'ACTIVE'}
          </span>
        </td>
        <td className="px-4 py-3 space-x-3 whitespace-nowrap">
          <motion.button
            onClick={() => navigateToAddProduct(product.id)}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            className="text-blue-600 hover:text-blue-800 font-medium text-sm"
          >
            EDIT
          </motion.button>
          <motion.button
            onClick={() => openDeleteModal('product', product.id, product.name)}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            className="text-red-500 hover:text-red-700 font-medium text-sm"
          >
            DELETE
          </motion.button>
        </td>
      </motion.tr>
    ));
  };

  // ===============================
  // RENDER PAGINATION CONTROLS
  // ===============================
  const renderPaginationControls = () => {
    if (totalItems === 0) return null;

    const start = totalItems === 0 ? 0 : startIndex + 1;
    const end = Math.min(endIndex, totalItems);
 
    const buttons = [];
    for (let i = 1; i <= totalPages; i++) {
      buttons.push(
        <motion.button
          key={i}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className={`px-3 py-1 rounded-lg border text-sm ${
            i === currentPage
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-white hover:bg-gray-100 border-gray-300'
          }`}
          onClick={() => setCurrentPageNumber(i)}
        >
          {i}
        </motion.button>
      );
    }

    return (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-sm text-gray-600">
          Showing {start}-{end} of {totalItems} entries
        </p>
        <div className="flex gap-2">
          {buttons}
        </div>
      </div>
    );
  };

  // ===============================
  // MAIN RENDER
  // ===============================
  return (
    <motion.div
      className="mb-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      {/* Toast Notification */}
      <AnimatePresence>
        {toast.show && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            transition={{ duration: 0.3 }}
            className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-lg shadow-xl text-sm flex items-center gap-2 min-w-[300px] max-w-md ${
              toast.type === 'success' ? 'bg-green-600 text-white' :
              toast.type === 'error' ? 'bg-red-600 text-white' :
              'bg-blue-600 text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0">
                {toast.type === 'success' ? '✓' : '✗'}
              </div>
              <div className="flex-1">{toast.message}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        key="productsList"
        initial={{ opacity: 0, x: -40 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 40 }}
        transition={{ duration: 0.3 }}
      >
        <h1 className="text-2xl font-bold mb-4">PRODUCTS</h1>

        {/* SEARCH + FILTER + EXPORT + ADD PRODUCT */}
        <div className="mb-4 flex flex-wrap items-center gap-3">

          {/* 🔍 Search Bar */}
          <div className="relative w-64">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
            <input
              type="text"
              placeholder="Search products, SKU..."
              value={currentSearchTerm}
              onChange={(e) => setCurrentSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white text-gray-800 border border-gray-300 rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* 📂 Category Dropdown */}
          <select
            value={currentCategoryFilter}
            onChange={(e) => setCurrentCategoryFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 w-40"
          >
            <option value="all">ALL CATEGORIES</option>
            {allCategories.map(cat => (
              <option key={cat.id} value={cat.name}>
                {cat.name?.toUpperCase()}
              </option>
            ))}
          </select>

          {/* ✅ EXPORT BUTTON */}
          <motion.button
            onClick={() => exportToCSV(filteredProducts)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-4 py-2 text-sm bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition"
          >
            ⬇ EXPORT
          </motion.button>

          {/* ➕ Add Product Button */}
          <motion.button
            onClick={() => navigateToAddProduct()}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition whitespace-nowrap"
          >
            + ADD PRODUCT
          </motion.button>
        </div>

        {/* Products Table */}
        <div className="bg-white rounded-xl shadow-md mb-4 border-t-4 border-blue-600 overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="bg-blue-600 border-b border-blue-700">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-semibold text-white uppercase tracking-wide whitespace-nowrap">SKU</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-white uppercase tracking-wide whitespace-nowrap">PRODUCT NAME</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-white uppercase tracking-wide whitespace-nowrap">CATEGORY</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-white uppercase tracking-wide whitespace-nowrap">BRAND</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-white uppercase tracking-wide whitespace-nowrap">UNIT</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-white uppercase tracking-wide whitespace-nowrap">MIN STOCK</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-white uppercase tracking-wide whitespace-nowrap">STATUS</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-white uppercase tracking-wide whitespace-nowrap">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {renderProductsTable()}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-4 mb-8">
          {renderPaginationControls()}
        </div>

        {/* ================= CATEGORIES SECTION ================= */}
        <h2 className="text-xl font-bold mt-12 mb-4">CATEGORIES</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Add Category Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-xl shadow border-t-4 border-blue-600 p-6"
          >
            <h2 className="text-lg font-semibold mb-4">ADD NEW CATEGORY</h2>
            <motion.button
              onClick={() => setShowAddCategoryModal(true)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition"
            >
              + ADD CATEGORY
            </motion.button>
          </motion.div>

          {/* Existing Categories Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-xl shadow border-t-4 border-blue-600 p-6"
          >
            <h2 className="text-lg font-semibold mb-4">EXISTING CATEGORIES</h2>

            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
              {allCategories.length === 0 ? (
                <p className="text-gray-500 text-sm py-2">No categories found</p>
              ) : (
                allCategories.slice(0, 5).map(cat => (
                  <div
                    key={cat.id}
                    className="flex justify-between items-center border rounded-lg px-4 py-3 hover:bg-gray-50"
                  >
                    <div>
                      <p className="font-medium text-gray-800">{cat.name?.toUpperCase()}</p>
                      <p className="text-sm text-gray-500">
                        {cat.productCount || allProducts.filter(p => 
                          getCategoryName(p.category) === cat.name
                        ).length} products
                      </p>
                    </div>

                    <div className="space-x-3 text-sm">
                      <button
                        onClick={() => openEditCategoryModal(cat)}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        EDIT
                      </button>
                      <button
                        onClick={() => openDeleteModal('category', cat.id, cat.name)}
                        className="text-red-500 hover:text-red-700 font-medium"
                      >
                        DELETE
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <motion.button
              onClick={() => navigate("/categories")}
              whileHover={{ x: 5 }}
              className="mt-4 text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center gap-1"
            >
              VIEW ALL CATEGORIES ({allCategories.length}) →
            </motion.button>
          </motion.div>

        </div>

        {/* ================= BRANDS SECTION ================= */}
        <h2 className="text-xl font-bold mt-12 mb-4">BRANDS</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Add Brand Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-xl shadow border-t-4 border-blue-600 p-6"
          >
            <h2 className="text-lg font-semibold mb-4">ADD NEW BRAND</h2>
            <motion.button
              onClick={() => setShowAddBrandModal(true)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition"
            >
              + ADD BRAND
            </motion.button>
          </motion.div>

          {/* Existing Brands Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-xl shadow border-t-4 border-blue-600 p-6"
          >
            <h2 className="text-lg font-semibold mb-4">EXISTING BRANDS</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[300px] overflow-y-auto pr-2">
              {uniqueBrands.length === 0 ? (
                <p className="text-gray-500 text-sm py-2 col-span-2">No brands found</p>
              ) : (
                uniqueBrands.slice(0, 6).map(brand => {
                  const brandName = typeof brand === 'string' ? brand : brand.name;
                  const brandId = brand.id || brandName;
                  const count = getBrandCounts[brandName] || 0;

                  return (
                    <div
                      key={brandId}
                      className="border rounded-lg p-4 hover:bg-gray-50 transition"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-gray-800">{brandName?.toUpperCase()}</p>
                          <p className="text-sm text-gray-500 mt-1">{count} products</p>
                        </div>
                        <div className="space-x-2 text-sm">
                          <button
                            onClick={() => openEditBrandModal(brandName, brandId)}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            EDIT
                          </button>
                          <button
                            onClick={() => openDeleteModal('brand', brandId, brandName)}
                            className="text-red-500 hover:text-red-700"
                          >
                            DELETE
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <motion.button
              onClick={() => navigate("/brands")}
              whileHover={{ x: 5 }}
              className="mt-4 text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center gap-1"
            >
              VIEW ALL BRANDS ({uniqueBrands.length}) →
            </motion.button>
          </motion.div>

        </div>

      </motion.div>

      {/* Add Category Modal */}
      <AnimatePresence>
        {showAddCategoryModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
            onClick={() => setShowAddCategoryModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              transition={{ duration: 0.25 }}
              className="bg-white rounded-xl w-full max-w-md p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold text-gray-900">ADD NEW CATEGORY</h3>
                <motion.button
                  onClick={() => setShowAddCategoryModal(false)}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="text-gray-400 hover:text-gray-600 transition text-2xl"
                >
                  &times;
                </motion.button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category Name
                  </label>
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Enter category name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    autoFocus
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleAddCategory();
                      }
                    }}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t mt-6">
                <motion.button
                  onClick={() => setShowAddCategoryModal(false)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium"
                  disabled={isSubmitting}
                >
                  CANCEL
                </motion.button>
                <motion.button
                  onClick={handleAddCategory}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isSubmitting || !newCategoryName.trim()}
                >
                  {isSubmitting ? 'ADDING...' : 'ADD CATEGORY'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Category Modal */}
      <AnimatePresence>
        {showEditCategoryModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
            onClick={() => setShowEditCategoryModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              transition={{ duration: 0.25 }}
              className="bg-white rounded-xl w-full max-w-md p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold text-gray-900">EDIT CATEGORY</h3>
                <motion.button
                  onClick={() => setShowEditCategoryModal(false)}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="text-gray-400 hover:text-gray-600 transition text-2xl"
                >
                  &times;
                </motion.button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category Name
                  </label>
                  <input
                    type="text"
                    value={editingCategory.name}
                    onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                    placeholder="Enter category name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    autoFocus
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleEditCategory();
                      }
                    }}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t mt-6">
                <motion.button
                  onClick={() => setShowEditCategoryModal(false)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium"
                  disabled={isSubmitting}
                >
                  CANCEL
                </motion.button>
                <motion.button
                  onClick={handleEditCategory}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isSubmitting || !editingCategory.name.trim()}
                >
                  {isSubmitting ? 'UPDATING...' : 'UPDATE CATEGORY'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Brand Modal */}
      <AnimatePresence>
        {showAddBrandModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
            onClick={() => setShowAddBrandModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              transition={{ duration: 0.25 }}
              className="bg-white rounded-xl w-full max-w-md p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold text-gray-900">ADD NEW BRAND</h3>
                <motion.button
                  onClick={() => setShowAddBrandModal(false)}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="text-gray-400 hover:text-gray-600 transition text-2xl"
                >
                  &times;
                </motion.button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Brand Name
                  </label>
                  <input
                    type="text"
                    value={newBrandName}
                    onChange={(e) => setNewBrandName(e.target.value)}
                    placeholder="Enter brand name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    autoFocus
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleAddBrand();
                      }
                    }}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t mt-6">
                <motion.button
                  onClick={() => setShowAddBrandModal(false)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium"
                  disabled={isSubmitting}
                >
                  CANCEL
                </motion.button>
                <motion.button
                  onClick={handleAddBrand}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isSubmitting || !newBrandName.trim()}
                >
                  {isSubmitting ? 'ADDING...' : 'ADD BRAND'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Brand Modal */}
      <AnimatePresence>
        {showEditBrandModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
            onClick={() => setShowEditBrandModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              transition={{ duration: 0.25 }}
              className="bg-white rounded-xl w-full max-w-md p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold text-gray-900">EDIT BRAND</h3>
                <motion.button
                  onClick={() => setShowEditBrandModal(false)}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="text-gray-400 hover:text-gray-600 transition text-2xl"
                >
                  &times;
                </motion.button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Brand Name
                  </label>
                  <input
                    type="text"
                    value={editingBrand.name}
                    onChange={(e) => setEditingBrand({ ...editingBrand, name: e.target.value })}
                    placeholder="Enter brand name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    autoFocus
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleEditBrand();
                      }
                    }}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t mt-6">
                <motion.button
                  onClick={() => setShowEditBrandModal(false)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium"
                  disabled={isSubmitting}
                >
                  CANCEL
                </motion.button>
                <motion.button
                  onClick={handleEditBrand}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isSubmitting || !editingBrand.name.trim()}
                >
                  {isSubmitting ? 'UPDATING...' : 'UPDATE BRAND'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal - Product */}
      <AnimatePresence>
        {showDeleteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              transition={{ duration: 0.25 }}
              className="bg-white rounded-xl w-full max-w-md p-6 shadow-xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold text-gray-900">CONFIRM DELETE</h3>
                <motion.button
                  onClick={closeDeleteModal}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="text-gray-400 hover:text-gray-600 transition text-2xl"
                >
                  &times;
                </motion.button>
              </div>

              <div className="space-y-4">
                <p className="text-gray-600">
                  Are you sure you want to delete <span className="font-semibold text-gray-900">{deleteModal.name?.toUpperCase()}</span>?
                </p>
                <p className="text-red-500 text-sm mt-2">
                  This action cannot be undone.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t">
                <motion.button
                  onClick={closeDeleteModal}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium"
                >
                  CANCEL
                </motion.button>
                <motion.button
                  onClick={handleDelete}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition"
                >
                  DELETE
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Category Modal */}
      <AnimatePresence>
        {showCategoryDeleteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              transition={{ duration: 0.25 }}
              className="bg-white rounded-xl w-full max-w-md p-6 shadow-xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold text-gray-900">DELETE CATEGORY</h3>
                <motion.button
                  onClick={closeDeleteModal}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="text-gray-400 hover:text-gray-600 transition text-2xl"
                >
                  &times;
                </motion.button>
              </div>

              <div className="space-y-4">
                <p className="text-gray-600">
                  Are you sure you want to delete category <span className="font-semibold text-gray-900">{deleteModal.name?.toUpperCase()}</span>?
                </p>
                <p className="text-sm text-orange-600">
                  Products in this category will become uncategorized.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t">
                <motion.button
                  onClick={closeDeleteModal}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium"
                >
                  CANCEL
                </motion.button>
                <motion.button
                  onClick={handleDelete}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition"
                >
                  DELETE
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Brand Modal */}
      <AnimatePresence>
        {showBrandDeleteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              transition={{ duration: 0.25 }}
              className="bg-white rounded-xl w-full max-w-md p-6 shadow-xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold text-gray-900">DELETE BRAND</h3>
                <motion.button
                  onClick={closeDeleteModal}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="text-gray-400 hover:text-gray-600 transition text-2xl"
                >
                  &times;
                </motion.button>
              </div>

              <div className="space-y-4">
                <p className="text-gray-600">
                  Are you sure you want to delete brand <span className="font-semibold text-gray-900">{deleteModal.name?.toUpperCase()}</span>?
                </p>
                <p className="text-sm text-orange-600">
                  Products with this brand will show "NO BRAND".
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t">
                <motion.button
                  onClick={closeDeleteModal}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium"
                >
                  CANCEL
                </motion.button>
                <motion.button
                  onClick={handleDelete}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition"
                >
                  DELETE
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default Products;