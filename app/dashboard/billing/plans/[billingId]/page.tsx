"use client";

import { useEffect, useState } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { useBilling } from '@/shared/hooks/useBilling';
import DashboardLayout from '@/shared/layouts/DashboardLayout';
import { HiOutlineArrowLeft as ArrowLeftIcon, HiOutlineCheck as CheckIcon } from 'react-icons/hi2';
import { BILLING_IDS } from '@/shared/config/billing';
import Cookies from 'js-cookie';
import Toast from '@/shared/components/Toast';
import { useWorkspaces } from '@/shared/hooks/useWorkspaces';
import { useSubscription } from '@/shared/hooks/useSubscription';

export default function BillingPlansPage() {
    const router = useRouter();
    const params = useParams();
    const searchParams = useSearchParams();
    const billingId = params.billingId as string;
    const currentPlanId = searchParams.get('planId');
    const appId = searchParams.get('appId'); // For marketplace apps

    const [selectedWorkspace, setSelectedWorkspace] = useState<any>(null);
    const { data: billingData, isLoading } = useBilling(billingId);
    const { data: workspacesData } = useWorkspaces();
    const { data: subscriptionData } = useSubscription(selectedWorkspace?.subscriptionId);
    const [isChangingPlan, setIsChangingPlan] = useState(false);
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
    const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
        show: false,
        message: '',
        type: 'success',
    });

    useEffect(() => {
        const saved = Cookies.get('pepcut_selected_workspace');
        if (saved && workspacesData?.workspaces) {
            try {
                const workspaceData = JSON.parse(saved);
                const workspace = workspacesData.workspaces.find((w: any) => w.workspaceId === workspaceData.workspaceId);
                if (workspace) {
                    setSelectedWorkspace(workspace);
                }
            } catch (e) {
                console.error('Failed to parse saved workspace:', e);
            }
        }
    }, [workspacesData]);

    const handlePlanAction = (planId: string, action: 'upgrade' | 'downgrade') => {
        const workspaceCookie = Cookies.get('pepcut_selected_workspace');
        if (!workspaceCookie) {
            setToast({ show: true, message: 'No workspace selected', type: 'error' });
            return;
        }

        // Parse workspace ID from cookie
        let workspaceId: string;
        try {
            const workspaceData = JSON.parse(workspaceCookie);
            workspaceId = workspaceData.workspaceId;
        } catch (e) {
            workspaceId = workspaceCookie;
        }

        if (!workspaceId) {
            setToast({ show: true, message: 'Invalid workspace data', type: 'error' });
            return;
        }

        // Get the selected plan data
        const selectedPlan = plans.find((plan: any) => plan.id === planId);
        if (!selectedPlan) {
            setToast({ show: true, message: 'Invalid plan selected', type: 'error' });
            return;
        }

        // Determine if plan is pay-as-you-go or annual
        const isPayAsYouGo = selectedPlan.payAsYouGo || false;
        const isFree = Number(selectedPlan.monthlyPrice) === 0;
        // Free plans and pay-as-you-go always monthly (isAnnual: false)
        const isAnnual = !isFree && !isPayAsYouGo && billingCycle === 'annual' && selectedPlan.annualPrice > 0;

        // Check if this is workspace billing (using workspace billing ID from config)
        const isWorkspaceSubscription = billingId === BILLING_IDS.WORKSPACE.billingId;

        // Build checkout URL with query parameters
        const queryParams = new URLSearchParams();
        queryParams.set('isAnnual', String(isAnnual));
        queryParams.set('workspaceId', workspaceId);
        queryParams.set('billingId', billingId);
        queryParams.set('planId', planId);

        // Always add currentPlanId for upgrade/downgrade
        if (currentPlanId) {
            queryParams.set('currentPlanId', currentPlanId);
        }

        // For app subscriptions, add appId
        if (!isWorkspaceSubscription) {
            let appIdToSend = appId;

            if (!appIdToSend && subscriptionData?.billing?.subscriptionPlans) {
                const matchingPlan = subscriptionData.billing.subscriptionPlans.find(
                    (plan: any) => plan.billingId === billingId
                );
                appIdToSend = matchingPlan?.appId;
            }

            if (!appIdToSend) {
                setToast({ show: true, message: 'App ID not found for this subscription', type: 'error' });
                return;
            }
            queryParams.set('appId', appIdToSend);
        }

        // Navigate to checkout page
        router.push(`/checkout?${queryParams.toString()}`);
    };

    const plans = (billingData as any)?.billing?.plans || [];
    const currentPlanIndex = plans.findIndex((plan: any) => plan.id === currentPlanId);

    return (
        <DashboardLayout className="p-6 bg-gray-50">
            {toast.show && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast({ ...toast, show: false })}
                />
            )}
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between gap-4 max-w-4xl">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => router.back()}
                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            <ArrowLeftIcon className="w-5 h-5 text-gray-600" />
                        </button>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">Choose Your Plan</h1>
                            <p className="text-sm text-gray-500 mt-1">
                                {(billingData as any)?.billing?.billingName || 'Select a plan that works best for you'}
                            </p>
                        </div>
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

                <div className={plans.length > 3 ? 'max-w-6xl' : 'max-w-4xl'}>
                    {/* Plans Grid */}
                    {isLoading ? (
                        <div className="bg-white border border-gray-200 rounded-lg p-6">
                            <div className="text-center py-12">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3"></div>
                                <p className="text-sm text-gray-500">Loading plans...</p>
                            </div>
                        </div>
                    ) : plans.length > 0 ? (
                        <div className={`grid grid-cols-1 md:grid-cols-2 ${plans.length > 3 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4`}>
                            {plans.map((plan: any, index: number) => {
                                const isCurrentPlan = plan.id === currentPlanId;
                                const canUpgrade = currentPlanIndex !== -1 && index > currentPlanIndex;
                                const canDowngrade = currentPlanIndex !== -1 && index < currentPlanIndex;

                                return (
                                    <div
                                        key={plan.id}
                                        className={`relative bg-white rounded-lg border-2 transition-all ${isCurrentPlan
                                            ? 'border-primary shadow-md'
                                            : 'border-gray-200 hover:border-gray-300'
                                            }`}
                                    >
                                        {plan.popular && (
                                            <div className="absolute -top-2 left-1/2 transform -translate-x-1/2">
                                                <span className="bg-blue-600 text-white text-xs font-medium px-2 py-1 rounded">
                                                    Popular
                                                </span>
                                            </div>
                                        )}
                                        <div className="p-4">
                                            {/* Plan Header */}
                                            <div className="flex items-center justify-between mb-2">
                                                <h3 className="text-base font-bold text-gray-900">{plan.name}</h3>
                                                {isCurrentPlan && (
                                                    <div className="bg-primary text-white rounded-full p-1">
                                                        <CheckIcon className="w-4 h-4" />
                                                    </div>
                                                )}
                                            </div>

                                            {/* Description */}
                                            <p className="text-xs text-gray-600 mb-4">{plan.description}</p>

                                            {/* Price */}
                                            <div className="mb-4">
                                                {plan.payAsYouGo ? (
                                                    <>
                                                        <p className="text-lg font-bold text-gray-900">Pay as you go</p>
                                                        <p className="text-xs text-gray-500">Base Price + usage</p>
                                                    </>
                                                ) : (plan.monthlyPrice === 0 || plan.monthlyPrice === "0") ? (
                                                    <p className="text-2xl font-bold text-gray-900">FREE</p>
                                                ) : (
                                                    <>
                                                        {billingCycle === 'annual' && plan.annualPrice && plan.annualPrice > 0 ? (
                                                            <>
                                                                <div className="flex items-baseline gap-2">
                                                                    <p className="text-2xl font-bold text-gray-900">
                                                                        ${(parseFloat(plan.annualPrice) / 12).toFixed(2)}
                                                                    </p>
                                                                    <span className="text-sm text-gray-500 line-through">
                                                                        ${parseFloat(plan.monthlyPrice).toFixed(2)}
                                                                    </span>
                                                                </div>
                                                                <p className="text-xs text-gray-500">per month (billed annually)</p>
                                                                {(() => {
                                                                    const annualSavings = (parseFloat(plan.monthlyPrice) * 12) - parseFloat(plan.annualPrice);
                                                                    const savingsPercentage = ((annualSavings / (parseFloat(plan.monthlyPrice) * 12)) * 100).toFixed(0);
                                                                    return (
                                                                        <div className="mt-1 inline-block px-2 py-0.5 bg-green-100 text-green-700 text-xs font-medium rounded">
                                                                            Save ${annualSavings.toFixed(2)} annually ({savingsPercentage}%)
                                                                        </div>
                                                                    );
                                                                })()}
                                                            </>
                                                        ) : (
                                                            <>
                                                                <p className="text-2xl font-bold text-gray-900">
                                                                    ${parseFloat(plan.monthlyPrice).toFixed(2)}
                                                                </p>
                                                                <p className="text-xs text-gray-500">per month</p>
                                                            </>
                                                        )}
                                                    </>
                                                )}
                                            </div>

                                            {/* Features */}
                                            {plan.features && plan.features.length > 0 && (
                                                <ul className="space-y-2 mb-4">
                                                    {plan.features.map((feature: any, idx: number) => (
                                                        <li key={idx} className="flex items-start gap-2">
                                                            <CheckIcon className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                                                            <div className="flex-1">
                                                                <span className="text-xs text-gray-700 block">
                                                                    {typeof feature === 'string' ? feature : feature.name}
                                                                </span>
                                                                {plan.payAsYouGo && feature.price !== undefined && (
                                                                    <span className="text-xs text-gray-500">
                                                                        ${feature.price} per {feature.unit}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}

                                            {/* Action Button */}
                                            <div className="mt-auto">
                                                {isCurrentPlan ? (
                                                    <button
                                                        disabled
                                                        className="w-full py-2 px-3 text-xs font-medium bg-gray-100 text-gray-500 rounded cursor-not-allowed"
                                                    >
                                                        Current Plan
                                                    </button>
                                                ) : canUpgrade ? (
                                                    <button
                                                        onClick={() => handlePlanAction(plan.id, 'upgrade')}
                                                        disabled={isChangingPlan}
                                                        className="w-full py-2 px-3 text-xs font-medium bg-primary text-white rounded hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                                    >
                                                        {isChangingPlan ? (
                                                            <>
                                                                <svg className="animate-spin h-3 w-3 text-white" fill="none" viewBox="0 0 24 24">
                                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                                </svg>
                                                                Upgrading...
                                                            </>
                                                        ) : (
                                                            'Upgrade'
                                                        )}
                                                    </button>
                                                ) : canDowngrade ? (
                                                    <button
                                                        onClick={() => handlePlanAction(plan.id, 'downgrade')}
                                                        disabled={isChangingPlan}
                                                        className="w-full py-2 px-3 text-xs font-medium bg-white text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                                    >
                                                        {isChangingPlan ? (
                                                            <>
                                                                <svg className="animate-spin h-3 w-3 text-gray-700" fill="none" viewBox="0 0 24 24">
                                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                                </svg>
                                                                Downgrading...
                                                            </>
                                                        ) : (
                                                            'Downgrade'
                                                        )}
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => handlePlanAction(plan.id, 'upgrade')}
                                                        disabled={isChangingPlan}
                                                        className="w-full py-2 px-3 text-xs font-medium bg-primary text-white rounded hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                                    >
                                                        {isChangingPlan ? (
                                                            <>
                                                                <svg className="animate-spin h-3 w-3 text-white" fill="none" viewBox="0 0 24 24">
                                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                                </svg>
                                                                Selecting...
                                                            </>
                                                        ) : (
                                                            'Select Plan'
                                                        )}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="bg-white border border-gray-200 rounded-lg p-6">
                            <div className="text-center py-12">
                                <p className="text-sm text-gray-500 mb-1">No plans available</p>
                                <p className="text-xs text-gray-400">Contact support for assistance</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
