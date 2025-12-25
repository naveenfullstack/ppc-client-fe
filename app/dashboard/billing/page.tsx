"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import { useBilling } from "@/shared/hooks/useBilling";
import Cookies from "js-cookie";
import {
    HiOutlineChartBar as ChartBarIcon,
    HiOutlineCreditCard as CreditCardIcon,
    HiOutlineClock as ClockIcon,
    HiOutlineCheckCircle as CheckCircleIcon,
    HiOutlineXCircle as XCircleIcon,
    HiOutlineExclamationCircle as ExclamationCircleIcon,
    HiOutlineArrowUp as ArrowUpIcon,
    HiOutlineCalendar as CalendarIcon,
    HiOutlineCurrencyDollar as CurrencyDollarIcon
} from 'react-icons/hi2';

interface PaymentHistory {
    id: string;
    date: string;
    description: string;
    amount: number;
    status: 'completed' | 'failed';
    method: string;
}

interface PaymentDue {
    id: string;
    description: string;
    amount: number;
    dueDate: string;
}

export default function BillingPage() {
    const router = useRouter();
    const { data: workspacesData } = useWorkspaces();
    const { data: billingData } = useBilling();

    const [selectedWorkspace, setSelectedWorkspace] = useState<any>(null);
    const [showTopUpModal, setShowTopUpModal] = useState(false);
    const [topUpAmount, setTopUpAmount] = useState('');
    const [selectedPeriod, setSelectedPeriod] = useState<'monthly' | 'annually'>('monthly');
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
    const [newPaymentMethod, setNewPaymentMethod] = useState({
        cardNumber: '',
        cardholderName: '',
        expiryMonth: '',
        expiryYear: '',
        cvv: '',
        setAsDefault: false
    });

    // Mock data - replace with actual API data
    const [credits] = useState(250.50);
    const [thisMonthCost] = useState(47.80);
    const [paymentMethods] = useState([
        { id: '0', type: 'Account Credits', last4: '', expiry: '', isDefault: true },
        { id: '1', type: 'Visa', last4: '4242', expiry: '12/25', isDefault: false },
        { id: '2', type: 'Mastercard', last4: '5555', expiry: '09/26', isDefault: false }
    ]);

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

    const [paymentHistory] = useState<PaymentHistory[]>([
        { id: '1', date: '2025-12-01', description: 'Monthly subscription', amount: 49.99, status: 'completed', method: 'Visa •••• 4242' },
        { id: '2', date: '2025-11-01', description: 'Monthly subscription', amount: 49.99, status: 'completed', method: 'Visa •••• 4242' },
        { id: '3', date: '2025-10-15', description: 'Additional storage', amount: 15.00, status: 'completed', method: 'Visa •••• 4242' },
        { id: '4', date: '2025-10-01', description: 'Monthly subscription', amount: 49.99, status: 'failed', method: 'Visa •••• 4242' },
        { id: '5', date: '2025-09-01', description: 'Monthly subscription', amount: 49.99, status: 'completed', method: 'Visa •••• 4242' },
    ]);

    const [paymentDue] = useState<PaymentDue[]>([
        { id: '1', description: 'Monthly subscription - January 2026', amount: 49.99, dueDate: '2026-01-01' }
    ]);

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

    const currentPlan = billingData?.billing?.plans?.find(
        plan => plan.id === selectedWorkspace?.planID
    );

    const allPlans = billingData?.billing?.plans || [];

    const handleTopUp = () => {
        // Implement top-up logic
        console.log('Top up amount:', topUpAmount);
        setShowTopUpModal(false);
        setTopUpAmount('');
    };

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

    const handleAddPaymentMethod = () => {
        // Implement payment method addition logic
        console.log('Add payment method:', newPaymentMethod);
        setShowAddPaymentModal(false);
        setNewPaymentMethod({
            cardNumber: '',
            cardholderName: '',
            expiryMonth: '',
            expiryYear: '',
            cvv: '',
            setAsDefault: false
        });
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
                        <p className="text-2xl font-bold text-gray-900">${credits.toFixed(2)}</p>
                        <button
                            onClick={() => setShowTopUpModal(true)}
                            className="mt-3 w-full py-1.5 text-xs font-medium text-primary border border-primary rounded hover:bg-primary hover:text-white transition-colors"
                        >
                            <ArrowUpIcon className="w-3 h-3 inline mr-1" />
                            Top Up
                        </button>
                    </div>

                    {/* This Month Cost */}
                    <div className="bg-white border border-gray-200 rounded-lg p-5">
                        <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-medium text-gray-600">Month to Date Cost</p>
                            <ChartBarIcon className="w-4 h-4 text-gray-400" />
                        </div>
                        <p className="text-2xl font-bold text-gray-900">${thisMonthCost.toFixed(2)}</p>
                        <p className="text-xs text-gray-500 mt-2">Dec 1 - Dec 20</p>
                    </div>

                    {/* Monthly Forecast */}
                    <div className="bg-white border border-gray-200 rounded-lg p-5">
                        <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-medium text-gray-600">Monthly Forecast</p>
                            <ChartBarIcon className="w-4 h-4 text-gray-400" />
                        </div>
                        <p className="text-2xl font-bold text-gray-900">${((thisMonthCost / 20) * 31).toFixed(2)}</p>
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
                                        <p className="text-lg font-bold text-gray-900">${payment.amount.toFixed(2)}</p>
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
                            <h2 className="text-base font-semibold text-gray-900">Subscription Plans</h2>
                            <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
                                <button
                                    onClick={() => setSelectedPeriod('monthly')}
                                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${selectedPeriod === 'monthly'
                                        ? 'bg-white text-gray-900 shadow-sm'
                                        : 'text-gray-600 hover:text-gray-900'
                                        }`}
                                >
                                    Monthly
                                </button>
                                <button
                                    onClick={() => setSelectedPeriod('annually')}
                                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${selectedPeriod === 'annually'
                                        ? 'bg-white text-gray-900 shadow-sm'
                                        : 'text-gray-600 hover:text-gray-900'
                                        }`}
                                >
                                    Annually
                                </button>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {/* Pro Plan */}
                            <div className="border border-gray-200 bg-white rounded-lg p-4 hover:border-gray-300 transition-colors">
                                <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                        <h3 className="text-sm font-bold text-gray-900 mb-1">Pro</h3>
                                        <p className="text-xs text-gray-600">For Organizations</p>
                                    </div>
                                    <div className="text-right mr-4">
                                        <p className="text-xl font-bold text-gray-900">
                                            ${selectedPeriod === 'monthly' ? '49.99' : '499.99'}
                                        </p>
                                        <p className="text-xs text-gray-500">per {selectedPeriod === 'monthly' ? 'month' : 'year'}</p>
                                    </div>
                                    <button
                                        onClick={() => handleUpgrade('pro')}
                                        className="px-4 py-2 text-xs font-medium bg-primary text-white rounded hover:opacity-95 transition-opacity"
                                    >
                                        Upgrade
                                    </button>
                                </div>
                            </div>

                            {/* Enterprice Plan */}
                            <div className="border border-gray-200 bg-white rounded-lg p-4 hover:border-gray-300 transition-colors">
                                <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                        <h3 className="text-sm font-bold text-gray-900 mb-1">Enterprice</h3>
                                        <p className="text-xs text-gray-600">For Large Organizations</p>
                                    </div>
                                    <div className="text-right mr-4">
                                        <p className="text-xl font-bold text-gray-900">
                                            ${selectedPeriod === 'monthly' ? '99.99' : '999.99'}
                                        </p>
                                        <p className="text-xs text-gray-500">per {selectedPeriod === 'monthly' ? 'month' : 'year'}</p>
                                    </div>
                                    <button
                                        onClick={() => handleUpgrade('enterprice')}
                                        className="px-4 py-2 text-xs font-medium bg-primary text-white rounded hover:opacity-95 transition-opacity"
                                    >
                                        Upgrade
                                    </button>
                                </div>
                            </div>

                            {/* Enterprise Plan */}
                            <div className="border border-gray-200 bg-white rounded-lg p-4 hover:border-gray-300 transition-colors">
                                <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                        <h3 className="text-sm font-bold text-gray-900 mb-1">Enterprise</h3>
                                        <p className="text-xs text-gray-600">For large teams</p>
                                    </div>
                                    <div className="text-right mr-4">
                                        <p className="text-xl font-bold text-gray-900">
                                            ${selectedPeriod === 'monthly' ? '199.99' : '1999.99'}
                                        </p>
                                        <p className="text-xs text-gray-500">per {selectedPeriod === 'monthly' ? 'month' : 'year'}</p>
                                    </div>
                                    <button
                                        onClick={() => handleUpgrade('enterprise')}
                                        className="px-4 py-2 text-xs font-medium bg-primary text-white rounded hover:opacity-95 transition-opacity"
                                    >
                                        Upgrade
                                    </button>
                                </div>
                            </div>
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
                        <div className="space-y-3">
                            {paymentMethods.map((method) => (
                                <div key={method.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-7 bg-gradient-to-br from-gray-700 to-gray-900 rounded flex items-center justify-center">
                                            {method.type === 'Account Credits' ? (
                                                <CurrencyDollarIcon className="w-5 h-5 text-white" />
                                            ) : (
                                                <CreditCardIcon className="w-5 h-5 text-white" />
                                            )}
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-900">
                                                {method.type === 'Account Credits' ? method.type : `${method.type} •••• ${method.last4}`}
                                            </p>
                                            {method.expiry && (
                                                <p className="text-xs text-gray-500">Expires {method.expiry}</p>
                                            )}
                                        </div>
                                    </div>
                                    {method.isDefault && (
                                        <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded">
                                            Default
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                        <button className="w-full mt-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors">
                            Manage Payment Methods
                        </button>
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
                                        <span className="text-sm font-semibold text-gray-900">${item.cost.toFixed(2)}</span>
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
                                <span className="text-lg font-bold text-primary">${costBreakdown.reduce((sum, item) => sum + item.cost, 0).toFixed(2)}</span>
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
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-base font-semibold text-gray-900">Budget Management</h2>
                        <button
                            onClick={() => setShowBudgetModal(true)}
                            className="text-xs font-medium text-primary hover:underline"
                        >
                            {monthlyBudget > 0 ? 'Edit Budget' : '+ Create Budget'}
                        </button>
                    </div>

                    {monthlyBudget > 0 ? (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-900">Monthly Budget</p>
                                    <p className="text-xs text-gray-500 mt-1">December 2025</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-2xl font-bold text-gray-900">${monthlyBudget.toFixed(2)}</p>
                                </div>
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm text-gray-700">Spent: ${((thisMonthCost / 20) * 31).toFixed(2)}</span>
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
                                        Remaining: ${Math.max(monthlyBudget - ((thisMonthCost / 20) * 31), 0).toFixed(2)}
                                    </span>
                                    {((thisMonthCost / 20) * 31) > monthlyBudget && (
                                        <span className="text-xs font-medium text-red-600">
                                            Over budget by ${(((thisMonthCost / 20) * 31) - monthlyBudget).toFixed(2)}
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
                        <div className="text-center py-8">
                            <ChartBarIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                            <p className="text-sm text-gray-600 mb-4">No budget set for this month</p>
                            <button
                                onClick={() => setShowBudgetModal(true)}
                                className="px-4 py-2 text-sm font-medium bg-primary text-white rounded hover:opacity-95 transition-opacity"
                            >
                                Create Budget
                            </button>
                        </div>
                    )}
                </div>

                {/* Payment History */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <h2 className="text-base font-semibold text-gray-900 mb-4">Payment History</h2>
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
                                {paymentHistory.map((payment) => (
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
                                            <p className="text-xs font-medium text-gray-900">${payment.amount.toFixed(2)}</p>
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
                    <div className="mt-4 flex justify-center">
                        <button className="text-xs font-medium text-primary hover:underline">
                            View All Transactions
                        </button>
                    </div>
                </div>

            </div>

            {/* Top Up Modal */}
            {showTopUpModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 max-[420px]:p-0">
                    <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4 max-[420px]:mx-0 max-[420px]:h-full max-[420px]:max-w-full max-[420px]:rounded-none max-[420px]:flex max-[420px]:flex-col">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">Top Up Credits</h3>
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Amount (USD)
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-2.5 text-gray-500">$</span>
                                <input
                                    type="number"
                                    value={topUpAmount}
                                    onChange={(e) => setTopUpAmount(e.target.value)}
                                    className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-primary"
                                    placeholder="0.00"
                                    min="10"
                                    step="0.01"
                                />
                            </div>
                            <p className="text-xs text-gray-500 mt-2">Minimum top-up amount is $10.00</p>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={() => {
                                    setShowTopUpModal(false);
                                    setTopUpAmount('');
                                }}
                                className="flex-1 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleTopUp}
                                disabled={!topUpAmount || parseFloat(topUpAmount) < 10}
                                className="flex-1 py-2 text-sm font-medium bg-primary text-white rounded hover:opacity-95 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Top Up
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Budget Modal */}
            {showBudgetModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 max-[420px]:p-0">
                    <div className="bg-white rounded-lg p-6 w-full max-w-md mx-auto max-h-[90vh] overflow-y-auto max-[420px]:h-full max-[420px]:max-w-full max-[420px]:max-h-full max-[420px]:rounded-none">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">Set Monthly Budget</h3>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Monthly Budget (USD)
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-2.5 text-gray-500">$</span>
                                <input
                                    type="number"
                                    value={budgetAmount}
                                    onChange={(e) => setBudgetAmount(e.target.value)}
                                    className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-primary"
                                    placeholder={monthlyBudget.toFixed(2)}
                                    min="0"
                                    step="0.01"
                                />
                            </div>
                            <p className="text-xs text-gray-500 mt-2">Current forecast: ${((thisMonthCost / 20) * 31).toFixed(2)}</p>
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-3">
                                Actions when budget threshold reached
                            </label>

                            <div className="space-y-3">
                                <label className="flex items-start gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={budgetActions.sendEmail}
                                        onChange={(e) => setBudgetActions({ ...budgetActions, sendEmail: e.target.checked })}
                                        className="mt-0.5 w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                                    />
                                    <div className="flex-1">
                                        <p className="text-sm text-gray-900">Send email alert</p>
                                        <p className="text-xs text-gray-500">Receive an email when threshold is reached</p>
                                    </div>
                                </label>

                                <label className="flex items-start gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={budgetActions.sendNotification}
                                        onChange={(e) => setBudgetActions({ ...budgetActions, sendNotification: e.target.checked })}
                                        className="mt-0.5 w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                                    />
                                    <div className="flex-1">
                                        <p className="text-sm text-gray-900">Dashboard notification</p>
                                        <p className="text-xs text-gray-500">Show notification in dashboard</p>
                                    </div>
                                </label>

                                <label className="flex items-start gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={budgetActions.pauseServices}
                                        onChange={(e) => setBudgetActions({ ...budgetActions, pauseServices: e.target.checked })}
                                        className="mt-0.5 w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                                    />
                                    <div className="flex-1">
                                        <p className="text-sm text-gray-900">Pause non-critical services</p>
                                        <p className="text-xs text-gray-500">Automatically pause services when budget exceeded</p>
                                    </div>
                                </label>
                            </div>
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Alert Threshold
                            </label>
                            <div className="flex items-center gap-3">
                                <input
                                    type="range"
                                    min="50"
                                    max="100"
                                    step="5"
                                    value={budgetActions.alertThreshold}
                                    onChange={(e) => setBudgetActions({ ...budgetActions, alertThreshold: parseInt(e.target.value) })}
                                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                                />
                                <span className="text-sm font-semibold text-gray-900 w-12 text-right">{budgetActions.alertThreshold}%</span>
                            </div>
                            <p className="text-xs text-gray-500 mt-2">Trigger alerts when spending reaches this percentage</p>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => {
                                    setShowBudgetModal(false);
                                    setBudgetAmount('');
                                }}
                                className="flex-1 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSetBudget}
                                disabled={!budgetAmount || parseFloat(budgetAmount) <= 0}
                                className="flex-1 py-2 text-sm font-medium bg-primary text-white rounded hover:opacity-95 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Set Budget
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Payment Method Modal */}
            {showAddPaymentModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 max-[420px]:p-0">
                    <div className="bg-white rounded-lg p-6 w-full max-w-md mx-auto max-h-[90vh] overflow-y-auto max-[420px]:h-full max-[420px]:max-w-full max-[420px]:max-h-full max-[420px]:rounded-none">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">Add Payment Method</h3>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Card Number
                            </label>
                            <div className="relative">
                                <CreditCardIcon className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
                                <input
                                    type="text"
                                    value={newPaymentMethod.cardNumber}
                                    onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, cardNumber: formatCardNumber(e.target.value) })}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-primary"
                                    placeholder="1234 5678 9012 3456"
                                    maxLength={19}
                                />
                            </div>
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Cardholder Name
                            </label>
                            <input
                                type="text"
                                value={newPaymentMethod.cardholderName}
                                onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, cardholderName: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-primary"
                                placeholder="John Doe"
                            />
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Expiry Date
                            </label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={newPaymentMethod.expiryMonth}
                                    onChange={(e) => {
                                        const val = e.target.value.replace(/\D/g, '');
                                        if (val.length <= 2 && (val === '' || parseInt(val) <= 12)) {
                                            setNewPaymentMethod({ ...newPaymentMethod, expiryMonth: val });
                                        }
                                    }}
                                    className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-primary text-center"
                                    placeholder="MM"
                                    maxLength={2}
                                />
                                <span className="flex items-center text-gray-500 text-lg">/</span>
                                <input
                                    type="text"
                                    value={newPaymentMethod.expiryYear}
                                    onChange={(e) => {
                                        const val = e.target.value.replace(/\D/g, '');
                                        if (val.length <= 2) {
                                            setNewPaymentMethod({ ...newPaymentMethod, expiryYear: val });
                                        }
                                    }}
                                    className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-primary text-center"
                                    placeholder="YY"
                                    maxLength={2}
                                />
                            </div>
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                CVV
                            </label>
                            <input
                                type="text"
                                value={newPaymentMethod.cvv}
                                onChange={(e) => {
                                    const val = e.target.value.replace(/\D/g, '');
                                    if (val.length <= 4) {
                                        setNewPaymentMethod({ ...newPaymentMethod, cvv: val });
                                    }
                                }}
                                className="w-24 px-4 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-primary text-center"
                                placeholder="123"
                                maxLength={4}
                            />
                        </div>

                        <div className="mb-4">
                            <label className="flex items-start gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={newPaymentMethod.setAsDefault}
                                    onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, setAsDefault: e.target.checked })}
                                    className="mt-0.5 w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                                />
                                <div className="flex-1">
                                    <p className="text-sm text-gray-900">Set as default payment method</p>
                                    <p className="text-xs text-gray-500">Use this card for future payments</p>
                                </div>
                            </label>
                        </div>

                        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4">
                            <div className="flex items-start gap-2">
                                <ExclamationCircleIcon className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />
                                <p className="text-xs text-gray-600">
                                    Your payment information is encrypted and secure. We never store your CVV.
                                </p>
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => {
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
                                className="flex-1 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleAddPaymentMethod}
                                disabled={
                                    !newPaymentMethod.cardNumber ||
                                    !newPaymentMethod.cardholderName ||
                                    !newPaymentMethod.expiryMonth ||
                                    !newPaymentMethod.expiryYear ||
                                    !newPaymentMethod.cvv ||
                                    newPaymentMethod.cardNumber.replace(/\s/g, '').length < 13
                                }
                                className="flex-1 py-2 text-sm font-medium bg-primary text-white rounded hover:opacity-95 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Add Card
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}
