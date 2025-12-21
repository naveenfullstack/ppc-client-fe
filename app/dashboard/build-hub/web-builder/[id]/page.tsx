"use client";

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useRouter, useParams } from "next/navigation";
import { useState } from "react";
import AnalyticsTab from "../components/AnalyticsTab";
import DeploymentsTab from "../components/DeploymentsTab";
import SEOTab from "../components/SEOTab";
import DomainTab from "../components/domainTab";

export default function WebsiteDetailsPage() {
    const router = useRouter();
    const params = useParams();
    const [activeTab, setActiveTab] = useState<'analytics' | 'deployments' | 'seo' | 'domain'>('analytics');

    // Mock data - replace with actual data fetch based on params.id
    const website = {
        id: params.id,
        name: "My Portfolio",
        domain: "naveend.com",
        status: "published" as const,
        thumbnail: `https://image.thum.io/get/width/400/crop/600/https://naveend.com`,
        visits: 12543,
        lastModified: "2 hours ago",
        createdAt: "Jan 15, 2024",
    };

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
            <div className="p-6 space-y-4">
                {/* Back Button */}
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to Websites
                </button>

                {/* Tabs Navigation */}
                <div className="bg-white rounded-lg">
                    <div className="border-b border-gray-200">
                        <div className="flex items-center gap-2">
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
                                onClick={() => setActiveTab('deployments')}
                                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'deployments'
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                Deployments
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
                                ENV
                            </button>
                        </div>
                    </div>

                    {/* Tab Content */}
                    <div className="py-6">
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
