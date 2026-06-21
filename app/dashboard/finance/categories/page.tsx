"use client";

import { useState, useEffect } from "react";
import Cookies from "js-cookie";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { FiPlus, FiX } from "react-icons/fi";
import { BiSearch } from "react-icons/bi";
import { useToast } from "@/shared/components/alerts";
import { apiClient, API_ENDPOINTS } from "@/shared/config/api";

interface Category {
  id: string;
  name: string;
  type: "income" | "expense";
  updatedDate: string;
}

// Dummy categories data
const DUMMY_CATEGORIES: Category[] = []; // Categories will be fetched from the API

interface CategoryFormData {
  name: string;
  type: "income" | "expense";
}

const COOKIE_KEY = "pepcut_selected_workspace";

const getWorkspaceIdFromCookie = () => {
  const saved = Cookies.get(COOKIE_KEY);
  if (!saved) return null;

  try {
    const savedWorkspace = JSON.parse(saved);
    return savedWorkspace?.workspaceId ?? null;
  } catch {
    return null;
  }
};

export default function CategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState<Category[]>(DUMMY_CATEGORIES);
  const [isLoading, setIsLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    null,
  );
  const [formData, setFormData] = useState<CategoryFormData>({
    name: "",
    type: "income",
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ name?: string }>({});

  const filteredCategories = categories.filter((cat) =>
    cat.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const fetchCategories = async () => {
    const workspaceId = getWorkspaceIdFromCookie();
    if (!workspaceId) {
      setCategories([]);
      return;
    }

    try {
      setIsLoading(true);
      const resp = await apiClient.get(
        `${API_ENDPOINTS.CATEGORY}?workspaceId=${workspaceId}`,
      );
      const data = resp.data?.data ?? resp.data?.categories ?? resp.data;
      if (Array.isArray(data)) {
        const mapped: Category[] = data.map(
          (c: any): Category => ({
            id:
              (c.category_id as string) ??
              (c.id as string) ??
              String(Math.random().toString(36).substr(2, 9)),
            name: (c.name as string) ?? "",
            type: c.is_income ? "income" : "expense",
            updatedDate:
              (c.updated_at as string) ??
              (c.created_at as string) ??
              new Date().toISOString(),
          }),
        );
        setCategories(mapped);
      } else {
        setCategories([]);
      }
    } catch (err) {
      console.error("Failed to fetch categories", err);
      toast.error("Failed to load categories");
      setCategories([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddOrUpdateCategory = async () => {
    setFieldErrors({});

    if (!formData.name.trim()) {
      setFieldErrors({ name: "Category name is required" });
      return;
    }

    if (isEditMode && editingCategoryId) {
      // Update existing category via API (only name allowed)
      const workspaceId = getWorkspaceIdFromCookie();
      if (!workspaceId) {
        toast.error("Unable to update category: workspace not selected.");
        return;
      }

      try {
        await apiClient.put(`${API_ENDPOINTS.CATEGORY}/${editingCategoryId}`, {
          workspaceId,
          name: formData.name.trim(),
        });

        await fetchCategories();
        toast.success(`Category "${formData.name}" updated successfully`);
        setShowModal(false);
        setIsEditMode(false);
        setEditingCategoryId(null);
        setFormData({ name: "", type: "income" });
      } catch (err) {
        console.error("Failed to update category", err);
        toast.error("Failed to update category. Please try again.");
      }

      return;
    }

    const workspaceId = getWorkspaceIdFromCookie();
    if (!workspaceId) {
      toast.error("Unable to add category: workspace not selected.");
      return;
    }

    try {
      const payload = {
        workspaceId,
        name: formData.name.trim(),
        isIncome: formData.type === "income",
      };

      const response = await apiClient.post(API_ENDPOINTS.CATEGORY, payload);
      await fetchCategories();
      toast.success(`Category "${formData.name}" added successfully`);
      setShowModal(false);
      setFormData({ name: "", type: "income" });
    } catch (error) {
      console.error("Failed to add category", error);
      toast.error("Failed to add category. Please try again.");
    }
  };

  const handleEditCategory = (category: Category) => {
    setIsEditMode(true);
    setEditingCategoryId(category.id);
    setFormData({ name: category.name, type: category.type });
    setShowModal(true);
    setFieldErrors({});
  };

  const handleDeleteCategory = (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
      return;
    }
    setCategories((prev) => prev.filter((cat) => cat.id !== id));
    toast.success(`Category "${name}" deleted`);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setIsEditMode(false);
    setEditingCategoryId(null);
    setFormData({ name: "", type: "income" });
    setFieldErrors({});
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <DashboardLayout menu="book-keeping">
      <div className="p-6 overflow-x-hidden">
        {/* Header */}
        <div className="mb-6 max-w-full">
          <div className="flex items-center justify-between mb-4 gap-4">
            <div className="min-w-0">
              <h1 className="text-xl font-semibold text-gray-900">
                Finance Categories
              </h1>
              <p className="text-xs text-gray-500 mt-1">
                Manage income and expense categories
              </p>
            </div>
            <button
              onClick={() => {
                setIsEditMode(false);
                setEditingCategoryId(null);
                setFormData({ name: "", type: "income" });
                setShowModal(true);
              }}
              className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors flex items-center gap-1.5 flex-shrink-0"
            >
              <FiPlus className="text-sm" />
              Add Category
            </button>
          </div>

          {/* Search */}
          <div className="flex items-center gap-2 bg-white">
            <div className="flex-1 relative">
              <BiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
              <input
                type="text"
                placeholder="Search categories..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-black pl-9 pr-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        {filteredCategories.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[150px]">
                      Name
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[100px]">
                      Type
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">
                      Updated Date
                    </th>
                    <th className="pl-8 pr-4 py-2 text-left text-xs font-normal text-gray-500 whitespace-nowrap sticky right-0 bg-gray-50">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center">
                      <p className="text-xs text-gray-500">
                        {categories.length === 0
                          ? "No categories yet. Create one to get started."
                          : "No categories match your search."}
                      </p>
                      {categories.length === 0 && (
                        <button
                          onClick={() => setShowModal(true)}
                          className="mt-3 px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-900 rounded hover:bg-gray-50 transition-colors"
                        >
                          Add Category
                        </button>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[150px]">
                      Name
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[100px]">
                      Type
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">
                      Updated Date
                    </th>
                    <th className="px-3 py-2 text-center text-xs font-normal text-gray-500 min-w-[150px] sticky right-0 bg-gray-50">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCategories.map((category, index) => (
                    <tr
                      key={category.id}
                      className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                        index % 2 === 0 ? "bg-white" : "bg-gray-50/30"
                      }`}
                    >
                      <td className="px-3 py-2.5 text-xs text-gray-900">
                        <div className="truncate" title={category.name}>
                          {category.name}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs">
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            category.type === "income"
                              ? "text-green-700"
                              : "text-red-600"
                          }`}
                        >
                          {category.type === "income" ? "Income" : "Expense"}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-600">
                        {formatDate(category.updatedDate)}
                      </td>
                      <td
                        className={`px-3 py-2.5 sticky right-0 ${
                          index % 2 === 0 ? "bg-white" : "bg-gray-50/30"
                        }`}
                      >
                        <div className="flex items-center justify-end gap-3">
                          <button
                            onClick={() => handleEditCategory(category)}
                            className="text-xs text-blue-600 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() =>
                              handleDeleteCategory(category.id, category.name)
                            }
                            className="text-xs text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Category Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-900">
                {isEditMode ? "Edit Category" : "Add Category"}
              </h2>
              <button
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <FiX className="text-xl" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 space-y-4">
              {/* Name */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name || ""}
                  onChange={(e) => {
                    setFormData({ ...formData, name: e.target.value });
                    if (fieldErrors.name) {
                      setFieldErrors({ ...fieldErrors, name: undefined });
                    }
                  }}
                  placeholder="e.g., Office Rent"
                  className={`w-full text-xs px-3 py-2 border rounded focus:outline-none focus:ring-1 ${
                    fieldErrors.name
                      ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                      : "border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                  }`}
                />
                {fieldErrors.name && (
                  <p className="text-xs text-red-500 mt-1">
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              {/* Type — not editable when updating an existing category */}
              {!isEditMode && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        type: e.target.value as "income" | "expense",
                      })
                    }
                    className="w-full text-xs px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    disabled={isEditMode}
                  >
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                  </select>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-200">
              <button
                onClick={handleCloseModal}
                className="px-4 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAddOrUpdateCategory}
                className="px-4 py-2 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors"
              >
                {isEditMode ? "Update Category" : "Add Category"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
