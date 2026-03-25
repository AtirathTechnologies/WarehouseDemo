import { useEffect, useState, useMemo } from "react";
import { api } from "../api/api";
import { useNavigate } from "react-router-dom";

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const navigate = useNavigate();
  
  // Add Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Edit Modal States
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState({ id: '', name: '' });

  useEffect(() => {
    const load = async () => {
      try {
        const [c, p] = await Promise.all([
          api.getCategories(),
          api.getProducts()
        ]);
        setCategories(c);
        setProducts(p);
      } catch (error) {
        console.error("Error loading categories:", error);
      }
    };
    load();
  }, []);

  const productCount = useMemo(() => {
    const map = {};
    products.forEach(p => {
      if (p.category) map[p.category] = (map[p.category] || 0) + 1;
    });
    return map;
  }, [products]);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete category "${name}"?`)) return;
    try {
      await api.deleteCategory(id);
      setCategories(prev => prev.filter(c => c.id !== id));
    } catch (error) {
      console.error("Error deleting category:", error);
      alert("Failed to delete category");
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      alert("Category name is required");
      return;
    }

    try {
      setIsSubmitting(true);
      await api.addCategory({ name: newCategoryName.trim() });
      const updatedCategories = await api.getCategories();
      setCategories(updatedCategories);
      setShowAddModal(false);
      setNewCategoryName('');
      alert("Category added successfully!");
    } catch (error) {
      console.error("Error adding category:", error);
      alert("Failed to add category");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditCategory = async () => {
    if (!editingCategory.name.trim()) {
      alert("Category name is required");
      return;
    }

    try {
      setIsSubmitting(true);
      await api.updateCategory(editingCategory.id, { name: editingCategory.name.trim() });
      const updatedCategories = await api.getCategories();
      setCategories(updatedCategories);
      setShowEditModal(false);
      setEditingCategory({ id: '', name: '' });
      alert("Category updated successfully!");
    } catch (error) {
      console.error("Error updating category:", error);
      alert("Failed to update category");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (category) => {
    setEditingCategory({ id: category.id, name: category.name });
    setShowEditModal(true);
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">All Categories</h1>
          <p className="text-gray-500 mt-1">
            Manage product categories in your inventory
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            + Add New Category
          </button>

          <button
            onClick={() => navigate("/products")}
            className="px-5 py-2 border rounded-lg hover:bg-gray-50 transition"
          >
            ← Back to Products
          </button>
        </div>
      </div>

      {/* CATEGORIES GRID */}
      {categories.length === 0 ? (
        <div className="bg-white rounded-xl shadow p-12 text-center text-gray-500">
          No categories yet. Click "Add New Category" to create one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map(cat => {
            const count = productCount[cat.name] || 0;
            return (
              <div
                key={cat.id}
                className="bg-white rounded-xl shadow p-5 border hover:shadow-md transition"
              >
                <div className="flex justify-between items-start">
                  <h3 className="text-lg font-semibold">{cat.name}</h3>

                  <div className="space-x-3 text-sm">
                    <button
                      onClick={() => openEditModal(cat)}
                      className="text-blue-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(cat.id, cat.name)}
                      className="text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <p className="text-gray-600 mt-1">
                  {count} product{count !== 1 ? "s" : ""}
                </p>

                {count === 0 && (
                  <>
                    <hr className="my-3" />
                    <p className="text-sm text-gray-500">
                      No products in this category
                    </p>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ADD CATEGORY MODAL */}
      {showAddModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div 
            className="bg-white rounded-xl w-full max-w-md p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-gray-900">Add New Category</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-600 transition text-2xl"
              >
                &times;
              </button>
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
              <button
                onClick={() => setShowAddModal(false)}
                className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                onClick={handleAddCategory}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isSubmitting || !newCategoryName.trim()}
              >
                {isSubmitting ? 'Adding...' : 'Add Category'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT CATEGORY MODAL */}
      {showEditModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          onClick={() => setShowEditModal(false)}
        >
          <div 
            className="bg-white rounded-xl w-full max-w-md p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-gray-900">Edit Category</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-gray-400 hover:text-gray-600 transition text-2xl"
              >
                &times;
              </button>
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
              <button
                onClick={() => setShowEditModal(false)}
                className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                onClick={handleEditCategory}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isSubmitting || !editingCategory.name.trim()}
              >
                {isSubmitting ? 'Updating...' : 'Update Category'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}