"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import Cookies from "js-cookie";

interface Website {
    id: string;
    name: string;
    domain: string;
    status: 'published' | 'draft' | 'archived';
    thumbnail: string;
    visits: number;
    lastModified: string;
    createdAt: string;
}

export default function WebBuilderPage() {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [isLargeScreen, setIsLargeScreen] = useState(true);
    const { data: workspacesData, refetch: refetchWorkspaces } = useWorkspaces();
    const [selectedWorkspace, setSelectedWorkspace] = useState<any>(null);

    useEffect(() => {
        const checkScreenSize = () => {
            setIsLargeScreen(window.innerWidth >= 1024);
        };

        // Check on mount
        checkScreenSize();

        // Add event listener
        window.addEventListener('resize', checkScreenSize);

        // Cleanup
        return () => window.removeEventListener('resize', checkScreenSize);
    }, []);

    // Get selected workspace from cookies
    useEffect(() => {
        const saved = Cookies.get('pepcut_selected_workspace');
        if (saved && workspacesData?.workspaces) {
            try {
                const workspaceData = JSON.parse(saved);
                const workspace = workspacesData.workspaces.find(w => w.workspaceId === workspaceData.workspaceId);
                if (workspace) {
                    setSelectedWorkspace(workspace);
                }
            } catch (e) {
                console.error('Failed to parse saved workspace:', e);
            }
        }
    }, [workspacesData]);

    // Refetch workspaces when page becomes visible (after navigation back)
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                refetchWorkspaces?.();
            }
        };

        // Refetch on mount
        refetchWorkspaces?.();

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [refetchWorkspaces]);

    // Transform workspace websites to match Website interface
    const websites: Website[] = selectedWorkspace?.websites?.map((site: any) => {
        const formatDate = (dateString: string) => {
            const date = new Date(dateString);
            const now = new Date();
            const diffTime = Math.abs(now.getTime() - date.getTime());
            const diffMinutes = Math.floor(diffTime / (1000 * 60));
            const diffHours = Math.floor(diffTime / (1000 * 60 * 60));

            if (diffMinutes < 1) return "Just now";
            if (diffMinutes < 60) return `${diffMinutes}m ago`;
            if (diffHours < 12) return `${diffHours}h ago`;

            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        };

        // Get production domain from domain array
        const productionDomain = Array.isArray(site.domain)
            ? site.domain.find((d: any) => d.environment === 'production')
            : null;

        const domainName = productionDomain?.name || `${site.slug}.pepcut.com`;

        return {
            id: site.id,
            name: site.name,
            domain: domainName,
            status: site.published ? 'published' : 'draft',
            thumbnail: '/images/website.jpg',
            visits: site.visits || 0,
            lastModified: formatDate(site.updatedAt),
            createdAt: formatDate(site.createdAt),
        };
    }) || [];

    const filteredWebsites = websites.filter((website) => {
        const matchesSearch = website.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            website.domain.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === "all" || website.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const getStatusColor = (status: string) => {
        switch (status) {
            case "published":
                return "bg-green-100 text-green-800";
            case "draft":
                return "bg-yellow-100 text-yellow-800";
            case "archived":
                return "bg-gray-100 text-gray-800";
            default:
                return "bg-gray-100 text-gray-800";
        }
    };

    return (
        <DashboardLayout>
            {!isLargeScreen ? (
                <div className="flex items-center justify-center min-h-[calc(100vh-200px)] p-6">
                    <div className="text-center max-w-md">
                        <svg className="mx-auto h-16 w-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Desktop Required</h2>
                        <p className="text-gray-600 mb-6">
                            The Web Builder requires a larger screen for optimal experience. Please access this page from a desktop device with a screen width of at least 1024px.
                        </p>
                        <button
                            onClick={() => router.push('/dashboard')}
                            className="px-4 py-2 bg-primary hover:bg-primary/90 text-white text-xs font-medium rounded transition-colors inline-flex items-center gap-2"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                            </svg>
                            Go to Dashboard
                        </button>
                    </div>
                </div>
            ) : (
                <div className="p-6 space-y-6">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-xl font-semibold text-gray-900">Websites</h1>
                            <p className="text-xs text-gray-500 mt-1">Manage and create your websites</p>
                        </div>
                        <button
                            onClick={() => router.push('/dashboard/build-hub/web-builder/create-website')}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors flex items-center gap-1.5"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                            Create Website
                        </button>
                    </div>

                    {/* Search and Filters */}
                    <div className="bg-white rounded-lg border border-gray-200 p-4">
                        <div className="flex flex-col md:flex-row gap-4">
                            <div className="flex-1">
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                        </svg>
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Search websites..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2 text-xs text-gray-900 placeholder-gray-400 bg-white border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>
                            </div>
                            <div className="w-full md:w-48">
                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="w-full px-4 py-2 text-xs text-gray-900 bg-white border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                >
                                    <option value="all">All Status</option>
                                    <option value="published">Published</option>
                                    <option value="draft">Draft</option>
                                    <option value="archived">Archived</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Websites Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {filteredWebsites.map((website) => (
                            <div
                                key={website.id}
                                className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
                                onClick={() => router.push(`/dashboard/build-hub/web-builder/${website.id}`)}
                            >
                                {/* Thumbnail */}
                                <div className="relative aspect-video bg-gray-100">
                                    <img
                                        src={website.thumbnail}
                                        alt={website.name}
                                        className="w-full h-full object-cover"
                                    />
                                    <div className="absolute top-2 right-2">
                                        <span className={`px-2 py-1 text-xs font-medium rounded ${getStatusColor(website.status)}`}>
                                            {website.status.charAt(0).toUpperCase() + website.status.slice(1)}
                                        </span>
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="p-4">
                                    <h3 className="text-base font-semibold text-gray-900 mb-1 truncate">{website.name}</h3>
                                    {website.domain ? (
                                        <a
                                            href={`https://${website.domain}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={(e) => e.stopPropagation()}
                                            className={`text-sm mb-3 truncate block ${website.domain.includes('pepcut.com')
                                                    ? 'text-gray-600 hover:text-gray-700'
                                                    : 'text-blue-600 hover:text-blue-700 hover:underline'
                                                }`}
                                        >
                                            {website.domain}
                                        </a>
                                    ) : (
                                        <div className="h-5 mb-3"></div>
                                    )}

                                    <div className="flex items-center justify-between text-xs text-gray-500">
                                        <div className="flex items-center gap-1">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                            </svg>
                                            <span>{website.visits.toLocaleString()} visits</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <span>{website.lastModified}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Empty State */}
                    {filteredWebsites.length === 0 && (
                        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            <h3 className="mt-4 text-sm font-medium text-gray-900">No websites found</h3>
                            <p className="mt-1 text-xs text-gray-500">Get started by creating a new website.</p>
                            <div className="mt-6">
                                <button
                                    onClick={() => router.push('/dashboard/build-hub/web-builder/create-website')}
                                    className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors"
                                >
                                    Create Website
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </DashboardLayout>
    );
}
