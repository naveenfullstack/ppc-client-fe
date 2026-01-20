"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import { useApiKeys, useCreateApiKey, useUpdateApiKey, useDeleteApiKey } from "@/shared/hooks/useApiKeys";

export default function ApiPage() {
    const router = useRouter();
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [deletingKeyId, setDeletingKeyId] = useState<string | null>(null);
    const [createdApiKeyData, setCreatedApiKeyData] = useState<any>(null);
    const [isCopied, setIsCopied] = useState(false);
    const [editingKey, setEditingKey] = useState<any>(null);
    const [newKeyName, setNewKeyName] = useState("");
    const [expirationType, setExpirationType] = useState<"forever" | "custom">("forever");
    const [expirationDate, setExpirationDate] = useState("");
    const [workspaceId, setWorkspaceId] = useState<string>("");

    // Load workspace ID from cookie
    useEffect(() => {
        const saved = Cookies.get('pepcut_selected_workspace');
        if (saved) {
            try {
                const workspace = JSON.parse(saved);
                setWorkspaceId(workspace.workspaceId);
            } catch (error) {
                console.error('Error parsing workspace from cookie:', error);
            }
        }
    }, []);

    // Fetch API keys using the hook
    const { data: apiKeysData, isLoading, error, refetch } = useApiKeys(workspaceId);
    const createApiKeyMutation = useCreateApiKey();
    const updateApiKeyMutation = useUpdateApiKey();
    const deleteApiKeyMutation = useDeleteApiKey();

    const toggleKeyEnabled = async (keyId: string, currentActive: boolean) => {
        try {
            await updateApiKeyMutation.mutateAsync({
                keyId,
                data: { active: !currentActive },
                workspaceId
            });
        } catch (error) {
            console.error('Error toggling API key:', error);
        }
    };

    const maskKey = () => {
        return '•'.repeat(40);
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    const handleCreateKey = async () => {
        if (newKeyName.trim() && workspaceId) {
            try {
                const requestData: any = {
                    name: newKeyName,
                    workspaceId,
                    expire: expirationType === "custom",
                };

                // Only add expireDate if custom expiration is selected
                if (expirationType === "custom" && expirationDate) {
                    requestData.expireDate = new Date(expirationDate).toISOString();
                }

                const response = await createApiKeyMutation.mutateAsync(requestData);

                // Store the response data to show in success modal
                setCreatedApiKeyData(response);

                // Close create modal and open success modal
                setIsCreateModalOpen(false);
                setIsSuccessModalOpen(true);

                // Reset form
                setNewKeyName("");
                setExpirationType("forever");
                setExpirationDate("");
            } catch (error) {
                console.error('Error creating API key:', error);
            }
        }
    };

    const handleDeleteKey = (keyId: string) => {
        setDeletingKeyId(keyId);
        setIsDeleteModalOpen(true);
    };

    const confirmDeleteKey = async () => {
        if (deletingKeyId) {
            try {
                await deleteApiKeyMutation.mutateAsync({ keyId: deletingKeyId, workspaceId });
                setIsDeleteModalOpen(false);
                setDeletingKeyId(null);
            } catch (error) {
                console.error('Error deleting API key:', error);
            }
        }
    };

    const handleEditKey = (apiKey: any) => {
        setEditingKey(apiKey);
        setNewKeyName(apiKey.name);
        setIsEditModalOpen(true);
    };

    const handleUpdateKey = async () => {
        if (newKeyName.trim() && workspaceId && editingKey) {
            try {
                await updateApiKeyMutation.mutateAsync({
                    keyId: editingKey.keyId,
                    data: {
                        name: newKeyName,
                    },
                    workspaceId
                });

                setNewKeyName("");
                setEditingKey(null);
                setIsEditModalOpen(false);
            } catch (error) {
                console.error('Error updating API key:', error);
            }
        }
    };

    // Get stats from API response
    const totalApiKeys = apiKeysData?.["Total API Keys"] || 0;
    const activeKeys = apiKeysData?.["Active Keys"] || 0;
    const totalRequests = apiKeysData?.["Total Requests"] || 0;
    const apiKeys = apiKeysData?.data || [];

    if (isLoading) {
        return (
            <DashboardLayout>
                <div className="p-6 max-w-4xl">
                    <div className="flex items-center justify-center py-12">
                        <div className="text-gray-600">Loading API keys...</div>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    if (error) {
        return (
            <DashboardLayout>
                <div className="p-6 max-w-4xl">
                    <div className="flex items-center justify-center py-12">
                        <div className="text-red-600">Error loading API keys. Please try again.</div>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="p-6 max-w-4xl">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-xl font-semibold text-gray-900 mb-1">API Keys</h1>
                        <p className="text-sm text-gray-600">Manage your API keys and monitor usage</p>
                    </div>
                    <button
                        onClick={() => setIsCreateModalOpen(true)}
                        className="px-3 py-1.5 bg-primary hover:bg-primary/90 text-white text-xs font-medium rounded-md transition-colors"
                    >
                        Create API Key
                    </button>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="bg-white border border-gray-200 rounded-lg p-4">
                        <p className="text-xs text-gray-600 mb-1">Total API Keys</p>
                        <p className="text-xl font-semibold text-gray-900">{totalApiKeys}</p>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-lg p-4">
                        <p className="text-xs text-gray-600 mb-1">Active Keys</p>
                        <p className="text-xl font-semibold text-gray-900">{activeKeys}</p>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-lg p-4">
                        <p className="text-xs text-gray-600 mb-1">Total Requests</p>
                        <p className="text-xl font-semibold text-gray-900">{totalRequests.toLocaleString()}</p>
                    </div>
                </div>

                {/* API Keys List */}
                <div className="space-y-3">
                    {apiKeys.length === 0 ? (
                        <div className="bg-white border border-gray-200 rounded-lg p-12 text-center">
                            <h3 className="text-md font-semibold text-gray-900 mb-2">No Results Found</h3>
                            <p className="text-sm text-gray-600 mb-6">Your search did not return any results.</p>
                            <button
                                onClick={() => setIsCreateModalOpen(true)}
                                className="px-4 py-2 bg-primary hover:bg-primary/90 text-white text-sm font-medium rounded-md transition-colors"
                            >
                                Create API Key
                            </button>
                        </div>
                    ) : (
                        apiKeys.map((apiKey) => (
                            <div key={apiKey.keyId} className="bg-white border border-gray-200 rounded-lg p-4">
                                {/* Header */}
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-sm font-semibold text-gray-900">{apiKey.name}</h3>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={apiKey.active}
                                                onChange={() => toggleKeyEnabled(apiKey.keyId, apiKey.active)}
                                                className="sr-only peer"
                                                disabled={updateApiKeyMutation.isPending}
                                            />
                                            <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                                        </label>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => handleEditKey(apiKey)}
                                            className="px-2.5 py-1 text-xs font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-md border border-gray-300 transition-colors"
                                            disabled={updateApiKeyMutation.isPending}
                                        >
                                            Edit
                                        </button>
                                        <button
                                            onClick={() => handleDeleteKey(apiKey.keyId)}
                                            className="px-2.5 py-1 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md border border-red-200 transition-colors"
                                            disabled={deleteApiKeyMutation.isPending}
                                        >
                                            Remove integration
                                        </button>
                                    </div>
                                </div>

                                {/* API Key - Always Masked */}
                                <div className="space-y-3">
                                    <div>
                                        <label className="text-xs font-medium text-gray-700 mb-1.5 block">API Key</label>
                                        <div className="bg-gray-50 border border-gray-300 rounded-md px-3 py-2">
                                            <code className="text-xs text-gray-900 font-mono">
                                                {maskKey()}
                                            </code>
                                        </div>
                                    </div>

                                    {/* Metadata */}
                                    <div className="flex items-center gap-4 pt-1">
                                        <div className="flex items-center gap-1.5 text-xs text-gray-600">
                                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                            <span>Created: {formatDate(apiKey.createdAt)}</span>
                                        </div>
                                        {apiKey.expire && apiKey.expireDate && (
                                            <div className="flex items-center gap-1.5 text-xs text-gray-600">
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <span>Expires: {formatDate(apiKey.expireDate)}</span>
                                            </div>
                                        )}
                                        {!apiKey.expire && (
                                            <div className="flex items-center gap-1.5 text-xs text-gray-600">
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <span>Expires: Never</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Create Modal */}
                {isCreateModalOpen && (
                    <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-lg p-6 w-full max-w-md">
                            <h2 className="text-lg font-semibold text-gray-900 mb-4">Create New API Key</h2>
                            <div className="mb-4">
                                <label htmlFor="keyName" className="block text-xs font-medium text-gray-700 mb-2">
                                    API Key Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    id="keyName"
                                    value={newKeyName}
                                    onChange={(e) => setNewKeyName(e.target.value)}
                                    placeholder="e.g., Production API, Mobile App API"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-gray-900 placeholder:text-gray-400"
                                />
                            </div>
                            <div className="mb-4">
                                <label className="block text-xs font-medium text-gray-700 mb-2">
                                    Expiration <span className="text-red-500">*</span>
                                </label>
                                <div className="space-y-3">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="expiration"
                                            value="forever"
                                            checked={expirationType === "forever"}
                                            onChange={(e) => setExpirationType("forever")}
                                            className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500 cursor-pointer"
                                        />
                                        <span className="text-sm text-gray-900">Never expires</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="expiration"
                                            value="custom"
                                            checked={expirationType === "custom"}
                                            onChange={(e) => setExpirationType("custom")}
                                            className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500 cursor-pointer"
                                        />
                                        <span className="text-sm text-gray-900">Custom expiration date</span>
                                    </label>
                                    {expirationType === "custom" && (
                                        <input
                                            type="date"
                                            value={expirationDate}
                                            onChange={(e) => setExpirationDate(e.target.value)}
                                            min={new Date().toISOString().split('T')[0]}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-gray-900"
                                        />
                                    )}
                                </div>
                            </div>
                            <div className="flex items-center justify-end gap-3">
                                <button
                                    onClick={() => {
                                        setIsCreateModalOpen(false);
                                        setNewKeyName("");
                                        setExpirationType("forever");
                                        setExpirationDate("");
                                    }}
                                    className="px-3 py-1.5 text-xs font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
                                    disabled={createApiKeyMutation.isPending}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleCreateKey}
                                    disabled={!newKeyName.trim() || (expirationType === "custom" && !expirationDate) || createApiKeyMutation.isPending}
                                    className="px-3 py-1.5 bg-primary hover:bg-primary/90 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-xs font-medium rounded-md transition-colors"
                                >
                                    {createApiKeyMutation.isPending ? 'Creating...' : 'Create API Key'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Edit Modal */}
                {isEditModalOpen && editingKey && (
                    <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-lg p-6 w-full max-w-md">
                            <h2 className="text-lg font-semibold text-gray-900 mb-4">Edit API Key</h2>
                            <div className="mb-4">
                                <label htmlFor="editKeyName" className="block text-xs font-medium text-gray-700 mb-2">
                                    API Key Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    id="editKeyName"
                                    value={newKeyName}
                                    onChange={(e) => setNewKeyName(e.target.value)}
                                    placeholder="e.g., Production API, Mobile App API"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-gray-900 placeholder:text-gray-400"
                                />
                            </div>
                            <div className="flex items-center justify-end gap-3">
                                <button
                                    onClick={() => {
                                        setIsEditModalOpen(false);
                                        setNewKeyName("");
                                        setEditingKey(null);
                                    }}
                                    className="px-3 py-1.5 text-xs font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
                                    disabled={updateApiKeyMutation.isPending}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleUpdateKey}
                                    disabled={!newKeyName.trim() || updateApiKeyMutation.isPending}
                                    className="px-3 py-1.5 bg-primary hover:bg-primary/90 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-xs font-medium rounded-md transition-colors"
                                >
                                    {updateApiKeyMutation.isPending ? 'Updating...' : 'Update API Key'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Success Modal - Show API Key Once */}
                {isSuccessModalOpen && createdApiKeyData && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                            <div className="flex items-start justify-between mb-4">
                                <div>
                                    <h2 className="text-lg font-semibold text-gray-900">API Key Created Successfully</h2>
                                    <p className="text-sm text-red-600 mt-1">⚠️ Save this key now! It will only be shown once for security reasons.</p>
                                </div>
                                <button
                                    onClick={() => {
                                        setIsSuccessModalOpen(false);
                                        setCreatedApiKeyData(null);
                                        setIsCopied(false);
                                    }}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>

                            <div className="space-y-4">
                                {/* API Key Display */}
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <label className="text-sm font-semibold text-gray-900">Your API Key</label>
                                        <button
                                            onClick={() => copyToClipboard(createdApiKeyData.data.apiKey)}
                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary/90 text-white text-xs font-medium rounded-md transition-colors"
                                        >
                                            {isCopied ? (
                                                <>
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                    Copied
                                                </>
                                            ) : (
                                                <>
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                    </svg>
                                                    Copy API Key
                                                </>
                                            )}
                                        </button>
                                    </div>
                                    <div className="bg-white border border-blue-300 rounded-md p-3 break-all">
                                        <code className="text-xs text-gray-900 font-mono">{createdApiKeyData.data.apiKey}</code>
                                    </div>
                                </div>

                                {/* API Key Details */}
                                <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                                    <h3 className="text-sm font-semibold text-gray-900">API Key Details</h3>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <p className="text-xs text-gray-600">Key ID</p>
                                            <p className="text-sm font-medium text-gray-900 font-mono">{createdApiKeyData.data.keyId}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-600">Name</p>
                                            <p className="text-sm font-medium text-gray-900">{createdApiKeyData.data.name}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-600">Created At</p>
                                            <p className="text-sm font-medium text-gray-900">{formatDate(createdApiKeyData.data.createdAt)}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-600">Expires</p>
                                            <p className="text-sm font-medium text-gray-900">
                                                {createdApiKeyData.data.expire && createdApiKeyData.data.expireDate
                                                    ? formatDate(createdApiKeyData.data.expireDate)
                                                    : "Never"}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Warning Message */}
                                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                    <div className="flex items-start gap-3">
                                        <svg className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                        </svg>
                                        <div>
                                            <p className="text-sm font-semibold text-yellow-900">Important Security Notice</p>
                                            <p className="text-xs text-yellow-800 mt-1">
                                                Make sure to copy and save this API key in a secure location.
                                                You won't be able to see it again. If you lose it, you'll need to create a new one.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Close Button */}
                                <div className="flex justify-end pt-2">
                                    <button
                                        onClick={() => {
                                            setIsSuccessModalOpen(false);
                                            setCreatedApiKeyData(null);
                                            setIsCopied(false);
                                        }}
                                        className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium rounded-md transition-colors"
                                    >
                                        I've Saved My API Key
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Delete Confirmation Modal */}
                {isDeleteModalOpen && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-lg p-5 w-full max-w-sm">
                            <h3 className="text-sm font-semibold text-gray-900 mb-2">Delete API Key?</h3>
                            <p className="text-xs text-gray-600 mb-4">
                                This action cannot be undone.
                            </p>
                            <div className="flex items-center justify-end gap-2">
                                <button
                                    onClick={() => {
                                        setIsDeleteModalOpen(false);
                                        setDeletingKeyId(null);
                                    }}
                                    className="px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
                                    disabled={deleteApiKeyMutation.isPending}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={confirmDeleteKey}
                                    className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-md transition-colors"
                                    disabled={deleteApiKeyMutation.isPending}
                                >
                                    {deleteApiKeyMutation.isPending ? 'Deleting...' : 'Delete'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}
