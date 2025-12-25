"use client";

import { useState } from "react";
import { FiCopy, FiCheck, FiAlertTriangle, FiRefreshCw, FiX } from "react-icons/fi";
import { MdEdit, MdFilterAlt } from "react-icons/md";
import { BiSearch } from "react-icons/bi";
import { HiOutlineCheckCircle } from "react-icons/hi";

export default function DomainTab() {
    const [searchQuery, setSearchQuery] = useState("");
    const [copiedValue, setCopiedValue] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'dns' | 'vercel'>('dns');
    const [showAddModal, setShowAddModal] = useState(false);
    const [newDomain, setNewDomain] = useState({
        url: "",
        environment: "production",
        redirectTo: "",
        enableRedirect: false
    });

    // Mock domains data
    const domains = [
        {
            id: 1,
            name: "www.example.com",
            status: "verification-needed",
            environment: "Production",
            isValid: false,
            dnsRecords: [
                { type: "CNAME", name: "www", value: "fe717a5d9e2dc475.vercel-dns-017.com" },
                { type: "TXT", name: "_vercel", value: "vc-domain-verify=www.example.com,726bfa66647c802248..." }
            ],
            verificationMessage: "This domain is linked to another account. To use it with this project, add a TXT record at _vercel.example.com to verify ownership.",
            hasWarning: true
        },
        {
            id: 2,
            name: "example.com",
            status: "valid",
            environment: "Production",
            redirectTo: "www.example.com",
            redirects: 387,
            isValid: true,
            dnsRecords: [
                { type: "A", name: "@", value: "76.76.21.21" },
                { type: "TXT", name: "_vercel", value: "vc-domain-verify=example.com,726bfa66647c802248..." }
            ]
        },
        {
            id: 3,
            name: "app.example.com",
            status: "valid",
            environment: "Production",
            isValid: true,
            dnsRecords: [
                { type: "CNAME", name: "app", value: "cname.vercel-dns.com" },
                { type: "TXT", name: "_vercel", value: "vc-domain-verify=app.example.com,726bfa66647c802248..." }
            ]
        }
    ];

    const handleCopy = async (text: string) => {
        await navigator.clipboard.writeText(text);
        setCopiedValue(text);
        setTimeout(() => setCopiedValue(null), 2000);
    };

    const filteredDomains = domains.filter(domain =>
        domain.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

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
                    <button className="px-3 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors flex items-center gap-1.5">
                        <MdFilterAlt className="text-sm" />
                        Filter
                    </button>
                </div>

                {/* Domains List */}
                <div className="space-y-3">
                    {filteredDomains.map((domain) => (
                        <div key={domain.id} className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                            {/* Domain Header */}
                            <div className="p-3 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    {domain.isValid ? (
                                        <HiOutlineCheckCircle className="text-blue-500 text-xl flex-shrink-0" />
                                    ) : (
                                        <FiAlertTriangle className="text-red-500 text-xl flex-shrink-0" />
                                    )}
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium text-gray-900">{domain.name}</span>
                                            {domain.status === "verification-needed" && (
                                                <span className="px-1.5 py-0.5 text-xs font-medium text-red-700 bg-red-100 rounded">
                                                    Verification Needed
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            {domain.isValid ? (
                                                <span className="text-xs text-gray-500">Valid Configuration</span>
                                            ) : (
                                                <button className="text-xs text-blue-600 hover:underline">
                                                    Learn more →
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {domain.redirectTo && (
                                        <div className="flex items-center gap-2 text-xs text-gray-600 mr-2">
                                            <FiRefreshCw className="text-xs" />
                                            <span className="font-medium">{domain.redirects}</span>
                                            <span>{domain.redirectTo}</span>
                                        </div>
                                    )}
                                    <div className="flex items-center gap-1.5 px-2 py-1 bg-gray-50 rounded text-xs text-gray-600">
                                        <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                                        {domain.environment}
                                    </div>
                                    <button className="px-2.5 py-1 text-xs font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors">
                                        Refresh
                                    </button>
                                    <button className="px-2.5 py-1 text-xs font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors">
                                        Edit
                                    </button>
                                </div>
                            </div>

                            {/* DNS Records Section */}
                            {!domain.isValid && (
                                <div className="border-t border-gray-200">
                                    {/* Tabs */}
                                    <div className="flex border-b border-gray-200 px-3">
                                        <button
                                            onClick={() => setActiveTab('dns')}
                                            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${activeTab === 'dns'
                                                ? 'border-gray-900 text-gray-900'
                                                : 'border-transparent text-gray-600 hover:text-gray-900'
                                                }`}
                                        >
                                            DNS Records
                                        </button>
                                        <button
                                            onClick={() => setActiveTab('vercel')}
                                            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${activeTab === 'vercel'
                                                ? 'border-gray-900 text-gray-900'
                                                : 'border-transparent text-gray-600 hover:text-gray-900'
                                                }`}
                                        >
                                            Vercel DNS
                                        </button>
                                    </div>

                                    {/* Content */}
                                    <div className="p-3 space-y-3">
                                        <p className="text-xs text-gray-700">
                                            The DNS records at your provider must match the following records to verify and connect your domain.
                                        </p>

                                        {/* Warning Message */}
                                        {domain.hasWarning && (
                                            <div className="bg-amber-50 border border-amber-200 rounded p-3 flex gap-2">
                                                <FiAlertTriangle className="text-amber-600 text-sm flex-shrink-0 mt-0.5" />
                                                <div className="text-xs text-amber-800">
                                                    {domain.verificationMessage}{" "}
                                                    <button className="text-blue-600 hover:underline inline-flex items-center gap-1">
                                                        Learn more →
                                                    </button>
                                                </div>
                                            </div>
                                        )}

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
                                                    {domain.dnsRecords.map((record, idx) => (
                                                        <tr key={idx} className="hover:bg-gray-50">
                                                            <td className="px-3 py-2.5 font-medium text-gray-900">{record.type}</td>
                                                            <td className="px-3 py-2.5 text-gray-700">
                                                                <div className="flex items-center gap-2">
                                                                    {record.name}
                                                                    <button
                                                                        onClick={() => handleCopy(record.name)}
                                                                        className="text-gray-400 hover:text-gray-600"
                                                                    >
                                                                        {copiedValue === record.name ? (
                                                                            <FiCheck className="text-green-600" />
                                                                        ) : (
                                                                            <FiCopy />
                                                                        )}
                                                                    </button>
                                                                </div>
                                                            </td>
                                                            <td className="px-3 py-2.5 text-gray-700">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="truncate max-w-md">{record.value}</span>
                                                                    <button
                                                                        onClick={() => handleCopy(record.value)}
                                                                        className="text-gray-400 hover:text-gray-600 flex-shrink-0"
                                                                    >
                                                                        {copiedValue === record.value ? (
                                                                            <FiCheck className="text-green-600" />
                                                                        ) : (
                                                                            <FiCopy />
                                                                        )}
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>

                                        {/* Info Messages */}
                                        <div className="space-y-2 text-xs text-gray-600">
                                            <div className="flex gap-2 p-2 bg-gray-50 rounded">
                                                <span>ℹ️</span>
                                                <p>
                                                    As part of a planned IP range expansion, you may notice{" "}
                                                    <button className="text-blue-600 hover:underline">new records</button> above. The old
                                                    records of cname.vercel-dns.com and 76.76.21.21 will continue to work but we recommend you
                                                    use the new ones.
                                                </p>
                                            </div>
                                            <div className="flex gap-2 p-2 bg-gray-50 rounded">
                                                <span>⏱️</span>
                                                <p>
                                                    It might take some time for the DNS records to apply.{" "}
                                                    <button className="text-blue-600 hover:underline">Learn More →</button>
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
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
                                <p className="text-xs text-gray-500 mt-1">Enter your domain without http:// or https://</p>
                            </div>

                            {/* Environment Selector */}
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                    Environment
                                </label>
                                <select
                                    value={newDomain.environment}
                                    onChange={(e) => setNewDomain({ ...newDomain, environment: e.target.value })}
                                    className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                >
                                    <option value="production">Production</option>
                                    <option value="development">Development</option>
                                    <option value="qa">QA</option>
                                    <option value="staging">Staging</option>
                                </select>
                            </div>

                            {/* Redirect Toggle */}
                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    id="enableRedirect"
                                    checked={newDomain.enableRedirect}
                                    onChange={(e) => setNewDomain({ ...newDomain, enableRedirect: e.target.checked })}
                                    className="w-3.5 h-3.5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                />
                                <label htmlFor="enableRedirect" className="text-xs text-gray-700">
                                    Redirect to another domain
                                </label>
                            </div>

                            {/* Redirect To (conditional) */}
                            {newDomain.enableRedirect && (
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                        Redirect to
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="www.example.com"
                                        value={newDomain.redirectTo}
                                        onChange={(e) => setNewDomain({ ...newDomain, redirectTo: e.target.value })}
                                        className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        All requests will be redirected to this domain
                                    </p>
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
                                onClick={() => setShowAddModal(false)}
                                className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => {
                                    // Handle add domain logic here
                                    console.log("Adding domain:", newDomain);
                                    setShowAddModal(false);
                                    setNewDomain({ url: "", environment: "production", redirectTo: "", enableRedirect: false });
                                }}
                                className="px-3 py-1.5 text-xs font-medium text-white bg-gray-900 rounded hover:bg-gray-800 transition-colors"
                            >
                                Add Domain
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}