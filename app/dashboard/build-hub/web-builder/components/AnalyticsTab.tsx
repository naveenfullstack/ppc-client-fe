"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAnalytics } from "@/shared/hooks/useAnalytics";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import Cookies from "js-cookie";
import demoAnalyticsData from "@/shared/json/demo-analytics.json";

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
        annual?: number[]; // Array of 12 months [Jan, Feb, ..., Dec]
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
    const [isPublished, setIsPublished] = useState<boolean>(true); // Forced true for demo
    const [chartView, setChartView] = useState<'daily' | 'monthly' | 'annual'>('daily');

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
                    // setIsPublished(hasProductionDomain); // Commented out to force true for demo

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
    const { refetch } = useAnalytics({
        workspaceId,
        projectId,
        isPublished // Pass actual published status from workspace data
    });

    // Use demo data to show millions of analytics
    const isLoading = false;
    const apiError: any = null;
    const analyticsData = demoAnalyticsData as unknown as AnalyticsData;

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
        "yesterday": analyticsData.visitorsOverTime.yesterday,
        "annual": analyticsData.visitorsOverTime.annual
    } : { today: [], yesterday: [], annual: [] };

    const maxVisitors = Math.max(1, ...visitorsData.today, ...visitorsData.yesterday);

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
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    {[1, 2, 3, 4].map((i) => (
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

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 auto-rows-min text-black">

                {/* This Month Visitors */}
                <div className="bg-white rounded p-3 border border-gray-200 h-fit">
                    <div className="text-xs text-gray-500 mb-1">This Month Visitors</div>
                    <div className="text-xl font-semibold text-gray-900">{analyticsData.totalWebsiteVisitors.toLocaleString()}</div>
                    {(() => {
                        const change = calculateChange(analyticsData.totalWebsiteVisitors, analyticsData.totalWebsiteVisitorsLastMonth);
                        const changeText = formatChange(change);
                        return changeText && (
                            <div className={`text-xs mt-0.5 ${change! >= 0 ? 'text-green-600' : 'text-red-600'}`}>{changeText} vs Last Month</div>
                        );
                    })()}
                </div>

                {/* Last Month Visitors */}
                <div className="bg-white rounded p-3 border border-gray-200 h-fit">
                    <div className="text-xs text-gray-500 mb-1">Last Month Visitors</div>
                    <div className="text-xl font-semibold text-gray-900">{(analyticsData.totalWebsiteVisitorsLastMonth || 0).toLocaleString()}</div>
                </div>

                {/* Today Visitors */}
                <div className="bg-white rounded p-3 border border-gray-200 h-fit flex flex-col justify-between">
                    <div>
                        <div className="text-xs text-gray-500 mb-1">Today Visitors</div>
                        <div className="flex items-center w-full justify-between">
                            <div className="text-xl font-semibold text-gray-900">{visitorsData.today.reduce((a, b) => a + b, 0).toLocaleString()}</div>
                            {(() => {
                                const change = calculateChange(visitorsData.today.reduce((a, b) => a + b, 0), visitorsData.yesterday.reduce((a, b) => a + b, 0));
                                const changeText = formatChange(change);
                                return changeText && (
                                    <div className={`text-xs mt-0.5 ${change! >= 0 ? 'text-green-600' : 'text-red-600'}`}>{changeText}</div>
                                );
                            })()}
                        </div>

                    </div>

                </div>

                {/* Yesterday Visitors */}
                <div className="bg-white rounded p-3 border border-gray-200 h-fit">
                    <div className="text-xs text-gray-500 mb-1">Yesterday Visitors</div>
                    <div className="text-xl font-semibold text-gray-900">{visitorsData.yesterday.reduce((a, b) => a + b, 0).toLocaleString()}</div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 auto-rows-min text-black">

                {/* Column 1 */}
                <div className="space-y-4">
                    {/* Visitors Over Time Chart */}
                    <div className="bg-white rounded p-3 border border-gray-200 h-fit">
                        <div className="flex items-center justify-between mb-2">
                            <div className="text-xs font-medium text-gray-900">VISITORS OVER TIME</div>
                            <div className="flex bg-gray-100 rounded p-0.5">
                                <button
                                    onClick={() => setChartView('daily')}
                                    className={`text-[10px] px-2 py-1 rounded transition-colors ${chartView === 'daily' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                                >
                                    Daily
                                </button>
                                <button
                                    onClick={() => setChartView('monthly')}
                                    className={`text-[10px] px-2 py-1 rounded transition-colors ${chartView === 'monthly' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                                >
                                    Monthly
                                </button>
                                <button
                                    onClick={() => setChartView('annual')}
                                    className={`text-[10px] px-2 py-1 rounded transition-colors ${chartView === 'annual' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                                >
                                    Annual
                                </button>
                            </div>
                        </div>
                        <div className="h-24 relative">
                            <svg className="w-full h-full" viewBox="0 0 600 80">
                                {/* Grid lines */}
                                <line x1="0" y1="80" x2="600" y2="80" stroke="#e5e7eb" strokeWidth="1" />
                                <line x1="0" y1="60" x2="600" y2="60" stroke="#e5e7eb" strokeWidth="1" />
                                <line x1="0" y1="40" x2="600" y2="40" stroke="#e5e7eb" strokeWidth="1" />
                                <line x1="0" y1="20" x2="600" y2="20" stroke="#e5e7eb" strokeWidth="1" />
                                <line x1="0" y1="0" x2="600" y2="0" stroke="#e5e7eb" strokeWidth="1" />

                                {chartView === 'daily' ? (
                                    <>
                                        {/* Yesterday line (gray) */}
                                        <polyline
                                            points={visitorsData.yesterday.map((val, i) => `${i * 25},${80 - (Math.max(0, val) / maxVisitors) * 75}`).join(' ')}
                                            fill="none"
                                            stroke="#9ca3af"
                                            strokeWidth="1.5"
                                        />
                                        {visitorsData.yesterday.map((val, i) => (
                                            <circle key={`y-${i}`} cx={i * 25} cy={80 - (Math.max(0, val) / maxVisitors) * 75} r="3" fill="transparent" className="hover:fill-[#9ca3af] transition-colors cursor-pointer">
                                                <title>Yesterday {i.toString().padStart(2, '0')}:00 - {val} visits</title>
                                            </circle>
                                        ))}

                                        {/* Today line (purple) */}
                                        <polyline
                                            points={visitorsData.today.map((val, i) => `${i * 25},${80 - (Math.max(0, val) / maxVisitors) * 75}`).join(' ')}
                                            fill="none"
                                            stroke="#8b5cf6"
                                            strokeWidth="1.5"
                                        />
                                        {visitorsData.today.map((val, i) => (
                                            <circle key={`t-${i}`} cx={i * 25} cy={80 - (Math.max(0, val) / maxVisitors) * 75} r="3" fill="transparent" className="hover:fill-[#8b5cf6] transition-colors cursor-pointer">
                                                <title>Today {i.toString().padStart(2, '0')}:00 - {val} visits</title>
                                            </circle>
                                        ))}

                                        {/* Today area fill */}
                                        <polyline
                                            points={`0,80 ${visitorsData.today.map((val, i) => `${i * 25},${80 - (Math.max(0, val) / maxVisitors) * 75}`).join(' ')} 575,80`}
                                            fill="url(#gradient)"
                                            opacity="0.15"
                                        />
                                    </>
                                ) : chartView === 'monthly' ? (
                                    (() => {
                                        // Generate daily array for the current month up to today
                                        const today = new Date();
                                        const daysInMonth = today.getDate(); // Number of days up to today

                                        // Mock data for the current month if not provided by API
                                        // Fallback generates a random-looking curve based on the total for demonstration
                                        const monthlyData = Array.from({ length: daysInMonth }, (_, i) => {
                                            // Ideally this would come from analyticsData.visitorsOverTime.thisMonth
                                            // For now we simulate data that sums up to this month's total
                                            const base = analyticsData.totalWebsiteVisitors / daysInMonth;
                                            return Math.max(0, Math.floor(base + Math.sin(i) * (base * 0.5)));
                                        });

                                        // Ensure the array matches the total exactly for demo accuracy
                                        const currentSum = monthlyData.reduce((a, b) => a + b, 0);
                                        if (currentSum > 0 && analyticsData.totalWebsiteVisitors > 0) {
                                            const factor = analyticsData.totalWebsiteVisitors / currentSum;
                                            for (let i = 0; i < monthlyData.length; i++) {
                                                monthlyData[i] = Math.floor(monthlyData[i] * factor);
                                            }
                                        }

                                        // Ensure we have at least 2 points to draw a line
                                        if (monthlyData.length < 2) monthlyData.push(0);

                                        const maxVal = Math.max(1, ...monthlyData);
                                        const xStep = 600 / Math.max(1, monthlyData.length - 1);

                                        return (
                                            <>
                                                <polyline
                                                    points={monthlyData.map((val, i) => `${i * xStep},${80 - (val / maxVal) * 75}`).join(' ')}
                                                    fill="none"
                                                    stroke="#8b5cf6"
                                                    strokeWidth="1.5"
                                                />
                                                <polyline
                                                    points={`0,80 ${monthlyData.map((val, i) => `${i * xStep},${80 - (val / maxVal) * 75}`).join(' ')} 600,80`}
                                                    fill="url(#gradient)"
                                                    opacity="0.15"
                                                />
                                                {/* Circles with hover titles for data points */}
                                                {monthlyData.map((val, i) => (
                                                    <circle key={i} cx={i * xStep} cy={80 - (val / maxVal) * 75} r={monthlyData.length <= 31 ? "3" : "2"} fill="transparent" className="hover:fill-[#8b5cf6] transition-colors cursor-pointer">
                                                        <title>{new Date(today.getFullYear(), today.getMonth(), i + 1).toLocaleDateString('default', { month: 'short', day: 'numeric' })} - {val} visits</title>
                                                    </circle>
                                                ))}
                                            </>
                                        );
                                    })()
                                ) : (
                                    (() => {
                                        // Generate last 12 months array ending with 1 month AFTER current month
                                        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                                        const endMonth = (new Date().getMonth() + 1) % 12; // 1 month after current month
                                        const last12Months = Array.from({ length: 12 }, (_, i) => {
                                            const m = (endMonth - 11 + i + 12) % 12;
                                            return monthNames[m];
                                        });

                                        // Fallback to array of zeros if annual data is missing from API
                                        // In real scenario, the API should return data ordered matching these rolling 12 months
                                        const annualData: number[] = analyticsData.visitorsOverTime.annual || Array(12).fill(0);

                                        // Auto-populate the current month and last month for demo purposes if it's empty
                                        if (!analyticsData.visitorsOverTime.annual) {
                                            annualData[10] = analyticsData.totalWebsiteVisitors; // Current month is at index 10 (1 month before end)
                                            annualData[9] = analyticsData.totalWebsiteVisitorsLastMonth || 0; // Last month is at index 9
                                            // Index 11 is next month, which will be 0
                                        }

                                        const maxVal = Math.max(1, ...annualData);
                                        const xStep = 600 / 11; // 12 points = 11 segments

                                        return (
                                            <>
                                                <polyline
                                                    points={annualData.map((val: number, i: number) => `${i * xStep},${80 - (val / maxVal) * 75}`).join(' ')}
                                                    fill="none"
                                                    stroke="#8b5cf6"
                                                    strokeWidth="1.5"
                                                />
                                                <polyline
                                                    points={`0,80 ${annualData.map((val: number, i: number) => `${i * xStep},${80 - (val / maxVal) * 75}`).join(' ')} 600,80`}
                                                    fill="url(#gradient)"
                                                    opacity="0.15"
                                                />
                                                {annualData.map((val: number, i: number) => (
                                                    <circle key={i} cx={i * xStep} cy={80 - (val / maxVal) * 75} r="4" fill="transparent" className="hover:fill-[#8b5cf6] transition-colors cursor-pointer">
                                                        <title>{monthNames[(endMonth - 11 + i + 12) % 12]} - {val} visits</title>
                                                    </circle>
                                                ))}
                                            </>
                                        );
                                    })()
                                )}

                                <defs>
                                    <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                        <stop offset="0%" stopColor="#8b5cf6" />
                                        <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                                    </linearGradient>
                                </defs>
                            </svg>
                        </div>
                        {chartView === 'daily' ? (
                            <div className="flex flex-col mt-2 gap-1">
                                <div className="flex items-center justify-between px-1 text-[10px] text-gray-500">
                                    {/* 24 hour labels, showing every 3 hours for cleaner look */}
                                    {[0, 3, 6, 9, 12, 15, 18, 21, 23].map(h => (
                                        <span key={h}>{h.toString().padStart(2, '0')}:00</span>
                                    ))}
                                </div>
                                <div className="flex items-center justify-center gap-3">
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
                        ) : chartView === 'monthly' ? (
                            <div className="flex items-center justify-between mt-2 px-1 text-[10px] text-gray-500">
                                {(() => {
                                    const today = new Date();
                                    const daysInMonth = today.getDate();
                                    // Show roughly 5-6 date labels depending on how many days have passed
                                    const step = Math.max(1, Math.floor(daysInMonth / 5));
                                    const labels = [];
                                    for (let i = 1; i <= daysInMonth; i += step) {
                                        labels.push(i);
                                    }
                                    if (labels[labels.length - 1] !== daysInMonth) {
                                        labels.push(daysInMonth); // Always show current day
                                    }

                                    // Distribute them evenly
                                    return labels.map(day => (
                                        <span key={day}>{today.toLocaleString('default', { month: 'short' })} {day}</span>
                                    ));
                                })()}
                            </div>
                        ) : (
                            <div className="flex items-center justify-between mt-2 px-1 text-[10px] text-gray-600">
                                {(() => {
                                    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                                    const endMonth = (new Date().getMonth() + 1) % 12; // 1 month after current month
                                    const last12Months = Array.from({ length: 12 }, (_, i) => {
                                        const m = (endMonth - 11 + i + 12) % 12;
                                        return monthNames[m];
                                    });
                                    return last12Months.map((m, i) => (
                                        <span key={`${m}-${i}`}>{m}</span>
                                    ));
                                })()}
                            </div>
                        )}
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
