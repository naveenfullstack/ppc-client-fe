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
import AddPaymentModal from './popups/AddPaymentModal';
import ManagePaymentModal from './popups/ManagePaymentModal';

interface PaymentDue {
    id: string;
    description: string;
    amount: number;
    dueDate: string;
}

export default function BillingPage() {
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

    const [selectedPeriod, setSelectedPeriod] = useState<'monthly' | 'annually'>('monthly');
    const [showAllPaymentMethods, setShowAllPaymentMethods] = useState(false);
    const [showAllPaymentHistory, setShowAllPaymentHistory] = useState(false);
    const [showBudgetModal, setShowBudgetModal] = useState(false);
    const [monthlyBudget, setMonthlyBudget] = useState(100.00);
    const [budgetAmount, setBudgetAmount] = useState('');
    const [budgetActions, setBudgetActions] = useState({
        sendEmail: true,
        sendNotification: true,
        pauseServices: false,
        alertThreshold: 80
    });
    const [showAddPaymentModal, setShowAddPaymentModal] = useState(false);
    const [showManagePaymentModal, setShowManagePaymentModal] = useState(false);
    const [openedFromManage, setOpenedFromManage] = useState(false);
    const [newPaymentMethod, setNewPaymentMethod] = useState({
        cardNumber: '',
        cardholderName: '',
        expiryMonth: '',
        expiryYear: '',
        cvv: '',
        setAsDefault: false
    });

    // Get real data from subscription API
    const credits = subscriptionData?.billing?.availableCredits || 0;
    const thisMonthCost = subscriptionData?.billing?.monthToDateCost || 0;

    // Transform real payment methods data and add Account Credits at the top
    const realPaymentMethods = [
        // Always add Account Credits first
        {
            id: '0',
            type: 'Account Credits',
            last4: '',
            expiry: '',
            isDefault: (subscriptionData?.billing?.availableCredits || 0) > 0,
            isSecondary: false
        },
        // Then add other payment methods from API
        ...(subscriptionData?.billing?.paymentMethods?.map((pm, index) => ({
            id: (index + 1).toString(),
            type: pm.type.charAt(0).toUpperCase() + pm.type.slice(1),
            last4: pm.last4,
            expiry: `${pm.expiryMonth}/${pm.expiryYear}`,
            isDefault: pm.default,
            isSecondary: pm.secondary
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
                isDefault: (subscriptionData?.billing?.availableCredits || 0) > 0,
                isSecondary: false
            },
            // Then add other payment methods from API
            ...(subscriptionData?.billing?.paymentMethods?.map((pm, index) => ({
                id: (index + 1).toString(),
                type: pm.type.charAt(0).toUpperCase() + pm.type.slice(1),
                last4: pm.last4,
                expiry: `${pm.expiryMonth}/${pm.expiryYear}`,
                isDefault: pm.default,
                isSecondary: pm.secondary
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

    const paymentHistory = subscriptionData?.billing?.paymentHistory || [];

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

    const handleUpgrade = (planId: string) => {
        // Implement upgrade logic
        console.log('Upgrade to plan:', planId);
    };

    const handleSetBudget = () => {
        if (budgetAmount && parseFloat(budgetAmount) > 0) {
            setMonthlyBudget(parseFloat(budgetAmount));
            setShowBudgetModal(false);
            setBudgetAmount('');
            console.log('Budget actions:', budgetActions);
        }
    };

    const handleAddPaymentMethod = async () => {
        // Integrate with 2Checkout sandbox
        try {
            const cardType = newPaymentMethod.cardNumber.startsWith('4') ? 'Visa' :
                newPaymentMethod.cardNumber.startsWith('5') ? 'Mastercard' :
                    newPaymentMethod.cardNumber.startsWith('3') ? 'Amex' : 'Card';

            // Prepare data for 2Checkout API
            const paymentData = {
                merchantCode: process.env.NEXT_PUBLIC_2CHECKOUT_MERCHANT_CODE,
                cardNumber: newPaymentMethod.cardNumber.replace(/\s/g, ''),
                cardholderName: newPaymentMethod.cardholderName,
                expiryMonth: newPaymentMethod.expiryMonth,
                expiryYear: newPaymentMethod.expiryYear,
                cvv: newPaymentMethod.cvv,
            };

            // TODO: Call 2Checkout API to tokenize card
            // For now, storing locally with mock token
            console.log('2Checkout Payment Data:', paymentData);

            const newMethod = {
                id: Date.now().toString(),
                type: cardType,
                last4: newPaymentMethod.cardNumber.slice(-4),
                expiry: `${newPaymentMethod.expiryMonth}/${newPaymentMethod.expiryYear}`,
                isDefault: newPaymentMethod.setAsDefault,
                isSecondary: false,
                token: `2co_${Date.now()}` // Mock token, replace with actual 2Checkout token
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
                cardNumber: '',
                cardholderName: '',
                expiryMonth: '',
                expiryYear: '',
                cvv: '',
                setAsDefault: false
            });
        } catch (error) {
            console.error('Error adding payment method:', error);
            // TODO: Show error message to user
        }
    };

    const handleSetDefaultPayment = (methodId: string) => {
        setPaymentMethods(prev => prev.map(method => ({
            ...method,
            isDefault: method.id === methodId,
            isSecondary: method.id === methodId ? false : method.isSecondary
        })));
    };

    const handleSetSecondaryPayment = (methodId: string) => {
        setPaymentMethods(prev => prev.map(method => ({
            ...method,
            isSecondary: method.id === methodId,
            isDefault: method.id === methodId ? false : method.isDefault
        })));
    };

    const handleDeletePaymentMethod = (methodId: string) => {
        if (methodId === '0') return; // Can't delete Account Credits
        setPaymentMethods(prev => prev.filter(method => method.id !== methodId));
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

                {/* Billing Summary */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* Credits */}
                    <div className="bg-white border border-gray-200 rounded-lg p-5">
                        <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-medium text-gray-600">Available Credits</p>
                            <CurrencyDollarIcon className="w-4 h-4 text-gray-400" />
                        </div>
                        <p className="text-2xl font-bold text-gray-900">${credits.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                    </div>

                    {/* This Month Cost */}
                    <div className="bg-white border border-gray-200 rounded-lg p-5">
                        <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-medium text-gray-600">Month to Date Cost</p>
                            <ChartBarIcon className="w-4 h-4 text-gray-400" />
                        </div>
                        <p className="text-2xl font-bold text-gray-900">${thisMonthCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                        <p className="text-xs text-gray-500 mt-2">Dec 1 - Dec 20</p>
                    </div>

                    {/* Monthly Forecast */}
                    <div className="bg-white border border-gray-200 rounded-lg p-5">
                        <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-medium text-gray-600">Monthly Forecast</p>
                            <ChartBarIcon className="w-4 h-4 text-gray-400" />
                        </div>
                        <p className="text-2xl font-bold text-gray-900">${((thisMonthCost / 20) * 31).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                        <button
                            onClick={() => setShowBudgetModal(true)}
                            className="mt-3 w-full py-1.5 text-xs font-medium text-primary border border-primary rounded hover:bg-primary hover:text-white transition-colors"
                        >
                            {monthlyBudget > 0 ? 'Manage Budget' : 'Set Budget'}
                        </button>
                    </div>

                    {/* Next Billing Date */}
                    <div className="bg-white border border-gray-200 rounded-lg p-5">
                        <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-medium text-gray-600">Next Billing</p>
                            <CalendarIcon className="w-4 h-4 text-gray-400" />
                        </div>
                        <p className="text-2xl font-bold text-gray-900">Jan 1</p>
                        <p className="text-xs text-gray-500 mt-2">2026</p>
                    </div>
                </div>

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
                                Subscription Plans {multipleBillingData?.billings && multipleBillingData.billings.length > 0 && (
                                    <span>({multipleBillingData.billings.filter(billing =>
                                        billing.plans.find(plan => plan.id === subscriptionData?.billing?.workspaceBilling?.planId)
                                    ).length})</span>
                                )}
                            </h2>
                            <button className="text-xs font-medium text-primary hover:underline">
                                View All
                            </button>
                        </div>

                        <div className="space-y-3">
                            {loadingMultipleBilling ? (
                                <div className="text-center py-8">
                                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
                                    <p className="text-sm text-gray-500 mt-2">Loading plans...</p>
                                </div>
                            ) : multipleBillingData?.billings && multipleBillingData.billings.length > 0 ? (
                                <>
                                    {multipleBillingData.billings.map((billing) => {
                                        // Find the active plan for this billing
                                        const activePlan = billing.plans.find(
                                            plan => plan.id === subscriptionData?.billing?.workspaceBilling?.planId
                                        );

                                        // Only render if there's an active plan
                                        if (!activePlan) return null;

                                        // Determine if subscription is annual based on workspace or subscription data
                                        const isAnnual = subscriptionData?.billing?.workspaceBilling?.annualy || false;
                                        const price = isAnnual ? activePlan.annualPrice : activePlan.monthlyPrice;
                                        const showPrice = !activePlan.payAsYouGo;
                                        const isFree = price === 0;

                                        return (
                                            <div
                                                key={`${billing.billingId}-${activePlan.id}`}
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
                                                        </div>
                                                        <p className="text-xs text-gray-600">{activePlan.description} - {billing.billingName}</p>
                                                        {activePlan.payAsYouGo && (
                                                            <p className="text-xs text-amber-600 mt-1 font-medium">Pay as you go</p>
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
                                                    <button
                                                        onClick={() => handleUpgrade(activePlan.id)}
                                                        className="px-4 py-2 text-xs font-medium bg-primary text-white rounded hover:opacity-95 transition-opacity"
                                                    >
                                                        Upgrade
                                                    </button>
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
                            <button
                                onClick={() => setShowAddPaymentModal(true)}
                                className="text-xs font-medium text-primary hover:underline"
                            >
                                + Add New
                            </button>
                        </div>
                        {paymentMethods.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12">
                                <CreditCardIcon className="w-12 h-12 text-gray-300 mb-3" />
                                <p className="text-sm text-gray-500 mb-1">No payment methods</p>
                                <p className="text-xs text-gray-400 mb-4">Add a payment method to continue</p>
                                <button
                                    onClick={() => setShowAddPaymentModal(true)}
                                    className="px-4 py-2 text-sm font-medium bg-primary text-white rounded hover:opacity-95 transition-opacity"
                                >
                                    Add Payment Method
                                </button>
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

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Cost Breakdown */}
                    <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <h2 className="text-base font-semibold text-gray-900 mb-4">Cost Breakdown</h2>
                        <div className="space-y-3">
                            {costBreakdown.map((item, index) => (
                                <div key={index}>
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-sm text-gray-700">{item.name}</span>
                                        <span className="text-sm font-medium text-gray-900">${item.cost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                    </div>
                                    <div className="w-full bg-gray-100 rounded-full h-2">
                                        <div
                                            className="bg-primary h-2 rounded-full transition-all"
                                            style={{ width: `${item.percentage}%` }}
                                        ></div>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">{item.percentage}% of total</p>
                                </div>
                            ))}
                        </div>
                        <div className="mt-4 pt-4 border-t border-gray-200">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold text-gray-900">Total This Month</span>
                                <span className="text-lg font-bold text-primary">${costBreakdown.reduce((sum, item) => sum + item.cost, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                        </div>
                    </div>

                    {/* Monthly Costs Chart */}
                    <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <h2 className="text-base font-semibold text-gray-900 mb-4">Monthly Costs (2025)</h2>
                        <div className="h-64">
                            <div className="flex items-end justify-between h-full gap-2">
                                {monthlyCosts.map((data, index) => {
                                    const maxCost = Math.max(...monthlyCosts.map(m => m.cost));
                                    const heightPercent = (data.cost / maxCost) * 100;
                                    const isCurrentMonth = data.month === 'Dec';

                                    return (
                                        <div key={index} className="flex-1 flex flex-col items-center justify-end h-full group">
                                            <div className="relative flex-1 w-full flex items-end">
                                                <div
                                                    className={`w-full rounded-t transition-all ${isCurrentMonth
                                                        ? 'bg-primary'
                                                        : 'bg-gray-300 group-hover:bg-primary/70'
                                                        }`}
                                                    style={{ height: `${heightPercent}%` }}
                                                >
                                                    <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                                                        ${data.cost.toFixed(2)}
                                                    </div>
                                                </div>
                                            </div>
                                            <p className={`text-xs mt-2 ${isCurrentMonth ? 'font-semibold text-primary' : 'text-gray-600'}`}>
                                                {data.month}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                        <div className="mt-4 pt-4 border-t border-gray-200">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold text-gray-900">Total This Year</span>
                                <span className="text-lg font-bold text-primary">${monthlyCosts.reduce((sum, item) => sum + item.cost, 0).toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Budget Management */}
                {monthlyBudget && (
                    <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-base font-semibold text-gray-900">Budget Management</h2>
                            <button
                                onClick={() => setShowBudgetModal(true)}
                                className="text-xs font-medium text-primary hover:underline"
                            >
                                Edit Budget
                            </button>
                        </div>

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
                    </div>
                )}

                {/* Payment History */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <h2 className="text-base font-semibold text-gray-900 mb-4">Payment History</h2>
                    {paymentHistory.length === 0 ? (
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
                                            <th className="text-left py-3 px-2 text-xs font-semibold text-gray-600">Description</th>
                                            <th className="text-left py-3 px-2 text-xs font-semibold text-gray-600">Method</th>
                                            <th className="text-right py-3 px-2 text-xs font-semibold text-gray-600">Amount</th>
                                            <th className="text-right py-3 px-2 text-xs font-semibold text-gray-600">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {paymentHistory.slice(0, showAllPaymentHistory ? 10 : 3).map((payment) => (
                                            <tr key={payment.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                                                <td className="py-3 px-2">
                                                    <p className="text-xs text-gray-900">
                                                        {new Date(payment.date).toLocaleDateString('en-US', {
                                                            month: 'short',
                                                            day: 'numeric',
                                                            year: 'numeric'
                                                        })}
                                                    </p>
                                                </td>
                                                <td className="py-3 px-2">
                                                    <p className="text-xs text-gray-900">{payment.description}</p>
                                                </td>
                                                <td className="py-3 px-2">
                                                    <p className="text-xs text-gray-600">{payment.method}</p>
                                                </td>
                                                <td className="py-3 px-2 text-right">
                                                    <p className="text-xs font-medium text-gray-900">${payment.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                                                </td>
                                                <td className="py-3 px-2 text-right">
                                                    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded ${payment.status === 'completed'
                                                        ? 'bg-green-50 text-green-700'
                                                        : 'bg-red-50 text-red-700'
                                                        }`}>
                                                        {payment.status === 'completed' ? (
                                                            <CheckCircleIcon className="w-3 h-3" />
                                                        ) : (
                                                            <XCircleIcon className="w-3 h-3" />
                                                        )}
                                                        {payment.status === 'completed' ? 'Completed' : 'Failed'}
                                                    </span>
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
                budgetAmount={budgetAmount}
                monthlyBudget={monthlyBudget}
                thisMonthCost={thisMonthCost}
                budgetActions={budgetActions}
                onBudgetAmountChange={setBudgetAmount}
                onBudgetActionsChange={setBudgetActions}
                onSetBudget={handleSetBudget}
                onClose={() => {
                    setShowBudgetModal(false);
                    setBudgetAmount('');
                }}
            />

            <AddPaymentModal
                isOpen={showAddPaymentModal}
                openedFromManage={openedFromManage}
                newPaymentMethod={newPaymentMethod}
                onPaymentMethodChange={setNewPaymentMethod}
                onAddPayment={handleAddPaymentMethod}
                onClose={() => {
                    setShowAddPaymentModal(false);
                    setNewPaymentMethod({
                        cardNumber: '',
                        cardholderName: '',
                        expiryMonth: '',
                        expiryYear: '',
                        cvv: '',
                        setAsDefault: false
                    });
                }}
                onBackToManage={() => {
                    setShowAddPaymentModal(false);
                    setOpenedFromManage(false);
                    setShowManagePaymentModal(true);
                    setNewPaymentMethod({
                        cardNumber: '',
                        cardholderName: '',
                        expiryMonth: '',
                        expiryYear: '',
                        cvv: '',
                        setAsDefault: false
                    });
                }}
                formatCardNumber={formatCardNumber}
            />

            <ManagePaymentModal
                isOpen={showManagePaymentModal}
                paymentMethods={paymentMethods}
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
