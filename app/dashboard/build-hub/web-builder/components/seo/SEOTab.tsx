"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import { apiClient, API_ENDPOINTS } from "@/shared/config/api";
import Cookies from "js-cookie";
import SEODetailView from "../seo/SEODetailView";

export default function SEOTab() {
    const params = useParams();
    const websiteId = params?.id as string;
    const { data: workspacesData, refetch: refetchWorkspaces } = useWorkspaces();
    const [selectedPage, setSelectedPage] = useState<any>(null);
    const [workspaceId, setWorkspaceId] = useState<string | null>(null);
    const [currentWebsite, setCurrentWebsite] = useState<any>(null);
    const [seoPages, setSeoPages] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [isScanning, setIsScanning] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [showAddSEOModal, setShowAddSEOModal] = useState(false);
    const [newSEOPath, setNewSEOPath] = useState('');
    const [deletingSEOPath, setDeletingSEOPath] = useState<string | null>(null);

    // Get selected workspace from cookies and sync with workspacesData changes
    useEffect(() => {
        const saved = Cookies.get('pepcut_selected_workspace');
        if (saved && workspacesData?.workspaces) {
            try {
                const workspaceData = JSON.parse(saved);
                const workspace = workspacesData.workspaces.find(w => w.workspaceId === workspaceData.workspaceId);
                if (workspace) {
                    // Update workspaceId if not set
                    if (!workspaceId) {
                        setWorkspaceId(workspace.workspaceId);
                    }
                    // Always update website with latest data from workspacesData
                    const website = workspace.websites?.find((w: any) => w.id === websiteId);
                    if (website) {
                        setCurrentWebsite(website);
                        console.log('Updated currentWebsite with fresh data:', website.seo);
                    }
                }
            } catch (e) {
                console.error('Failed to parse saved workspace:', e);
            }
        }
    }, [workspacesData, websiteId]);

    // Auto-scan SEO when component loads and website is available
    useEffect(() => {
        if (currentWebsite && seoPages.length === 0 && !isScanning) {
            handleScanSEO();
        }
    }, [currentWebsite]);

    // Get production domain URL from website
    const getProductionDomainUrls = () => {
        if (!currentWebsite?.domain) return [];

        const productionDomains = currentWebsite.domain.filter((d: any) => d.environment === 'production');

        // Get SEO paths from website if available - extract path property from each SEO object
        const seoPaths = currentWebsite.seo?.map((seoItem: any) => seoItem.path) || ['/'];

        const urls: string[] = [];
        productionDomains.forEach((domain: any) => {
            seoPaths.forEach((path: string) => {
                const url = `https://${domain.name}${path}`;
                urls.push(url);
            });
        });

        return urls;
    };

    const handleScanSEO = async () => {
        const urls = getProductionDomainUrls();

        if (urls.length === 0) {
            setToast({ message: 'No production domain found. Please add a domain first.', type: 'error' });
            setTimeout(() => setToast(null), 3000);
            return;
        }

        setIsScanning(true);
        try {
            const response = await apiClient.post(`${API_ENDPOINTS.SEO}/overall`, {
                urls: urls
            });

            if (response.data.success && response.data.results) {
                // Transform API response to match UI format
                const transformedResults = response.data.results.map((result: any) => ({
                    url: result.url,
                    path: new URL(result.url).pathname,
                    score: result.overallScore,
                    scannedAt: new Date(result.scannedAt),
                    issues: {
                        missingAlt: 0,
                        warnings: result.alertCount || 0
                    },
                    performance: {
                        performanceScore: result.overallScore,
                        seoScore: result.seoScore,
                        fcp: result.fcp,
                        speedIndex: result.speedIndex
                    },
                    basicInfo: {
                        title: result.seoTitle,
                        titleLength: result.seoTitle?.length || 0
                    }
                }));

                setSeoPages(transformedResults);
                setToast({ message: `Successfully scanned ${response.data.successful} pages`, type: 'success' });
            }
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || error.message || 'Failed to scan SEO';
            setToast({ message: errorMessage, type: 'error' });
        } finally {
            setIsScanning(false);
            setTimeout(() => setToast(null), 3000);
        }
    };

    const handleDeleteSEO = async (url: string) => {
        setDeletingId(url);
        try {
            setSeoPages(prev => prev.filter(page => page.url !== url));
            setToast({ message: 'SEO entry removed', type: 'success' });
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || error.message || 'Failed to delete SEO entry';
            setToast({ message: errorMessage, type: 'error' });
        } finally {
            setDeletingId(null);
            setTimeout(() => setToast(null), 3000);
        }
    };

    const handleAddSEOPath = async () => {
        if (!newSEOPath.trim()) {
            setToast({ message: 'Please enter a valid path', type: 'error' });
            setTimeout(() => setToast(null), 3000);
            return;
        }

        if (!workspaceId || !websiteId) {
            setToast({ message: 'Workspace or Website ID missing', type: 'error' });
            setTimeout(() => setToast(null), 3000);
            return;
        }

        // Ensure path starts with /
        const path = newSEOPath.startsWith('/') ? newSEOPath : `/${newSEOPath}`;

        // Check if path already exists
        if (currentWebsite?.seo?.some((seo: any) => seo.path === path)) {
            setToast({ message: 'Path already exists', type: 'error' });
            setTimeout(() => setToast(null), 3000);
            return;
        }

        try {
            const response = await apiClient.post(API_ENDPOINTS.ADD_SEO(websiteId, workspaceId), {
                path: [path]
            });

            // Refetch workspace data - useEffect will update currentWebsite automatically
            await refetchWorkspaces();
            console.log('Refetched workspace data after adding SEO path');

            setNewSEOPath('');
            setToast({ message: 'SEO path added successfully', type: 'success' });
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || error.message || 'Failed to add SEO path';
            setToast({ message: errorMessage, type: 'error' });
        } finally {
            setTimeout(() => setToast(null), 3000);
        }
    };

    const handleDeleteSEOPath = async (seoId: string, path: string) => {
        if (!workspaceId || !websiteId) {
            setToast({ message: 'Workspace or Website ID missing', type: 'error' });
            setTimeout(() => setToast(null), 3000);
            return;
        }

        setDeletingSEOPath(path);
        try {
            await apiClient.delete(API_ENDPOINTS.REMOVE_SEO(websiteId, workspaceId, seoId));

            // Refetch workspace data - useEffect will update currentWebsite automatically
            await refetchWorkspaces();
            console.log('Refetched workspace data after deleting SEO path');

            setToast({ message: 'SEO path removed successfully', type: 'success' });
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || error.message || 'Failed to remove SEO path';
            setToast({ message: errorMessage, type: 'error' });
        } finally {
            setDeletingSEOPath(null);
            setTimeout(() => setToast(null), 3000);
        }
    };

    const handleViewSEODetail = async (url: string) => {
        setLoadingDetail(true);
        try {
            const response = await apiClient.post(`${API_ENDPOINTS.SEO}/analyze`, {
                url: url
            });

            // Transform API response to match SEODetailView expected format
            const apiData = response.data;
            const transformedData = {
                url: apiData.url,
                path: new URL(apiData.url).pathname,
                score: apiData.overallScore,
                scannedAt: new Date(apiData.scannedAt),
                issues: {
                    missingAlt: apiData.imagesAnalysis?.missingAlt || 0,
                    warnings: 0
                },
                performance: {
                    performanceScore: apiData.performance?.score || 0,
                    seoScore: apiData.seoScore || 0,
                    fcp: apiData.performance?.fcp || 'N/A',
                    firstContentfulPaint: apiData.performance?.fcp || 'N/A',
                    speedIndex: apiData.performance?.speedIndex || 'N/A',
                    timeToInteractive: 'N/A',
                    totalBlockingTime: 'N/A'
                },
                basicInfo: {
                    title: apiData.basicInformation?.title || '',
                    titleLength: apiData.basicInformation?.titleLength || 0,
                    description: apiData.basicInformation?.description || '',
                    descriptionLength: apiData.basicInformation?.descriptionLength || 0,
                    charset: apiData.basicInformation?.charset || '',
                    viewport: apiData.technicalSEO?.viewport || '',
                    language: apiData.basicInformation?.language || ''
                },
                seo: {
                    h1Count: apiData.headingStructure?.h1Count || 0,
                    h1Text: apiData.headingStructure?.h1Text || [],
                    h2Count: apiData.headingStructure?.h2Count || 0,
                    h3Count: apiData.headingStructure?.h3Count || 0,
                    canonicalUrl: apiData.basicInformation?.canonical || '',
                    robots: apiData.basicInformation?.robots || ''
                },
                content: {
                    wordCount: apiData.contentStatistics?.wordCount || 0,
                    paragraphCount: apiData.contentStatistics?.paragraphs || 0,
                    readabilityScore: apiData.contentStatistics?.readabilityScore || 0,
                    hasH1: (apiData.headingStructure?.h1Count || 0) > 0,
                    h1MatchesTitle: apiData.headingStructure?.h1MatchesTitle || false,
                    contentLength: 0,
                    htmlSize: 0,
                    textToHtmlRatio: apiData.contentStatistics?.textHtmlRatio || '0%',
                    keywordDensity: apiData.topKeywords?.map((kw: any) => ({
                        keyword: kw.keyword,
                        count: kw.count,
                        density: kw.density
                    })) || []
                },
                links: {
                    totalLinks: apiData.linksAnalysis?.totalLinks || 0,
                    internalLinks: { count: apiData.linksAnalysis?.internalLinks || 0 },
                    externalLinks: { count: apiData.linksAnalysis?.externalLinks || 0 },
                    nofollowLinks: apiData.linksAnalysis?.nofollowLinks || 0
                },
                images: {
                    totalImages: apiData.imagesAnalysis?.totalImages || 0,
                    withAlt: apiData.imagesAnalysis?.withAlt || 0,
                    withoutAlt: apiData.imagesAnalysis?.missingAlt || 0,
                    withTitle: apiData.imagesAnalysis?.withTitle || 0,
                    missingAltPercentage: apiData.imagesAnalysis?.missingAltPercent || '0%',
                    images: apiData.imagesAnalysis?.missingAltImages?.map((src: string) => ({
                        src,
                        alt: 'Missing',
                        title: 'Missing',
                        hasAlt: false,
                        hasDimensions: false
                    })) || []
                },
                mobile: {
                    hasViewportTag: !!apiData.technicalSEO?.viewport,
                    isMobileFriendly: apiData.basicInformation?.mobileFriendly || false,
                    viewportContent: apiData.technicalSEO?.viewport || ''
                },
                social: {
                    openGraph: {
                        title: apiData.openGraphTags?.ogTitle || '',
                        description: apiData.openGraphTags?.ogDescription || '',
                        image: apiData.openGraphTags?.ogImage || '',
                        url: apiData.openGraphTags?.ogUrl || '',
                        type: apiData.openGraphTags?.ogType || '',
                        siteName: apiData.openGraphTags?.ogSite || ''
                    },
                    twitter: {
                        card: apiData.twitterCard?.cardType || '',
                        site: apiData.twitterCard?.site || '',
                        title: apiData.twitterCard?.title || '',
                        description: apiData.twitterCard?.description || '',
                        image: apiData.twitterCard?.image || ''
                    }
                },
                security: {
                    isHTTPS: apiData.securityHeaders?.https || false,
                    hasHSTS: apiData.securityHeaders?.hsts || false,
                    hasXFrameOptions: apiData.securityHeaders?.xFrameOptions || false,
                    hasXContentTypeOptions: apiData.securityHeaders?.xContentTypeOptions || false,
                    hasCSP: apiData.securityHeaders?.csp || false
                },
                scoringBreakdown: apiData.scoringBreakdown || null
            };

            setSelectedPage(transformedData);
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || error.message || 'Failed to load SEO details';
            setToast({ message: errorMessage, type: 'error' });
            setTimeout(() => setToast(null), 3000);
        } finally {
            setLoadingDetail(false);
        }
    };

    const formatTime = (date: Date) => {
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);

        if (diffMins < 1) return 'just now';
        if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
        if (diffHours < 12) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;

        const month = date.toLocaleDateString('en-US', { month: 'short' });
        const day = date.getDate();
        const year = date.getFullYear();
        const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

        return `${month} ${day}, ${year} at ${time}`;
    };

    const getScoreColor = (score: number) => {
        if (score >= 90) return 'text-green-600';
        if (score >= 70) return 'text-yellow-600';
        return 'text-red-600';
    };

    const getScoreBgColor = (score: number) => {
        if (score >= 90) return 'bg-green-50 border-green-200';
        if (score >= 70) return 'bg-yellow-50 border-yellow-200';
        return 'bg-red-50 border-red-200';
    };

    // If a page is selected, show the detail view
    if (selectedPage) {
        return <SEODetailView data={selectedPage} onBack={() => setSelectedPage(null)} />;
    }

    // Loading overlay for detail fetch
    if (loadingDetail) {
        return (
            <div className="flex items-center justify-center py-16">
                <div className="text-center">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mb-3"></div>
                    <p className="text-sm text-gray-600">Loading SEO details...</p>
                </div>
            </div>
        );
    }

    // Check if there's no production domain
    const hasProductionDomain = currentWebsite?.domain?.some((d: any) => d.environment === 'production');

    // Show no production domain state
    if (!hasProductionDomain && currentWebsite) {
        return (
            <div className="flex items-center justify-center py-16 border border-gray-300 bg-white rounded max-w-4xl">
                <div className="text-center max-w-md">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-50 mb-4">
                        <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Website Domain not Production yet</h3>
                    <p className="text-sm text-gray-500">In order to see SEO analysis, website should have a production domain</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-3 max-w-4xl">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h2 className="text-sm font-semibold text-gray-900">SEO Analysis</h2>
                    <p className="text-xs text-gray-500 mt-0.5">Monitor SEO performance across all pages</p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setShowAddSEOModal(true)}
                        className="px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors flex items-center gap-2"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Add SEO
                    </button>
                    <button
                        onClick={handleScanSEO}
                        disabled={isScanning || !currentWebsite}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                        {isScanning && (
                            <div className="inline-block animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                        )}
                        {isScanning ? 'Scanning...' : 'Scan SEO'}
                    </button>
                </div>
            </div>

            {/* Pages List */}
            <div className="space-y-2">
                {seoPages.map((page, index) => (
                    <div
                        key={index}
                        onClick={() => handleViewSEODetail(page.url)}
                        className="bg-white border border-gray-200 rounded p-3 hover:border-gray-300 transition-colors cursor-pointer"
                    >
                        <div className="flex items-start justify-between gap-4">
                            {/* Left Section - URL and Title */}
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-xs font-medium text-gray-900 truncate">{page.path}</span>
                                    <span className={`flex-shrink-0 px-2 py-0.5 text-xs font-semibold rounded border ${getScoreBgColor(page.score)} ${getScoreColor(page.score)}`}>
                                        {page.score}
                                    </span>
                                </div>
                                <div className="flex items-center gap-3 text-xs text-gray-500">
                                    <span className="truncate">{page.basicInfo.title}</span>
                                    <span>•</span>
                                    <span>Scanned {formatTime(page.scannedAt)}</span>
                                </div>
                            </div>

                            {/* Right Section - Performance Metrics */}
                            <div className="flex items-center gap-4 text-xs">
                                {/* Performance Score */}
                                <div className="flex items-center gap-1.5">
                                    <span className="text-gray-600">{page.performance.performanceScore}</span>
                                </div>

                                {/* SEO Score */}
                                <div className="flex items-center gap-1.5">
                                    <span className="text-gray-600">{page.performance.seoScore}</span>
                                </div>

                                {/* FCP */}
                                <div className="flex items-center gap-1.5">
                                    <span className="text-gray-600">{page.performance.fcp}</span>
                                </div>

                                {/* Issues */}
                                {(page.issues.missingAlt > 0 || page.issues.warnings > 0) && (
                                    <div className="flex items-center gap-1.5 px-2 py-0.5 bg-amber-50 rounded">
                                        <span className="text-amber-700 font-medium">
                                            {page.issues.missingAlt + page.issues.warnings}
                                        </span>
                                    </div>
                                )}

                                {/* Delete Button */}
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteSEO(page.url);
                                    }}
                                    disabled={deletingId === page.url}
                                    className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                                    title="Delete SEO entry"
                                >
                                    {deletingId === page.url ? (
                                        <div className="inline-block animate-spin rounded-full h-3 w-3 border-b-2 border-red-600"></div>
                                    ) : (
                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Empty State - if needed */}
            {seoPages.length === 0 && !loading && (
                <div className="text-center py-16 bg-white border border-gray-200 rounded-lg">
                    <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <h3 className="text-base font-semibold text-gray-900 mb-1">No SEO Data</h3>
                    <p className="text-xs text-gray-500 mb-4">Run your first SEO scan to get started.</p>

                    <div className="w-full flex justify-center">
                        <button
                            onClick={() => setShowAddSEOModal(true)}
                            className="px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors flex items-center gap-2"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Add SEO
                        </button>
                    </div>
                </div>
            )}

            {/* Add SEO Modal */}
            {showAddSEOModal && (
                <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50" onClick={() => setShowAddSEOModal(false)}>
                    <div className="bg-white rounded-lg p-4 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-sm font-semibold text-gray-900">Manage SEO Paths</h3>
                            <button
                                onClick={() => setShowAddSEOModal(false)}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Add Path Input */}
                        <div className="mb-4">
                            <label className="text-xs text-gray-600 mb-1 block">Path</label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={newSEOPath}
                                    onChange={(e) => setNewSEOPath(e.target.value)}
                                    placeholder="/about"
                                    className="flex-1 text-black px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-900"
                                    onKeyPress={(e) => e.key === 'Enter' && handleAddSEOPath()}
                                />
                                <button
                                    onClick={handleAddSEOPath}
                                    className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors"
                                >
                                    Add
                                </button>
                            </div>
                        </div>

                        {/* SEO Paths List */}
                        <div className="border-t border-gray-200 pt-3">
                            <h4 className="text-xs font-semibold text-gray-700 mb-2">Current Paths</h4>
                            {currentWebsite?.seo && currentWebsite.seo.length > 0 ? (
                                <div className="space-y-2 max-h-64 overflow-y-auto">
                                    {currentWebsite.seo.map((seoItem: any, index: number) => (
                                        <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded hover:bg-gray-100 transition-colors">
                                            <span className="text-xs text-gray-900 font-mono">{seoItem.path}</span>
                                            <button
                                                onClick={() => handleDeleteSEOPath(seoItem.id, seoItem.path)}
                                                disabled={deletingSEOPath === seoItem.path}
                                                className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                                                title="Delete path"
                                            >
                                                {deletingSEOPath === seoItem.path ? (
                                                    <div className="inline-block animate-spin rounded-full h-3 w-3 border-b-2 border-red-600"></div>
                                                ) : (
                                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                )}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-xs text-gray-500 text-center py-4">No SEO paths added yet</p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Toast Notification */}
            {toast && (
                <div className={`fixed bottom-4 right-4 px-4 py-3 rounded-lg shadow-lg z-50 ${toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'
                    } text-white text-sm`}>
                    {toast.message}
                </div>
            )}
        </div>
    );
}
