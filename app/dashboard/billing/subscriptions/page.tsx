"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { useWorkspaces } from '@/shared/hooks/useWorkspaces';
import { useSubscription } from '@/shared/hooks/useSubscription';
import { useMultipleBilling } from '@/shared/hooks/useMultipleBilling';
import DashboardLayout from '@/shared/layouts/DashboardLayout';
import { HiOutlineArrowLeft as ArrowLeftIcon } from 'react-icons/hi2';
import React from 'react';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';
import { useToast } from '@/shared/components/alerts';

export default function AllSubscriptionsPage() {
    const router = useRouter();
    const { success, error } = useToast();
    const { data: workspacesData } = useWorkspaces();
    const [selectedWorkspace, setSelectedWorkspace] = useState<any>(null);
    const { data: subscriptionData, isLoading: loadingSubscription, refetch: refetchSubscription } = useSubscription(selectedWorkspace?.subscriptionId);
    const [isReactivating, setIsReactivating] = useState<string | null>(null);

    // Collect all billing IDs from subscription plans only
    const billingIds = React.useMemo(() => {
        const ids: string[] = [];

        // Add billing IDs from subscription plans only (exclude workspace)
        if (subscriptionData?.billing?.subscriptionPlans) {
            subscriptionData.billing.subscriptionPlans.forEach((plan: any) => {
                if (plan.billingId) ids.push(plan.billingId);
                if (plan.planId) ids.push(plan.planId);
            });
        }

        return ids;
    }, [subscriptionData]);

    const { data: multipleBillingData, isLoading: loadingMultipleBilling } = useMultipleBilling(billingIds);

    const displayableBillings = React.useMemo(() => {
        if (!multipleBillingData?.billings) return [];
        return multipleBillingData.billings.filter((billing: any) => {
            if (billing.plans && billing.plans.length === 1) {
                const singlePlan = billing.plans[0];
                if (singlePlan.monthlyPrice === 0 && (singlePlan.annualPrice === 0 || !singlePlan.annualPrice) && !singlePlan.payAsYouGo) {
                    return false;
                }
            }
            return true;
        });
    }, [multipleBillingData]);

    const validSubscriptionPlans = React.useMemo(() => {
        if (!subscriptionData?.billing?.subscriptionPlans) return [];
        return subscriptionData.billing.subscriptionPlans.filter((subscriptionPlan: any) => {
            // Exclude one-time payment plans (they are service purchases, not subscriptions)
            if (subscriptionPlan.oneTime === true) return false;

            const billing = displayableBillings.find((b: any) => b.billingId === subscriptionPlan.billingId || b.billingId === subscriptionPlan.planId);
            if (!billing) return false;
            const currentPlanId = subscriptionPlan?.planId || billing.plans[0]?.id;
            const activePlan = billing.plans.find((plan: any) => plan.id === currentPlanId) || billing.plans[0];

            // Also exclude if the actual plan has oneTime: true
            if (activePlan?.oneTime === true) return false;

            return !!activePlan;
        });
    }, [subscriptionData?.billing?.subscriptionPlans, displayableBillings]);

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

    const handleUpgrade = (billingId: string, planId: string) => {
        // Navigate to plans selection page
        router.push(`/dashboard/billing/plans/${billingId}?planId=${planId}`);
    };

    const handleReactivate = async (plan: any) => {
        if (!selectedWorkspace?.workspaceId) return;

        setIsReactivating(plan.billingId);
        try {
            const payload: any = {
                workspaceId: selectedWorkspace.workspaceId,
                billingId: plan.billingId
            };

            if (plan.appId) payload.appId = plan.appId;
            if (plan.projectId) payload.projectId = plan.projectId;

            const response = await apiClient.post(API_ENDPOINTS.REACTIVATE_APP, payload);

            if (response.data.success) {
                success('Subscription reactivated successfully');
                refetchSubscription();
            }
        } catch (err: any) {
            console.error('Failed to reactivate subscription:', err);
            error(err.response?.data?.message || 'Failed to reactivate subscription');
        } finally {
            setIsReactivating(null);
        }
    };

    return (
        <DashboardLayout className="p-6 bg-gray-50">
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => router.back()}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                        <ArrowLeftIcon className="w-5 h-5 text-gray-600" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">All Subscription Plans</h1>
                        <p className="text-sm text-gray-500 mt-1">
                            {validSubscriptionPlans.length || 0} {validSubscriptionPlans.length === 1 ? 'subscription' : 'subscriptions'}
                        </p>
                    </div>
                </div>

                <div className='max-w-4xl'>
                    {/* Subscriptions Grid */}
                    {loadingMultipleBilling || loadingSubscription ? (
                        <div className="bg-white border border-gray-200 rounded-lg p-6">
                            <div className="text-center py-12">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3"></div>
                                <p className="text-sm text-gray-500">Loading subscriptions...</p>
                            </div>
                        </div>
                    ) : validSubscriptionPlans.length > 0 ? (
                        <div className="space-y-4">
                            {validSubscriptionPlans.map((subscriptionPlan: any, index: number) => {
                                // Find matching plan from multipleBillingData
                                const billing = displayableBillings.find((b: any) => b.billingId === subscriptionPlan.billingId || b.billingId === subscriptionPlan.planId);
                                if (!billing) return null;

                                // Get current plan from billing.plans array
                                const targetPlanId = subscriptionPlan?.planId || billing.plans[0]?.id;

                                const currentPlan = billing.plans?.find?.(
                                    (plan: any) => plan.id === targetPlanId
                                ) || billing.plans?.[0];

                                // Determine if subscription is annual
                                const isAnnual = subscriptionPlan?.isAnnual || false;

                                // Determine if it can be reactivated
                                const validUntil = subscriptionPlan?.oldPlanBillingDateEnd || subscriptionPlan?.nextBillingDate;
                                const canReactivate = subscriptionPlan && !subscriptionPlan.isActive && validUntil && new Date(validUntil) > new Date();

                                // Check if there are multiple subscriptions with this billingId
                                const hasMultiple = (subscriptionData?.billing?.subscriptionPlans?.filter((p: any) => p.billingId === subscriptionPlan.billingId) ?? []).length > 1;

                                // Find project or app name if applicable
                                let projectName = null;
                                if (hasMultiple && selectedWorkspace) {
                                    if (subscriptionPlan.projectId) {
                                        const project = selectedWorkspace.websites?.find((w: any) => w.id === subscriptionPlan.projectId);
                                        if (project?.name) projectName = project.name;
                                    } else if (subscriptionPlan.appId) {
                                        const app = selectedWorkspace.apps?.find((a: any) => a.id === subscriptionPlan.appId);
                                        if (app?.name) projectName = app.name;
                                    }
                                }

                                return (
                                    <div key={`${billing.billingId}-${currentPlan?.id}-${subscriptionPlan.projectId || subscriptionPlan.appId || index}`} className="bg-white border border-gray-200 rounded-lg p-4">
                                        <div className="flex items-center justify-between">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h3 className="text-base font-bold text-gray-900">
                                                        {subscriptionPlan?.name || currentPlan?.name || billing.planName || 'Plan'}
                                                    </h3>
                                                    <span className="text-xs font-medium text-primary bg-blue-50 px-2 py-1 rounded">
                                                        {isAnnual ? 'Annually' : 'Monthly'}
                                                    </span>
                                                    {subscriptionPlan && !subscriptionPlan.isActive && (
                                                        <span className="text-xs font-medium px-2 py-1 rounded bg-red-100 text-red-700">
                                                            Cancelled
                                                        </span>
                                                    )}
                                                </div>
                                                {billing.billingName && (
                                                    <p className="text-xs text-gray-500 mb-1">
                                                        {billing.billingName}
                                                    </p>
                                                )}

                                                {/* Show Project ID or App ID if there are multiple with the same billing ID */}
                                                {hasMultiple && (subscriptionPlan.projectId || subscriptionPlan.appId) && (
                                                    <p className="text-xs text-gray-500 mt-1 font-mono">
                                                        {projectName ? `Project: ${projectName}` : `Project ID: ${subscriptionPlan.projectId || subscriptionPlan.appId}`}
                                                    </p>
                                                )}

                                                {subscriptionPlan && !subscriptionPlan.isActive && subscriptionPlan.oldPlanBillingDateEnd && (
                                                    <p className="text-xs text-red-600 mt-1 font-medium">
                                                        Valid until {new Date(subscriptionPlan.oldPlanBillingDateEnd).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                                    </p>
                                                )}
                                                {subscriptionPlan && !subscriptionPlan.isActive && subscriptionPlan.nextBillingDate && !subscriptionPlan.oldPlanBillingDateEnd && (
                                                    <p className="text-xs text-red-600 mt-1 font-medium">
                                                        Valid until {new Date(subscriptionPlan.nextBillingDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-6 ml-4">
                                                <div className="text-right">
                                                    {(() => {
                                                        // Try to get price from multiple sources (use isAnnual to determine which price)
                                                        const price = billing.amount ??
                                                            (isAnnual
                                                                ? (currentPlan?.annualPrice ?? subscriptionPlan?.annualPrice)
                                                                : (currentPlan?.monthlyPrice ?? subscriptionPlan?.monthlyPrice));

                                                        if (price !== undefined && price !== null) {
                                                            if (price === 0) {
                                                                return <p className="text-2xl font-bold text-gray-900">Free</p>;
                                                            } else {
                                                                return (
                                                                    <>
                                                                        <p className="text-2xl font-bold text-gray-900">
                                                                            ${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                                        </p>
                                                                        <p className="text-xs text-gray-500">
                                                                            per {isAnnual ? 'year' : 'month'}
                                                                        </p>
                                                                    </>
                                                                );
                                                            }
                                                        } else if (currentPlan?.payAsYouGo) {
                                                            return <p className="text-sm font-medium text-gray-900">Pay as you go</p>;
                                                        } else {
                                                            return <p className="text-sm font-medium text-gray-900">Custom Pricing</p>;
                                                        }
                                                    })()}
                                                </div>
                                                {canReactivate ? (
                                                    <button
                                                        onClick={() => handleReactivate(subscriptionPlan)}
                                                        disabled={isReactivating === billing.billingId}
                                                        className="px-4 py-2 text-sm font-medium bg-green-600 text-white rounded hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                    >
                                                        {isReactivating === billing.billingId ? 'Reactivating...' : 'Reactivate'}
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => handleUpgrade(billing.billingId, currentPlan?.id || '')}
                                                        disabled={subscriptionPlan && !subscriptionPlan.isActive}
                                                        className="px-4 py-2 text-sm font-medium bg-primary text-white rounded hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                                                    >
                                                        {subscriptionPlan && !subscriptionPlan.isActive ? 'Cancelled' : 'Change Plan'}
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
                                <p className="text-sm text-gray-500 mb-1">No subscription plans found</p>
                                <p className="text-xs text-gray-400">Contact support to add a subscription plan</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
