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

export default function AllSubscriptionsPage() {
    const router = useRouter();
    const { data: workspacesData } = useWorkspaces();
    const [selectedWorkspace, setSelectedWorkspace] = useState<any>(null);
    const { data: subscriptionData, isLoading: loadingSubscription } = useSubscription(selectedWorkspace?.subscriptionId);

    // Collect all billing IDs from workspace and subscription
    const billingIds = React.useMemo(() => {
        const ids: string[] = [];

        // Add workspace billing ID
        if (subscriptionData?.billing?.workspaceBilling?.billingId) {
            ids.push(subscriptionData.billing.workspaceBilling.billingId);
        }

        // Add billing IDs from subscription plans
        if (subscriptionData?.billing?.subscriptionPlans) {
            subscriptionData.billing.subscriptionPlans.forEach((plan: any) => {
                if (plan.billingId) ids.push(plan.billingId);
                if (plan.planId) ids.push(plan.planId);
            });
        }

        // Add workspace billingID and planID
        if (selectedWorkspace?.billingID) {
            ids.push(selectedWorkspace.billingID);
        }
        if (selectedWorkspace?.planID) {
            ids.push(selectedWorkspace.planID);
        }

        return ids;
    }, [subscriptionData, selectedWorkspace]);

    const { data: multipleBillingData, isLoading: loadingMultipleBilling } = useMultipleBilling(billingIds);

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
                            {multipleBillingData?.billings?.filter((billing) => {
                                // Always show workspace billing
                                if (billing.billingId === subscriptionData?.billing?.workspaceBilling?.billingId) {
                                    return true;
                                }
                                // For app subscriptions, check if isActive is true
                                const subscriptionPlan = subscriptionData?.billing?.subscriptionPlans?.find(
                                    (plan: any) => plan.billingId === billing.billingId || plan.planId === billing.billingId
                                );
                                return subscriptionPlan?.isActive === true;
                            }).length || 0} active {(multipleBillingData?.billings?.filter((billing) => {
                                // Always show workspace billing
                                if (billing.billingId === subscriptionData?.billing?.workspaceBilling?.billingId) {
                                    return true;
                                }
                                // For app subscriptions, check if isActive is true
                                const subscriptionPlan = subscriptionData?.billing?.subscriptionPlans?.find(
                                    (plan: any) => plan.billingId === billing.billingId || plan.planId === billing.billingId
                                );
                                return subscriptionPlan?.isActive === true;
                            }).length || 0) === 1 ? 'subscription' : 'subscriptions'}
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
                    ) : multipleBillingData?.billings && multipleBillingData.billings.length > 0 ? (
                        <div className="space-y-4">
                            {multipleBillingData.billings
                                .filter((billing) => {
                                    // Always show workspace billing
                                    if (billing.billingId === subscriptionData?.billing?.workspaceBilling?.billingId) {
                                        return true;
                                    }
                                    // For app subscriptions, check if isActive is true
                                    const subscriptionPlan = subscriptionData?.billing?.subscriptionPlans?.find(
                                        (plan: any) => plan.billingId === billing.billingId || plan.planId === billing.billingId
                                    );
                                    return subscriptionPlan?.isActive === true;
                                })
                                .map((billing) => {
                                // Find matching plan from subscription data
                                const workspacePlan = subscriptionData?.billing?.subscriptionPlans?.find(
                                    (plan: any) => plan.billingId === billing.billingId || plan.planId === billing.billingId
                                );

                                // Get current plan from billing.plans array
                                // For workspace billing, use workspaceBilling.planId
                                // For app subscriptions, use the planId from the subscriptionPlan
                                const isWorkspaceBilling = billing.billingId === subscriptionData?.billing?.workspaceBilling?.billingId;
                                const targetPlanId = isWorkspaceBilling 
                                    ? subscriptionData?.billing?.workspaceBilling?.planId
                                    : workspacePlan?.planId;
                                
                                const currentPlan = billing.plans?.find?.(
                                    (plan: any) => plan.id === targetPlanId
                                ) || billing.plans?.[0];

                                // Determine if subscription is annual based on the specific subscription
                                // For workspace billing, use workspaceBilling.annualy
                                // For app subscriptions, use isAnnual from the subscriptionPlan
                                const isAnnual = isWorkspaceBilling
                                    ? subscriptionData?.billing?.workspaceBilling?.annualy || false
                                    : workspacePlan?.isAnnual || false;

                                return (
                                    <div key={billing.billingId} className="bg-white border border-gray-200 rounded-lg p-4">
                                        <div className="flex items-center justify-between">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h3 className="text-base font-bold text-gray-900">
                                                        {workspacePlan?.name || currentPlan?.name || billing.planName || 'Plan'}
                                                    </h3>
                                                    <span className="text-xs font-medium text-primary bg-blue-50 px-2 py-1 rounded">
                                                        {isAnnual ? 'Annually' : 'Monthly'}
                                                    </span>
                                                </div>
                                                {billing.billingName && (
                                                    <p className="text-xs text-gray-500 mb-1">
                                                        {billing.billingName}
                                                    </p>
                                                )}
                                                {(workspacePlan?.description || currentPlan?.description) && (
                                                    <p className="text-xs text-gray-600">
                                                        {workspacePlan?.description || currentPlan?.description}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-6 ml-4">
                                                <div className="text-right">
                                                    {(() => {
                                                        // Try to get price from multiple sources (use isAnnual to determine which price)
                                                        const price = billing.amount ??
                                                            (isAnnual
                                                                ? (currentPlan?.annualPrice ?? workspacePlan?.annualPrice)
                                                                : (currentPlan?.monthlyPrice ?? workspacePlan?.monthlyPrice));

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
                                                                            per {isAnnual ? 'year' : 'monthly'}
                                                                        </p>
                                                                    </>
                                                                );
                                                            }
                                                        } else {
                                                            return <p className="text-sm font-medium text-gray-900">Custom Pricing</p>;
                                                        }
                                                    })()}
                                                </div>
                                                <button
                                                    onClick={() => handleUpgrade(billing.billingId, currentPlan?.id || '')}
                                                    className="px-4 py-2 text-sm font-medium bg-primary text-white rounded hover:opacity-90 transition-opacity"
                                                >
                                                    Upgrade
                                                </button>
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
