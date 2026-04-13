"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useState, useMemo } from "react";
import AnalyticsTab from "../components/AnalyticsTab";
import DeploymentsTab from "../components/DeploymentsTab";
import SEOTab from "../components/seo/SEOTab";
import DomainTab from "../components/domainTab";
import Link from "next/link";
import OverviewTab from "../components/overview";
import { useParams } from "next/navigation";
import { useSubscription } from "@/shared/hooks/useSubscription";
import Cookies from "js-cookie";
import { BILLING_IDS } from "@/shared/config/billing";
import PagesTab from "../components/pages";

export default function WebsiteDetailsPage() {
    const params = useParams();
    const websiteId = params?.id as string;
    const [activeTab, setActiveTab] = useState<'overview' | 'analytics' | 'deployments' | 'seo' | 'domain' | 'pages' | 'env' | 'env'>('overview');

    // Get current subscription ID from cookie
    const saved = Cookies.get('pepcut_selected_workspace');
    const currentSubscriptionId = useMemo(() => {
        if (saved) {
            try {
                const workspaceData = JSON.parse(saved);
                return workspaceData.subscriptionId || "";
            } catch (e) {
                return "";
            }
        }
        return "";
    }, []);

    const { data: subscriptionData } = useSubscription(currentSubscriptionId);

    // Check if user has access to specific features
    const hasAnalyticsBilling = useMemo(() => {
        return subscriptionData?.billing?.subscriptionPlans?.some((plan: any) =>
            plan.billingId === (BILLING_IDS as any)?.ANALYTICS?.billingId &&
            plan.isActive === true &&
            (!plan.projectId || plan.projectId === websiteId)
        ) || false;
    }, [subscriptionData, websiteId]);

    const hasMaintenanceBilling = useMemo(() => {
        return subscriptionData?.billing?.subscriptionPlans?.some((plan: any) =>
            plan.billingId === (BILLING_IDS as any)?.MAINTANANCE?.billingId &&
            plan.isActive === true &&
            (!plan.projectId || plan.projectId === websiteId)
        ) || false;
    }, [subscriptionData, websiteId]);

    // Helper function to generate tab button className
    const getTabButtonClass = (isDisabled: boolean, isActive: boolean) => {
        const baseClasses = 'px-4 py-3 text-sm font-medium border-b-2 transition-colors';

        if (isDisabled) {
            return `${baseClasses} border-transparent text-gray-400 cursor-not-allowed opacity-50`;
        }

        if (isActive) {
            return `${baseClasses} border-blue-600 text-blue-600`;
        }

        return `${baseClasses} border-transparent text-gray-600 hover:text-gray-900`;
    };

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
                                className={getTabButtonClass(false, activeTab === 'overview')}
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
                             onClick={() => setActiveTab('pages')}
                                className={activeTab === 'pages' ? 'px-4 py-3 text-sm font-medium border-b-2 text-blue-600 border-blue-600' : 'px-4 py-3 text-sm font-medium border-b-2 border-transparent text-gray-600 hover:text-gray-900'}
                            >
                                Pages
                            </button>
                            <button
                                onClick={() => setActiveTab('analytics')}
                                disabled={!(hasAnalyticsBilling || hasMaintenanceBilling)}
                                title={!(hasAnalyticsBilling || hasMaintenanceBilling) ? "Analytics requires Analytics or Maintenance billing" : ""}
                                className={getTabButtonClass(!(hasAnalyticsBilling || hasMaintenanceBilling), activeTab === 'analytics')}
                            >
                                Analytics
                            </button>
                            <button
                                onClick={() => setActiveTab('domain')}
                                disabled={!hasMaintenanceBilling}
                                title={!hasMaintenanceBilling ? "Domain requires Maintenance billing" : ""}
                                className={getTabButtonClass(!hasMaintenanceBilling, activeTab === 'domain')}
                            >
                                Domain
                            </button>
                            <button
                                onClick={() => setActiveTab('seo')}
                                disabled={!hasMaintenanceBilling}
                                title={!hasMaintenanceBilling ? "SEO requires Maintenance billing" : ""}
                                className={getTabButtonClass(!hasMaintenanceBilling, activeTab === 'seo')}
                            >
                                SEO
                            </button>
                            {/* <button
                                onClick={() => setActiveTab('seo')}
                                disabled={!hasMaintenanceBilling}
                                title={!hasMaintenanceBilling ? "Blog Posts requires Maintenance billing" : ""}
                                className={getTabButtonClass(!hasMaintenanceBilling, activeTab === 'seo')}
                            >
                                Blog Posts
                            </button>
                            <button
                                onClick={() => setActiveTab('seo')}
                                disabled={!hasMaintenanceBilling}
                                title={!hasMaintenanceBilling ? "A/B Testing requires Maintenance billing" : ""}
                                className={getTabButtonClass(!hasMaintenanceBilling, activeTab === 'seo')}
                            >
                                A/B Testing
                            </button>
                            <button
                                onClick={() => setActiveTab('seo')}
                                disabled={!hasMaintenanceBilling}
                                title={!hasMaintenanceBilling ? "Security requires Maintenance billing" : ""}
                                className={getTabButtonClass(!hasMaintenanceBilling, activeTab === 'seo')}
                            >
                                Security
                            </button> */}
                        </div>
                    </div>

                    {/* Tab Content */}
                    <div className="py-6 pb-0">
                        {activeTab === 'overview' && <OverviewTab websiteId={websiteId} />}
                        {activeTab === 'analytics' && <AnalyticsTab />}
                        {activeTab === 'domain' && <DomainTab />}
                        {activeTab === 'deployments' && <DeploymentsTab />}
                        {activeTab === 'seo' && <SEOTab />}
                        {activeTab === 'pages' && <PagesTab />}
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
