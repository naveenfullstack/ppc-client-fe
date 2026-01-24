"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { FiPlus, FiCopy, FiCheck } from "react-icons/fi";
import { BiSearch } from "react-icons/bi";
import { useCollections } from "@/shared/hooks/cms/useCollections";
import { useDeleteCollection } from "@/shared/hooks/cms/useDeleteCollection";
import ConfirmModal from "./[collectionId]/components/ConfirmModal";

export default function CMSPage() {
    const router = useRouter();
    const [mounted, setMounted] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [copiedValue, setCopiedValue] = useState<string | null>(null);
    const [deleteModal, setDeleteModal] = useState<{
        isOpen: boolean;
        collectionId: string | null;
        collectionName: string | null;
    }>({ isOpen: false, collectionId: null, collectionName: null });
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    // Fetch collections from API
    const { data, isLoading, error } = useCollections();

    const collections = data?.collections || [];

    // Delete mutation
    const deleteCollectionMutation = useDeleteCollection();

    // Show toast notification
    const showToast = (message: string, type: 'success' | 'error') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    // Handle delete confirmation
    const handleDeleteClick = (collectionId: string, collectionName: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setDeleteModal({ isOpen: true, collectionId, collectionName });
    };

    // Execute delete
    const confirmDelete = () => {
        if (!deleteModal.collectionId) return;

        deleteCollectionMutation.mutate(deleteModal.collectionId, {
            onSuccess: () => {
                showToast('Collection deleted successfully!', 'success');
                setDeleteModal({ isOpen: false, collectionId: null, collectionName: null });
            },
            onError: (error: any) => {
                showToast(
                    error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to delete collection',
                    'error'
                );
                setDeleteModal({ isOpen: false, collectionId: null, collectionName: null });
            }
        });
    };

    // Set mounted state
    useEffect(() => {
        setMounted(true);
    }, []);

    const handleCopy = async (text: string) => {
        await navigator.clipboard.writeText(text);
        setCopiedValue(text);
        setTimeout(() => setCopiedValue(null), 2000);
    };

    const filteredCollections = collections.filter(collection =>
        collection.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        collection.collectionId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        collection.description.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Format date helper
    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    // Prevent hydration mismatch
    if (!mounted) {
        return (
            <DashboardLayout>
                <div className="p-6">
                    <div className="bg-white border border-gray-200 rounded p-12 text-center">
                        <div className="flex items-center justify-center gap-2">
                            <svg className="animate-spin h-5 w-5 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <p className="text-xs text-gray-500">Loading...</p>
                        </div>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="p-6 overflow-x-hidden">
                {/* Header */}
                <div className="mb-6 max-w-full">
                    <div className="flex items-center justify-between mb-4 gap-4">
                        <div className="min-w-0">
                            <h1 className="text-xl font-semibold text-gray-900">Content Management System</h1>
                            <p className="text-xs text-gray-500 mt-1">
                                Manage your content collections
                            </p>
                        </div>
                        <button
                            onClick={() => router.push("/dashboard/apps/cms/create")}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors flex items-center gap-1.5 flex-shrink-0"
                        >
                            <FiPlus className="text-sm" />
                            Create Collection
                        </button>
                    </div>

                    {/* Search */}
                    <div className="flex items-center gap-2 bg-white">
                        <div className="flex-1 relative">
                            <BiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                            <input
                                type="text"
                                placeholder="Search collections..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full text-black pl-9 pr-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>
                    </div>
                </div>

                {/* Collections Table */}
                {isLoading ? (
                    <div className="bg-white border border-gray-200 rounded p-12 text-center">
                        <div className="flex items-center justify-center gap-2">
                            <svg className="animate-spin h-5 w-5 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <p className="text-xs text-gray-500">Loading collections...</p>
                        </div>
                    </div>
                ) : error ? (
                    <div className="bg-white border border-red-200 rounded p-12 text-center">
                        <p className="text-xs text-red-600 mb-3">
                            {error instanceof Error ? error.message : 'Failed to load collections'}
                        </p>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-900 rounded hover:bg-gray-50 transition-colors"
                        >
                            Retry
                        </button>
                    </div>
                ) : filteredCollections.length === 0 ? (
                    <div className="bg-white border border-gray-200 rounded p-12 text-center">
                        <p className="text-xs text-gray-500">No collections found</p>
                        <button
                            onClick={() => router.push("/dashboard/apps/cms/create")}
                            className="mt-3 px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-900 rounded hover:bg-gray-50 transition-colors"
                        >
                            Create Collection
                        </button>
                    </div>
                ) : (
                    <div className="bg-white border border-gray-200 rounded overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-max text-xs">
                                <thead>
                                    <tr className="bg-gray-50 border-b border-gray-200">
                                        <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600">Collection ID</th>
                                        <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600">Collection Name</th>
                                        <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600">Data Count</th>
                                        <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600">Description</th>
                                        <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600">Tags</th>
                                        <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600">Send Email</th>
                                        <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600">Created</th>
                                        <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600">Updated</th>
                                        <th className="text-right py-2.5 px-4 text-xs font-medium text-gray-600">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredCollections.map((collection, index) => (
                                        <tr
                                            key={collection.collectionId}
                                            onClick={() => router.push(`/dashboard/apps/cms/${collection.collectionId}`)}
                                            className={`border-b border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer ${index === filteredCollections.length - 1 ? 'border-b-0' : ''
                                                }`}
                                        >
                                            {/* Collection ID */}
                                            <td className="px-4 py-2.5">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs text-gray-600 font-mono">
                                                        {collection.collectionId.substring(0, 10)}...
                                                    </span>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleCopy(collection.collectionId);
                                                        }}
                                                        className="text-gray-400 hover:text-gray-600 transition-colors"
                                                        title="Copy Collection ID"
                                                    >
                                                        {copiedValue === collection.collectionId ? (
                                                            <FiCheck className="text-green-500" />
                                                        ) : (
                                                            <FiCopy />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>

                                            {/* Collection Name */}
                                            <td className="px-4 py-2.5">
                                                <span className="text-xs font-medium text-gray-900">
                                                    {collection.name}
                                                </span>
                                            </td>

                                            {/* Data Count */}
                                            <td className="px-4 py-2.5">
                                                <span className="text-xs text-gray-600">{collection.dataCount}</span>
                                            </td>

                                            {/* Description */}
                                            <td className="px-4 py-2.5">
                                                <span className="text-xs text-gray-600">{collection.description}</span>
                                            </td>

                                            {/* Tags */}
                                            <td className="px-4 py-2.5">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    {collection.tags && collection.tags.length > 0 && collection.tags.map((tag, idx) => (
                                                        <span
                                                            key={idx}
                                                            className="px-2 py-0.5 text-xs bg-gray-100 text-gray-700 rounded"
                                                        >
                                                            {tag}
                                                        </span>
                                                    ))}
                                                </div>
                                            </td>

                                            {/* Send Email */}
                                            <td className="px-4 py-2.5">
                                                <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded ${
                                                    collection.sendEmail 
                                                        ? 'bg-green-100 text-green-800' 
                                                        : 'bg-gray-100 text-gray-600'
                                                }`}>
                                                    {collection.sendEmail ? 'Enabled' : 'Disabled'}
                                                </span>
                                            </td>

                                            {/* Created */}
                                            <td className="px-4 py-2.5">
                                                <span className="text-xs text-gray-600 whitespace-nowrap">{formatDate(collection.createdAt)}</span>
                                            </td>

                                            {/* Updated */}
                                            <td className="px-4 py-2.5">
                                                <span className="text-xs text-gray-600 whitespace-nowrap">{formatDate(collection.updatedAt)}</span>
                                            </td>

                                            {/* Actions */}
                                            <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                                                <div className="flex items-center justify-end gap-3">
                                                    <button
                                                        onClick={() => router.push(`/dashboard/apps/cms/create?edit=${collection.collectionId}`)}
                                                        className="text-xs text-blue-600 hover:underline hover:text-blue-800 transition-colors"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        onClick={(e) => handleDeleteClick(collection.collectionId, collection.name, e)}
                                                        className="text-xs text-red-600 hover:underline hover:text-red-800 transition-colors"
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

                {/* Confirm Delete Modal */}
                <ConfirmModal
                    isOpen={deleteModal.isOpen}
                    onClose={() => setDeleteModal({ isOpen: false, collectionId: null, collectionName: null })}
                    onConfirm={confirmDelete}
                    title="Delete Collection"
                    message={`Are you sure you want to delete "${deleteModal.collectionName}"? This will permanently remove the collection and all its data. This action cannot be undone.`}
                    confirmText="Delete"
                    cancelText="Cancel"
                    type="danger"
                />

                {/* Toast Notification */}
                {toast && (
                    <div className="fixed bottom-4 right-4 z-50 animate-fade-in">
                        <div
                            className={`px-4 py-2 rounded-lg shadow-lg text-xs font-medium text-white ${
                                toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'
                            }`}
                        >
                            {toast.message}
                        </div>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}