"use client";

import { useEffect, useState, ReactNode, JSX } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { useBilling } from '@/shared/hooks/useBilling';
import DashboardLayout from '@/shared/layouts/DashboardLayout';
import { HiOutlineArrowLeft as ArrowLeftIcon, HiOutlineCheck as CheckIcon } from 'react-icons/hi2';
import { BILLING_IDS } from '@/shared/config/billing';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';
import { getAuthToken } from '@/shared/utils/auth';
import Cookies from 'js-cookie';
import { useToast } from '@/shared/components/alerts';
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
    const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);
    const [isCanceling, setIsCanceling] = useState(false);
    const [currentSubscriptionPlan, setCurrentSubscriptionPlan] = useState<any>(null);
    const toast = useToast();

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
            toast.error('Workspace required', {
                description: 'Please select a workspace first.'
            });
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
            toast.error('Invalid workspace', {
                description: 'Workspace data not found.'
            });
            return;
        }

        // Get the selected plan data
        const selectedPlan = plans.find((plan: any) => plan.id === planId);
        if (!selectedPlan) {
            toast.error('Invalid plan', {
                description: 'The selected plan was not found.'
            });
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

        // For app/project subscriptions, add appId or projectId
        if (!isWorkspaceSubscription) {
            let appIdToSend = appId;
            let projectIdToSend = null;

            if (!appIdToSend && subscriptionData?.billing?.subscriptionPlans) {
                const matchingPlan = subscriptionData.billing.subscriptionPlans.find(
                    (plan: any) => plan.billingId === billingId
                );
                appIdToSend = matchingPlan?.appId;
                projectIdToSend = matchingPlan?.projectId;
            }

            if (!appIdToSend && !projectIdToSend) {
                toast.error('App/Project ID missing', {
                    description: 'App or Project ID not found for this subscription.'
                });
                return;
            }

            if (projectIdToSend) {
                queryParams.set('projectId', projectIdToSend);
            } else if (appIdToSend) {
                queryParams.set('appId', appIdToSend);
            }
        }

        // Navigate to checkout page
        router.push(`/checkout?${queryParams.toString()}`);
    };

    const handleCancelClick = () => {
        const workspaceCookie = Cookies.get('pepcut_selected_workspace');
        if (!workspaceCookie) {
            toast.error('Workspace required', {
                description: 'Please select a workspace first.'
            });
            return;
        }

        // Find the matching subscription plan for this billing ID
        const matchingPlan = subscriptionData?.billing?.subscriptionPlans?.find(
            (plan: any) => plan.billingId === billingId
        );

        if (!matchingPlan) {
            toast.error('Plan not found', {
                description: 'Could not find the subscription plan to cancel.'
            });
            return;
        }

        setCurrentSubscriptionPlan(matchingPlan);
        setIsCancelConfirmOpen(true);
    };

    const handleConfirmCancel = async () => {
        setIsCanceling(true);

        try {
            const workspaceCookie = Cookies.get('pepcut_selected_workspace');
            if (!workspaceCookie) {
                toast.error('Invalid workspace', {
                    description: 'Workspace ID not found.'
                });
                setIsCanceling(false);
                return;
            }

            const workspaceData = JSON.parse(workspaceCookie) as { workspaceId: string };
            const workspaceId = workspaceData.workspaceId;

            if (!workspaceId) {
                toast.error('Invalid workspace', {
                    description: 'Workspace ID not found.'
                });
                setIsCanceling(false);
                return;
            }

            // Prepare request body based on available ID (appId or projectId)
            let requestBody: any = {
                workspaceId
            };

            if (currentSubscriptionPlan?.appId) {
                requestBody.appId = currentSubscriptionPlan.appId;
            } else if (currentSubscriptionPlan?.projectId) {
                requestBody.projectId = currentSubscriptionPlan.projectId;
            } else {
                toast.error('Invalid plan', {
                    description: 'App or Project ID not found for this subscription.'
                });
                setIsCanceling(false);
                return;
            }

            // Call UNINSTALL_APP API
            const token = getAuthToken();
            const response = await apiClient.post(API_ENDPOINTS.UNINSTALL_APP, requestBody, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            if (response.data.success) {
                toast.success('Plan canceled', {
                    description: 'Your subscription has been successfully canceled.'
                });
                setIsCancelConfirmOpen(false);
                setCurrentSubscriptionPlan(null);
                // Navigate to billing page after a short delay
                setTimeout(() => {
                    router.push('/dashboard/billing');
                }, 1000);
            }
        } catch (error: any) {
            toast.error('Cancellation failed', {
                description: error.response?.data?.message || error.message || 'Failed to cancel subscription.'
            });
        } finally {
            setIsCanceling(false);
        }
    };

    const plans = (billingData as any)?.billing?.plans || [];
    const currentPlanIndex = plans.findIndex((plan: any) => plan.id === currentPlanId);

    // Check if there's a free plan (exclude pay-as-you-go)
    const hasFreePlan = plans.some((plan: any) => !plan.payAsYouGo && (Number(plan.monthlyPrice) === 0));

    const getFeatureKeyFromName = (name: string) => {
        if (!name) return '';
        const lowerName = name.toLowerCase();
        if (lowerName.includes('storage')) return 'Storage';
        if (lowerName.includes('transfer files')) return 'Transfer files';
        if (name.includes('CMS Items')) return 'CMS Items';
        if (name.includes('Collections')) return 'Collections';
        if (name.includes('API Support')) return 'API Support';
        if (name.includes('Item Validation')) return 'Item Validation';
        if (name.includes('Authentication')) return 'Authentication';
        if (name.includes('Private Items')) return 'Private Items';
        return name;
    };

    const masterFeatureList: { key: string, name: string }[] = [];
    if (plans && plans.length > 0) {
        const masterFeatureKeys = new Set<string>();

        const allPlansFeatures = plans.flatMap((plan: any) => plan.features || []);

        allPlansFeatures.forEach((f: any) => {
            const featureName = typeof f === 'string' ? f : f.name;
            const key = getFeatureKeyFromName(featureName);
            if (!masterFeatureKeys.has(key)) {
                masterFeatureList.push({ key, name: featureName });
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
        <DashboardLayout className="p-6 bg-gray-50">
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
                                            <div className="flex items-center justify-between mb-0">
                                                <h3 className="text-base font-bold text-gray-900">{plan.name}</h3>
                                                {isCurrentPlan && (
                                                    <div className="bg-primary text-white rounded-full p-1">
                                                        <CheckIcon className="w-4 h-4" />
                                                    </div>
                                                )}
                                            </div>

                                            {/* Description */}
                                            <p className="text-xs text-gray-600 mb-1">{plan.description}</p>

                                            {/* Price */}
                                            <div className="mb-2">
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
                                                                        ${(parseFloat(plan.annualPrice) / 12).toFixed(2)}<span className="text-sm font-bold text-gray-900">/mo</span>
                                                                    </p>
                                                                    <span className="text-sm text-gray-500 line-through">
                                                                        ${parseFloat(plan.monthlyPrice).toFixed(2)}/mo
                                                                    </span>
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <div className="flex items-baseline gap-2">
                                                                    <p className="text-2xl font-bold text-gray-900">
                                                                        ${parseFloat(plan.monthlyPrice).toFixed(2)}<span className="text-sm font-bold text-gray-900">/mo</span>
                                                                    </p>
                                                                </div>
                                                            </>
                                                        )}
                                                    </>
                                                )}
                                            </div>

                                            {/* Features */}
                                            <ul className="space-y-2 mb-4">
                                                {((): JSX.Element[] => {
                                                    const planFeatureMap = new Map<string, string>();
                                                    plan.features?.forEach((f: any) => {
                                                        const featureName = typeof f === 'string' ? f : f.name;
                                                        planFeatureMap.set(getFeatureKeyFromName(featureName), featureName);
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

                {/* Cancel Button - Only show if no free plan exists */}
                {!hasFreePlan && (
                    <div className={plans.length > 3 ? 'max-w-6xl' : 'max-w-4xl'}>
                        <div className="bg-white rounded-lg border-2 border-gray-200 p-4 flex items-center justify-between">
                            <div className="flex-1">
                                <h3 className="text-base font-bold text-gray-900">Cancel Plan</h3>
                                <p className="text-xs text-gray-600 mt-1">Remove your current subscription and stop payments</p>
                            </div>
                            <button
                                onClick={handleCancelClick}
                                disabled={isCanceling}
                                className="px-6 py-2 ml-4 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isCanceling ? 'Canceling...' : 'Cancel'}
                            </button>
                        </div>
                    </div>
                )}

                {/* Cancel Confirmation Modal */}
                {isCancelConfirmOpen && currentSubscriptionPlan && (
                    <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
                            <h2 className="text-lg font-bold text-gray-900 mb-2">Cancel Subscription?</h2>
                            <p className="text-sm text-gray-600 mb-4">
                                Are you sure you want to cancel this subscription?
                                {currentSubscriptionPlan?.nextBillingDate && (
                                    <span className="block mt-2 font-medium text-gray-900">
                                        Your access will remain until {new Date(currentSubscriptionPlan.nextBillingDate).toLocaleDateString()}
                                    </span>
                                )}
                                {currentSubscriptionPlan?.oldPlanBillingDateEnd && !currentSubscriptionPlan?.nextBillingDate && (
                                    <span className="block mt-2 font-medium text-gray-900">
                                        Your access will remain until {new Date(currentSubscriptionPlan.oldPlanBillingDateEnd).toLocaleDateString()}
                                    </span>
                                )}
                            </p>
                            <div className="flex gap-3 justify-end">
                                <button
                                    onClick={() => {
                                        setIsCancelConfirmOpen(false);
                                        setCurrentSubscriptionPlan(null);
                                    }}
                                    disabled={isCanceling}
                                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Keep Plan
                                </button>
                                <button
                                    onClick={handleConfirmCancel}
                                    disabled={isCanceling}
                                    className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                >
                                    {isCanceling ? (
                                        <>
                                            <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            <span>Canceling...</span>
                                        </>
                                    ) : (
                                        'Yes, Cancel Plan'
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}
