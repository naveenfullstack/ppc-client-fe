"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useState } from "react";
import AnalyticsTab from "../components/AnalyticsTab";
import DeploymentsTab from "../components/DeploymentsTab";
import SEOTab from "../components/seo/SEOTab";
import DomainTab from "../components/domainTab";
import Link from "next/link";
import OverviewTab from "../components/overview";
import { useParams } from "next/navigation";

export default function WebsiteDetailsPage() {
    const params = useParams();
    const websiteId = params?.id as string;
    const [activeTab, setActiveTab] = useState<'overview' | 'analytics' | 'deployments' | 'seo' | 'domain' | 'deployments' | 'env' | 'env'>('overview');

    return (
        <DashboardLayout>
            <div className="p-6 space-y-4">
                {/* Back Button */}
                <div className="flex items-center justify-between">
                    <Link
                        href="/dashboard/build-hub/web-builder"
                        className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back to Websites
                    </Link>
                </div>

                {/* Tabs Navigation */}
                <div className="rounded-lg">
                    <div className="border-b border-gray-200">
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setActiveTab('overview')}
                                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'overview'
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                Overview
                            </button>
                            {/* <button
                                onClick={() => setActiveTab('deployments')}
                                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'deployments'
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                Deployements
                            </button>
                            <button
                                onClick={() => setActiveTab('env')}
                                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'env'
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                ENV
                            </button> */}
                            <button
                                onClick={() => setActiveTab('analytics')}
                                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'analytics'
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                Analytics
                            </button>
                            <button
                                onClick={() => setActiveTab('domain')}
                                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'domain'
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                Domain
                            </button>
                            <button
                                onClick={() => setActiveTab('seo')}
                                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'seo'
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                SEO
                            </button>
                            <button
                                onClick={() => setActiveTab('seo')}
                                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'seo'
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                Blog Posts
                            </button>
                            <button
                                onClick={() => setActiveTab('seo')}
                                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'seo'
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                A/B Testing
                            </button>
                            <button
                                onClick={() => setActiveTab('seo')}
                                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'seo'
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                Security
                            </button>
                        </div>
                    </div>

                    {/* Tab Content */}
                    <div className="py-6">
                        {activeTab === 'overview' && <OverviewTab websiteId={websiteId} />}
                        {activeTab === 'analytics' && <AnalyticsTab />}
                        {activeTab === 'domain' && <DomainTab />}
                        {activeTab === 'deployments' && <DeploymentsTab />}
                        {activeTab === 'seo' && <SEOTab />}
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
