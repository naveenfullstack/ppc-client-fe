"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import useMarketplaceDetail from '@/shared/hooks/useMarketplaceDetail';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';
import Cookies from 'js-cookie';
import Toast from '@/shared/components/Toast';

export default function SelectPlanPage() {
    const params = useParams();
    const router = useRouter();
    const { id } = params as { id?: string };
    const { data, isLoading, isError } = useMarketplaceDetail(id);

    const app = data?.app;
    const billing = data?.billing;
    const pricingPlans = billing?.plans || [];

    const [selectedPlan, setSelectedPlan] = useState<string>('');
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
    const [isInstalling, setIsInstalling] = useState(false);
    const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
        show: false,
        message: '',
        type: 'success',
    });

    // Set default selected plan when data loads
    useState(() => {
        if (pricingPlans.length > 0 && !selectedPlan) {
            setSelectedPlan(pricingPlans[0].id);
        }
    });

    const loadingPlans = isLoading;

    const handleInstall = async () => {
        if (!selectedPlan || !app || !billing) return;

        const workspaceCookie = Cookies.get('pepcut_selected_workspace');
        if (!workspaceCookie) {
            setToast({ show: true, message: 'No workspace selected', type: 'error' });
            return;
        }

        // Parse workspace ID from cookie (it's a JSON string)
        let workspaceId: string;
        try {
            const workspaceData = JSON.parse(workspaceCookie);
            workspaceId = workspaceData.workspaceId;
        } catch (e) {
            // If it's already just an ID string, use it directly
            workspaceId = workspaceCookie;
        }

        if (!workspaceId) {
            setToast({ show: true, message: 'Invalid workspace data', type: 'error' });
            return;
        }

        const selectedPlanData = pricingPlans.find((plan: any) => plan.id === selectedPlan);
        if (!selectedPlanData) {
            setToast({ show: true, message: 'Invalid plan selected', type: 'error' });
            return;
        }

        // Determine if plan is free (always monthly)
        const isFree = selectedPlanData.monthlyPrice === 0 || selectedPlanData.monthlyPrice === "0";
        const isPayAsYouGo = selectedPlanData.payAsYouGo || false;

        // For free plans, always use monthly (isAnnual: false)
        // For pay-as-you-go plans, always use monthly (isAnnual: false)
        const isAnnual = !isFree && !isPayAsYouGo && billingCycle === 'annual';

        const requestBody = {
            workspaceId: workspaceId,
            appId: id,
            billingId: billing.billingId,
            planId: selectedPlan,
            isAnnual: isAnnual,
            isPayAsYouGo: isPayAsYouGo,
        };

        console.log('Install payload:', requestBody);

        try {
            setIsInstalling(true);
            const response = await apiClient.post(API_ENDPOINTS.INSTALL_APP, requestBody);

            setToast({ show: true, message: 'App installed successfully!', type: 'success' });

            // Redirect after success
            setTimeout(() => {
                router.push('/dashboard/marketplace');
            }, 1500);
        } catch (error: any) {
            const errorMessage = error?.response?.data?.message || 'Failed to install app. Please try again.';
            setToast({ show: true, message: errorMessage, type: 'error' });
            console.error('Installation error:', error);
        } finally {
            setIsInstalling(false);
        }
    };

    // Get price based on billing cycle
    const getPlanPrice = (plan: any) => {
        if (plan.payAsYouGo) return 'Pay as you go';
        if (plan.monthlyPrice === 0 || plan.monthlyPrice === "0") return 'FREE';

        if (billingCycle === 'annual' && plan.annualPrice && plan.annualPrice > 0) {
            return `$${parseFloat(plan.annualPrice).toFixed(2)}`;
        }
        return `$${parseFloat(plan.monthlyPrice).toFixed(2)}`;
    };

    const getPlanPeriod = (plan: any) => {
        if (plan.payAsYouGo || plan.monthlyPrice === 0 || plan.monthlyPrice === "0") return '';
        return billingCycle === 'annual' ? 'per year' : 'per month';
    };

    return (
        <DashboardLayout>
            {toast.show && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast({ ...toast, show: false })}
                />
            )}
            <div className="bg-gray-50 flex items-center p-6">
                <div className="w-full max-w-5xl">
                    {/* App Header */}
                    {app && (
                        <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => router.back()}
                                        className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                        </svg>
                                    </button>
                                    <img
                                        className="w-12 h-12 rounded flex-shrink-0"
                                        src={app.appIcon?.s3Url || '/images/icons/default-app.png'}
                                        alt={app.appName}
                                    />
                                    <div>
                                        <h2 className="text-base font-semibold text-gray-900">{app.appName}</h2>
                                        <p className="text-xs text-gray-500">{app.description || 'No description available'}</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleInstall}
                                    disabled={!selectedPlan || isInstalling}
                                    className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                >
                                    {isInstalling ? (
                                        <>
                                            <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            Installing...
                                        </>
                                    ) : (
                                        'Install'
                                    )}
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="bg-white rounded-lg border border-gray-200">
                        <div className="p-6 border-b border-gray-200">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h3 className="text-base font-semibold text-gray-900">Choose Your Plan</h3>
                                    <p className="text-sm text-gray-500 mt-1">Select the plan that best fits your needs</p>
                                </div>
                                {/* Billing Cycle Toggle */}
                                <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-lg">
                                    <button
                                        type="button"
                                        onClick={() => setBillingCycle('monthly')}
                                        className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${billingCycle === 'monthly'
                                            ? 'bg-white text-gray-900 shadow-sm'
                                            : 'text-gray-600 hover:text-gray-900'
                                            }`}
                                    >
                                        Monthly
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setBillingCycle('annual')}
                                        className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${billingCycle === 'annual'
                                            ? 'bg-white text-gray-900 shadow-sm'
                                            : 'text-gray-600 hover:text-gray-900'
                                            }`}
                                    >
                                        Annual
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div className="p-6 space-y-4">
                            {loadingPlans ? (
                                <div className="flex justify-center items-center py-12">
                                    <svg className="animate-spin h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                </div>
                            ) : isError ? (
                                <div className="text-center py-12">
                                    <svg className="w-12 h-12 text-red-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <p className="text-sm text-gray-500">Failed to load pricing plans.</p>
                                    <button
                                        type="button"
                                        onClick={() => router.back()}
                                        className="mt-4 text-sm text-blue-600 hover:text-blue-700 font-medium"
                                    >
                                        Go Back
                                    </button>
                                </div>
                            ) : pricingPlans.length === 0 ? (
                                <div className="text-center py-12">
                                    <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <p className="text-sm text-gray-500">No pricing plans available at the moment.</p>
                                    <button
                                        type="button"
                                        onClick={() => router.back()}
                                        className="mt-4 text-sm text-blue-600 hover:text-blue-700 font-medium"
                                    >
                                        Go Back
                                    </button>
                                </div>
                            ) : (
                                <div className="grid md:grid-cols-3 gap-4">
                                    {pricingPlans.map((plan: any, index: number) => (
                                        <div
                                            key={plan.id}
                                            onClick={() => setSelectedPlan(plan.id)}
                                            className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${selectedPlan === plan.id
                                                ? 'border-blue-600 bg-blue-50'
                                                : 'border-gray-200 hover:border-gray-300 bg-white'
                                                }`}
                                        >
                                            {index === 1 && pricingPlans.length > 1 && (
                                                <div className="absolute -top-2 left-1/2 transform -translate-x-1/2">
                                                    <span className="bg-blue-600 text-white px-3 py-0.5 rounded-full text-xs font-semibold">
                                                        Most Popular
                                                    </span>
                                                </div>
                                            )}
                                            <div className="flex items-start justify-between mb-3">
                                                <div>
                                                    <h3 className="text-base font-semibold text-gray-900">{plan.name}</h3>
                                                    <p className="text-xs text-gray-500 mt-0.5">{plan.description}</p>
                                                </div>
                                                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${selectedPlan === plan.id
                                                    ? 'border-blue-600 bg-blue-600'
                                                    : 'border-gray-300'
                                                    }`}>
                                                    {selectedPlan === plan.id && (
                                                        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                        </svg>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="mb-3">
                                                <div className="text-2xl font-bold text-gray-900">
                                                    {getPlanPrice(plan)}
                                                </div>
                                                {getPlanPeriod(plan) && (
                                                    <p className="text-xs text-gray-500 mt-0.5">{getPlanPeriod(plan)}</p>
                                                )}
                                            </div>
                                            <div className="space-y-2">
                                                {plan.features?.map((feature: any) => (
                                                    <div key={feature.id} className="flex items-start gap-2">
                                                        <svg className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                        </svg>
                                                        <div className="flex-1">
                                                            <p className="text-sm text-gray-900">{feature.name}</p>
                                                            {plan.payAsYouGo && feature.price > 0 && (
                                                                <p className="text-xs text-gray-500">
                                                                    ${feature.price} per {feature.unit}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
