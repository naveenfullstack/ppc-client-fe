"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAnalytics } from "@/shared/hooks/useAnalytics";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import Cookies from "js-cookie";

interface AnalyticsData {
    totalWebsiteVisitors: number;
    totalWebsiteVisitorsLastMonth: number | null;
    paidWebsiteVisitors: number;
    paidWebsiteVisitorsLastMonth: number | null;
    repeatVisitorRate: number;
    repeatVisitorRateLastMonth: number | null;
    visitorsOverTime: {
        today: number[];
        yesterday: number[];
    };
    trafficSource: Array<{
        source: string;
        yesterdayVisitors: number;
        todayVisitors: number;
    }>;
    browserType: Array<{
        browser: string;
        yesterdayVisitors: number;
        todayVisitors: number;
    }>;
    operatingSystem: Array<{
        os: string;
        yesterdayVisitors: number;
        todayVisitors: number;
    }>;
    social: Array<{
        platform: string;
        yesterdayVisitors: number;
        todayVisitors: number;
    }>;
    byPage: Array<{
        page: string;
        yesterdayVisitors: number;
        todayVisitors: number;
    }>;
    byCountry: Array<{
        country: string;
        yesterdayVisitors: number;
        todayVisitors: number;
    }>;
    byMetrix: {
        uniqueVisitors: number;
        requests: number;
    };
    byCampaign: Array<{
        campaign: string;
        yesterdayVisitors: number;
        todayVisitors: number;
    }>;
}

