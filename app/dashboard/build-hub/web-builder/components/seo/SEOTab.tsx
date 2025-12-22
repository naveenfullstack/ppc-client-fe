"use client";

import { useState } from "react";
import SEODetailView from "../seo/SEODetailView";

export default function SEOTab() {
    const [selectedPage, setSelectedPage] = useState<any>(null);
    const seoPages = [
        {
            url: "https://example.com",
            path: "/",
            score: 92,
            scannedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
            issues: {
                missingAlt: 2,
                warnings: 1
            },
            performance: {
                performanceScore: 87,
                seoScore: 92,
                fcp: "1.2s",
                firstContentfulPaint: "1.2 s",
                speedIndex: "2.1 s",
                timeToInteractive: "3.4 s",
                totalBlockingTime: "150 ms"
            },
            basicInfo: {
                title: "Example Domain - Your Website Title Here",
                titleLength: 42,
                description: "This domain is for use in illustrative examples in documents.",
                descriptionLength: 156,
                charset: "UTF-8",
                viewport: "width=device-width, initial-scale=1.0",
                language: "en"
            },
            seo: {
                h1Count: 1,
                h1Text: ["Example Domain"],
                h2Count: 3,
                h3Count: 5,
                canonicalUrl: "https://example.com",
                robots: "index, follow"
            },
            content: {
                wordCount: 1247,
                paragraphCount: 8,
                readabilityScore: "72",
                hasH1: true,
                h1MatchesTitle: true,
                contentLength: 8456,
                htmlSize: 45678,
                textToHtmlRatio: "18.51%",
                keywordDensity: [
                    { keyword: "example", count: 45, density: "3.61%" },
                    { keyword: "domain", count: 32, density: "2.57%" },
                    { keyword: "website", count: 28, density: "2.25%" },
                    { keyword: "content", count: 23, density: "1.84%" },
                    { keyword: "information", count: 19, density: "1.52%" }
                ]
            },
            links: {
                totalLinks: 47,
                internalLinks: { count: 32 },
                externalLinks: { count: 15 },
                nofollowLinks: 3
            },
            images: {
                totalImages: 12,
                withAlt: 10,
                withoutAlt: 2,
                withTitle: 5,
                missingAltPercentage: "16.67%",
                images: [
                    { src: "https://example.com/images/testimonial-1.jpg", alt: "Missing", title: "Missing", hasAlt: false, hasDimensions: false },
                    { src: "https://example.com/images/icon-check.svg", alt: "Missing", title: "Missing", hasAlt: false, hasDimensions: false }
                ]
            },
            mobile: {
                hasViewportTag: true,
                isMobileFriendly: true,
                viewportContent: "width=device-width, initial-scale=1.0"
            },
            social: {
                openGraph: {
                    title: "Example Domain - Your Website Title",
                    description: "This domain is for use in illustrative examples in documents.",
                    image: "https://example.com/images/og-image.jpg",
                    url: "https://example.com",
                    type: "website",
                    siteName: "Example Domain"
                },
                twitter: {
                    card: "summary_large_image",
                    site: "@example",
                    title: "Example Domain - Your Website Title",
                    description: "This domain is for use in illustrative examples in documents.",
                    image: "https://example.com/images/twitter-card.jpg"
                }
            },
            security: {
                isHTTPS: true,
                hasHSTS: true,
                hasXFrameOptions: true,
                hasXContentTypeOptions: true,
                hasCSP: false
            }
        },
        {
            url: "https://example.com/about",
            path: "/about",
            score: 85,
            scannedAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
            issues: {
                missingAlt: 0,
                warnings: 2
            },
            performance: {
                performanceScore: 82,
                seoScore: 88,
                fcp: "1.5s"
            },
            basicInfo: {
                title: "About Us - Example Domain",
                titleLength: 25,
                description: "Learn more about our company and mission.",
                descriptionLength: 42
            }
        },
        {
            url: "https://example.com/services",
            path: "/services",
            score: 78,
            scannedAt: new Date(Date.now() - 14 * 60 * 60 * 1000),
            issues: {
                missingAlt: 5,
                warnings: 3
            },
            performance: {
                performanceScore: 75,
                seoScore: 81,
                fcp: "2.1s"
            },
            basicInfo: {
                title: "Our Services",
                titleLength: 12,
                description: "Explore our range of professional services designed to help your business grow.",
                descriptionLength: 78
            }
        },
        {
            url: "https://example.com/blog",
            path: "/blog",
            score: 88,
            scannedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
            issues: {
                missingAlt: 1,
                warnings: 1
            },
            performance: {
                performanceScore: 84,
                seoScore: 90,
                fcp: "1.3s"
            },
            basicInfo: {
                title: "Blog - Latest News and Updates",
                titleLength: 32,
                description: "Read our latest blog posts about industry trends, tips, and company updates.",
                descriptionLength: 77
            }
        }
    ];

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

    return (
        <div className="space-y-3 max-w-4xl">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h2 className="text-sm font-semibold text-gray-900">SEO Analysis</h2>
                    <p className="text-xs text-gray-500 mt-0.5">Monitor SEO performance across all pages</p>
                </div>
                <button className="px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-900 rounded hover:bg-gray-50 transition-colors">
                    Scan All Pages
                </button>
            </div>

            {/* Pages List */}
            <div className="space-y-2">
                {seoPages.map((page, index) => (
                    <div
                        key={index}
                        onClick={() => setSelectedPage(page)}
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
                                    <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                    </svg>
                                    <span className="text-gray-600">{page.performance.performanceScore}</span>
                                </div>

                                {/* SEO Score */}
                                <div className="flex items-center gap-1.5">
                                    <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                    <span className="text-gray-600">{page.performance.seoScore}</span>
                                </div>

                                {/* FCP */}
                                <div className="flex items-center gap-1.5">
                                    <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span className="text-gray-600">{page.performance.fcp}</span>
                                </div>

                                {/* Issues */}
                                {(page.issues.missingAlt > 0 || page.issues.warnings > 0) && (
                                    <div className="flex items-center gap-1.5 px-2 py-0.5 bg-amber-50 rounded">
                                        <svg className="w-3 h-3 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                        </svg>
                                        <span className="text-amber-700 font-medium">
                                            {page.issues.missingAlt + page.issues.warnings}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Empty State - if needed */}
            {seoPages.length === 0 && (
                <div className="text-center py-16 bg-white border border-gray-200 rounded-lg">
                    <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <h3 className="text-base font-semibold text-gray-900 mb-1">No SEO Data</h3>
                    <p className="text-xs text-gray-500 mb-4">Run your first SEO scan to get started.</p>
                    <button className="px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-900 rounded hover:bg-gray-50 transition-colors">
                        Scan Website
                    </button>
                </div>
            )}
        </div>
    );
}
