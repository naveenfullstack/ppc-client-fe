'use client';

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import Link from "next/link";

export default function OverviewPage() {
    // Mock data for UI display
    const mockWebsites = [
        {
            id: "website-001-abcdef123456",
            name: "My Portfolio",
            domain: "myportfolio.pepcut.com",
            lastModified: "2 days ago"
        },
        {
            id: "website-002-ghijkl789012",
            name: "E-Commerce Store",
            domain: "store.example.com",
            lastModified: "5 hours ago"
        },
        {
            id: "website-003-mnopqr345678",
            name: "Blog Website",
            domain: "blog.pepcut.com",
            lastModified: "1 week ago"
        },
    ];

    return (
        <DashboardLayout>
            <div className="p-6 space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-xl font-semibold text-gray-900">Projects</h1>
                        <p className="text-xs text-gray-500 mt-1">Manage and create your projects in one place</p>
                    </div>
                    <Link href={"/dashboard/visual-builder/overview/create-a-project"}>
                        <button
                            className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors flex items-center gap-1.5"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                            Create a Project
                        </button>
                    </Link>
                </div>

                {/* Projects Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                    {mockWebsites.map((website) => (
                        <div
                            key={website.id}
                            className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md hover:border-gray-300 transition-all group"
                        >
                            {/* Header with icon */}
                            <div className="flex items-start gap-3 mb-3 pb-3 border-b border-gray-100">
                                <div className="w-10 h-10 rounded bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center flex-shrink-0">
                                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                                    </svg>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-sm font-semibold text-gray-900 mb-0.5 truncate group-hover:text-blue-600 transition-colors">{website.name}</h3>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs text-gray-400 font-mono truncate flex-1" title={website.id}>
                                            {website.id.substring(0, 16)}...
                                        </span>
                                        <button
                                            className="text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
                                            title="Copy Website ID"
                                        >
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                            </svg>
                                        </button>
                                    </div>
                                    {website.domain && (
                                        <a
                                            href={`https://${website.domain}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={`text-xs truncate block ${website.domain.includes('pepcut.com')
                                                ? 'text-gray-500 hover:text-gray-700'
                                                : 'text-blue-600 hover:text-blue-700 hover:underline'
                                                }`}
                                        >
                                            {website.domain}
                                        </a>
                                    )}
                                </div>
                            </div>

                            {/* Stats */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-gray-500">Modified</span>
                                    <span className="text-gray-900 font-medium">{website.lastModified}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Empty State */}
                {mockWebsites.length === 0 && (
                    <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        <h3 className="mt-4 text-sm font-medium text-gray-900">No websites found</h3>
                        <p className="mt-1 text-xs text-gray-500">Get started by creating a new website.</p>
                        <div className="mt-6">
                            <button
                                className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors"
                            >
                                Create Website
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}