import { useEffect, useState, useMemo } from "react";
import { api } from "../api/api";
import { useNavigate } from "react-router-dom";

export default function Brands() {
  const [brands, setBrands] = useState([]);
  const [products, setProducts] = useState([]);
  const navigate = useNavigate();
  
  // Add Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Edit Modal States
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBrand, setEditingBrand] = useState({ id: '', name: '' });

  useEffect(() => {
    const load = async () => {
      try {
        const [b, p] = await Promise.all([
          api.getBrands(),
          api.getProducts()
        ]);
        setBrands(b);
        setProducts(p);
      } catch (error) {
        console.error("Error loading brands:", error);
      }
    };
    load();
  }, []);

  const productCount = useMemo(() => {
    const map = {};
    products.forEach(p => {
      if (p.brand) map[p.brand] = (map[p.brand] || 0) + 1;
    });
    return map;
  }, [products]);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete brand "${name}"?`)) return;
    try {
      await api.deleteBrand(id);
      setBrands(prev => prev.filter(b => b.id !== id));
    } catch (error) {
      console.error("Error deleting brand:", error);
      alert("Failed to delete brand");
    }
  };

  const handleAddBrand = async () => {
    if (!newBrandName.trim()) {
      alert("Brand name is required");
      return;
    }

    try {
      setIsSubmitting(true);
      await api.addBrand({ name: newBrandName.trim() });
      const updatedBrands = await api.getBrands();
      setBrands(updatedBrands);
      setShowAddModal(false);
      setNewBrandName('');
      alert("Brand added successfully!");
    } catch (error) {
      console.error("Error adding brand:", error);
      alert("Failed to add brand");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditBrand = async () => {
    if (!editingBrand.name.trim()) {
      alert("Brand name is required");
      return;
    }

    try {
      setIsSubmitting(true);
      await api.updateBrand(editingBrand.id, { name: editingBrand.name.trim() });
      const updatedBrands = await api.getBrands();
      setBrands(updatedBrands);
      setShowEditModal(false);
      setEditingBrand({ id: '', name: '' });
      alert("Brand updated successfully!");
    } catch (error) {
      console.error("Error updating brand:", error);
      alert("Failed to update brand");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (brand) => {
    setEditingBrand({ id: brand.id, name: brand.name });
    setShowEditModal(true);
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">All Brands</h1>
          <p className="text-gray-500 mt-1">
            Manage product brands in your inventory
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            + Add New Brand
          </button>

          <button
            onClick={() => navigate("/products")}
            className="px-5 py-2 border rounded-lg hover:bg-gray-50 transition"
          >
            ← Back to Products
          </button>
        </div>
      </div>

      {/* BRANDS GRID */}
      {brands.length === 0 ? (
        <div className="bg-white rounded-xl shadow p-12 text-center text-gray-500">
          No brands yet. Click "Add New Brand" to create onea.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {brands.map(brand => {
            const count = productCount[brand.name] || 0;
            return (
              <div
                key={brand.id}
                className="bg-white rounded-xl shadow p-5 border hover:shadow-md transition"
              >
                <div className="flex justify-between items-start">
                  <h3 className="text-lg font-semibold">{brand.name}</h3>

                  <div className="space-x-3 text-sm">
                    <button
                      onClick={() => openEditModal(brand)}
                      className="text-blue-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(brand.id, brand.name)}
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
                      No products in this brand
                    </p>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ADD BRAND MODAL */}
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
              <h3 className="text-xl font-semibold text-gray-900">Add New Brand</h3>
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
              <button
                onClick={() => setShowAddModal(false)}
                className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                onClick={handleAddBrand}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isSubmitting || !newBrandName.trim()}
              >
                {isSubmitting ? 'Adding...' : 'Add Brand'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT BRAND MODAL */}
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
              <h3 className="text-xl font-semibold text-gray-900">Edit Brand</h3>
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
              <button
                onClick={() => setShowEditModal(false)}
                className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                onClick={handleEditBrand}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isSubmitting || !editingBrand.name.trim()}
              >
                {isSubmitting ? 'Updating...' : 'Update Brand'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}