export default function AnalyticsTab() {
    const params = useParams();
    const { data: workspacesData } = useWorkspaces();
    const [workspaceId, setWorkspaceId] = useState<string>("");
    const [projectId, setProjectId] = useState<string>("");
    const [isPublished, setIsPublished] = useState<boolean>(false);

    // Get workspace and project info from live data and cookies
    useEffect(() => {
        const selectedWorkspaceData = Cookies.get('pepcut_selected_workspace');

        if (selectedWorkspaceData && workspacesData?.workspaces) {
            try {
                const savedWorkspace = JSON.parse(selectedWorkspaceData);
                const wsId = savedWorkspace?.workspaceId;
                const prjId = params?.id as string;

                if (wsId && prjId) {
                    setWorkspaceId(wsId);
                    setProjectId(prjId);

                    // Get fresh workspace data from the hook
                    const workspace = workspacesData.workspaces.find(w => w.workspaceId === wsId);

                    // Check if website has production domain from fresh data
                    const websiteData = workspace?.websites?.find((site: any) => site.id === prjId);
                    const hasProductionDomain = Array.isArray(websiteData?.domain)
                        ? websiteData.domain.some((d: any) => d.environment === 'production')
                        : false;
                    setIsPublished(hasProductionDomain);

                    console.log('Analytics Tab - Fresh Website Data:', {
                        projectId: prjId,
                        websiteData,
                        domains: websiteData?.domain,
                        hasProductionDomain,
                        domainCheck: websiteData?.domain?.map((d: any) => ({ name: d.name, env: d.environment }))
                    });
                }
            } catch (err) {
                console.error("Error parsing workspace data:", err);
            }
        }
    }, [params?.id, workspacesData]);

    // Use the analytics hook - only enabled when published
    const { data: analyticsData, isLoading, error: apiError, refetch } = useAnalytics({
        workspaceId,
        projectId,
        isPublished // Pass actual published status from workspace data
    });

    // Helper function to calculate percentage change
    const calculateChange = (today: number, yesterday: number | null) => {
        if (!yesterday || yesterday === 0) return null;
        const change = ((today - yesterday) / yesterday) * 100;
        return change;
    };

    // Helper function to format change display
    const formatChange = (change: number | null) => {
        if (change === null) return null;
        const sign = change >= 0 ? '↑' : '↓';
        return `${sign} ${Math.abs(change).toFixed(1)}%`;
    };

    const visitorsData = analyticsData ? {
        "today": analyticsData.visitorsOverTime.today,
        "yesterday": analyticsData.visitorsOverTime.yesterday
    } : { today: [], yesterday: [] };

    // Show unpublished message
    if (!isPublished) {
        return (
            <div className="flex items-center justify-center h-96 bg-white rounded border border-gray-200">
                <div className="text-center max-w-md mx-auto">
                    {/* Info Icon */}
                    <div className="mb-4 flex justify-center">
                        <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center">
                            <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                    </div>

                    {/* Message */}
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Website Domain not Production yet</h3>
                    <p className="text-sm text-gray-600">In order to see analytics, website should be published</p>
                </div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="space-y-4">
                {/* Top Cards Skeleton */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="bg-white rounded p-3 border border-gray-200 animate-pulse">
                            <div className="h-3 bg-gray-200 rounded w-32 mb-2"></div>
                            <div className="h-6 bg-gray-200 rounded w-20 mb-1"></div>
                            <div className="h-3 bg-gray-200 rounded w-16"></div>
                        </div>
                    ))}
                </div>

                {/* Bottom Grid Skeleton */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {[1, 2, 3].map((col) => (
                        <div key={col} className="space-y-4">
                            {[1, 2, 3].map((card) => (
                                <div key={card} className="bg-white rounded p-3 border border-gray-200 animate-pulse">
                                    <div className="h-3 bg-gray-200 rounded w-40 mb-3"></div>
                                    <div className="space-y-2">
                                        {[1, 2, 3].map((item) => (
                                            <div key={item} className="flex justify-between">
                                                <div className="h-3 bg-gray-200 rounded w-24"></div>
                                                <div className="h-3 bg-gray-200 rounded w-16"></div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (apiError || !analyticsData) {
        return (
            <div className="flex items-center justify-center h-96 bg-white rounded border border-gray-200">
                <div className="text-center max-w-md mx-auto">
                    {/* Error Icon */}
                    <div className="mb-4 flex justify-center">
                        <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center">
                            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                    </div>

                    {/* Message */}
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Unable to Load Analytics</h3>
                    <p className="text-sm text-gray-600 mb-6">{apiError instanceof Error ? apiError.message : "Failed to load analytics data"}</p>

                    {/* Retry Button */}
                    <button
                        onClick={() => refetch()}
                        className="px-6 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 duration-300 active:scale-95 transition-all duration-200 shadow-sm hover:shadow-md"
                    >
                        <span className="flex items-center gap-2">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            Try Again
                        </span>
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 auto-rows-min text-black">

                {/* Total Visitors */}
                <div className="bg-white rounded p-3 border border-gray-200 h-fit">
                    <div className="text-xs text-gray-500 mb-1">Total Website visitors</div>
                    <div className="text-xl font-semibold text-gray-900">{analyticsData.totalWebsiteVisitors.toLocaleString()}</div>
                    {(() => {
                        const change = calculateChange(analyticsData.totalWebsiteVisitors, analyticsData.totalWebsiteVisitorsLastMonth);
                        const changeText = formatChange(change);
                        return changeText && (
                            <div className={`text-xs mt-0.5 ${change! >= 0 ? 'text-green-600' : 'text-red-600'}`}>{changeText}</div>
                        );
                    })()}
                </div>

                {/* Total Paid Visitors */}
                <div className="bg-white rounded p-3 border border-gray-200 h-fit">
                    <div className="text-xs text-gray-500 mb-1">Paid Website Visitors</div>
                    <div className="text-xl font-semibold text-gray-900">{analyticsData.paidWebsiteVisitors.toLocaleString()}</div>
                    {(() => {
                        const change = calculateChange(analyticsData.paidWebsiteVisitors, analyticsData.paidWebsiteVisitorsLastMonth);
                        const changeText = formatChange(change);
                        return changeText && (
                            <div className={`text-xs mt-0.5 ${change! >= 0 ? 'text-green-600' : 'text-red-600'}`}>{changeText}</div>
                        );
                    })()}
                </div>

                {/* Repeat User Rate */}
                <div className="bg-white rounded p-3 border border-gray-200 h-fit">
                    <div className="text-xs text-gray-500 mb-1">Repeat User rate</div>
                    <div className="text-xl font-semibold text-gray-900">{analyticsData.repeatVisitorRate.toFixed(2)}%</div>
                    {(() => {
                        const change = calculateChange(analyticsData.repeatVisitorRate, analyticsData.repeatVisitorRateLastMonth);
                        const changeText = formatChange(change);
                        return changeText && (
                            <div className={`text-xs mt-0.5 ${change! >= 0 ? 'text-green-600' : 'text-red-600'}`}>{changeText}</div>
                        );
                    })()}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 auto-rows-min text-black">

                {/* Column 1 */}
                <div className="space-y-4">
                    {/* Visitors Over Time Chart */}
                    <div className="bg-white rounded p-3 border border-gray-200 h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">VISITORS OVER TIME</div>
                        <div className="h-24 relative">
                            <svg className="w-full h-full" viewBox="0 0 600 80">
                                {/* Grid lines */}
                                <line x1="0" y1="80" x2="600" y2="80" stroke="#e5e7eb" strokeWidth="1" />
                                <line x1="0" y1="60" x2="600" y2="60" stroke="#e5e7eb" strokeWidth="1" />
                                <line x1="0" y1="40" x2="600" y2="40" stroke="#e5e7eb" strokeWidth="1" />
                                <line x1="0" y1="20" x2="600" y2="20" stroke="#e5e7eb" strokeWidth="1" />
                                <line x1="0" y1="0" x2="600" y2="0" stroke="#e5e7eb" strokeWidth="1" />

                                {/* Yesterday line (gray) */}
                                <polyline
                                    points={visitorsData.yesterday.map((val, i) => `${i * 25},${80 - (Math.max(0, val) / 400) * 75}`).join(' ')}
                                    fill="none"
                                    stroke="#9ca3af"
                                    strokeWidth="1.5"
                                />

                                {/* Today line (purple) */}
                                <polyline
                                    points={visitorsData.today.map((val, i) => `${i * 25},${80 - (Math.max(0, val) / 400) * 75}`).join(' ')}
                                    fill="none"
                                    stroke="#8b5cf6"
                                    strokeWidth="1.5"
                                />

                                {/* Today area fill */}
                                <polyline
                                    points={`0,80 ${visitorsData.today.map((val, i) => `${i * 25},${80 - (Math.max(0, val) / 400) * 75}`).join(' ')} 575,80`}
                                    fill="url(#gradient)"
                                    opacity="0.15"
                                />

                                <defs>
                                    <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                        <stop offset="0%" stopColor="#8b5cf6" />
                                        <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                                    </linearGradient>
                                </defs>
                            </svg>
                        </div>
                        <div className="flex items-center justify-center gap-3 mt-2">
                            <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 bg-gray-400 rounded-sm"></div>
                                <span className="text-xs text-gray-600">Yesterday</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 bg-purple-600 rounded-sm"></div>
                                <span className="text-xs text-gray-600">Today</span>
                            </div>
                        </div>
                    </div>

                    {/* Online Store Visits by Traffic Source */}
                    <div className="bg-white rounded p-3 border border-gray-200 flex flex-col h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">WEBSITE VISITS BY TRAFFIC SOURCE</div>
                        <div className="space-y-1.5">
                            {analyticsData.trafficSource.length > 0 ? (
                                analyticsData.trafficSource.map((item, i) => {
                                    const change = calculateChange(item.todayVisitors, item.yesterdayVisitors);
                                    const changeText = formatChange(change);
                                    return (
                                        <div key={i} className="flex items-center justify-between py-1.5 text-xs">
                                            <span className="text-gray-900">{item.source}</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-gray-600">{item.todayVisitors.toLocaleString()}</span>
                                                {changeText && (
                                                    <span className={`${change! >= 0 ? 'text-green-600' : 'text-red-600'}`}>{changeText}</span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="text-xs text-gray-400 py-2">No data available</div>
                            )}
                        </div>
                    </div>

                    {/* Visits by Browser Type */}
                    <div className="bg-white rounded p-3 border border-gray-200 flex flex-col h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">WEBSITE VISITS BY BROWSER TYPE</div>
                        <div className="space-y-1.5">
                            {analyticsData.browserType.length > 0 ? (
                                analyticsData.browserType.map((item, i) => {
                                    const change = calculateChange(item.todayVisitors, item.yesterdayVisitors);
                                    const changeText = formatChange(change);
                                    return (
                                        <div key={i} className="flex items-center justify-between py-1.5 text-xs">
                                            <span className="text-gray-900">{item.browser}</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-gray-600">{item.todayVisitors.toLocaleString()}</span>
                                                {changeText && (
                                                    <span className={`${change! >= 0 ? 'text-green-600' : 'text-red-600'}`}>{changeText}</span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="text-xs text-gray-400 py-2">No data available</div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Column 2 */}
                <div className="space-y-4">
                    {/* Operating System */}
                    <div className="bg-white rounded p-3 border border-gray-200 flex flex-col h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">VISITORS BY OPERATING SYSTEM</div>
                        <div className="space-y-1.5">
                            {analyticsData.operatingSystem.length > 0 ? (
                                analyticsData.operatingSystem.map((item, i) => {
                                    const change = calculateChange(item.todayVisitors, item.yesterdayVisitors);
                                    const changeText = formatChange(change);
                                    return (
                                        <div key={i} className="flex items-center justify-between py-1.5 text-xs">
                                            <span className="text-gray-900">{item.os}</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-gray-600">{item.todayVisitors.toLocaleString()}</span>
                                                {changeText && (
                                                    <span className={`${change! >= 0 ? 'text-green-600' : 'text-red-600'}`}>{changeText}</span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="text-xs text-gray-400 py-2">No data available</div>
                            )}
                        </div>
                    </div>

                    {/* Website traffic by metrix */}
                    <div className="bg-white rounded p-3 border border-gray-200 flex flex-col h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">TRAFFIC BY METRICS</div>
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between py-1.5 text-xs">
                                <span className="text-gray-900">Unique Visitors</span>
                                <div className="flex items-center gap-2">
                                    <span className="text-gray-600">{analyticsData.byMetrix.uniqueVisitors.toLocaleString()}</span>
                                </div>
                            </div>
                            <div className="flex items-center justify-between py-1.5 text-xs">
                                <span className="text-gray-900">Requests</span>
                                <div className="flex items-center gap-2">
                                    <span className="text-gray-600">{analyticsData.byMetrix.requests.toLocaleString()}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Traffic By Social */}
                    <div className="bg-white rounded p-3 border border-gray-200 flex flex-col h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">TRAFFIC BY SOCIAL</div>
                        <div className="space-y-1.5">
                            {analyticsData.social.length > 0 ? (
                                analyticsData.social.map((item, i) => {
                                    const change = calculateChange(item.todayVisitors, item.yesterdayVisitors);
                                    const changeText = formatChange(change);
                                    return (
                                        <div key={i} className="flex items-center justify-between py-1.5 text-xs">
                                            <span className="text-gray-900">{item.platform}</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-gray-600">{item.todayVisitors.toLocaleString()}</span>
                                                {changeText && (
                                                    <span className={`${change! >= 0 ? 'text-green-600' : 'text-red-600'}`}>{changeText}</span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="text-xs text-gray-400 py-2">No data available</div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Column 3 */}
                <div className="space-y-4">
                    {/* Top Landing Pages */}
                    <div className="bg-white rounded p-3 border border-gray-200 flex flex-col h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">TOP LANDING PAGES BY VISITS</div>
                        <div className="space-y-1.5">
                            {analyticsData.byPage.length > 0 ? (
                                analyticsData.byPage.map((item, i) => {
                                    const change = calculateChange(item.todayVisitors, item.yesterdayVisitors);
                                    const changeText = formatChange(change);
                                    return (
                                        <div key={i} className="flex items-center justify-between py-1.5 text-xs">
                                            <span className="text-gray-900 truncate max-w-[180px]">{item.page}</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-gray-600">{item.todayVisitors.toLocaleString()}</span>
                                                {changeText && (
                                                    <span className={`${change! >= 0 ? 'text-green-600' : 'text-red-600'}`}>{changeText}</span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="text-xs text-gray-400 py-2">No data available</div>
                            )}
                        </div>
                    </div>

                    {/* Visits by Location */}
                    <div className="bg-white rounded p-3 border border-gray-200 flex flex-col h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">WEBSITE VISITS BY LOCATION</div>
                        <div className="space-y-1.5">
                            {analyticsData.byCountry.length > 0 ? (
                                analyticsData.byCountry.map((item, i) => {
                                    const change = calculateChange(item.todayVisitors, item.yesterdayVisitors);
                                    const changeText = formatChange(change);
                                    return (
                                        <div key={i} className="flex items-center justify-between py-1.5 text-xs">
                                            <span className="text-gray-900">{item.country}</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-gray-600">{item.todayVisitors.toLocaleString()}</span>
                                                {changeText && (
                                                    <span className={`${change! >= 0 ? 'text-green-600' : 'text-red-600'}`}>{changeText}</span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="text-xs text-gray-400 py-2">No data available</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
