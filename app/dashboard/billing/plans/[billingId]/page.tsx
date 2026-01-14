"use client";

import { useEffect, useState } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { useBilling } from '@/shared/hooks/useBilling';
import DashboardLayout from '@/shared/layouts/DashboardLayout';
import { HiOutlineArrowLeft as ArrowLeftIcon, HiOutlineCheck as CheckIcon } from 'react-icons/hi2';

export default function BillingPlansPage() {
    const router = useRouter();
    const params = useParams();
    const searchParams = useSearchParams();
    const billingId = params.billingId as string;
    const currentPlanId = searchParams.get('planId');

    const { data: billingData, isLoading } = useBilling(billingId);

    const handlePlanAction = (planId: string, action: 'upgrade' | 'downgrade') => {
        // Implement upgrade/downgrade logic
        console.log(`${action} to plan:`, planId);
    };

    const plans = billingData?.billing?.plans || [];
    const currentPlanIndex = plans.findIndex((plan: any) => plan.id === currentPlanId);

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
                        <h1 className="text-2xl font-bold text-gray-900">Choose Your Plan</h1>
                        <p className="text-sm text-gray-500 mt-1">
                            {billingData?.billing?.billingName || 'Select a plan that works best for you'}
                        </p>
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
                                                ) : plan.monthlyPrice === 0 ? (
                                                    <p className="text-2xl font-bold text-gray-900">FREE</p>
                                                ) : (
                                                    <>
                                                        <p className="text-2xl font-bold text-gray-900">
                                                            ${plan.monthlyPrice?.toFixed(1)}
                                                        </p>
                                                        <p className="text-xs text-gray-500">per month</p>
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
                                                        className="w-full py-2 px-3 text-xs font-medium bg-primary text-white rounded hover:opacity-90 transition-opacity"
                                                    >
                                                        Upgrade
                                                    </button>
                                                ) : canDowngrade ? (
                                                    <button
                                                        onClick={() => handlePlanAction(plan.id, 'downgrade')}
                                                        className="w-full py-2 px-3 text-xs font-medium bg-white text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                                                    >
                                                        Downgrade
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => handlePlanAction(plan.id, 'upgrade')}
                                                        className="w-full py-2 px-3 text-xs font-medium bg-primary text-white rounded hover:opacity-90 transition-opacity"
                                                    >
                                                        Select Plan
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
