"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import { useSubscription } from "@/shared/hooks/useSubscription";
import { useMultipleBilling } from "@/shared/hooks/useMultipleBilling";
import BillingSkeleton from "@/shared/components/skeletons/BillingSkeleton";
import Cookies from "js-cookie";
import {
    HiOutlineChartBar as ChartBarIcon,
    HiOutlineCreditCard as CreditCardIcon,
    HiOutlineCheckCircle as CheckCircleIcon,
    HiOutlineXCircle as XCircleIcon,
    HiOutlineExclamationCircle as ExclamationCircleIcon,
    HiOutlineCalendar as CalendarIcon,
    HiOutlineCurrencyDollar as CurrencyDollarIcon,
} from 'react-icons/hi2';
import BudgetModal from './popups/BudgetModal';
import ManagePaymentModal from './popups/ManagePaymentModal';
import { API_ENDPOINTS, apiClient } from "@/shared/config/api";
import { useToast } from '@/shared/components/alerts';

interface PaymentDue {
    id: string;
    description: string;
    amount: number;
    dueDate: string;
}

export default function BillingPage() {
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

    const [showAllPaymentMethods, setShowAllPaymentMethods] = useState(false);
    const [showAllPaymentHistory, setShowAllPaymentHistory] = useState(false);
    const [showBudgetModal, setShowBudgetModal] = useState(false);
    const [monthlyBudget, setMonthlyBudget] = useState(0);
    const [budgetAmount, setBudgetAmount] = useState('');
    const [budgetActions, setBudgetActions] = useState({
        sendEmail: true,
        sendNotification: true,
        pauseServices: false,
        alertThreshold: 80
    });
    const [budgetLoading, setBudgetLoading] = useState(false);
    const [showAddPaymentModal, setShowAddPaymentModal] = useState(false);
    const [showManagePaymentModal, setShowManagePaymentModal] = useState(false);
    const [paymentMethodLoading, setPaymentMethodLoading] = useState<string | undefined>(undefined);
    const [openedFromManage, setOpenedFromManage] = useState(false);
    const [newPaymentMethod, setNewPaymentMethod] = useState({
        cardholderName: '',
        setAsDefault: false
    });
    const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
    const [loadingPaymentHistory, setLoadingPaymentHistory] = useState(false);

    // Get real data from subscription API
    const credits = subscriptionData?.billing?.availableCredits || 0;
    const thisMonthCost = subscriptionData?.billing?.monthToDateCost || 0;

    // Get budget data from API
    const apiBudget = subscriptionData?.billing?.monthlyBudget?.amount || 0;
    const apiBudgetActions = subscriptionData?.billing?.monthlyBudget?.actions || null;

    // Transform real payment methods data and add Account Credits at the top
    const realPaymentMethods = [
        // Always add Account Credits first
        {
            id: '0',
            type: 'Account Credits',
            last4: '',
            expiry: '',
            isDefault: subscriptionData?.billing?.paymentMethods?.every(pm => !pm.default) ?? false,
            isSecondary: false,
            token: ''
        },
        // Then add other payment methods from API
        ...(subscriptionData?.billing?.paymentMethods?.map((pm, index) => ({
            id: (index + 1).toString(),
            type: pm.cardType?.charAt(0).toUpperCase() + pm.cardType?.slice(1) || 'Card',
            last4: pm.last4,
            expiry: `${pm.expiryMonth}/${pm.expiryYear}`,
            isDefault: pm.default,
            isSecondary: pm.secondary,
            token: pm.token || ''
        })) || [])
    ];

    const [paymentMethods, setPaymentMethods] = useState(realPaymentMethods);

    // Update payment methods when subscription data changes
    useEffect(() => {
        const transformed = [
            // Always add Account Credits first
            {
                id: '0',
                type: 'Account Credits',
                last4: '',
                expiry: '',
                isDefault: subscriptionData?.billing?.paymentMethods?.every(pm => !pm.default) ?? false,
                isSecondary: false,
                token: ''
            },
            // Then add other payment methods from API
            ...(subscriptionData?.billing?.paymentMethods?.map((pm, index) => ({
                id: (index + 1).toString(),
                type: pm.cardType?.charAt(0).toUpperCase() + pm.cardType?.slice(1) || 'Card',
                last4: pm.last4,
                expiry: `${pm.expiryMonth}/${pm.expiryYear}`,
                isDefault: pm.default,
                isSecondary: pm.secondary,
                token: pm.token || ''
            })) || [])
        ];
        setPaymentMethods(transformed);
    }, [subscriptionData]);

    const [costBreakdown] = useState([
        { name: 'Compute', cost: 25.30, percentage: 53 },
        { name: 'Storage', cost: 12.50, percentage: 26 },
        { name: 'Bandwidth', cost: 7.00, percentage: 15 },
        { name: 'Other', cost: 3.00, percentage: 6 }
    ]);

    const [monthlyCosts] = useState([
        { month: 'Jan', cost: 45.20 },
        { month: 'Feb', cost: 0 },
        { month: 'Mar', cost: 48.50 },
        { month: 'Apr', cost: 51.30 },
        { month: 'May', cost: 49.90 },
        { month: 'Jun', cost: 52.40 },
        { month: 'Jul', cost: 47.60 },
        { month: 'Aug', cost: 50.20 },
        { month: 'Sep', cost: 46.80 },
        { month: 'Oct', cost: 48.90 },
        { month: 'Nov', cost: 44.70 },
        { month: 'Dec', cost: 47.80 }
    ]);



    // Transform payment due data
    const paymentDue: PaymentDue[] = subscriptionData?.billing?.workspaceBilling?.paymentDue?.due ? [
        {
            id: '1',
            description: `Payment Due - ${new Date(subscriptionData.billing.workspaceBilling.paymentDue.periodStart).toLocaleDateString()} to ${new Date(subscriptionData.billing.workspaceBilling.paymentDue.periodEnd).toLocaleDateString()}`,
            amount: subscriptionData.billing.workspaceBilling.paymentDue.amount,
            dueDate: subscriptionData.billing.workspaceBilling.paymentDue.dueDate
        }
    ] : [];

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

    // Sync budget data from API
    useEffect(() => {
        if (subscriptionData?.billing?.monthlyBudget) {
            const budget = subscriptionData.billing.monthlyBudget;
            // Only set budget if it has a budget property with a value
            if (budget.budget && budget.budget > 0) {
                setMonthlyBudget(budget.budget);
                if (budget.threshold !== undefined || budget.sendEmail !== undefined || budget.pauseServices !== undefined) {
                    setBudgetActions({
                        sendEmail: budget.sendEmail ?? true,
                        sendNotification: budget.sendNotification ?? true,
                        pauseServices: budget.pauseServices ?? false,
                        alertThreshold: budget.threshold ?? 80
                    });
                }
            } else {
                // Empty budget object or no amount - reset to 0
                setMonthlyBudget(0);
            }
        }
    }, [subscriptionData]);

    // Fetch payment history from API
    useEffect(() => {
        const fetchPaymentHistory = async () => {
            if (!selectedWorkspace?.workspaceId) return;

            setLoadingPaymentHistory(true);
            try {
                const response = await apiClient.get(API_ENDPOINTS.PAYMENT_HISTORY(selectedWorkspace.workspaceId));
                if (response.data?.success && response.data?.payments) {
                    const sortedPayments = response.data.payments.sort((a: any, b: any) =>
                        new Date(b.paidOn).getTime() - new Date(a.paidOn).getTime()
                    );
                    setPaymentHistory(sortedPayments);
                }
            } catch (error) {
                console.error('Error fetching payment history:', error);
                setPaymentHistory([]);
            } finally {
                setLoadingPaymentHistory(false);
            }
        };

        fetchPaymentHistory();
    }, [selectedWorkspace?.workspaceId]);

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

    const handleSetBudget = async () => {
        // Determine if creating new budget or updating existing
        const isEdit = monthlyBudget > 0;

        // In edit mode, allow empty budgetAmount (use existing budget)
        // In create mode, require budgetAmount
        if (!isEdit && (!budgetAmount || parseFloat(budgetAmount) <= 0)) {
            return;
        }

        setBudgetLoading(true);
        try {
            const billingId = selectedWorkspace?.subscriptionId;
            if (!billingId) {
                console.error('No billing ID found');
                return;
            }

            // Use budgetAmount if provided, otherwise use existing monthlyBudget
            const finalBudget = budgetAmount && parseFloat(budgetAmount) > 0
                ? parseFloat(budgetAmount)
                : monthlyBudget;

            if (isEdit) {
                // PUT - Edit existing budget (only budget and threshold)
                const payload = {
                    budget: finalBudget,
                    threshold: budgetActions.alertThreshold
                };
                await apiClient.put(API_ENDPOINTS.BUDGET(billingId), payload);
            } else {
                // POST - Create new budget (full payload)
                const payload = {
                    budget: finalBudget,
                    sendEmail: budgetActions.sendEmail,
                    pauseServices: budgetActions.pauseServices,
                    threshold: budgetActions.alertThreshold
                };
                await apiClient.post(API_ENDPOINTS.BUDGET(billingId), payload);
            }

            // Update local state
            setMonthlyBudget(finalBudget);
            setShowBudgetModal(false);
            setBudgetAmount('');

            // Refetch subscription data to get updated budget
            await refetchSubscription();
        } catch (error) {
            console.error('Error setting budget:', error);
        } finally {
            setBudgetLoading(false);
        }
    };

    const handleRemoveBudget = async () => {
        setBudgetLoading(true);
        try {
            const billingId = selectedWorkspace?.subscriptionId;
            if (!billingId) {
                console.error('No billing ID found');
                return;
            }

            // DELETE budget
            await apiClient.delete(API_ENDPOINTS.BUDGET(billingId));

            // Reset local state
            setMonthlyBudget(0);
            setBudgetAmount('');
            setBudgetActions({
                sendEmail: true,
                sendNotification: true,
                pauseServices: false,
                alertThreshold: 80
            });

            // Refetch subscription data
            await refetchSubscription();
        } catch (error) {
            console.error('Error removing budget:', error);
        } finally {
            setBudgetLoading(false);
        }
    };

    const handleAddPaymentMethod = async (token: string) => {
        // Integrate with 2Checkout using the token
        try {
            console.log('2Checkout Token:', token);

            // TODO: Call backend API to save payment method with token
            // The backend will use the token to get card details from 2Checkout

            const newMethod = {
                id: Date.now().toString(),
                type: 'Card', // Backend will determine the actual card type
                last4: '****', // Backend will provide this from 2Checkout
                expiry: 'MM/YY', // Backend will provide this from 2Checkout
                isDefault: newPaymentMethod.setAsDefault,
                isSecondary: false,
                token: token
            };

            if (newPaymentMethod.setAsDefault) {
                setPaymentMethods(prev => [
                    ...prev.map(m => ({ ...m, isDefault: false })),
                    newMethod
                ]);
            } else {
                setPaymentMethods(prev => [...prev, newMethod]);
            }

            setShowAddPaymentModal(false);
            setOpenedFromManage(false);
            setNewPaymentMethod({
                cardholderName: '',
                setAsDefault: false
            });
        } catch (error) {
            console.error('Error adding payment method:', error);
            // Error will be shown in the modal
        }
    };

    const handleSetDefaultPayment = async (methodId: string) => {
        setPaymentMethodLoading(methodId);
        try {
            const subscriptionId = subscriptionData?.billing?.subscriptionId;
            if (!subscriptionId) {
                console.error('No subscription ID found');
                return;
            }

            const method = paymentMethods.find(m => m.id === methodId);
            if (!method) return;

            // If the method is currently secondary, remove secondary first
            if (method.isSecondary) {
                const removeSecondaryPayload: any = {
                    subscriptionId,
                    token: methodId === '0' ? '' : method.token,
                    remove: true
                };
                await apiClient.post(API_ENDPOINTS.SET_SECONDARY_PAYMENT_METHOD, removeSecondaryPayload);
            }

            // Now set as default
            let payload: any = {
                subscriptionId
            };

            // If setting account credits as default
            if (methodId === '0') {
                payload.type = 'credits';
            } else {
                // If setting a payment card as default
                payload.type = 'payment';
                payload.token = method.token;
            }

            await apiClient.post(API_ENDPOINTS.SET_DEFAULT_PAYMENT_METHOD, payload);

            // Refetch subscription data to update workspace billing
            await refetchSubscription();

            // Update local state
            setPaymentMethods(prev => prev.map(m => ({
                ...m,
                isDefault: m.id === methodId,
                isSecondary: m.id === methodId ? false : m.isSecondary
            })));
        } catch (error) {
            console.error('Error setting default payment method:', error);
        } finally {
            setPaymentMethodLoading(undefined);
        }
    };

    const handleSetSecondaryPayment = async (methodId: string) => {
        setPaymentMethodLoading(methodId);
        try {
            const subscriptionId = subscriptionData?.billing?.subscriptionId;
            if (!subscriptionId) {
                console.error('No subscription ID found');
                return;
            }

            const method = paymentMethods.find(m => m.id === methodId);
            if (!method) return;

            // If the method is currently default, remove default first
            if (method.isDefault) {
                const removeDefaultPayload: any = {
                    subscriptionId,
                    type: methodId === '0' ? 'credits' : 'payment',
                    remove: true
                };
                if (methodId !== '0') {
                    removeDefaultPayload.token = method.token;
                }
                await apiClient.post(API_ENDPOINTS.SET_DEFAULT_PAYMENT_METHOD, removeDefaultPayload);
            }

            // Now set as secondary
            let payload: any = {
                subscriptionId
            };

            // If setting account credits as secondary
            if (methodId === '0') {
                // For account credits, just use subscriptionId (no token needed)
                payload.token = '';
            } else {
                // If setting a payment card as secondary
                payload.token = method.token;
            }

            await apiClient.post(API_ENDPOINTS.SET_SECONDARY_PAYMENT_METHOD, payload);

            // Refetch subscription data to update workspace billing
            await refetchSubscription();

            // Update local state
            setPaymentMethods(prev => prev.map(m => ({
                ...m,
                isSecondary: m.id === methodId,
                isDefault: m.id === methodId ? false : m.isDefault
            })));
        } catch (error) {
            console.error('Error setting secondary payment method:', error);
        } finally {
            setPaymentMethodLoading(undefined);
        }
    };

    const handleDeletePaymentMethod = async (methodId: string) => {
        if (methodId === '0') return; // Can't delete Account Credits
        setPaymentMethodLoading(methodId);
        try {
            // TODO: Call backend API to delete payment method
            setPaymentMethods(prev => prev.filter(method => method.id !== methodId));
        } catch (error) {
            console.error('Error deleting payment method:', error);
        } finally {
            setPaymentMethodLoading(undefined);
        }
    };

    const formatCardNumber = (value: string) => {
        const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
        const matches = v.match(/\d{4,16}/g);
        const match = (matches && matches[0]) || '';
        const parts = [];
        for (let i = 0, len = match.length; i < len; i += 4) {
            parts.push(match.substring(i, i + 4));
        }
        if (parts.length) {
            return parts.join(' ');
        } else {
            return value;
        }
    };

    // Show skeleton while loading
    if (loadingSubscription || loadingMultipleBilling) {
        return (
            <DashboardLayout className="p-6 bg-gray-50">
                <BillingSkeleton />
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout className="p-6 bg-gray-50">
            <div className="space-y-6">
                <h1 className="text-2xl font-bold text-gray-900">Billing</h1>

                {/* Payment Due */}
                {paymentDue.length > 0 && (
                    <div className="bg-white border border-amber-200 rounded-lg p-6">
                        <div className="flex items-center gap-2 mb-4">
                            <ExclamationCircleIcon className="w-5 h-5 text-amber-600" />
                            <h2 className="text-base font-semibold text-gray-900">Payment Due</h2>
                        </div>
                        <div className="space-y-3">
                            {paymentDue.map((payment) => (
                                <div key={payment.id} className="flex items-center justify-between p-4 bg-amber-50 rounded-lg">
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">{payment.description}</p>
                                        <p className="text-xs text-gray-600 mt-1">
                                            Due: {new Date(payment.dueDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-lg font-bold text-gray-900">${payment.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                                        <button className="mt-1 text-xs font-medium text-primary hover:underline">
                                            Pay Now
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Subscription Plans & Payment Methods */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Billing Plans */}
                    <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-base font-semibold text-gray-900">
                                Subscription Plans {validSubscriptionPlans.length > 0 && (
                                    <span>({validSubscriptionPlans.length})</span>
                                )}
                            </h2>
                            <button
                                onClick={() => router.push('/dashboard/billing/subscriptions')}
                                className="text-xs font-medium text-primary hover:underline"
                            >
                                View All
                            </button>
                        </div>

                        <div className="space-y-3">
                            {loadingMultipleBilling ? (
                                <div className="text-center py-8">
                                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
                                    <p className="text-sm text-gray-500 mt-2">Loading plans...</p>
                                </div>
                            ) : validSubscriptionPlans.length > 0 ? (
                                <>
                                    {validSubscriptionPlans.slice(0, 3).map((subscriptionPlan: any, index: number) => {
                                            const billing = displayableBillings.find((b: any) => b.billingId === subscriptionPlan.billingId || b.billingId === subscriptionPlan.planId);
                                            if (!billing) return null;

                                            // Get the current active plan
                                            // For app subscriptions, use the planId from the subscriptionPlan
                                            const currentPlanId = subscriptionPlan?.planId || billing.plans[0]?.id;

                                            const activePlan = billing.plans.find((plan: any) => plan.id === currentPlanId) || billing.plans[0];

                                            if (!activePlan) return null;

                                            // Determine if subscription is annual
                                            // For app subscriptions, use isAnnual from the subscriptionPlan
                                            const isAnnual = subscriptionPlan?.isAnnual || false;
                                            const price = isAnnual ? activePlan.annualPrice : activePlan.monthlyPrice;
                                            const showPrice = !activePlan.payAsYouGo;
                                            const isFree = price === 0;
                                            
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
                                                <div
                                                    key={`${billing.billingId}-${activePlan.id}-${subscriptionPlan.projectId || subscriptionPlan.appId || index}`}
                                                    className="border border-gray-200 bg-white rounded-lg p-4 hover:border-gray-300 transition-colors"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex-1">
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <h3 className="text-sm font-bold text-gray-900">{activePlan.name}</h3>
                                                                <span className={`text-xs font-medium px-2 py-0.5 rounded ${isAnnual
                                                                    ? 'bg-purple-100 text-purple-700'
                                                                    : 'bg-blue-100 text-blue-700'
                                                                    }`}>
                                                                    {isAnnual ? 'Annually' : 'Monthly'}
                                                                </span>
                                                                {subscriptionPlan && !subscriptionPlan.isActive && (
                                                                    <span className="text-xs font-medium px-2 py-0.5 rounded bg-red-100 text-red-700">
                                                                        Cancelled
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs text-gray-600"><strong>{billing.billingName}</strong></p>
                                                            
                                                            {/* Show Project ID or App ID if there are multiple with the same billing ID */}
                                                            {hasMultiple && (subscriptionPlan.projectId || subscriptionPlan.appId) && (
                                                                <p className="text-xs text-gray-500 mt-1 font-mono">
                                                                    {projectName ? `Project: ${projectName}` : `Project ID: ${subscriptionPlan.projectId || subscriptionPlan.appId}`}
                                                                </p>
                                                            )}

                                                            {activePlan.payAsYouGo && (
                                                                <p className="text-xs text-amber-600 mt-1 font-medium">Pay as you go</p>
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
                                                        <div className="text-right mr-4">
                                                            {showPrice ? (
                                                                <>
                                                                    {isFree ? (
                                                                        <p className="text-xl font-bold text-gray-900">Free</p>
                                                                    ) : (
                                                                        <>
                                                                            <p className="text-xl font-bold text-gray-900">
                                                                                ${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                                            </p>
                                                                            <p className="text-xs text-gray-500">
                                                                                per {isAnnual ? 'year' : 'month'}
                                                                            </p>
                                                                        </>
                                                                    )}
                                                                </>
                                                            ) : (
                                                                <p className="text-sm font-medium text-gray-900">Custom Pricing</p>
                                                            )}
                                                        </div>
                                                        {canReactivate ? (
                                                            <button
                                                                onClick={() => handleReactivate(subscriptionPlan)}
                                                                disabled={isReactivating === billing.billingId}
                                                                className="px-4 py-2 text-xs font-medium bg-green-600 text-white rounded hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                            >
                                                                {isReactivating === billing.billingId ? 'Reactivating...' : 'Reactivate'}
                                                            </button>
                                                        ) : (
                                                            <button
                                                                onClick={() => handleUpgrade(billing.billingId, activePlan.id)}
                                                                disabled={subscriptionPlan && !subscriptionPlan.isActive}
                                                                className="px-4 py-2 text-xs font-medium bg-primary text-white rounded hover:opacity-95 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                                                            >
                                                                {subscriptionPlan && !subscriptionPlan.isActive ? 'Cancelled' : 'Change Plan'}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                </>
                            ) : (
                                <div className="text-center py-8">
                                    <p className="text-sm text-gray-500">No active plan</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Payment Methods */}
                    <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-base font-semibold text-gray-900">Payment Methods</h2>
                        </div>
                        {paymentMethods.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12">
                                <CreditCardIcon className="w-12 h-12 text-gray-300 mb-3" />
                                <p className="text-sm text-gray-500 mb-1">No payment methods</p>
                                <p className="text-xs text-gray-400 mb-4">Add a payment method when doing a payment</p>
                            </div>
                        ) : (
                            <>
                                <div className="space-y-3">{paymentMethods.slice(0, showAllPaymentMethods ? 10 : 3).map((method) => (
                                    <div key={method.id} className="flex items-center justify-between p-3 border border-gray-200 rounded">
                                        <div className="flex items-center gap-3">
                                            {method.type === 'Account Credits' ? (
                                                <CurrencyDollarIcon className="w-5 h-5 text-gray-600" />
                                            ) : (
                                                <CreditCardIcon className="w-5 h-5 text-gray-600" />
                                            )}
                                            <div>
                                                <p className="text-sm font-medium text-gray-900">
                                                    {method.type === 'Account Credits' ? 'Account Credits' : `${method.type} •••• ${method.last4}`}
                                                </p>
                                                {method.type === 'Account Credits' ? (
                                                    <p className="text-xs text-gray-500">${credits.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} available</p>
                                                ) : method.expiry && (
                                                    <p className="text-xs text-gray-500">Expires {method.expiry}</p>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {method.isDefault && (
                                                <span className="text-xs font-medium text-primary bg-blue-50 px-2 py-1 rounded">Default</span>
                                            )}
                                            {method.isSecondary && (
                                                <span className="text-xs font-medium text-gray-700 bg-gray-100 px-2 py-1 rounded">Secondary</span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                </div>
                                {paymentMethods.length > 3 && !showAllPaymentMethods && (
                                    <button
                                        onClick={() => setShowAllPaymentMethods(true)}
                                        className="w-full mt-3 py-2 text-sm font-medium text-primary hover:underline"
                                    >
                                        View More
                                    </button>
                                )}
                            </>
                        )}

                        {paymentMethods.length > 0 && (
                            <button
                                onClick={() => setShowManagePaymentModal(true)}
                                className="w-full mt-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                            >
                                Manage Payment Methods
                            </button>
                        )}
                    </div>
                </div>

                {/* Budget Management */}
                {/* <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-base font-semibold text-gray-900">Budget Management</h2>
                        {monthlyBudget > 0 && (
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setShowBudgetModal(true)}
                                    disabled={budgetLoading}
                                    className="text-xs font-medium text-primary hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Edit Budget
                                </button>
                                <button
                                    onClick={handleRemoveBudget}
                                    disabled={budgetLoading}
                                    className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {budgetLoading ? 'Removing...' : 'Remove Budget'}
                                </button>
                            </div>
                        )}
                    </div>

                    {monthlyBudget > 0 ? (

                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-900">Monthly Budget</p>
                                    <p className="text-xs text-gray-500 mt-1">December 2025</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-2xl font-bold text-gray-900">${monthlyBudget.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                                </div>
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm text-gray-700">Spent: ${((thisMonthCost / 20) * 31).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                    <span className="text-sm font-medium text-gray-900">
                                        {(((thisMonthCost / 20) * 31 / monthlyBudget) * 100).toFixed(0)}%
                                    </span>
                                </div>
                                <div className="w-full bg-gray-100 rounded-full h-3">
                                    <div
                                        className="h-3 rounded-full transition-all bg-primary"
                                        style={{ width: `${Math.min((((thisMonthCost / 20) * 31) / monthlyBudget) * 100, 100)}%` }}
                                    ></div>
                                </div>
                                <div className="flex items-center justify-between mt-2">
                                    <span className="text-xs text-gray-500">
                                        Remaining: ${Math.max(monthlyBudget - ((thisMonthCost / 20) * 31), 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </span>
                                    {((thisMonthCost / 20) * 31) > monthlyBudget && (
                                        <span className="text-xs font-medium text-red-600">
                                            Over budget by ${(((thisMonthCost / 20) * 31) - monthlyBudget).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {((thisMonthCost / 20) * 31) > monthlyBudget * 0.8 && ((thisMonthCost / 20) * 31) <= monthlyBudget && (
                                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                                    <div className="flex items-start gap-2">
                                        <ExclamationCircleIcon className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                                        <p className="text-xs text-amber-800">
                                            You've used {(((thisMonthCost / 20) * 31 / monthlyBudget) * 100).toFixed(0)}% of your monthly budget. Consider monitoring your spending.
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="pt-4 border-t border-gray-200">
                                <p className="text-xs font-medium text-gray-700 mb-2">Budget Actions</p>
                                <div className="space-y-1.5">
                                    {budgetActions.sendEmail && (
                                        <div className="flex items-center gap-2 text-xs text-gray-600">
                                            <CheckCircleIcon className="w-3.5 h-3.5 text-green-600" />
                                            <span>Send email alert at {budgetActions.alertThreshold}%</span>
                                        </div>
                                    )}
                                    {budgetActions.sendNotification && (
                                        <div className="flex items-center gap-2 text-xs text-gray-600">
                                            <CheckCircleIcon className="w-3.5 h-3.5 text-green-600" />
                                            <span>Send dashboard notification</span>
                                        </div>
                                    )}
                                    {budgetActions.pauseServices && (
                                        <div className="flex items-center gap-2 text-xs text-gray-600">
                                            <CheckCircleIcon className="w-3.5 h-3.5 text-green-600" />
                                            <span>Pause non-critical services when exceeded</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-12">
                            <ChartBarIcon className="w-12 h-12 text-gray-300 mb-3" />
                            <p className="text-sm text-gray-500 mb-1">No budget set</p>
                            <p className="text-xs text-gray-400 mb-4">Set a monthly budget to track your spending</p>
                            <button
                                onClick={() => setShowBudgetModal(true)}
                                className="px-4 py-2 text-sm font-medium bg-primary text-white rounded hover:opacity-95 transition-opacity"
                            >
                                Create Budget
                            </button>
                        </div>
                    )}
                </div> */}

                {/* Payment History */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <h2 className="text-base font-semibold text-gray-900 mb-4">Payment History</h2>
                    {loadingPaymentHistory ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : paymentHistory.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12">
                            <CreditCardIcon className="w-12 h-12 text-gray-300 mb-3" />
                            <p className="text-sm text-gray-500 mb-1">No payment history</p>
                            <p className="text-xs text-gray-400">Your payment transactions will appear here</p>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-gray-200">
                                            <th className="text-left py-3 px-2 text-xs font-semibold text-gray-600">Date</th>
                                            <th className="text-left py-3 px-2 text-xs font-semibold text-gray-600">Billing Name</th>
                                            <th className="text-left py-3 px-2 text-xs font-semibold text-gray-600">Payment Method</th>
                                            <th className="text-left py-3 px-2 text-xs font-semibold text-gray-600">Card</th>
                                            <th className="text-center py-3 px-2 text-xs font-semibold text-gray-600">Paid by Credits</th>
                                            <th className="text-center py-3 px-2 text-xs font-semibold text-gray-600">Status</th>
                                            <th className="text-right py-3 px-2 text-xs font-semibold text-gray-600">Amount USD</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {paymentHistory.slice(0, showAllPaymentHistory ? 10 : 3).map((payment) => (
                                            <tr key={payment.paymentId} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                                                <td className="py-3 px-2 text-xs text-gray-900">
                                                    {new Date(payment.paidOn).toLocaleDateString('en-US', {
                                                        month: 'short',
                                                        day: 'numeric',
                                                        year: 'numeric'
                                                    })}
                                                </td>
                                                <td className="py-3 px-2 text-xs text-gray-900">
                                                    {payment.billingName || '-'}
                                                </td>
                                                <td className="py-3 px-2 text-xs text-gray-600 capitalize">
                                                    {payment.paidBy || '-'}
                                                </td>
                                                <td className="py-3 px-2 text-xs text-gray-600">
                                                    {payment.last4 && payment.last4 !== '****' ? payment.last4 : '-'}
                                                </td>
                                                <td className="py-3 px-2 text-center">
                                                    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded ${payment.paidByAccountCredits
                                                        ? 'bg-green-50 text-green-700'
                                                        : 'bg-gray-50 text-gray-700'
                                                        }`}>
                                                        {payment.paidByAccountCredits ? (
                                                            <>
                                                                <CheckCircleIcon className="w-3 h-3" />
                                                                Yes
                                                            </>
                                                        ) : (
                                                            'No'
                                                        )}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-2 text-center">
                                                    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded ${payment.status === 'success'
                                                        ? 'bg-green-50 text-green-700'
                                                        : payment.status === 'failed'
                                                            ? 'bg-red-50 text-red-700'
                                                            : 'bg-gray-50 text-gray-700'
                                                        }`}>
                                                        {payment.status === 'success' ? (
                                                            <>
                                                                <CheckCircleIcon className="w-3 h-3" />
                                                                Success
                                                            </>
                                                        ) : payment.status === 'failed' ? (
                                                            <>
                                                                <XCircleIcon className="w-3 h-3" />
                                                                Failed
                                                            </>
                                                        ) : (
                                                            'Not Recorded'
                                                        )}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-2 text-right text-xs font-medium text-gray-900">
                                                    ${payment.amount?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            {paymentHistory.length > 3 && !showAllPaymentHistory && (
                                <div className="mt-4 flex justify-center">
                                    <button
                                        onClick={() => setShowAllPaymentHistory(true)}
                                        className="text-xs font-medium text-primary hover:underline"
                                    >
                                        View More
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>

            </div>

            {/* Modals */}
            <BudgetModal
                isOpen={showBudgetModal}
                isEdit={monthlyBudget > 0}
                budgetAmount={budgetAmount}
                monthlyBudget={monthlyBudget}
                thisMonthCost={thisMonthCost}
                budgetActions={budgetActions}
                isLoading={budgetLoading}
                onBudgetAmountChange={setBudgetAmount}
                onBudgetActionsChange={setBudgetActions}
                onSetBudget={handleSetBudget}
                onClose={() => {
                    setShowBudgetModal(false);
                    setBudgetAmount('');
                }}
            />

            <ManagePaymentModal
                isOpen={showManagePaymentModal}
                paymentMethods={paymentMethods}
                loadingMethodId={paymentMethodLoading}
                onSetDefault={handleSetDefaultPayment}
                onSetSecondary={handleSetSecondaryPayment}
                onDelete={handleDeletePaymentMethod}
                onAddNew={() => {
                    setShowManagePaymentModal(false);
                    setOpenedFromManage(true);
                    setShowAddPaymentModal(true);
                }}
                onClose={() => setShowManagePaymentModal(false)}
            />
        </DashboardLayout>
    );
}
