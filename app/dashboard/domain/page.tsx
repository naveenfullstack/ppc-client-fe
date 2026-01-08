"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FiCopy, FiCheck, FiAlertTriangle, FiX } from "react-icons/fi";
import { BiSearch } from "react-icons/bi";
import { HiOutlineCheckCircle } from "react-icons/hi";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useDomains } from "@/shared/hooks/useDomains";
import Toast from "@/shared/components/Toast";
import Cookies from "js-cookie";
import { apiClient, API_ENDPOINTS } from '@/api';

export default function Domain() {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState("");
    const [copiedValue, setCopiedValue] = useState<string | null>(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [domainToDelete, setDomainToDelete] = useState<{ zoneId: string; name: string } | null>(null);
    const [newDomain, setNewDomain] = useState({ url: "" });
    const [workspaceId, setWorkspaceId] = useState<string | null>(null);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [isDeleting, setIsDeleting] = useState<string | null>(null);
    const [isRefreshing, setIsRefreshing] = useState<string | null>(null);
    const [isDeletingInModal, setIsDeletingInModal] = useState(false);
    const [isAddingDomain, setIsAddingDomain] = useState(false);

    const { domains, loading, error, fetchDomains, deleteDomain, addDomain } = useDomains(workspaceId);

    useEffect(() => {
        const saved = Cookies.get('pepcut_selected_workspace');
        if (saved) {
            try {
                const workspaceData = JSON.parse(saved);
                setWorkspaceId(workspaceData.workspaceId);
            } catch (e) {
                console.error('Failed to parse saved workspace:', e);
            }
        }
    }, []);

    const handleCopy = async (text: string) => {
        await navigator.clipboard.writeText(text);
        setCopiedValue(text);
        setTimeout(() => setCopiedValue(null), 2000);
    };

    const handleRefresh = async (domainId: string) => {
        setIsRefreshing(domainId);
        await fetchDomains();
        setToast({ message: 'Domain status refreshed', type: 'success' });
        setTimeout(() => {
            setIsRefreshing(null);
            setToast(null);
        }, 2000);
    };

    const handleDelete = async (zoneId: string, domainName: string) => {
        setDomainToDelete({ zoneId, name: domainName });
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        if (!domainToDelete) return;

        if (!workspaceId) {
            setToast({ message: 'Workspace ID not found', type: 'error' });
            setTimeout(() => setToast(null), 3000);
            return;
        }

        setIsDeletingInModal(true);
        setIsDeleting(domainToDelete.zoneId);

        try {
            await apiClient.delete(API_ENDPOINTS.DOMAIN_DELETE(domainToDelete.zoneId, workspaceId));
            setToast({ message: 'Domain deleted successfully', type: 'success' });
            // Refresh domain list after successful deletion
            await fetchDomains();
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || error.message || 'Failed to delete domain';
            setToast({ message: errorMessage, type: 'error' });
        } finally {
            setIsDeletingInModal(false);
            setShowDeleteModal(false);
            setDomainToDelete(null);

            setTimeout(() => {
                setIsDeleting(null);
                setToast(null);
            }, 3000);
        }
    };

    const handleAddDomain = async () => {
        if (!newDomain.url.trim()) {
            setToast({ message: 'Please enter a domain name', type: 'error' });
            setTimeout(() => setToast(null), 3000);
            return;
        }

        if (!workspaceId) {
            setToast({ message: 'Workspace ID not found', type: 'error' });
            setTimeout(() => setToast(null), 3000);
            return;
        }

        setIsAddingDomain(true);
        try {
            const response = await apiClient.post(`${API_ENDPOINTS.DOMAIN}/add`, {
                domainName: newDomain.url.trim(),
                workspaceId: workspaceId
            });

            if (response.data) {
                setToast({ message: 'Domain added successfully', type: 'success' });
                setShowAddModal(false);
                setNewDomain({ url: "" });
                // Refresh domain list
                await fetchDomains();
            }
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || error.message || 'Failed to add domain';
            setToast({ message: errorMessage, type: 'error' });
        } finally {
            setIsAddingDomain(false);
            setTimeout(() => setToast(null), 3000);
        }
    };

    const filteredDomains = domains.filter(domain =>
        domain.domainName.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <DashboardLayout>
            <div className="p-6">
                <div className="space-y-4 max-w-4xl">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-gray-900">Domains</h2>
                            <p className="text-xs text-gray-500 mt-0.5">
                                Domains can be assigned to git branches, custom environments, and production.
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <button className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors">
                                Buy Domain
                            </button>
                            <button
                                onClick={() => setShowAddModal(true)}
                                className="px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-900 rounded hover:bg-gray-50 transition-colors"
                            >
                                Add Domain
                            </button>
                        </div>
                    </div>

                    {/* Search and Filter */}
                    <div className="flex items-center gap-2">
                        <div className="flex-1 relative">
                            <BiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                            <input
                                type="text"
                                placeholder="Search domains..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full text-black pl-9 pr-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>
                    </div>

                    {/* Loading State */}
                    {loading && (
                        <div className="text-center py-8">
                            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                            <p className="text-sm text-gray-600 mt-2">Loading domains...</p>
                        </div>
                    )}

                    {/* Error State */}
                    {error && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-red-800">{error}</p>
                                <button
                                    onClick={() => fetchDomains()}
                                    className="px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-300 rounded hover:bg-red-50 transition-colors"
                                >
                                    Retry
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Domains List */}
                    {!loading && !error && (
                        <div className="space-y-3">
                            {filteredDomains.map((domain) => (
                                <div key={domain.domainId} className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                                    {/* Domain Header */}
                                    <div className="p-3 flex items-center justify-between">
                                        <div
                                            className={`flex items-center gap-3 ${domain.active ? 'cursor-pointer' : ''}`}
                                            onClick={() => {
                                                if (domain.active) {
                                                    router.push(`/dashboard/domain/${domain.zoneId}`);
                                                }
                                            }}
                                        >
                                            {domain.active ? (
                                                <HiOutlineCheckCircle className="text-blue-500 text-xl flex-shrink-0" />
                                            ) : (
                                                <FiAlertTriangle className="text-red-500 text-xl flex-shrink-0" />
                                            )}
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className={`text-sm font-medium text-gray-900 ${domain.active ? 'hover:text-blue-600 transition-colors' : ''}`}>
                                                        {domain.domainName}
                                                    </span>
                                                    {!domain.active && (
                                                        <span className="px-1.5 py-0.5 text-xs font-medium text-red-700 bg-red-100 rounded">
                                                            Verification Needed
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {!domain.active ? (
                                                <>
                                                    <button
                                                        onClick={() => handleRefresh(domain.domainId)}
                                                        disabled={isRefreshing === domain.domainId}
                                                        className="px-2.5 py-1 text-xs font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50"
                                                    >
                                                        {isRefreshing === domain.domainId ? 'Refreshing...' : 'Refresh'}
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(domain.zoneId, domain.domainName)}
                                                        disabled={isDeleting === domain.zoneId}
                                                        className="text-xs border p-1 px-2 rounded border-gray-300 bg-gray-50 font-medium text-red-600 hover:text-red-700 transition-colors disabled:opacity-50"
                                                    >
                                                        {isDeleting === domain.zoneId ? 'Deleting...' : 'Delete'}
                                                    </button>
                                                </>
                                            ) : (
                                                <button
                                                    onClick={() => handleDelete(domain.zoneId, domain.domainName)}
                                                    disabled={isDeleting === domain.zoneId}
                                                    className="text-xs border p-1 px-2 rounded border-gray-300 bg-gray-50 font-medium text-red-600 hover:text-red-700 transition-colors disabled:opacity-50"
                                                >
                                                    {isDeleting === domain.zoneId ? 'Deleting...' : 'Delete'}
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* DNS Records Section */}
                                    {!domain.active && domain.cloudflareResponse && (
                                        <div className="border-t border-gray-200">
                                            {/* Content */}
                                            <div className="p-3 space-y-3">
                                                <p className="text-xs text-gray-700">
                                                    Update your domain's name servers at your domain registrar to the following NS records to connect your domain.
                                                </p>

                                                {/* Warning Message */}
                                                <div className="bg-amber-50 border border-amber-200 rounded p-3 flex gap-2">
                                                    <FiAlertTriangle className="text-amber-600 text-sm flex-shrink-0 mt-0.5" />
                                                    <div className="text-xs text-amber-800">
                                                        To use this domain, update your domain's name servers at your domain registrar to point to our name servers.
                                                    </div>
                                                </div>

                                                {/* DNS Records Table */}
                                                <div className="border border-gray-200 rounded overflow-hidden">
                                                    <table className="w-full text-xs">
                                                        <thead className="bg-gray-50">
                                                            <tr>
                                                                <th className="text-left font-medium text-gray-700 px-3 py-2">Type</th>
                                                                <th className="text-left font-medium text-gray-700 px-3 py-2">Name</th>
                                                                <th className="text-left font-medium text-gray-700 px-3 py-2">Value</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-gray-200">
                                                            {domain.cloudflareResponse.result.name_servers.map((nameServer, idx) => {
                                                                const domainParts = domain.domainName.split('.');
                                                                const isSubdomain = domainParts.length > 2;
                                                                const nameValue = isSubdomain ? domainParts[0] : '@';

                                                                return (
                                                                    <tr key={idx} className="hover:bg-gray-50">
                                                                        <td className="px-3 py-2.5 font-medium text-gray-900">NS</td>
                                                                        <td className="px-3 py-2.5 text-gray-700">
                                                                            <div className="flex items-center gap-2">
                                                                                {nameValue}
                                                                                <button
                                                                                    onClick={() => handleCopy(nameValue)}
                                                                                    className="text-gray-400 hover:text-gray-600"
                                                                                >
                                                                                    {copiedValue === nameValue ? (
                                                                                        <FiCheck className="text-green-600" />
                                                                                    ) : (
                                                                                        <FiCopy />
                                                                                    )}
                                                                                </button>
                                                                            </div>
                                                                        </td>
                                                                        <td className="px-3 py-2.5 text-gray-700">
                                                                            <div className="flex items-center gap-2">
                                                                                <span className="truncate max-w-md">{nameServer}</span>
                                                                                <button
                                                                                    onClick={() => handleCopy(nameServer)}
                                                                                    className="text-gray-400 hover:text-gray-600 flex-shrink-0"
                                                                                >
                                                                                    {copiedValue === nameServer ? (
                                                                                        <FiCheck className="text-green-600" />
                                                                                    ) : (
                                                                                        <FiCopy />
                                                                                    )}
                                                                                </button>
                                                                            </div>
                                                                        </td>
                                                                    </tr>
                                                                )
                                                            })}
                                                        </tbody>
                                                    </table>
                                                </div>

                                                {/* Info Messages */}
                                                <div className="space-y-2 text-xs text-gray-600">
                                                    <div className="flex gap-2 p-2 bg-blue-50 border border-blue-200 rounded">
                                                        <span>ℹ️</span>
                                                        <p className="text-blue-800">
                                                            <strong>How to update name servers:</strong> Log in to your domain registrar <strong className="capitalize">{domain.cloudflareResponse.result.original_registrar}</strong>, find the DNS or Name Server settings, and replace the existing name servers with the ones listed above.
                                                        </p>
                                                    </div>
                                                    <div className="flex gap-2 p-2 bg-gray-50 rounded">
                                                        <span>⏱️</span>
                                                        <p>
                                                            It might take 24-48 hours for the name server changes to propagate globally.{" "}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Empty State */}
                    {!loading && filteredDomains.length === 0 && (
                        <div className="text-center py-16 bg-white border border-gray-200 rounded-lg">
                            <h3 className="text-base font-semibold text-gray-900 mb-1">No Results Found</h3>
                            <p className="text-xs text-gray-500 mb-4">Your search did not return any results.</p>
                            <div className="flex items-center justify-center gap-2">
                                <button
                                    onClick={() => setShowAddModal(true)}
                                    className="px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-900 rounded hover:bg-gray-50 transition-colors"
                                >
                                    Add Domain
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Add Domain Modal */}
                {showAddModal && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                            {/* Modal Header */}
                            <div className="flex items-center justify-between p-4 border-b border-gray-200">
                                <h3 className="text-sm font-semibold text-gray-900">Add Domain</h3>
                                <button
                                    onClick={() => setShowAddModal(false)}
                                    className="text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    <FiX className="text-lg" />
                                </button>
                            </div>

                            {/* Modal Body */}
                            <div className="p-4 space-y-4">
                                {/* Domain URL */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                        Domain
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="example.com"
                                        value={newDomain.url}
                                        onChange={(e) => setNewDomain({ ...newDomain, url: e.target.value })}
                                        className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Enter your domain without http:&#47;&#47; or https:&#47;&#47;</p>
                                </div>

                                {/* Info Box */}
                                <div className="bg-blue-50 border border-blue-200 rounded p-3">
                                    <p className="text-xs text-blue-800">
                                        After adding your domain, you'll need to configure Name Servers at your domain provider.
                                    </p>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-200">
                                <button
                                    onClick={() => setShowAddModal(false)}
                                    disabled={isAddingDomain}
                                    className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleAddDomain}
                                    disabled={isAddingDomain}
                                    className="px-3 py-1.5 text-xs font-medium text-white bg-gray-900 rounded hover:bg-gray-800 transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
                                >
                                    {isAddingDomain && (
                                        <div className="inline-block animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                                    )}
                                    {isAddingDomain ? 'Adding...' : 'Add Domain'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Delete Confirmation Modal */}
            {showDeleteModal && domainToDelete && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-4 border-b border-gray-200">
                            <h3 className="text-sm font-semibold text-gray-900">Delete Domain</h3>
                            <button
                                onClick={() => {
                                    setShowDeleteModal(false);
                                    setDomainToDelete(null);
                                }}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <FiX className="text-lg" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-4">
                            <p className="text-sm text-gray-700">
                                Are you sure you want to delete <strong>{domainToDelete.name}</strong>?
                            </p>
                            <p className="text-xs text-gray-500 mt-2">
                                This action cannot be undone.
                            </p>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-200">
                            <button
                                onClick={() => {
                                    setShowDeleteModal(false);
                                    setDomainToDelete(null);
                                }}
                                disabled={isDeletingInModal}
                                className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmDelete}
                                disabled={isDeletingInModal}
                                className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {isDeletingInModal && (
                                    <div className="inline-block animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                                )}
                                {isDeletingInModal ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toast Notification */}
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}
        </DashboardLayout>
    );
}