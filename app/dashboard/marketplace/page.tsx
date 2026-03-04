"use client"
// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useRouter } from "next/navigation";
import useMarketplace from '@/shared/hooks/useMarketplace';
import MarketplaceSkeleton from '@/shared/components/skeletons/MarketplaceSkeleton';
import { useSubscription } from '@/shared/hooks/useSubscription';
import { useWorkspaces } from '@/shared/hooks/useWorkspaces';
import Cookies from 'js-cookie';
import { useState, useEffect } from 'react';

export default function Marketplace() {
    const router = useRouter();
    const { data, isLoading, isError, refetch } = useMarketplace();
    const [selectedWorkspace, setSelectedWorkspace] = useState<any>(null);

    const { data: workspacesData } = useWorkspaces();
    const { data: subscriptionData } = useSubscription(selectedWorkspace?.subscriptionId);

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

    // Get list of installed app IDs (only those with isActive: true)
    const installedAppIds = new Set(
        subscriptionData?.billing?.subscriptionPlans
            ?.filter((plan: any) => plan.isActive === true)
            ?.map((plan: any) => plan.appId) || []
    );

    return (
        <DashboardLayout className="max-[769px]:p-4 p-6 space-y-6">
            {/* Hero Search Section */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-gray-200 p-8">
                <div className="max-w-3xl mx-auto text-center space-y-4">
                    <div className="inline-flex items-center px-3 py-1 bg-white rounded-full border border-gray-200">
                        <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-2"></span>
                        <span className="text-xs font-medium text-gray-700">Finding apps</span>
                    </div>

                    <h2 className="text-3xl font-bold text-gray-900">
                        Create your business
                        <br />
                        <span className="text-blue-600">How they'll love.</span>
                    </h2>

                    <p className="text-sm text-gray-600">
                        Dropshipping, Print on demand (POD), Wholesale
                    </p>

                    <div className="relative max-w-2xl mx-auto">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>
                        <input
                            type="text"
                            placeholder="Search products, apps, and services..."
                            className="w-full pl-10 pr-24 py-2.5 text-sm text-gray-900 placeholder-gray-400 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <button className="absolute right-1.5 top-1/2 -translate-y-1/2 px-4 py-1.5 bg-blue-600 text-white text-sm font-medium rounded hover:bg-blue-700 transition-colors">
                            Search
                        </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2">
                        <span className="text-xs text-gray-500">Popular:</span>
                        <button className="text-xs text-blue-600 hover:text-blue-700 font-medium">E-Commerce</button>
                        <span className="text-gray-300">•</span>
                        <button className="text-xs text-blue-600 hover:text-blue-700 font-medium">Print on Demand</button>
                        <span className="text-gray-300">•</span>
                        <button className="text-xs text-blue-600 hover:text-blue-700 font-medium">Wholesale</button>
                    </div>
                </div>
            </div>

            {/* Apps Grid */}
            <div>
                {isLoading ? (
                    <MarketplaceSkeleton />
                ) : isError ? (
                    <div className="col-span-full text-center text-sm text-red-500 py-8">Failed to load apps.</div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {data?.apps?.filter(app => app.isLive === true)?.length ? (
                            data.apps.filter(app => app.isLive === true).map((app) => {
                                const img = app.appIcon?.s3Url || '/images/icons/default-app.png';
                                const price = typeof app.startingPrice === 'number' ? app.startingPrice : undefined;
                                const priceLabel = price === 0
                                    ? 'Free trial available'
                                    : (typeof price === 'number' && price > 0
                                        ? `Starting from $${price.toFixed(2)}`
                                        : 'Free trial available');

                                const isInstalled = installedAppIds.has(app.appId);

                                return (
                                    <div
                                        key={app.appId}
                                        onClick={() => router.push(`/dashboard/marketplace/${app.appId}`)}
                                        className="bg-white rounded-lg border border-gray-200 p-4 hover:border-gray-300 transition-colors cursor-pointer"
                                    >
                                        <div className="flex gap-3">
                                            <img className="w-12 h-12 rounded flex-shrink-0 object-cover" src={img} alt={app.appName} />
                                            <div className="flex-1 min-w-0">
                                                <p className="font-semibold text-sm text-gray-900 truncate">{app.appName}</p>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <p className="text-xs text-gray-500">{priceLabel}</p>
                                                    {isInstalled && (
                                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-green-50 text-green-700 text-xs font-medium rounded border border-green-200 flex-shrink-0">
                                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                            </svg>
                                                            Installed
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-gray-600 mt-2 line-clamp-2" dangerouslySetInnerHTML={{ __html: app.description || 'No description available' }}></p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="col-span-full text-center py-16 bg-white border border-gray-200 rounded-lg">
                                <h3 className="text-base font-semibold text-gray-900 mb-1">No Results Found</h3>
                                <p className="text-xs text-gray-500 mb-4">Your search did not return any results.</p>
                                <div className="flex items-center justify-center gap-2">
                                    <button
                                        onClick={() => refetch()}
                                        disabled={isLoading}
                                        className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                                    >
                                        {isLoading ? (
                                            <>
                                                <svg className="animate-spin h-3.5 w-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                Loading...
                                            </>
                                        ) : (
                                            'Refresh'
                                        )}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}