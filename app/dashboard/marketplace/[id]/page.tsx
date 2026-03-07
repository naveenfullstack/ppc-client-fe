"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useParams, useRouter } from "next/navigation";
import { useState, useEffect, useRef, JSX, ReactNode } from "react";
import Link from "next/link";
import useMarketplaceDetail from '@/shared/hooks/useMarketplaceDetail';
import MarketplaceDetailSkeleton from '@/shared/components/skeletons/MarketplaceDetailSkeleton';
import { useSubscription } from '@/shared/hooks/useSubscription';
import { useWorkspaces } from '@/shared/hooks/useWorkspaces';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';
import { getAuthToken } from '@/shared/utils/auth';
import Cookies from 'js-cookie';
import DOMPurify from 'dompurify';
import MediaSliderModal from './MediaSliderModal';
import { HiOutlineX as XIcon } from 'react-icons/hi';
import { HiOutlineExclamationTriangle } from 'react-icons/hi2';

export default function AppDetailPage() {
    const params = useParams();
    const router = useRouter();
    const [currentSlide, setCurrentSlide] = useState(0);
    const [selectedWorkspace, setSelectedWorkspace] = useState<any>(null);
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
    const [selectedPlan, setSelectedPlan] = useState<string>('');
    const [uninstalling, setUninstalling] = useState(false);
    const pricingSectionRef = useRef<HTMLDivElement>(null);

    const [isSliderOpen, setIsSliderOpen] = useState(false);
    const [sliderInitialIndex, setSliderInitialIndex] = useState(0);
    const [showUninstallModal, setShowUninstallModal] = useState(false);
    const [billingEndDate, setBillingEndDate] = useState<Date | null>(null);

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

    const { id } = params as { id?: string };
    const { data, isLoading, isError, error, refetch } = useMarketplaceDetail(id);

    const app = data?.app;
    const billing = data?.billing;

    const containerMaxWidth = billing?.plans && billing.plans.length > 3 ? 'max-w-6xl' : 'max-w-5xl';

    // Check if app is already installed (must have isActive: true)
    const isInstalled = subscriptionData?.billing?.subscriptionPlans?.some(
        (plan: any) => plan.appId === id && plan.isActive === true
    );

    const errorMessage = isError ? (error as any)?.response?.data?.message || (error as any)?.message || 'Failed to load app details' : null;

    const mediaItems: Array<any> = [];
    if (app) {
        if (app.youtubeVideoKey) mediaItems.push({ type: 'video', src: `https://www.youtube.com/embed/${app.youtubeVideoKey}` });
        if (Array.isArray(app.appImages) && app.appImages.length) {
            app.appImages.forEach((img: any) => mediaItems.push({ type: 'image', src: img.s3Url, alt: img.assetId }));
        }
    }

    const nextSlide = () => {
        setCurrentSlide((prev) => (prev + 1) % mediaItems.length);
    };

    const prevSlide = () => {
        setCurrentSlide((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
    };

    const handleImageClick = (index: number) => {
        setSliderInitialIndex(index);
        setIsSliderOpen(true);
    };

    const pricingGridClass = billing?.plans && billing.plans.length > 3
        ? 'grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4'
        : 'grid grid-cols-1 md:grid-cols-3 gap-4';

    useEffect(() => {
        if (billing?.plans?.length && !selectedPlan) {
            const businessPlan = billing.plans.find((p: any) => p.name.toLowerCase() === 'business');
            const freePlan = billing.plans.find((p: any) => (p.monthlyPrice === 0 || p.monthlyPrice === "0") && !p.payAsYouGo);

            if (businessPlan && billing.plans.length > 1) {
                setSelectedPlan(businessPlan.id);
            } else if (freePlan) {
                setSelectedPlan(freePlan.id);
            } else if (billing.plans.length > 0) {
                setSelectedPlan(billing.plans[0].id);
            }
        }
    }, [billing?.plans, selectedPlan]);

    const handleCheckout = () => {
        if (!billing?.billingId || !selectedPlan || !id) return;

        const workspaceCookie = Cookies.get('pepcut_selected_workspace');
        if (!workspaceCookie) return;

        let workspaceId: string | undefined;
        let subscriptionId: string | undefined;
        try {
            const workspaceData = JSON.parse(workspaceCookie);
            workspaceId = workspaceData.workspaceId;
            subscriptionId = workspaceData.subscriptionId || workspaceData.billingID;
        } catch (e) {
            workspaceId = workspaceCookie;
        }

        if (!workspaceId) return;

        const selectedPlanData = billing.plans.find((plan: any) => plan.id === selectedPlan);
        if (!selectedPlanData) return;

        const isFree = selectedPlanData.monthlyPrice === 0 || selectedPlanData.monthlyPrice === "0";
        const isPayAsYouGo = selectedPlanData.payAsYouGo || false;
        const isAnnual = !isFree && !isPayAsYouGo && billingCycle === 'annual' && selectedPlanData.annualPrice > 0;

        const query = new URLSearchParams({
            isAnnual: String(isAnnual),
            workspaceId,
            billingId: billing.billingId,
            planId: selectedPlan,
            appId: String(id),
            trial: String(true),
        });

        if (subscriptionId) {
            query.set('subscriptionId', subscriptionId);
        }

        router.push(`/checkout?${query.toString()}`);
    };

    const handleInstallClick = () => {
        // If only one plan available, navigate directly to checkout
        if (billing?.plans?.length === 1) {
            handleCheckout();
            return;
        }
        // Otherwise scroll to pricing section
        pricingSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const handleUninstall = async () => {
        if (!id || !selectedWorkspace?.workspaceId) return;

        try {
            setUninstalling(true);
            await apiClient.post(API_ENDPOINTS.UNINSTALL_APP, {
                workspaceId: selectedWorkspace.workspaceId,
                appId: id
            }, {
                headers: {
                    'Authorization': `Bearer ${getAuthToken() || ''}`
                }
            });

            // Hard refresh and navigate to marketplace
            window.location.href = '/dashboard/marketplace';
        } catch (error) {
            console.error('Failed to uninstall app:', error);
            setUninstalling(false);
        }
    };

    const handleUninstallClick = () => {
        const appPlan = subscriptionData?.billing?.subscriptionPlans?.find(
            (plan: any) => plan.appId === id && plan.isActive === true
        );

        if (appPlan?.nextBillingDate) {
            const nextBilling = new Date(appPlan.nextBillingDate);
            const now = new Date();
            if (nextBilling > now) {
                setBillingEndDate(nextBilling);
                setShowUninstallModal(true);
                return;
            }
        }

        handleUninstall();
    };

    // Determine if pricing section should be shown
    const shouldShowPricing = () => {
        if (!billing?.plans?.length) return false;
        // Show if more than one plan
        if (billing.plans.length > 1) return true;
        // For single plan, check if it's free and not pay-as-you-go
        if (billing.plans.length === 1) {
            const plan = billing.plans[0];
            const isFree = (plan.monthlyPrice === 0 || plan.monthlyPrice === "0") && !plan.payAsYouGo;
            return !isFree; // Show if it's NOT free (i.e., pay-as-you-go or has a price)
        }
        return false;
    };

    const getFeatureKeyFromName = (name: string) => {
        if (!name) return '';
        const lowerName = name.toLowerCase();
        if (lowerName.includes('storage')) return 'Storage';
        if (lowerName.includes('transfer files')) return 'Transfer files';
        if (name.includes('CMS Items')) return 'CMS Items';
        if (name.includes('Collections')) return 'Collections';
        if (name.includes('API Support')) return 'API Support';
        if (name.includes('Feild Validation')) return 'Feild Validation';
        if (name.includes('Schema Customization')) return 'Schema Customization';
        if (name.includes('Media')) return 'Media';
        if (name.includes('Required Filed')) return 'Required Filed';
        if (name.includes('Recive Email When Add Record')) return 'Recive Email When Add Record';
        return name;
    };

    const masterFeatureList: { key: string, name: string }[] = [];
    if (billing?.plans && billing.plans.length > 0) {
        const masterFeatureKeys = new Set<string>();

        const allPlansFeatures = billing.plans.flatMap((plan: any) => plan.features || []);

        allPlansFeatures.forEach((f: any) => {
            const key = getFeatureKeyFromName(f.name);
            if (!masterFeatureKeys.has(key)) {
                masterFeatureList.push({ key, name: f.name });
                masterFeatureKeys.add(key);
            }
        });
    }

    const highlightText = (text: string | undefined, wordToHighlight: string): ReactNode => {
        if (!text) return text;
        const regex = new RegExp(`(${wordToHighlight})`, 'gi');
        const parts = text.split(regex);
        return (
            <>
                {parts.map((part, index) =>
                    part.toLowerCase() === wordToHighlight.toLowerCase() ? (
                        <strong key={index} className="font-semibold text-gray-800">{part}</strong>
                    ) : (
                        part
                    )
                )}
            </>
        );
    };

    return (
        <DashboardLayout>
            {!isError && (
                <div className={`bg-white border-b border-gray-200 transition-transform duration-300 sticky top-0 z-10 w-full`}>
                    <div className={`${containerMaxWidth} px-6 py-3 flex items-center justify-between`}>
                        <div className="flex items-center gap-3">
                            <Link
                                href="/dashboard/marketplace"
                                className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                            </Link>
                            <img
                                className="w-10 h-10 rounded flex-shrink-0 border border-gray-200"
                                src={app?.appIcon?.s3Url || 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/App_Store_%28iOS%29.svg/512px-App_Store_%28iOS%29.svg.png'}
                                alt={app?.appName || 'app-icon'}
                            />
                            <div>
                                <h2 className="text-sm font-semibold text-gray-900">{app?.appName || 'App Details'}</h2>
                                <p className="text-xs capitalize text-gray-600 flex items-center gap-1">
                                    {app?.category || 'Free to install. Additional charges may apply.'}
                                </p>
                            </div>
                        </div>
                        {isInstalled ? (
                            <button
                                onClick={handleUninstallClick}
                                disabled={uninstalling}
                                className="px-4 py-2 bg-primary hover:bg-primary/90 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {uninstalling ? 'Uninstalling...' : 'Uninstall'}
                            </button>
                        ) : (
                            <button
                                onClick={handleInstallClick}
                                className="px-4 py-2 bg-primary hover:bg-primary/90 text-white text-sm font-medium rounded-lg transition-colors"
                            >
                                Install
                            </button>
                        )}
                    </div>
                </div>
            )}

            <div className={`${containerMaxWidth} space-y-6 p-6`}>
                {isLoading ? (
                    <MarketplaceDetailSkeleton />
                ) : (
                    <>
                        {/* Error Banner */}
                        {errorMessage && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center justify-between">
                                <p className="text-sm text-red-800">{errorMessage}</p>
                                <button
                                    onClick={() => refetch()}
                                    className="px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-300 rounded hover:bg-red-50 transition-colors"
                                >
                                    Retry
                                </button>
                            </div>
                        )}

                        {/* Media Gallery */}
                        {!isError && mediaItems.length > 0 && (
                            <div className="bg-white rounded-lg">
                                {/* Mobile Slider (< 769px) */}
                                <div className="block lg:hidden">
                                    <div className="relative overflow-hidden">
                                        <div
                                            className="flex transition-transform duration-500 ease-out"
                                            style={{ transform: `translateX(-${currentSlide * 100}%)` }}
                                        >
                                            {mediaItems.map((item, index) => (
                                                <div key={index} className="w-full flex-shrink-0" onClick={() => handleImageClick(index)}>
                                                    <div className="rounded-lg overflow-hidden aspect-video bg-gray-100 cursor-pointer">
                                                        {item.type === 'video' ? (
                                                            <iframe
                                                                width="100%"
                                                                height="100%"
                                                                src={item.src}
                                                                title="YouTube video player"
                                                                frameBorder="0"
                                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                                                allowFullScreen
                                                                className="w-full h-full"
                                                            ></iframe>
                                                        ) : (
                                                            <img
                                                                src={item.src}
                                                                alt={item.alt}
                                                                className="w-full h-full object-cover border border-gray-200"
                                                            />
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Navigation Buttons */}
                                        <button
                                            onClick={prevSlide}
                                            className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full p-2 shadow-lg transition-colors z-10"
                                        >
                                            <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                            </svg>
                                        </button>
                                        <button
                                            onClick={nextSlide}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full p-2 shadow-lg transition-colors z-10"
                                        >
                                            <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </button>

                                        {/* Dots Indicator */}
                                        <div className="flex justify-center gap-2 mt-3">
                                            {mediaItems.map((_, index) => (
                                                <button
                                                    key={index}
                                                    onClick={() => setCurrentSlide(index)}
                                                    className={`w-2 h-2 rounded-full transition-all duration-300 ${index === currentSlide ? 'bg-gray-900 w-4' : 'bg-gray-300'
                                                        }`}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Desktop Grid (>= 769px) */}
                                <div className={`hidden lg:grid gap-3 ${mediaItems.length === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-[1fr_23.7%]'}`}>
                                    <div className="rounded-lg overflow-hidden aspect-video cursor-pointer" onClick={() => handleImageClick(0)}>
                                        {mediaItems[0] ? (
                                            mediaItems[0].type === 'video' ? (
                                                <iframe
                                                    width="100%"
                                                    height="100%"
                                                    src={mediaItems[0].src}
                                                    title="YouTube video player"
                                                    frameBorder="0"
                                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                                    allowFullScreen
                                                    className="w-full h-full"
                                                ></iframe>
                                            ) : (
                                                <img src={mediaItems[0].src} alt={app?.appName || 'Preview'} className="w-full h-full object-cover border border-gray-200" />
                                            )
                                        ) : (
                                            <div className="w-full h-full bg-gray-100 flex items-center justify-center text-sm text-gray-500">No preview available</div>
                                        )}
                                    </div>

                                    {mediaItems.length > 1 && (
                                        <div className="flex flex-col gap-3">
                                            {mediaItems.slice(1, 4).map((m, idx) => {
                                                const originalIndex = idx + 1;
                                                const isLastVisibleThumbnail = originalIndex === 3;
                                                const moreImagesCount = mediaItems.length - 4;

                                                return (
                                                    <div
                                                        key={idx}
                                                        onClick={() => handleImageClick(originalIndex)}
                                                        className="bg-gray-100 rounded-lg aspect-video overflow-hidden relative cursor-pointer"
                                                    >
                                                        {m.type === 'video' ? (
                                                            <iframe src={m.src} className="w-full h-full" />
                                                        ) : (
                                                            <img src={m.src} alt={m.alt} className="w-full h-full object-cover border border-gray-200" />
                                                        )}
                                                        {isLastVisibleThumbnail && moreImagesCount > 0 && (
                                                            <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-lg font-bold">
                                                                +{moreImagesCount}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Description */}
                        {!isError && (
                            <div className="bg-white rounded-lg p-4 border border-gray-200">
                                <div
                                    className="prose prose-xs space-y-4"
                                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(app?.description || 'No description available for this app.') }}
                                />
                            </div>
                        )}

                        {/* App Features */}
                        {!isError && app?.features && app.features.length > 0 && (
                            <div className="bg-white rounded-lg p-4 border border-gray-200">
                                <h2 className="text-base font-semibold text-gray-900 mb-3">App Features</h2>
                                <ul className="space-y-2">
                                    {app.features.map((feat: string) => (
                                        <li key={feat} className="flex items-start gap-2 text-sm text-gray-700">
                                            <svg className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Pricing */}
                        {!isError && shouldShowPricing() && (
                            <div ref={pricingSectionRef} className="bg-white rounded-lg p-4 border border-gray-200">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-base font-semibold text-gray-900">Pricing</h2>
                                    {/* Billing Cycle Toggle */}
                                    <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-lg">
                                        <button
                                            type="button"
                                            onClick={() => setBillingCycle('monthly')}
                                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${billingCycle === 'monthly'
                                                ? 'bg-white text-gray-900 shadow-sm'
                                                : 'text-gray-600 hover:text-gray-900'
                                                }`}
                                        >
                                            Monthly
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setBillingCycle('annual')}
                                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${billingCycle === 'annual'
                                                ? 'bg-white text-gray-900 shadow-sm'
                                                : 'text-gray-600 hover:text-gray-900'
                                                }`}
                                        >
                                            Annual
                                        </button>
                                    </div>
                                </div>
                                <div className={`${pricingGridClass} pt-4`}>
                                    {billing.plans.map((plan: any) => (
                                        <div
                                            key={plan.id}
                                            onClick={() => !isInstalled && setSelectedPlan(plan.id)}
                                            className={`relative border rounded-lg p-4 bg-gray-50 transition-all ${isInstalled
                                                ? 'border-gray-200 cursor-default'
                                                : selectedPlan === plan.id
                                                    ? 'border-primary ring-1 ring-primary/30 bg-white cursor-pointer'
                                                    : 'border-gray-200 hover:border-gray-300 cursor-pointer'
                                                }`}
                                        >
                                            {(plan.name.toLowerCase() === 'business' && billing.plans.length > 1) && (
                                                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                                                    <span className="bg-primary text-white text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap">Most Popular</span>
                                                </div>
                                            )}
                                            <div className="flex items-start justify-between mb-1">
                                                <p className="text-xs text-gray-600">{plan.name}</p>
                                                {!isInstalled && (
                                                    <div
                                                        className={`w-4 h-4 rounded-full border flex items-center justify-center ${selectedPlan === plan.id
                                                            ? 'border-primary bg-primary'
                                                            : 'border-gray-300 bg-white'
                                                            }`}
                                                    >
                                                        {selectedPlan === plan.id && (
                                                            <div className="w-1.5 h-1.5 rounded-full bg-white" />
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="mb-1">
                                                {plan.payAsYouGo ? (
                                                    <p className="text-xl font-bold text-gray-900">Pay as you go</p>
                                                ) : (plan.monthlyPrice === 0 || plan.monthlyPrice === "0") ? (
                                                    <p className="text-xl font-bold text-gray-900">FREE</p>
                                                ) : (
                                                    <>
                                                        {billingCycle === 'annual' && plan.annualPrice && plan.annualPrice > 0 ? (
                                                            <div className="flex items-baseline gap-2">
                                                                <p className="text-xl font-bold text-gray-900">
                                                                    ${(parseFloat(plan.annualPrice) / 12).toFixed(2)}<span className="text-sm font-bold text-gray-900">/mo</span>
                                                                </p>
                                                                <span className="text-sm text-gray-500 line-through">
                                                                    ${parseFloat(plan.monthlyPrice).toFixed(2)}/mo
                                                                </span>
                                                            </div>
                                                        ) : (
                                                            <p className="text-xl font-bold text-gray-900">
                                                                ${parseFloat(plan.monthlyPrice).toFixed(2)}<span className="text-xs font-bold text-gray-900">/mo</span>
                                                            </p>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                            {plan.payAsYouGo && (plan.monthlyPrice === 0 || plan.monthlyPrice === "0") && plan.basePrice && plan.basePrice > 0 && (
                                                <p className="text-xs text-gray-600 mb-2">Base price: ${plan.basePrice} + Pay as you go</p>
                                            )}
                                            {plan.description && plan.description !== "0" && plan.description !== 0 && (
                                                <p className="text-xs text-gray-600 mb-4">{plan.description}</p>
                                            )}
                                            <ul className="space-y-2">
                                                {((): JSX.Element[] => {
                                                    const planFeatureMap = new Map<string, string>();
                                                    plan.features?.forEach((f: any) => {
                                                        planFeatureMap.set(getFeatureKeyFromName(f.name), f.name);
                                                    });

                                                    return masterFeatureList.map(masterFeature => {
                                                        const planSpecificFeatureName = planFeatureMap.get(masterFeature.key);
                                                        if (planSpecificFeatureName) {
                                                            return (
                                                                <li key={masterFeature.key} className="flex items-start gap-2 text-xs text-gray-700">
                                                                    <svg className="w-3.5 h-3.5 text-green-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                                    </svg>
                                                                    <span>{highlightText(planSpecificFeatureName, 'Unlimited')}</span>
                                                                </li>
                                                            );
                                                        } else {
                                                            return (
                                                                <li key={masterFeature.key} className="flex items-start gap-2 text-xs text-gray-400">
                                                                    <svg className="w-3.5 h-3.5 text-red-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"></path>
                                                                    </svg>
                                                                    <span>{highlightText(masterFeature.name, 'Unlimited')}</span>
                                                                </li>
                                                            );
                                                        }
                                                    });
                                                })()}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-5 flex justify-end">
                                    {!isInstalled && (
                                        <button
                                            onClick={handleCheckout}
                                            disabled={!selectedPlan}
                                            className="px-6 py-2.5 bg-primary hover:bg-primary/90 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            Select plan and continue
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
            <MediaSliderModal
                isOpen={isSliderOpen}
                onClose={() => setIsSliderOpen(false)}
                mediaItems={mediaItems}
                initialIndex={sliderInitialIndex}
            />

            {/* Uninstall Confirmation Modal */}
            {showUninstallModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                            <div className="flex items-center gap-2">
                                <div className="p-1 bg-red-100 rounded-full">
                                    <HiOutlineExclamationTriangle className="w-5 h-5 text-red-600" />
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900">Uninstall App</h3>
                            </div>
                            <button
                                onClick={() => setShowUninstallModal(false)}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <XIcon className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 py-4">
                            <p className="text-sm text-gray-600 mb-2">
                                Your current billing period is active until <span className="font-semibold text-gray-900">{billingEndDate?.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>.
                            </p>
                            <p className="text-sm text-gray-600">
                                If you uninstall now, you will lose access immediately and won't be charged for the next cycle. Are you sure you want to proceed?
                            </p>
                        </div>

                        <div className="bg-gray-50 px-6 py-4 flex justify-end gap-3 border-t border-gray-100">
                            <button
                                onClick={() => setShowUninstallModal(false)}
                                className="px-4 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary/50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => {
                                    setShowUninstallModal(false);
                                    handleUninstall();
                                }}
                                className="px-4 py-1 text-sm font-medium text-white bg-red-600 rounded hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors"
                            >
                                Uninstall anyway
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}
