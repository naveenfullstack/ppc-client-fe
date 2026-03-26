"use client";

import { useState, useRef, useEffect } from "react";
import { FiCopy, FiCheck, FiAlertTriangle, FiRefreshCw, FiX, FiChevronDown } from "react-icons/fi";
import { MdEdit, MdFilterAlt } from "react-icons/md";
import { BiSearch } from "react-icons/bi";
import { HiOutlineCheckCircle } from "react-icons/hi";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import { useDomains } from "@/shared/hooks/useDomains";
import { apiClient, API_ENDPOINTS } from "@/shared/config/api";
import { useToast } from "@/shared/components/alerts";
import Cookies from "js-cookie";
import { useParams } from "next/navigation";
import demoDomains from "@/shared/json/demo-domains.json";

export default function DomainTab() {
    const params = useParams();
    const websiteId = params?.id as string;
    const { data: workspacesData, refetch: refetchWorkspaces } = useWorkspaces();
    const [selectedWorkspace, setSelectedWorkspace] = useState<any>(null);
    const [currentWebsite, setCurrentWebsite] = useState<any>(null);
    const [workspaceId, setWorkspaceId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [copiedValue, setCopiedValue] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'dns' | 'vercel'>('dns');
    const [showAddModal, setShowAddModal] = useState(false);
    const [isAddingDomain, setIsAddingDomain] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editingDomainId, setEditingDomainId] = useState<string | null>(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deletingDomain, setDeletingDomain] = useState<any>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [expandedDomainIds, setExpandedDomainIds] = useState<string[]>([]);
    const toast = useToast();
    const [newDomain, setNewDomain] = useState({
        domain: "",
        domainName: "",
        zoneId: "",
        subdomain: "",
        environment: "production",
        customEnvironment: ""
    });

    // Use domains hook (autoFetch disabled - only fetch when modal opens)
    const { domains: availableDomainsData, loading: domainsLoading, fetchDomains, isCached } = useDomains(workspaceId, false);
    const [isDomainDropdownOpen, setIsDomainDropdownOpen] = useState(false);
    const [domainSearchQuery, setDomainSearchQuery] = useState("");
    const domainDropdownRef = useRef<HTMLDivElement>(null);

    // Fetch domains only when modal opens (if not already cached)
    useEffect(() => {
        if (showAddModal && workspaceId && !isCached) {
            fetchDomains();
        }
    }, [showAddModal, workspaceId, isCached]);

    // Get selected workspace from cookies
    useEffect(() => {
        const saved = Cookies.get('pepcut_selected_workspace');
        if (saved && workspacesData?.workspaces) {
            try {
                const workspaceData = JSON.parse(saved);
                const workspace = workspacesData.workspaces.find(w => w.workspaceId === workspaceData.workspaceId);
                if (workspace) {
                    setSelectedWorkspace(workspace);
                    setWorkspaceId(workspace.workspaceId);
                    // Find current website
                    const website = workspace.websites?.find((w: any) => w.id === websiteId);
                    if (website) {
                        setCurrentWebsite(website);
                    }
                }
            } catch (e) {
                console.error('Failed to parse saved workspace:', e);
            }
        }
    }, [workspacesData, websiteId]);

    // Get domains from current website
    // const domains = currentWebsite?.domain || [];
    const domains = demoDomains; // using demo data

    // Available domains from useDomains hook - show all domains
    const availableDomains = availableDomainsData || [];

    const filteredDomains = domains.filter((domain: { name: string; }) =>
        domain.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Filter available domains based on search
    const filteredAvailableDomains = availableDomains.filter(domain =>
        domain.domainName.toLowerCase().includes(domainSearchQuery.toLowerCase())
    );

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (domainDropdownRef.current && !domainDropdownRef.current.contains(event.target as Node)) {
                setIsDomainDropdownOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const toggleDomainExpand = (domainId: string) => {
        setExpandedDomainIds(prev =>
            prev.includes(domainId)
                ? prev.filter(id => id !== domainId)
                : [...prev, domainId]
        );
    };

    const handleDomainSelect = (domainData: any) => {
        setNewDomain({
            ...newDomain,
            domain: domainData.domainName,
            domainName: domainData.domainName,
            zoneId: domainData.zoneId
        });
        setIsDomainDropdownOpen(false);
        setDomainSearchQuery("");
    };

    const handleEdit = (domain: any) => {
        setIsEditMode(true);
        setEditingDomainId(domain.id);
        setNewDomain({
            domain: domain.name,
            domainName: domain.name,
            zoneId: domain.zoneId || "",
            subdomain: "",
            environment: domain.environment || "production",
            customEnvironment: domain.environment && !["production", "development", "qa", "staging"].includes(domain.environment) ? domain.environment : ""
        });
        setShowAddModal(true);
    };

    const handleAddDomain = async () => {
        if (!newDomain.domainName || !newDomain.zoneId) {
            toast.error('Domain required', {
                description: 'Please select a domain to continue.'
            });
            return;
        }

        if (!workspaceId || !websiteId) {
            toast.error('Missing information', {
                description: 'Workspace or Website ID not found.'
            });
            return;
        }

        setIsAddingDomain(true);
        try {
            // Construct full domain name with subdomain if present
            const fullDomainName = newDomain.subdomain
                ? `${newDomain.subdomain}.${newDomain.domainName}`
                : newDomain.domainName;

            // Use custom environment name if "other" is selected
            const environmentValue = newDomain.environment === "other"
                ? newDomain.customEnvironment
                : newDomain.environment;

            const payload = {
                name: fullDomainName,
                zoneId: newDomain.zoneId,
                environment: environmentValue
            };

            await apiClient.post(
                API_ENDPOINTS.APP_DOMAIN(websiteId, workspaceId),
                payload
            );

            toast.success('Domain added!', {
                description: 'Your domain is now connected.'
            });
            setShowAddModal(false);
            setNewDomain({ domain: "", domainName: "", zoneId: "", subdomain: "", environment: "production", customEnvironment: "" });

            // Refresh workspace data to get updated domains
            await refetchWorkspaces();
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || error.message || 'Failed to add domain';
            toast.error('Failed to add domain', {
                description: errorMessage
            });
        } finally {
            setIsAddingDomain(false);
        }
    };

    const handleUpdateDomain = async () => {
        if (!editingDomainId || !workspaceId || !websiteId) {
            toast.error('Missing information', {
                description: 'Required data not found.'
            });
            return;
        }

        // Use custom environment name if "other" is selected
        const environmentValue = newDomain.environment === "other"
            ? newDomain.customEnvironment
            : newDomain.environment;

        // Validate environment value
        if (!environmentValue || environmentValue.trim() === '') {
            toast.error('Environment required', {
                description: 'Please provide an environment name.'
            });
            return;
        }

        setIsAddingDomain(true);
        try {
            await apiClient.put(
                API_ENDPOINTS.APP_DOMAIN_BY_ID(websiteId, workspaceId, editingDomainId),
                { environment: environmentValue }
            );

            toast.success('Domain updated!', {
                description: 'Your changes have been saved.'
            });
            setShowAddModal(false);
            setIsEditMode(false);
            setEditingDomainId(null);
            setNewDomain({ domain: "", domainName: "", zoneId: "", subdomain: "", environment: "production", customEnvironment: "" });

            // Refresh workspace data to get updated domains
            await refetchWorkspaces();
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || error.message || 'Failed to update domain';
            toast.error('Update failed', {
                description: errorMessage
            });
        } finally {
            setIsAddingDomain(false);
        }
    };

    const handleDeleteClick = (domain: any) => {
        setDeletingDomain(domain);
        setShowDeleteModal(true);
    };

    const handleDeleteDomain = async () => {
        if (!deletingDomain || !workspaceId || !websiteId) {
            toast.error('Missing information', {
                description: 'Required data not found.'
            });
            return;
        }

        setIsDeleting(true);
        try {
            await apiClient.delete(
                API_ENDPOINTS.APP_DOMAIN_BY_ID(websiteId, workspaceId, deletingDomain.id)
            );

            toast.success('Domain deleted!', {
                description: 'The domain has been removed.'
            });
            setShowDeleteModal(false);
            setDeletingDomain(null);

            // Refresh workspace data to get updated domains
            await refetchWorkspaces();
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || error.message || 'Failed to delete domain';
            toast.error('Delete failed', {
                description: errorMessage
            });
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <>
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
                        <button
                            onClick={() => setShowAddModal(true)}
                            className="px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-900 rounded hover:bg-gray-50 transition-colors"
                        >
                            Connect Domain
                        </button>
                    </div>
                </div>

                {/* Search and Filter */}
                <div className="flex items-center gap-2 bg-white">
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

                {/* Domains List */}
                <div className="space-y-3">
                    {filteredDomains.map((domain: any) => {
                        const isExpanded = expandedDomainIds.includes(domain.id);
                        return (
                            <div key={domain.id} className="bg-white border border-gray-200 rounded-lg overflow-hidden transition-all duration-200">
                                {/* Domain Header */}
                                <div
                                    className={`p-4 flex items-center justify-between ${domain.records?.length > 0 ? 'cursor-pointer hover:bg-gray-50' : ''}`}
                                    onClick={() => domain.records?.length > 0 && toggleDomainExpand(domain.id)}
                                >
                                    <div className="flex items-center gap-3">
                                        <HiOutlineCheckCircle className="text-blue-500 text-[22px] flex-shrink-0" />
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[15px] font-semibold text-gray-900">{domain.name}</span>
                                            </div>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <span className="text-xs text-gray-500">Valid Configuration</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex items-center gap-1.5 text-xs text-gray-600 capitalize">
                                            <span className={`w-1.5 h-1.5 rounded-full ${domain.environment === 'production' ? 'bg-green-500' : 'bg-green-400'}`}></span>
                                            {domain.environment}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => handleEdit(domain)}
                                                className="px-3 py-1 text-xs font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50 duration-300 transition-colors"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => handleDeleteClick(domain)}
                                                className="px-3 py-1 text-xs font-medium text-red-500 border border-red-200 rounded hover:bg-red-50 duration-300 transition-colors"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* DNS Records (Collapsible) */}
                                {domain.records && domain.records.length > 0 && isExpanded && (
                                    <div className="border-t border-gray-100 p-4 pt-3 bg-white animate-in slide-in-from-top-2 duration-200">
                                        <h4 className="text-[13px] font-semibold text-gray-800 mb-3">DNS Records</h4>
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-xs">
                                                <thead>
                                                    <tr className="border-b border-gray-200 text-gray-500">
                                                        <th className="pb-2 font-medium w-24">Type</th>
                                                        <th className="pb-2 font-medium w-32">Name</th>
                                                        <th className="pb-2 font-medium">Value</th>
                                                        <th className="pb-2 font-medium w-24">TTL</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="text-gray-700">
                                                    {domain.records.map((record: any) => (
                                                        <tr key={record.id} className="border-b border-gray-100 last:border-0">
                                                            <td className="py-2.5 font-medium">{record.type}</td>
                                                            <td className="py-2.5">{record.name}</td>
                                                            <td className="py-2.5 font-mono truncate max-w-[200px]">{record.value}</td>
                                                            <td className="py-2.5 text-gray-500">{record.ttl}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>

                {/* Empty State */}
                {filteredDomains.length === 0 && (
                    <div className="text-center py-16 bg-white border border-gray-200 rounded-lg">
                        <h3 className="text-base font-semibold text-gray-900 mb-1">No Results Found</h3>
                        <p className="text-xs text-gray-500 mb-4">Your search did not return any results.</p>
                        <div className="flex items-center justify-center gap-2">
                            <button
                                onClick={() => setSearchQuery("")}
                                className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                            >
                                Clear Filters
                            </button>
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
                            <h3 className="text-sm font-semibold text-gray-900">{isEditMode ? 'Edit Domain' : 'Add Domain'}</h3>
                            <button
                                onClick={() => {
                                    setShowAddModal(false);
                                    setIsEditMode(false);
                                    setEditingDomainId(null);
                                    setNewDomain({ domain: "", domainName: "", zoneId: "", subdomain: "", environment: "production", customEnvironment: "" });
                                }}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <FiX className="text-lg" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-4 space-y-4">
                            {/* Domain Selector - Modern Searchable Dropdown */}
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                    Domain
                                </label>
                                {isEditMode ? (
                                    <input
                                        type="text"
                                        value={newDomain.domain}
                                        readOnly
                                        className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded bg-gray-100 cursor-not-allowed"
                                    />
                                ) : (
                                    <div className="relative" ref={domainDropdownRef}>
                                        <button
                                            type="button"
                                            onClick={() => setIsDomainDropdownOpen(!isDomainDropdownOpen)}
                                            className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 flex items-center justify-between bg-white hover:bg-gray-50 transition-colors"
                                        >
                                            <span className={newDomain.domain ? "text-gray-900" : "text-gray-500"}>
                                                {newDomain.domain || "Select a domain"}
                                            </span>
                                            <FiChevronDown className={`text-gray-400 transition-transform ${isDomainDropdownOpen ? 'rotate-180' : ''}`} />
                                        </button>

                                        {/* Dropdown Menu */}
                                        {isDomainDropdownOpen && (
                                            <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded shadow-lg">
                                                {/* Search Input */}
                                                <div className="p-2 border-b border-gray-200">
                                                    <div className="relative">
                                                        <BiSearch className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                                                        <input
                                                            type="text"
                                                            placeholder="Search domains..."
                                                            value={domainSearchQuery}
                                                            onChange={(e) => setDomainSearchQuery(e.target.value)}
                                                            className="w-full text-black pl-7 pr-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                                            onClick={(e) => e.stopPropagation()}
                                                        />
                                                    </div>
                                                </div>

                                                {/* Domain List */}
                                                <div className="max-h-48 overflow-y-auto">
                                                    {domainsLoading ? (
                                                        <div className="px-3 py-2 text-xs text-gray-500 text-center">
                                                            Loading domains...
                                                        </div>
                                                    ) : filteredAvailableDomains.length > 0 ? (
                                                        filteredAvailableDomains.map((domain) => (
                                                            <button
                                                                key={domain.domainId}
                                                                type="button"
                                                                onClick={() => handleDomainSelect(domain)}
                                                                className={`w-full text-left px-3 py-2 text-xs hover:bg-gray-50 transition-colors ${newDomain.domainName === domain.domainName ? 'bg-blue-50 text-blue-600 font-medium' : 'text-gray-900'
                                                                    }`}
                                                            >
                                                                {domain.domainName}
                                                            </button>
                                                        ))
                                                    ) : (
                                                        <div className="px-3 py-2 text-xs text-gray-500 text-center">
                                                            {availableDomains.length === 0 ? 'No available domains' : 'No domains found'}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                                <p className="text-xs text-gray-500 mt-1">{isEditMode ? 'Domain cannot be changed' : 'Select your main domain'}</p>
                            </div>

                            {/* Subdomain Input */}
                            {!isEditMode && newDomain.domain && (
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                        Subdomain (Optional)
                                    </label>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            placeholder="www or app or blog"
                                            value={newDomain.subdomain}
                                            onChange={(e) => setNewDomain({ ...newDomain, subdomain: e.target.value })}
                                            className="flex-1 text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                        />
                                        <span className="text-xs text-gray-500">.{newDomain.domain}</span>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Leave empty to use main domain or enter subdomain name
                                    </p>
                                </div>
                            )}

                            {/* Environment Selector */}
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                    Environment
                                </label>
                                <select
                                    value={newDomain.environment}
                                    onChange={(e) => setNewDomain({ ...newDomain, environment: e.target.value, customEnvironment: "" })}
                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                >
                                    <option value="production">Production</option>
                                    <option value="development">Development</option>
                                    <option value="qa">QA</option>
                                    <option value="staging">Staging</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>

                            {/* Custom Environment Input (conditional) */}
                            {newDomain.environment === "other" && (
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                        Custom Environment Name
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Enter environment name"
                                        value={newDomain.customEnvironment}
                                        onChange={(e) => setNewDomain({ ...newDomain, customEnvironment: e.target.value })}
                                        className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Specify a custom environment name</p>
                                </div>
                            )}

                            {/* Info Box */}
                            <div className="bg-blue-50 border border-blue-200 rounded p-3">
                                <p className="text-xs text-blue-800">
                                    After adding your domain, you'll need to configure DNS records at your domain provider.
                                </p>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-200">
                            <button
                                onClick={() => {
                                    setShowAddModal(false);
                                    setIsEditMode(false);
                                    setEditingDomainId(null);
                                    setNewDomain({ domain: "", domainName: "", zoneId: "", subdomain: "", environment: "production", customEnvironment: "" });
                                }}
                                disabled={isAddingDomain}
                                className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={isEditMode ? handleUpdateDomain : handleAddDomain}
                                disabled={isAddingDomain || (!isEditMode && !newDomain.domainName)}
                                className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {isAddingDomain && (
                                    <div className="inline-block animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                                )}
                                {isAddingDomain ? (isEditMode ? 'Updating...' : 'Adding...') : (isEditMode ? 'Update Domain' : 'Add Domain')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteModal && deletingDomain && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-4 border-b border-gray-200">
                            <h3 className="text-sm font-semibold text-gray-900">Delete Domain</h3>
                            <button
                                onClick={() => {
                                    setShowDeleteModal(false);
                                    setDeletingDomain(null);
                                }}
                                disabled={isDeleting}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <FiX className="text-lg" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-4">
                            <p className="text-sm text-gray-700">
                                Are you sure you want to delete <strong>{deletingDomain.name}</strong>?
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
                                    setDeletingDomain(null);
                                }}
                                disabled={isDeleting}
                                className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleDeleteDomain}
                                disabled={isDeleting}
                                className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {isDeleting && (
                                    <div className="inline-block animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                                )}
                                {isDeleting ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}