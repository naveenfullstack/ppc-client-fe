"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { FiArrowLeft, FiCopy, FiCheck, FiTrash2, FiPlus, FiAlertTriangle, FiX } from "react-icons/fi";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import Toast from "@/shared/components/Toast";
import { useDNSRecords } from "@/shared/hooks/useDNSRecords";
import { apiClient, API_ENDPOINTS } from "@/api";
import Cookies from "js-cookie";

interface DNSRecord {
    id: string;
    type: string;
    name: string;
    value: string;
    ttl: number;
    priority?: number;
    proxied?: boolean;
}

export default function ManageDNS() {
    const params = useParams();
    const router = useRouter();
    const zoneId = params.zoneId as string;

    const [copiedValue, setCopiedValue] = useState<string | null>(null);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [isAddingRecord, setIsAddingRecord] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [recordToDelete, setRecordToDelete] = useState<{ id: string; name: string; type: string } | null>(null);
    const [isDeletingRecord, setIsDeletingRecord] = useState(false);
    const [typeSearch, setTypeSearch] = useState("");
    const [showTypeDropdown, setShowTypeDropdown] = useState(false);
    
    // Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const [perPage, setPerPage] = useState(100);
    
    const [newRecord, setNewRecord] = useState({
        type: "A",
        name: "",
        value: "",
        ttl: 3600,
        priority: "",
        proxied: false,
        // Additional fields for various record types
        flags: "",
        tag: "",
        algorithm: "",
        certificate: "",
        publicKey: "",
        keyTag: "",
        protocol: "",
        digestType: "",
        digest: "",
        weight: "",
        port: "",
        target: "",
        order: "",
        preference: "",
        service: "",
        regex: "",
        replacement: "",
        usage: "",
        selector: "",
        matchingType: "",
        fingerprint: "",
        content: ""
    });

    // Fetch DNS records using the hook
    const { dnsRecords, loading, error, resultInfo, refetch } = useDNSRecords(zoneId, {
        page: currentPage,
        per_page: perPage
    });

    const recordTypes = ["A", "AAAA", "CAA", "CERT", "CNAME", "DNSKEY", "DS", "HTTPS", "LOC", "MX", "NAPTR", "NS", "OPENPGPKEY", "PTR", "SMIMEA", "SRV", "SSHFP", "SVCB", "TLSA", "TXT", "URI"];

    const filteredTypes = recordTypes.filter(type =>
        type.toLowerCase().includes(typeSearch.toLowerCase())
    );

    const canBeProxied = (type: string) => {
        return ["A", "AAAA", "CNAME"].includes(type);
    };

    const needsPriority = (type: string) => {
        return ["MX", "SRV", "URI", "HTTPS", "SVCB"].includes(type);
    };

    const getPlaceholderForType = (type: string) => {
        const placeholders: { [key: string]: string } = {
            "A": "192.0.2.1",
            "AAAA": "2001:0db8:85a3:0000:0000:8a2e:0370:7334",
            "CNAME": "example.com",
            "MX": "mail.example.com",
            "TXT": "v=spf1 include:_spf.example.com ~all",
            "NS": "ns1.example.com",
            "SRV": "www.example.com",
            "CAA": "example.com",
            "PTR": "www.example.com",
            "CERT": "",
            "DNSKEY": "",
            "DS": "",
            "HTTPS": "",
            "LOC": "",
            "NAPTR": "protocol=...",
            "OPENPGPKEY": "",
            "SMIMEA": "",
            "SSHFP": "",
            "SVCB": "",
            "TLSA": "",
            "URI": ""
        };
        return placeholders[type] || "Record value";
    };

    const getDisplayName = (fullName: string) => {
        // Extract just the subdomain part
        const parts = fullName.split('.');

        // If it's just the domain (2 parts like "domain.com"), show "@"
        if (parts.length <= 2) {
            return "@";
        }

        // Otherwise, return just the subdomain (first part)
        return parts[0];
    };

    const handleCopy = async (text: string) => {
        await navigator.clipboard.writeText(text);
        setCopiedValue(text);
        setTimeout(() => setCopiedValue(null), 2000);
    };

    const handleAddRecord = async () => {
        setIsAddingRecord(true);

        try {
            // Get workspaceId from cookie
            const workspaceCookie = Cookies.get('pepcut_selected_workspace');
            if (!workspaceCookie) {
                setToast({ message: 'Workspace not found', type: 'error' });
                setIsAddingRecord(false);
                return;
            }

            const workspaceData = JSON.parse(workspaceCookie);
            const workspaceId = workspaceData.workspaceId;

            // Build request body based on record type
            const requestBody: any = {
                type: newRecord.type,
                name: newRecord.name,
                content: newRecord.value,
                ttl: newRecord.ttl || 1,
            };

            // Add type-specific fields
            switch (newRecord.type) {
                case 'A':
                case 'AAAA':
                case 'CNAME':
                    requestBody.proxied = newRecord.proxied;
                    break;

                case 'MX':
                    if (newRecord.priority) requestBody.priority = parseInt(newRecord.priority);
                    break;

                case 'SRV':
                    if (newRecord.priority) requestBody.priority = parseInt(newRecord.priority);
                    if (newRecord.weight) requestBody.weight = parseInt(newRecord.weight);
                    if (newRecord.port) requestBody.port = parseInt(newRecord.port);
                    if (newRecord.target) requestBody.target = newRecord.target;
                    break;

                case 'CAA':
                    requestBody.flags = 0;
                    if (newRecord.tag) requestBody.tag = newRecord.tag;
                    break;

                case 'CERT':
                    if (newRecord.usage) requestBody.certType = parseInt(newRecord.usage);
                    if (newRecord.keyTag) requestBody.keyTag = parseInt(newRecord.keyTag);
                    if (newRecord.algorithm) requestBody.algorithm = parseInt(newRecord.algorithm);
                    if (newRecord.certificate) requestBody.certificate = newRecord.certificate;
                    break;

                case 'DNSKEY':
                    if (newRecord.flags) requestBody.flags = parseInt(newRecord.flags);
                    if (newRecord.protocol) requestBody.protocol = parseInt(newRecord.protocol);
                    if (newRecord.algorithm) requestBody.algorithm = parseInt(newRecord.algorithm);
                    if (newRecord.publicKey) requestBody.publicKey = newRecord.publicKey;
                    break;

                case 'DS':
                    if (newRecord.keyTag) requestBody.keyTag = parseInt(newRecord.keyTag);
                    if (newRecord.algorithm) requestBody.algorithm = parseInt(newRecord.algorithm);
                    if (newRecord.digestType) requestBody.digestType = parseInt(newRecord.digestType);
                    if (newRecord.digest) requestBody.digest = newRecord.digest;
                    break;

                case 'HTTPS':
                case 'SVCB':
                    if (newRecord.priority) requestBody.priority = parseInt(newRecord.priority);
                    if (newRecord.target) requestBody.target = newRecord.target;
                    if (newRecord.value) requestBody.value = newRecord.value;
                    break;

                case 'NAPTR':
                    if (newRecord.order) requestBody.order = parseInt(newRecord.order);
                    if (newRecord.preference) requestBody.preference = parseInt(newRecord.preference);
                    if (newRecord.flags) requestBody.flags = newRecord.flags;
                    if (newRecord.service) requestBody.service = newRecord.service;
                    if (newRecord.regex) requestBody.regex = newRecord.regex;
                    if (newRecord.replacement) requestBody.replacement = newRecord.replacement;
                    break;

                case 'OPENPGPKEY':
                    if (newRecord.publicKey) requestBody.publicKey = newRecord.publicKey;
                    break;

                case 'SMIMEA':
                case 'TLSA':
                    if (newRecord.usage) requestBody.usage = parseInt(newRecord.usage);
                    if (newRecord.selector) requestBody.selector = parseInt(newRecord.selector);
                    if (newRecord.matchingType) requestBody.matchingType = parseInt(newRecord.matchingType);
                    if (newRecord.certificate) requestBody.certificate = newRecord.certificate;
                    break;

                case 'SSHFP':
                    if (newRecord.algorithm) requestBody.algorithm = parseInt(newRecord.algorithm);
                    if (newRecord.usage) requestBody.fingerprintType = parseInt(newRecord.usage);
                    if (newRecord.fingerprint) requestBody.fingerprint = newRecord.fingerprint;
                    break;

                case 'URI':
                    if (newRecord.priority) requestBody.priority = parseInt(newRecord.priority);
                    if (newRecord.weight) requestBody.weight = parseInt(newRecord.weight);
                    if (newRecord.target) requestBody.target = newRecord.target;
                    break;
            }

            // Make API call
            await apiClient.post(
                API_ENDPOINTS.DNS_ADD(zoneId, workspaceId),
                requestBody
            );

            setToast({ message: 'DNS record added successfully', type: 'success' });
            setShowAddModal(false);
            setNewRecord({
                type: "A", name: "", value: "", ttl: 3600, priority: "", proxied: false,
                flags: "", tag: "", algorithm: "", certificate: "", publicKey: "", keyTag: "",
                protocol: "", digestType: "", digest: "", weight: "", port: "", target: "",
                order: "", preference: "", service: "", regex: "", replacement: "",
                usage: "", selector: "", matchingType: "", fingerprint: "", content: ""
            });
            setTypeSearch("");

            // Refresh DNS records list
            refetch();

            setTimeout(() => setToast(null), 3000);
        } catch (error: any) {
            console.error('Error adding DNS record:', error);
            setToast({
                message: error.response?.data?.error || error.message || 'Failed to add DNS record',
                type: 'error'
            });
            setTimeout(() => setToast(null), 5000);
        } finally {
            setIsAddingRecord(false);
        }
    };

    const handleDeleteRecord = (record: DNSRecord) => {
        setRecordToDelete({
            id: record.id,
            name: record.name,
            type: record.type
        });
        setShowDeleteModal(true);
    };

    const confirmDeleteRecord = async () => {
        if (!recordToDelete) return;

        const workspaceCookie = Cookies.get('pepcut_selected_workspace');
        if (!workspaceCookie) {
            setToast({ message: 'Workspace not found', type: 'error' });
            setTimeout(() => setToast(null), 3000);
            return;
        }

        const workspaceData = JSON.parse(workspaceCookie);
        const workspaceId = workspaceData.workspaceId;

        setIsDeletingRecord(true);

        try {
            await apiClient.delete(
                API_ENDPOINTS.DNS_DELETE(zoneId, workspaceId, recordToDelete.id)
            );

            setToast({ message: 'DNS record deleted successfully', type: 'success' });
            setShowDeleteModal(false);
            setRecordToDelete(null);

            // Refresh DNS records list
            refetch();

            setTimeout(() => setToast(null), 3000);
        } catch (error: any) {
            console.error('Error deleting DNS record:', error);
            setToast({
                message: error.response?.data?.error || error.message || 'Failed to delete DNS record',
                type: 'error'
            });
            setTimeout(() => setToast(null), 5000);
        } finally {
            setIsDeletingRecord(false);
        }
    };

    return (
        <DashboardLayout>
            <div className="p-6">
                <div className="max-w-6xl">
                    {/* Header */}
                    <div className="mb-6">
                        <button
                            onClick={() => router.back()}
                            className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-4 transition-colors"
                        >
                            <FiArrowLeft />
                            <span>Back to Domains</span>
                        </button>

                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900">DNS Management</h2>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Manage DNS records for this domain
                                </p>
                            </div>
                            <button
                                onClick={() => setShowAddModal(true)}
                                className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-white bg-gray-900 rounded hover:bg-gray-800 transition-colors"
                            >
                                <FiPlus className="text-sm" />
                                Add Record
                            </button>
                        </div>
                    </div>

                    {/* Loading State */}
                    {loading && (
                        <div className="bg-white border border-gray-200 rounded-lg p-8 flex items-center justify-center">
                            <div className="flex items-center gap-3">
                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-900"></div>
                                <span className="text-sm text-gray-600">Loading DNS records...</span>
                            </div>
                        </div>
                    )}

                    {/* Error State */}
                    {error && !loading && (
                        <div className="bg-white border border-red-200 rounded-lg p-6">
                            <div className="flex items-center gap-3 mb-3">
                                <FiAlertTriangle className="text-red-500 text-lg" />
                                <h3 className="text-sm font-semibold text-red-900">Failed to load DNS records</h3>
                            </div>
                            <p className="text-xs text-red-700 mb-4">{error}</p>
                            <button
                                onClick={refetch}
                                className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 transition-colors"
                            >
                                Retry
                            </button>
                        </div>
                    )}

                    {/* DNS Records Table */}
                    {!loading && !error && (
                        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                            <table className="w-full">
                                <thead className="bg-gray-50 border-b border-gray-200">
                                    <tr>
                                        <th className="text-left text-xs font-medium text-gray-700 px-4 py-3">Type</th>
                                        <th className="text-left text-xs font-medium text-gray-700 px-4 py-3">Name</th>
                                        <th className="text-left text-xs font-medium text-gray-700 px-4 py-3">Value</th>
                                        <th className="text-left text-xs font-medium text-gray-700 px-4 py-3">TTL</th>
                                        <th className="text-left text-xs font-medium text-gray-700 px-4 py-3">Priority</th>
                                        <th className="text-right text-xs font-medium text-gray-700 px-4 py-3">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {dnsRecords.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="px-4 py-8 text-center">
                                                <p className="text-sm text-gray-500">No DNS records found</p>
                                                <p className="text-xs text-gray-400 mt-1">Add your first DNS record to get started</p>
                                            </td>
                                        </tr>
                                    ) : (
                                        dnsRecords.map((record) => (
                                            <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-4 py-3">
                                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                                                        {record.type}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-xs text-gray-900">{getDisplayName(record.name)}</td>
                                                <td className="px-4 py-3">
                                                    <span className="text-xs text-gray-700 truncate max-w-md">{record.value}</span>
                                                </td>
                                                <td className="px-4 py-3 text-xs text-gray-600">{record.ttl === 1 ? 'Auto' : `${record.ttl}s`}</td>
                                                <td className="px-4 py-3 text-xs text-gray-600">{record.priority || "-"}</td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            onClick={() => handleDeleteRecord(record)}
                                                            className="p-1.5 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                                            title="Delete"
                                                        >
                                                            <FiTrash2 className="text-xs" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Pagination */}
                    {!loading && !error && resultInfo && resultInfo.total_pages > 1 && (
                        <div className="bg-white border border-gray-200 rounded-lg p-4 mt-4">
                            <div className="flex items-center justify-between">
                                <div className="text-xs text-gray-600">
                                    Showing {((currentPage - 1) * perPage) + 1} to {Math.min(currentPage * perPage, resultInfo.total_count)} of {resultInfo.total_count} records
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                        disabled={currentPage === 1}
                                        className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Previous
                                    </button>
                                    <div className="flex items-center gap-1">
                                        {Array.from({ length: Math.min(5, resultInfo.total_pages) }, (_, i) => {
                                            let pageNum;
                                            if (resultInfo.total_pages <= 5) {
                                                pageNum = i + 1;
                                            } else if (currentPage <= 3) {
                                                pageNum = i + 1;
                                            } else if (currentPage >= resultInfo.total_pages - 2) {
                                                pageNum = resultInfo.total_pages - 4 + i;
                                            } else {
                                                pageNum = currentPage - 2 + i;
                                            }
                                            
                                            return (
                                                <button
                                                    key={pageNum}
                                                    onClick={() => setCurrentPage(pageNum)}
                                                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                                                        currentPage === pageNum
                                                            ? 'text-white bg-gray-900'
                                                            : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                                                    }`}
                                                >
                                                    {pageNum}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(resultInfo.total_pages, prev + 1))}
                                        disabled={currentPage === resultInfo.total_pages}
                                        className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Info Box */}
                    <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-xs text-blue-800">
                            <strong>Note:</strong> DNS changes may take up to 48 hours to propagate globally. Make sure to verify your changes after updating records.
                        </p>
                    </div>
                </div>

                {/* Add Record Modal */}
                {showAddModal && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg shadow-xl max-w-lg w-full">
                            <div className="flex items-center justify-between p-4 border-b border-gray-200">
                                <h3 className="text-sm font-semibold text-gray-900">
                                    Add DNS Record
                                </h3>
                                <button
                                    onClick={() => {
                                        setShowAddModal(false);
                                        setNewRecord({
                                            type: "A", name: "", value: "", ttl: 3600, priority: "", proxied: false,
                                            flags: "", tag: "", algorithm: "", certificate: "", publicKey: "", keyTag: "",
                                            protocol: "", digestType: "", digest: "", weight: "", port: "", target: "",
                                            order: "", preference: "", service: "", regex: "", replacement: "",
                                            usage: "", selector: "", matchingType: "", fingerprint: "", content: ""
                                        });
                                        setTypeSearch("");
                                    }}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    ×
                                </button>
                            </div>

                            <div className="p-4 space-y-4">
                                {/* Type */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                        Type
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            placeholder="Search record type..."
                                            value={showTypeDropdown ? typeSearch : newRecord.type}
                                            onChange={(e) => {
                                                setTypeSearch(e.target.value);
                                                setShowTypeDropdown(true);
                                            }}
                                            onFocus={() => setShowTypeDropdown(true)}
                                            className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        />
                                        {showTypeDropdown && (
                                            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded shadow-lg max-h-48 overflow-auto">
                                                {filteredTypes.map(type => (
                                                    <div
                                                        key={type}
                                                        onClick={() => {
                                                            setNewRecord({ ...newRecord, type });
                                                            setTypeSearch("");
                                                            setShowTypeDropdown(false);
                                                        }}
                                                        className="px-3 py-2 text-xs text-gray-900 hover:bg-blue-50 cursor-pointer"
                                                    >
                                                        {type}
                                                    </div>
                                                ))}
                                                {filteredTypes.length === 0 && (
                                                    <div className="px-3 py-2 text-xs text-gray-500">
                                                        No matching types
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Name */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                        Name (required)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="@ or subdomain"
                                        value={newRecord.name}
                                        onChange={(e) => setNewRecord({ ...newRecord, name: e.target.value })}
                                        className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Use @ for root</p>
                                </div>

                                {/* A Record - IPv4 address */}
                                {newRecord.type === "A" && (
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                            IPv4 address (required)
                                        </label>
                                        <input
                                            type="text"
                                            placeholder={getPlaceholderForType("A")}
                                            value={newRecord.value}
                                            onChange={(e) => setNewRecord({ ...newRecord, value: e.target.value })}
                                            className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        />
                                    </div>
                                )}

                                {/* AAAA Record - IPv6 address */}
                                {newRecord.type === "AAAA" && (
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                            IPv6 address (required)
                                        </label>
                                        <input
                                            type="text"
                                            placeholder={getPlaceholderForType("AAAA")}
                                            value={newRecord.value}
                                            onChange={(e) => setNewRecord({ ...newRecord, value: e.target.value })}
                                            className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        />
                                    </div>
                                )}

                                {/* CAA Record */}
                                {newRecord.type === "CAA" && (
                                    <>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Flags (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    value="0"
                                                    disabled
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded bg-gray-50 cursor-not-allowed"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Tag (required)
                                                </label>
                                                <select
                                                    value={newRecord.tag}
                                                    onChange={(e) => setNewRecord({ ...newRecord, tag: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                >
                                                    <option value="">Select...</option>
                                                    <option value="issue">Only allow specific hostnames</option>
                                                    <option value="issuewild">Only allow wildcards</option>
                                                    <option value="iodef">Send violation reports to URL</option>
                                                </select>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                CA domain name (required)
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="example.com"
                                                value={newRecord.value}
                                                onChange={(e) => setNewRecord({ ...newRecord, value: e.target.value })}
                                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                    </>
                                )}

                                {/* CNAME Record */}
                                {newRecord.type === "CNAME" && (
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                            Target (required)
                                        </label>
                                        <input
                                            type="text"
                                            placeholder={getPlaceholderForType("CNAME")}
                                            value={newRecord.target || newRecord.value}
                                            onChange={(e) => setNewRecord({ ...newRecord, target: e.target.value, value: e.target.value })}
                                            className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        />
                                        <p className="text-xs text-gray-500 mt-1">E.g. www.example.com</p>
                                    </div>
                                )}

                                {/* MX Record */}
                                {newRecord.type === "MX" && (
                                    <>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                Mail server (required)
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="mail.example.com"
                                                value={newRecord.value}
                                                onChange={(e) => setNewRecord({ ...newRecord, value: e.target.value })}
                                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                            <p className="text-xs text-gray-500 mt-1">E.g. mx1.example.com</p>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                Priority (required)
                                            </label>
                                            <input
                                                type="number"
                                                placeholder="10"
                                                value={newRecord.priority}
                                                onChange={(e) => setNewRecord({ ...newRecord, priority: e.target.value })}
                                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                            <p className="text-xs text-gray-500 mt-1">0 - 65535</p>
                                        </div>
                                    </>
                                )}

                                {/* TXT Record */}
                                {newRecord.type === "TXT" && (
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                            Content (required)
                                        </label>
                                        <textarea
                                            placeholder="v=spf1 include:_spf.example.com ~all"
                                            value={newRecord.content || newRecord.value}
                                            onChange={(e) => setNewRecord({ ...newRecord, content: e.target.value, value: e.target.value })}
                                            rows={3}
                                            className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        />
                                    </div>
                                )}

                                {/* NS Record */}
                                {newRecord.type === "NS" && (
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                            Nameserver (required)
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="ns1.example.com"
                                            value={newRecord.value}
                                            onChange={(e) => setNewRecord({ ...newRecord, value: e.target.value })}
                                            className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        />
                                        <p className="text-xs text-gray-500 mt-1">E.g. ns1.example.com</p>
                                    </div>
                                )}

                                {/* SRV Record */}
                                {newRecord.type === "SRV" && (
                                    <>
                                        <div className="grid grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Priority (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    value={newRecord.priority}
                                                    onChange={(e) => setNewRecord({ ...newRecord, priority: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                                <p className="text-xs text-gray-500 mt-1">0 - 65535</p>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Weight (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    value={newRecord.weight}
                                                    onChange={(e) => setNewRecord({ ...newRecord, weight: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                                <p className="text-xs text-gray-500 mt-1">0 - 65535</p>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Port (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    value={newRecord.port}
                                                    onChange={(e) => setNewRecord({ ...newRecord, port: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                                <p className="text-xs text-gray-500 mt-1">0 - 65535</p>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                Target (required)
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="www.example.com"
                                                value={newRecord.target}
                                                onChange={(e) => setNewRecord({ ...newRecord, target: e.target.value })}
                                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                            <p className="text-xs text-gray-500 mt-1">E.g. www.example.com</p>
                                        </div>
                                    </>
                                )}

                                {/* PTR Record */}
                                {newRecord.type === "PTR" && (
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                            Domain name (required)
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="www.example.com"
                                            value={newRecord.value}
                                            onChange={(e) => setNewRecord({ ...newRecord, value: e.target.value })}
                                            className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        />
                                        <p className="text-xs text-gray-500 mt-1">E.g. www.example.com</p>
                                    </div>
                                )}

                                {/* CERT Record */}
                                {newRecord.type === "CERT" && (
                                    <>
                                        <div className="grid grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Type (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="1"
                                                    value={newRecord.usage}
                                                    onChange={(e) => setNewRecord({ ...newRecord, usage: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Key Tag (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="12345"
                                                    value={newRecord.keyTag}
                                                    onChange={(e) => setNewRecord({ ...newRecord, keyTag: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Algorithm (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="8"
                                                    value={newRecord.algorithm}
                                                    onChange={(e) => setNewRecord({ ...newRecord, algorithm: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                Certificate (required)
                                            </label>
                                            <textarea
                                                placeholder="Base64 encoded certificate"
                                                value={newRecord.certificate}
                                                onChange={(e) => setNewRecord({ ...newRecord, certificate: e.target.value })}
                                                rows={3}
                                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                    </>
                                )}

                                {/* DNSKEY Record */}
                                {newRecord.type === "DNSKEY" && (
                                    <>
                                        <div className="grid grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Flags (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="257"
                                                    value={newRecord.flags}
                                                    onChange={(e) => setNewRecord({ ...newRecord, flags: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Protocol (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="3"
                                                    value={newRecord.protocol}
                                                    onChange={(e) => setNewRecord({ ...newRecord, protocol: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Algorithm (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="8"
                                                    value={newRecord.algorithm}
                                                    onChange={(e) => setNewRecord({ ...newRecord, algorithm: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                Public Key (required)
                                            </label>
                                            <textarea
                                                placeholder="Base64 encoded public key"
                                                value={newRecord.publicKey}
                                                onChange={(e) => setNewRecord({ ...newRecord, publicKey: e.target.value })}
                                                rows={3}
                                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                    </>
                                )}

                                {/* DS Record */}
                                {newRecord.type === "DS" && (
                                    <>
                                        <div className="grid grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Key Tag (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="12345"
                                                    value={newRecord.keyTag}
                                                    onChange={(e) => setNewRecord({ ...newRecord, keyTag: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Algorithm (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="8"
                                                    value={newRecord.algorithm}
                                                    onChange={(e) => setNewRecord({ ...newRecord, algorithm: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Digest Type (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="2"
                                                    value={newRecord.digestType}
                                                    onChange={(e) => setNewRecord({ ...newRecord, digestType: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                Digest (required)
                                            </label>
                                            <textarea
                                                placeholder="Hex digest value"
                                                value={newRecord.digest}
                                                onChange={(e) => setNewRecord({ ...newRecord, digest: e.target.value })}
                                                rows={2}
                                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                    </>
                                )}

                                {/* HTTPS Record */}
                                {newRecord.type === "HTTPS" && (
                                    <>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Priority (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="1"
                                                    value={newRecord.priority}
                                                    onChange={(e) => setNewRecord({ ...newRecord, priority: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Target (required)
                                                </label>
                                                <input
                                                    type="text"
                                                    placeholder="."
                                                    value={newRecord.target}
                                                    onChange={(e) => setNewRecord({ ...newRecord, target: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                Value
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="alpn=h3,h2"
                                                value={newRecord.value}
                                                onChange={(e) => setNewRecord({ ...newRecord, value: e.target.value })}
                                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                            <p className="text-xs text-gray-500 mt-1">E.g. alpn=h3,h2 or ipv4hint=1.2.3.4</p>
                                        </div>
                                    </>
                                )}

                                {/* SVCB Record */}
                                {newRecord.type === "SVCB" && (
                                    <>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Priority (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="1"
                                                    value={newRecord.priority}
                                                    onChange={(e) => setNewRecord({ ...newRecord, priority: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Target (required)
                                                </label>
                                                <input
                                                    type="text"
                                                    placeholder="."
                                                    value={newRecord.target}
                                                    onChange={(e) => setNewRecord({ ...newRecord, target: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                Value
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="port=8080"
                                                value={newRecord.value}
                                                onChange={(e) => setNewRecord({ ...newRecord, value: e.target.value })}
                                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                            <p className="text-xs text-gray-500 mt-1">E.g. port=8080</p>
                                        </div>
                                    </>
                                )}

                                {/* LOC Record */}
                                {newRecord.type === "LOC" && (
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                            Location (required)
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="51 30 12.748 N 0 7 39.611 W 0.00m 0.00m 0.00m 0.00m"
                                            value={newRecord.value}
                                            onChange={(e) => setNewRecord({ ...newRecord, value: e.target.value })}
                                            className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        />
                                        <p className="text-xs text-gray-500 mt-1">Format: latitude longitude altitude size h-precision v-precision</p>
                                    </div>
                                )}

                                {/* NAPTR Record */}
                                {newRecord.type === "NAPTR" && (
                                    <>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Order (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="100"
                                                    value={newRecord.order}
                                                    onChange={(e) => setNewRecord({ ...newRecord, order: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Preference (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="10"
                                                    value={newRecord.preference}
                                                    onChange={(e) => setNewRecord({ ...newRecord, preference: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Flags
                                                </label>
                                                <input
                                                    type="text"
                                                    placeholder="U"
                                                    value={newRecord.flags}
                                                    onChange={(e) => setNewRecord({ ...newRecord, flags: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Service
                                                </label>
                                                <input
                                                    type="text"
                                                    placeholder="E2U+sip"
                                                    value={newRecord.service}
                                                    onChange={(e) => setNewRecord({ ...newRecord, service: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                Regex
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="!^.*$!sip:user@example.com!"
                                                value={newRecord.regex}
                                                onChange={(e) => setNewRecord({ ...newRecord, regex: e.target.value })}
                                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                Replacement (required)
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="."
                                                value={newRecord.replacement}
                                                onChange={(e) => setNewRecord({ ...newRecord, replacement: e.target.value })}
                                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                    </>
                                )}

                                {/* OPENPGPKEY Record */}
                                {newRecord.type === "OPENPGPKEY" && (
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                            Public Key (required)
                                        </label>
                                        <textarea
                                            placeholder="Base64 encoded OpenPGP public key"
                                            value={newRecord.publicKey || newRecord.value}
                                            onChange={(e) => setNewRecord({ ...newRecord, publicKey: e.target.value, value: e.target.value })}
                                            rows={4}
                                            className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        />
                                    </div>
                                )}

                                {/* SMIMEA Record */}
                                {newRecord.type === "SMIMEA" && (
                                    <>
                                        <div className="grid grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Usage (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="3"
                                                    value={newRecord.usage}
                                                    onChange={(e) => setNewRecord({ ...newRecord, usage: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Selector (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="1"
                                                    value={newRecord.selector}
                                                    onChange={(e) => setNewRecord({ ...newRecord, selector: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Matching Type (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="1"
                                                    value={newRecord.matchingType}
                                                    onChange={(e) => setNewRecord({ ...newRecord, matchingType: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                Certificate (required)
                                            </label>
                                            <textarea
                                                placeholder="Hex encoded certificate association data"
                                                value={newRecord.certificate || newRecord.value}
                                                onChange={(e) => setNewRecord({ ...newRecord, certificate: e.target.value, value: e.target.value })}
                                                rows={3}
                                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                    </>
                                )}

                                {/* TLSA Record */}
                                {newRecord.type === "TLSA" && (
                                    <>
                                        <div className="grid grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Usage (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="3"
                                                    value={newRecord.usage}
                                                    onChange={(e) => setNewRecord({ ...newRecord, usage: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Selector (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="1"
                                                    value={newRecord.selector}
                                                    onChange={(e) => setNewRecord({ ...newRecord, selector: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Matching Type (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="1"
                                                    value={newRecord.matchingType}
                                                    onChange={(e) => setNewRecord({ ...newRecord, matchingType: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                Certificate (required)
                                            </label>
                                            <textarea
                                                placeholder="Hex encoded certificate association data"
                                                value={newRecord.certificate || newRecord.value}
                                                onChange={(e) => setNewRecord({ ...newRecord, certificate: e.target.value, value: e.target.value })}
                                                rows={3}
                                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                    </>
                                )}

                                {/* SSHFP Record */}
                                {newRecord.type === "SSHFP" && (
                                    <>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Algorithm (required)
                                                </label>
                                                <select
                                                    value={newRecord.algorithm}
                                                    onChange={(e) => setNewRecord({ ...newRecord, algorithm: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                >
                                                    <option value="">Select algorithm</option>
                                                    <option value="1">RSA</option>
                                                    <option value="2">DSA</option>
                                                    <option value="3">ECDSA</option>
                                                    <option value="4">Ed25519</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Type (required)
                                                </label>
                                                <select
                                                    value={newRecord.usage}
                                                    onChange={(e) => setNewRecord({ ...newRecord, usage: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                >
                                                    <option value="">Select type</option>
                                                    <option value="1">SHA-1</option>
                                                    <option value="2">SHA-256</option>
                                                </select>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                Fingerprint (required)
                                            </label>
                                            <textarea
                                                placeholder="Hex fingerprint value"
                                                value={newRecord.fingerprint || newRecord.value}
                                                onChange={(e) => setNewRecord({ ...newRecord, fingerprint: e.target.value, value: e.target.value })}
                                                rows={2}
                                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                    </>
                                )}

                                {/* URI Record */}
                                {newRecord.type === "URI" && (
                                    <>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Priority (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="10"
                                                    value={newRecord.priority}
                                                    onChange={(e) => setNewRecord({ ...newRecord, priority: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                    Weight (required)
                                                </label>
                                                <input
                                                    type="number"
                                                    placeholder="1"
                                                    value={newRecord.weight}
                                                    onChange={(e) => setNewRecord({ ...newRecord, weight: e.target.value })}
                                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                                Target (required)
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="https://example.com/path"
                                                value={newRecord.target || newRecord.value}
                                                onChange={(e) => setNewRecord({ ...newRecord, target: e.target.value, value: e.target.value })}
                                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                            <p className="text-xs text-gray-500 mt-1">Full URI including protocol</p>
                                        </div>
                                    </>
                                )}

                                {/* TTL */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                        TTL
                                    </label>
                                    <select
                                        value={newRecord.ttl}
                                        onChange={(e) => setNewRecord({ ...newRecord, ttl: parseInt(e.target.value) || 3600 })}
                                        className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    >
                                        <option value="1">Auto</option>
                                        <option value="60">1 min</option>
                                        <option value="300">5 min</option>
                                        <option value="900">15 min</option>
                                        <option value="1800">30 min</option>
                                        <option value="3600">1 hour</option>
                                        <option value="7200">2 hours</option>
                                        <option value="18000">5 hours</option>
                                        <option value="43200">12 hours</option>
                                        <option value="86400">1 day</option>
                                    </select>
                                </div>

                                {/* Proxy Status (for A, AAAA, CNAME records) */}
                                {canBeProxied(newRecord.type) && (
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            id="proxied"
                                            checked={newRecord.proxied}
                                            onChange={(e) => setNewRecord({ ...newRecord, proxied: e.target.checked })}
                                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                        />
                                        <label htmlFor="proxied" className="text-xs text-gray-700">
                                            Proxy status - Proxy through Cloudflare
                                        </label>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-200">
                                <button
                                    onClick={() => {
                                        setShowAddModal(false);
                                        setNewRecord({
                                            type: "A", name: "", value: "", ttl: 3600, priority: "", proxied: false,
                                            flags: "", tag: "", algorithm: "", certificate: "", publicKey: "", keyTag: "",
                                            protocol: "", digestType: "", digest: "", weight: "", port: "", target: "",
                                            order: "", preference: "", service: "", regex: "", replacement: "",
                                            usage: "", selector: "", matchingType: "", fingerprint: "", content: ""
                                        });
                                        setTypeSearch("");
                                    }}
                                    className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleAddRecord}
                                    disabled={isAddingRecord}
                                    className="px-3 py-1.5 text-xs font-medium text-white bg-gray-900 rounded hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                >
                                    {isAddingRecord && (
                                        <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                                    )}
                                    {isAddingRecord ? 'Adding...' : 'Add Record'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Delete Confirmation Modal */}
                {showDeleteModal && recordToDelete && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                            {/* Modal Header */}
                            <div className="flex items-center justify-between p-4 border-b border-gray-200">
                                <h3 className="text-sm font-semibold text-gray-900">Delete DNS Record</h3>
                                <button
                                    onClick={() => {
                                        setShowDeleteModal(false);
                                        setRecordToDelete(null);
                                    }}
                                    disabled={isDeletingRecord}
                                    className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
                                >
                                    <FiX className="text-lg" />
                                </button>
                            </div>

                            {/* Modal Body */}
                            <div className="p-4">
                                <p className="text-sm text-gray-700">
                                    Are you sure you want to delete the <strong>{recordToDelete.type}</strong> record for <strong>{getDisplayName(recordToDelete.name)}</strong>?
                                </p>
                                <p className="text-xs text-gray-500 mt-2">
                                    This action cannot be undone and may affect your domain's functionality.
                                </p>
                            </div>

                            {/* Modal Footer */}
                            <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-200">
                                <button
                                    onClick={() => {
                                        setShowDeleteModal(false);
                                        setRecordToDelete(null);
                                    }}
                                    disabled={isDeletingRecord}
                                    className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={confirmDeleteRecord}
                                    disabled={isDeletingRecord}
                                    className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
                                >
                                    {isDeletingRecord && (
                                        <div className="inline-block animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                                    )}
                                    {isDeletingRecord ? 'Deleting...' : 'Delete'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Toast */}
                {toast && (
                    <Toast
                        message={toast.message}
                        type={toast.type}
                        onClose={() => setToast(null)}
                    />
                )}
            </div>
        </DashboardLayout>
    );
}
