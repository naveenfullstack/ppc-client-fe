"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface ApiKey {
    id: string;
    name: string;
    apiKey: string;
    secretKey: string;
    enabled: boolean;
    requests: number;
    successRate: number;
    rateLimit: number;
    lastUsed: string;
    createdAt: string;
    expiresAt?: string;
}

export default function ApiPage() {
    const router = useRouter();
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [newKeyName, setNewKeyName] = useState("");
    const [expirationType, setExpirationType] = useState<"forever" | "custom">("forever");
    const [expirationDate, setExpirationDate] = useState("");
    const [visibleKeys, setVisibleKeys] = useState<{ [key: string]: { api: boolean; secret: boolean } }>({});

    const [apiKeys, setApiKeys] = useState<ApiKey[]>([
        {
            id: "1",
            name: "Production API",
            apiKey: "pk_live_51Hx8KJ2eZvKYlo2C9XxXxXxXxXxXxXxXxXxXxXxXxXx",
            secretKey: "sk_live_51Hx8KJ2eZvKYlo2C9YyYyYyYyYyYyYyYyYyYyYyYyYy",
            enabled: true,
            requests: 3456,
            successRate: 98.5,
            rateLimit: 4000,
            lastUsed: "2 hours ago",
            createdAt: "Jan 15, 2024",
            expiresAt: "Never",
        },
        {
            id: "2",
            name: "Development API",
            apiKey: "pk_test_51Hx8KJ2eZvKYlo2C9ZzZzZzZzZzZzZzZzZzZzZzZzZz",
            secretKey: "sk_test_51Hx8KJ2eZvKYlo2C9AaAaAaAaAaAaAaAaAaAaAaAaAa",
            enabled: true,
            requests: 1289,
            successRate: 95.2,
            rateLimit: 1000,
            lastUsed: "5 hours ago",
            createdAt: "Jan 10, 2024",
            expiresAt: "Feb 10, 2024",
        },
        {
            id: "3",
            name: "Mobile App API",
            apiKey: "pk_live_51Hx8KJ2eZvKYlo2C9BbBbBbBbBbBbBbBbBbBbBbBbBb",
            secretKey: "sk_live_51Hx8KJ2eZvKYlo2C9CcCcCcCcCcCcCcCcCcCcCcCcCc",
            enabled: false,
            requests: 823,
            successRate: 97.8,
            rateLimit: 2000,
            lastUsed: "1 day ago",
            createdAt: "Dec 20, 2023",
            expiresAt: "Never",
        },
    ]);

    const toggleKeyEnabled = (id: string) => {
        setApiKeys(prev => prev.map(key =>
            key.id === id ? { ...key, enabled: !key.enabled } : key
        ));
    };

    const toggleKeyVisibility = (id: string, type: 'api' | 'secret') => {
        setVisibleKeys(prev => ({
            ...prev,
            [id]: {
                ...prev[id],
                [type]: !prev[id]?.[type]
            }
        }));
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        // You could add a toast notification here
    };

    const maskKey = (key: string) => {
        return '•'.repeat(40);
    };

    const handleCreateKey = () => {
        if (newKeyName.trim()) {
            const expiresAt = expirationType === "forever" 
                ? "Never" 
                : expirationDate 
                    ? new Date(expirationDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                    : "Never";

            const newKey: ApiKey = {
                id: Date.now().toString(),
                name: newKeyName,
                apiKey: `pk_live_${Math.random().toString(36).substring(2, 42)}`,
                secretKey: `sk_live_${Math.random().toString(36).substring(2, 42)}`,
                enabled: true,
                requests: 0,
                successRate: 0,
                rateLimit: 1000,
                lastUsed: "Never",
                createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                expiresAt,
            };
            setApiKeys(prev => [...prev, newKey]);
            setNewKeyName("");
            setExpirationType("forever");
            setExpirationDate("");
            setIsCreateModalOpen(false);
        }
    };

    const handleDeleteKey = (id: string) => {
        if (confirm("Are you sure you want to delete this API key? This action cannot be undone.")) {
            setApiKeys(prev => prev.filter(key => key.id !== id));
        }
    };

    const totalRequests = apiKeys.reduce((sum, key) => sum + key.requests, 0);
    const activeKeys = apiKeys.filter(key => key.enabled).length;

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
                        <p className="text-xl font-semibold text-gray-900">{apiKeys.length}</p>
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
                    {apiKeys.map((apiKey) => (
                        <div key={apiKey.id} className="bg-white border border-gray-200 rounded-lg p-4">
                            {/* Header */}
                            <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                    <h3 className="text-sm font-semibold text-gray-900">{apiKey.name}</h3>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={apiKey.enabled}
                                            onChange={() => toggleKeyEnabled(apiKey.id)}
                                            className="sr-only peer"
                                        />
                                        <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                                    </label>
                                </div>
                                <button
                                    onClick={() => handleDeleteKey(apiKey.id)}
                                    className="px-2.5 py-1 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md border border-red-200 transition-colors"
                                >
                                    Remove integration
                                </button>
                            </div>

                            {/* API Key */}
                            <div className="space-y-3">
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="text-xs font-medium text-gray-700">API Key</label>
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                onClick={() => toggleKeyVisibility(apiKey.id, 'api')}
                                                className="text-gray-400 hover:text-gray-600 p-1"
                                                title={visibleKeys[apiKey.id]?.api ? "Hide" : "Show"}
                                            >
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    {visibleKeys[apiKey.id]?.api ? (
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                                    ) : (
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                    )}
                                                </svg>
                                            </button>
                                            <button
                                                onClick={() => copyToClipboard(apiKey.apiKey)}
                                                className="text-gray-400 hover:text-gray-600 p-1"
                                                title="Copy"
                                            >
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                    <div className="bg-gray-50 border border-gray-300 rounded-md px-3 py-2">
                                        <code className="text-xs text-gray-900 font-mono">
                                            {visibleKeys[apiKey.id]?.api ? apiKey.apiKey : maskKey(apiKey.apiKey)}
                                        </code>
                                    </div>
                                </div>

                                {/* Secret Key */}
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="text-xs font-medium text-gray-700">Secret Key</label>
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                onClick={() => toggleKeyVisibility(apiKey.id, 'secret')}
                                                className="text-gray-400 hover:text-gray-600 p-1"
                                                title={visibleKeys[apiKey.id]?.secret ? "Hide" : "Show"}
                                            >
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    {visibleKeys[apiKey.id]?.secret ? (
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                                    ) : (
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                    )}
                                                </svg>
                                            </button>
                                            <button
                                                onClick={() => copyToClipboard(apiKey.secretKey)}
                                                className="text-gray-400 hover:text-gray-600 p-1"
                                                title="Copy"
                                            >
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                    <div className="bg-gray-50 border border-gray-300 rounded-md px-3 py-2">
                                        <code className="text-xs text-gray-900 font-mono">
                                            {visibleKeys[apiKey.id]?.secret ? apiKey.secretKey : maskKey(apiKey.secretKey)}
                                        </code>
                                    </div>
                                </div>

                                {/* Metadata */}
                                <div className="flex items-center gap-4 pt-1">
                                    <div className="flex items-center gap-1.5 text-xs text-gray-600">
                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                        <span>Created: {apiKey.createdAt}</span>
                                    </div>
                                    {apiKey.expiresAt && (
                                        <div className="flex items-center gap-1.5 text-xs text-gray-600">
                                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <span>Expires: {apiKey.expiresAt}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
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
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleCreateKey}
                                    disabled={!newKeyName.trim() || (expirationType === "custom" && !expirationDate)}
                                    className="px-3 py-1.5 bg-primary hover:bg-primary/90 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-xs font-medium rounded-md transition-colors"
                                >
                                    Create API Key
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}
