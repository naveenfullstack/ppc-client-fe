"use client";

import { FiArrowLeft, FiCheck, FiAlertTriangle } from "react-icons/fi";

interface SEODetailProps {
    data: any;
    onBack: () => void;
}

export default function SEODetailView({ data, onBack }: SEODetailProps) {
    const getScoreColor = (score: number) => {
        if (score >= 90) return 'text-green-600';
        if (score >= 70) return 'text-yellow-600';
        return 'text-red-600';
    };

    const getScoreBgColor = (score: number) => {
        if (score >= 90) return 'bg-green-50';
        if (score >= 70) return 'bg-yellow-50';
        return 'bg-red-50';
    };

    const getScoreBorderColor = (score: number) => {
        if (score >= 90) return 'border-green-600';
        if (score >= 70) return 'border-yellow-600';
        return 'border-red-600';
    };

    const getStatusColor = (status: string) => {
        if (status === 'good') return 'text-green-600';
        if (status === 'warning') return 'text-yellow-600';
        return 'text-red-600';
    };

    const getStatusBgColor = (status: string) => {
        if (status === 'good') return 'bg-green-50 border-green-200';
        if (status === 'warning') return 'bg-yellow-50 border-yellow-200';
        return 'bg-red-50 border-red-200';
    };

    return (
        <div className="space-y-4">
            {/* Back Button */}
            <button
                onClick={onBack}
                className="flex items-center gap-2 text-xs text-gray-600 hover:text-gray-900 transition-colors"
            >
                <FiArrowLeft className="text-sm" />
                Back to SEO List
            </button>

            {/* Header with Score */}
            <div className="flex items-start gap-4">
                <div className={`px-4 py-2 rounded-lg border-2 ${getScoreBgColor(data.score || 0)} ${getScoreBorderColor(data.score || 0)}`}>
                    <div className={`text-2xl font-bold ${getScoreColor(data.score || 0)}`}>{data.score || 0}</div>
                    <div className="text-xs text-gray-600 text-center mt-0.5">Overall Score</div>
                </div>

                <div>
                    <h2 className="text-lg font-semibold text-gray-900">{data.basicInfo?.title || 'Untitled'}</h2>
                    <p className="text-xs text-gray-500 mt-1">{data.url}</p>
                </div>
            </div>

            {/* Performance Metrics */}
            <div className="grid grid-cols-4 gap-3">
                <div className="bg-white border border-gray-200 rounded p-3">
                    <div className="text-xs text-gray-500 mb-1">Performance</div>
                    <div className={`text-xl font-semibold ${getScoreColor(data.performance?.performanceScore || 0)}`}>
                        {data.performance?.performanceScore || 'N/A'}
                    </div>
                </div>
                <div className="bg-white border border-gray-200 rounded p-3">
                    <div className="text-xs text-gray-500 mb-1">SEO Score</div>
                    <div className={`text-xl font-semibold ${getScoreColor(data.performance?.seoScore || 0)}`}>
                        {data.performance?.seoScore || 'N/A'}
                    </div>
                </div>
                <div className="bg-white border border-gray-200 rounded p-3">
                    <div className="text-xs text-gray-500 mb-1">FCP</div>
                    <div className="text-sm font-semibold text-gray-900">{data.performance?.firstContentfulPaint || 'N/A'}</div>
                </div>
                <div className="bg-white border border-gray-200 rounded p-3">
                    <div className="text-xs text-gray-500 mb-1">Speed Index</div>
                    <div className="text-sm font-semibold text-gray-900">{data.performance?.speedIndex || 'N/A'}</div>
                </div>
            </div>

            {/* Scoring Breakdown */}
            {data.scoringBreakdown && (
                <div className="space-y-3">
                    {/* SEO Breakdown */}
                    {data.scoringBreakdown.seo && (
                        <div className="bg-white border border-gray-200 rounded p-3">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-xs font-semibold text-gray-900">SEO Score Breakdown</h3>
                                <div className="flex items-center gap-2">
                                    <span className={`text-sm font-bold ${getScoreColor(data.scoringBreakdown.seo.score)}`}>
                                        {data.scoringBreakdown.seo.score}/{data.scoringBreakdown.seo.maxScore}
                                    </span>
                                    <span className="text-xs text-gray-500">({data.scoringBreakdown.seo.percentage})</span>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                {data.scoringBreakdown.seo.categories?.map((category: any, idx: number) => (
                                    <div key={idx} className={`p-2 rounded border ${getStatusBgColor(category.status)}`}>
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-xs font-semibold text-gray-900">{category.name}</span>
                                            <span className={`text-xs font-bold ${getStatusColor(category.status)}`}>
                                                {category.pointsEarned}/{category.pointsPossible}
                                            </span>
                                        </div>
                                        {category.issues && category.issues.length > 0 && (
                                            <div className="space-y-1 mt-2">
                                                {category.issues.map((issue: string, i: number) => (
                                                    <div key={i} className="flex items-start gap-1">
                                                        <FiAlertTriangle className="text-amber-600 text-xs mt-0.5 flex-shrink-0" />
                                                        <span className="text-xs text-gray-700">{issue}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        {category.recommendations && category.recommendations.length > 0 && (
                                            <div className="space-y-1 mt-1">
                                                {category.recommendations.map((rec: string, i: number) => (
                                                    <div key={i} className="flex items-start gap-1">
                                                        <span className="text-blue-600 text-xs mt-0.5">💡</span>
                                                        <span className="text-xs text-gray-600 italic">{rec}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Performance Breakdown */}
                    {data.scoringBreakdown.performance && (
                        <div className="bg-white border border-gray-200 rounded p-3">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-xs font-semibold text-gray-900">Performance Score Breakdown</h3>
                                <div className="flex items-center gap-2">
                                    <span className={`text-sm font-bold ${getScoreColor(data.scoringBreakdown.performance.score)}`}>
                                        {data.scoringBreakdown.performance.score}/{data.scoringBreakdown.performance.maxScore}
                                    </span>
                                    <span className="text-xs text-gray-500">({data.scoringBreakdown.performance.percentage})</span>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                {data.scoringBreakdown.performance.categories?.map((category: any, idx: number) => (
                                    <div key={idx} className={`p-2 rounded border ${getStatusBgColor(category.status)}`}>
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-xs font-semibold text-gray-900">{category.name}</span>
                                            <span className={`text-xs font-bold ${getStatusColor(category.status)}`}>
                                                {category.pointsEarned}/{category.pointsPossible}
                                            </span>
                                        </div>
                                        {category.issues && category.issues.length > 0 && (
                                            <div className="space-y-1 mt-2">
                                                {category.issues.map((issue: string, i: number) => (
                                                    <div key={i} className="flex items-start gap-1">
                                                        <FiAlertTriangle className="text-amber-600 text-xs mt-0.5 flex-shrink-0" />
                                                        <span className="text-xs text-gray-700">{issue}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        {category.recommendations && category.recommendations.length > 0 && (
                                            <div className="space-y-1 mt-1">
                                                {category.recommendations.map((rec: string, i: number) => (
                                                    <div key={i} className="flex items-start gap-1">
                                                        <span className="text-blue-600 text-xs mt-0.5">💡</span>
                                                        <span className="text-xs text-gray-600 italic">{rec}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Content Breakdown */}
                    {data.scoringBreakdown.content && (
                        <div className="bg-white border border-gray-200 rounded p-3">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-xs font-semibold text-gray-900">Content Score Breakdown</h3>
                                <div className="flex items-center gap-2">
                                    <span className={`text-sm font-bold ${getScoreColor(data.scoringBreakdown.content.score)}`}>
                                        {data.scoringBreakdown.content.score}/{data.scoringBreakdown.content.maxScore}
                                    </span>
                                    <span className="text-xs text-gray-500">({data.scoringBreakdown.content.percentage})</span>
                                </div>
                            </div>
                            {data.scoringBreakdown.content.issues && data.scoringBreakdown.content.issues.length > 0 && (
                                <div className="space-y-1 mb-2">
                                    {data.scoringBreakdown.content.issues.map((issue: string, i: number) => (
                                        <div key={i} className="flex items-start gap-1 p-2 bg-red-50 border border-red-200 rounded">
                                            <FiAlertTriangle className="text-red-600 text-xs mt-0.5 flex-shrink-0" />
                                            <span className="text-xs text-gray-700">{issue}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                            {data.scoringBreakdown.content.recommendations && data.scoringBreakdown.content.recommendations.length > 0 && (
                                <div className="space-y-1">
                                    {data.scoringBreakdown.content.recommendations.map((rec: string, i: number) => (
                                        <div key={i} className="flex items-start gap-1 p-2 bg-blue-50 border border-blue-200 rounded">
                                            <span className="text-blue-600 text-xs mt-0.5">💡</span>
                                            <span className="text-xs text-gray-600 italic">{rec}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Basic Info & Meta Tags */}
            <div className="grid grid-cols-2 gap-3">
                <div className="bg-white border border-gray-200 rounded p-3">
                    <h3 className="text-xs font-semibold text-gray-900 mb-3">Basic Information</h3>
                    <div className="space-y-2 text-xs">
                        <div className="flex justify-between">
                            <span className="text-gray-500">Title Length:</span>
                            <span className={`font-medium ${data.basicInfo?.titleLength >= 50 && data.basicInfo?.titleLength <= 60 ? 'text-green-600' : 'text-amber-600'}`}>
                                {data.basicInfo?.titleLength || 0} chars
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Description Length:</span>
                            <span className={`font-medium ${data.basicInfo?.descriptionLength >= 120 && data.basicInfo?.descriptionLength <= 160 ? 'text-green-600' : 'text-amber-600'}`}>
                                {data.basicInfo?.descriptionLength || 0} chars
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Charset:</span>
                            <span className="font-medium text-gray-900">{data.basicInfo?.charset || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Language:</span>
                            <span className="font-medium text-gray-900">{data.basicInfo?.language || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-gray-500">Mobile Friendly:</span>
                            <span className="flex items-center gap-1 text-green-600">
                                <FiCheck className="text-sm" />
                                <span className="font-medium">{data.mobile?.isMobileFriendly ? 'Yes' : 'No'}</span>
                            </span>
                        </div>
                    </div>
                </div>

                <div className="bg-white border border-gray-200 rounded p-3">
                    <h3 className="text-xs font-semibold text-gray-900 mb-3">Heading Structure</h3>
                    <div className="space-y-2 text-xs">
                        <div className="flex justify-between">
                            <span className="text-gray-500">H1 Count:</span>
                            <span className={`font-medium ${data.seo?.h1Count === 1 ? 'text-green-600' : 'text-amber-600'}`}>
                                {data.seo?.h1Count || 0}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">H2 Count:</span>
                            <span className="font-medium text-gray-900">{data.seo?.h2Count || 0}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">H3 Count:</span>
                            <span className="font-medium text-gray-900">{data.seo?.h3Count || 0}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-gray-500">H1 Matches Title:</span>
                            <span className={`flex items-center gap-1 ${data.content?.h1MatchesTitle ? 'text-green-600' : 'text-red-600'}`}>
                                {data.content?.h1MatchesTitle ? <FiCheck className="text-sm" /> : <FiAlertTriangle className="text-sm" />}
                                <span className="font-medium">{data.content?.h1MatchesTitle ? 'Yes' : 'No'}</span>
                            </span>
                        </div>
                        {data.seo?.h1Text && data.seo.h1Text.length > 0 && (
                            <div className="pt-2 border-t border-gray-100">
                                <span className="text-gray-500 block mb-1">H1 Text:</span>
                                <span className="font-medium text-gray-900 italic">{data.seo.h1Text[0]}</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Content Analysis */}
            <div className="grid grid-cols-3 gap-3">
                <div className="bg-white border border-gray-200 rounded p-3">
                    <h3 className="text-xs font-semibold text-gray-900 mb-3">Content Statistics</h3>
                    <div className="space-y-2 text-xs">
                        <div className="flex justify-between">
                            <span className="text-gray-500">Word Count:</span>
                            <span className="font-medium text-gray-900">{data.content?.wordCount?.toLocaleString() || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Paragraphs:</span>
                            <span className="font-medium text-gray-900">{data.content?.paragraphCount || 0}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Readability Score:</span>
                            <span className="font-medium text-gray-900">{data.content?.readabilityScore || 0}/100</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Text/HTML Ratio:</span>
                            <span className="font-medium text-gray-900">{data.content?.textToHtmlRatio || 'N/A'}</span>
                        </div>
                    </div>
                </div>

                <div className="bg-white border border-gray-200 rounded p-3">
                    <h3 className="text-xs font-semibold text-gray-900 mb-3">Links Analysis</h3>
                    <div className="space-y-2 text-xs">
                        <div className="flex justify-between">
                            <span className="text-gray-500">Total Links:</span>
                            <span className="font-medium text-gray-900">{data.links?.totalLinks || 0}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Internal Links:</span>
                            <span className="font-medium text-gray-900">{data.links?.internalLinks?.count || 0}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">External Links:</span>
                            <span className="font-medium text-gray-900">{data.links?.externalLinks?.count || 0}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Nofollow Links:</span>
                            <span className="font-medium text-gray-900">{data.links?.nofollowLinks || 0}</span>
                        </div>
                    </div>
                </div>

                <div className="bg-white border border-gray-200 rounded p-3">
                    <h3 className="text-xs font-semibold text-gray-900 mb-3">Images Analysis</h3>
                    <div className="space-y-2 text-xs">
                        <div className="flex justify-between">
                            <span className="text-gray-500">Total Images:</span>
                            <span className="font-medium text-gray-900">{data.images?.totalImages || 0}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">With Alt:</span>
                            <span className="font-medium text-green-600">{data.images?.withAlt || 0}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Missing Alt:</span>
                            <span className="font-medium text-red-600">{data.images?.withoutAlt || 0}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Missing Alt %:</span>
                            <span className={`font-medium ${parseFloat(data.images?.missingAltPercentage || '0') > 10 ? 'text-red-600' : 'text-green-600'}`}>
                                {data.images?.missingAltPercentage || '0%'}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Top Keywords */}
            {data.content?.keywordDensity && data.content.keywordDensity.length > 0 && (
                <div className="bg-white border border-gray-200 rounded p-3">
                    <h3 className="text-xs font-semibold text-gray-900 mb-3">Top Keywords by Density</h3>
                    <div className="grid grid-cols-5 gap-3">
                        {data.content.keywordDensity.map((kw: any, idx: number) => (
                            <div key={idx} className="text-center p-2 bg-gray-50 rounded">
                                <div className="text-xs font-medium text-gray-900">{kw.keyword}</div>
                                <div className="text-xs text-gray-500 mt-1">{kw.count} times</div>
                                <div className="text-xs font-semibold text-blue-600 mt-0.5">{kw.density}</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Open Graph & Social */}
            {data.social && (
                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white border border-gray-200 rounded p-3">
                        <h3 className="text-xs font-semibold text-gray-900 mb-3">Open Graph Tags</h3>
                        <div className="space-y-2 text-xs">
                            <div>
                                <span className="text-gray-500 block mb-0.5">OG Title:</span>
                                <span className="text-gray-900 font-medium">{data.social.openGraph?.title || 'N/A'}</span>
                            </div>
                            <div>
                                <span className="text-gray-500 block mb-0.5">OG Description:</span>
                                <span className="text-gray-900">{data.social.openGraph?.description || 'N/A'}</span>
                            </div>
                            <div>
                                <span className="text-gray-500 block mb-0.5">OG Image:</span>
                                {data.social.openGraph?.image ? (
                                    <a href={data.social.openGraph.image} className="text-blue-600 hover:underline truncate block">
                                        {data.social.openGraph.image}
                                    </a>
                                ) : (
                                    <span className="text-gray-900">N/A</span>
                                )}
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">OG Type:</span>
                                <span className="font-medium text-gray-900">{data.social.openGraph?.type || 'N/A'}</span>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white border border-gray-200 rounded p-3">
                        <h3 className="text-xs font-semibold text-gray-900 mb-3">Twitter Card</h3>
                        <div className="space-y-2 text-xs">
                            <div className="flex justify-between">
                                <span className="text-gray-500">Card Type:</span>
                                <span className="font-medium text-gray-900">{data.social.twitter?.card || 'N/A'}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Site:</span>
                                <span className="font-medium text-gray-900">{data.social.twitter?.site || 'N/A'}</span>
                            </div>
                            <div>
                                <span className="text-gray-500 block mb-0.5">Title:</span>
                                <span className="text-gray-900 font-medium">{data.social.twitter?.title || 'N/A'}</span>
                            </div>
                            <div>
                                <span className="text-gray-500 block mb-0.5">Image:</span>
                                {data.social.twitter?.image ? (
                                    <a href={data.social.twitter.image} className="text-blue-600 hover:underline truncate block">
                                        {data.social.twitter.image}
                                    </a>
                                ) : (
                                    <span className="text-gray-900">N/A</span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Security Headers */}
            {data.security && (
                <div className="bg-white border border-gray-200 rounded p-3">
                    <h3 className="text-xs font-semibold text-gray-900 mb-3">Security Headers</h3>
                    <div className="grid grid-cols-5 gap-3">
                        {[
                            { label: 'HTTPS', value: data.security.isHTTPS },
                            { label: 'HSTS', value: data.security.hasHSTS },
                            { label: 'X-Frame-Options', value: data.security.hasXFrameOptions },
                            { label: 'X-Content-Type-Options', value: data.security.hasXContentTypeOptions },
                            { label: 'CSP', value: data.security.hasCSP }
                        ].map((item, idx) => (
                            <div key={idx} className="text-center p-2 bg-gray-50 rounded">
                                <div className="text-xs text-gray-500 mb-1">{item.label}</div>
                                <div className={`flex items-center justify-center gap-1 ${item.value ? 'text-green-600' : 'text-red-600'}`}>
                                    {item.value ? <FiCheck className="text-sm" /> : <FiAlertTriangle className="text-sm" />}
                                    <span className="text-xs font-semibold">{item.value ? 'Yes' : 'No'}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Images with Missing Alt */}
            {data.images?.withoutAlt > 0 && data.images?.images && (
                <div className="bg-white border border-gray-200 rounded p-3">
                    <h3 className="text-xs font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <FiAlertTriangle className="text-amber-600" />
                        Images Missing Alt Text ({data.images.withoutAlt})
                    </h3>
                    <div className="space-y-2">
                        {data.images.images
                            .filter((img: any) => !img.hasAlt)
                            .map((img: any, idx: number) => (
                                <div key={idx} className="flex items-center justify-between py-2 px-3 bg-amber-50 rounded text-xs">
                                    <span className="text-gray-700 truncate flex-1 font-mono">{img.src}</span>
                                    <span className="text-amber-700 font-medium ml-2">Missing Alt</span>
                                </div>
                            ))}
                    </div>
                </div>
            )}
        </div>
    );
}
