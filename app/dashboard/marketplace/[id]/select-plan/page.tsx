"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import useMarketplaceDetail from '@/shared/hooks/useMarketplaceDetail';

export default function SelectPlanPage() {
    const params = useParams();
    const router = useRouter();
    const { id } = params as { id?: string };
    const { data, isLoading, isError } = useMarketplaceDetail(id);

    const app = data?.app;
    const billing = data?.billing;
    const pricingPlans = billing?.plans || [];

    const [selectedPlan, setSelectedPlan] = useState<string>('');

    // Set default selected plan when data loads
    useState(() => {
        if (pricingPlans.length > 0 && !selectedPlan) {
            setSelectedPlan(pricingPlans[0].id);
        }
    });

    const loadingPlans = isLoading;

    const handleContinue = () => {
        console.log(`Installing plan ${selectedPlan} for app ${app?.appName}`);
        // Handle plan installation logic here
        // router.push(`/dashboard/marketplace/${params.id}`);
    };

    return (
        <DashboardLayout>
            <div className="bg-gray-50 flex items-center p-6">
                <div className="w-full max-w-5xl">
                    {/* App Header */}
                    {app && (
                        <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
                            <div className="flex items-center gap-3">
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
                        </div>
                    )}

                    <div className="bg-white rounded-lg border border-gray-200">
                        <div className="p-6 border-b border-gray-200">
                            <h3 className="text-base font-semibold text-gray-900">Choose Your Plan</h3>
                            <p className="text-sm text-gray-500 mt-1">Select the plan that best fits your needs</p>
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
                                                    {plan.payAsYouGo ? 'Pay as you go' : plan.monthlyPrice === 0 ? 'FREE' : `$${plan.monthlyPrice}`}
                                                </div>
                                                {!plan.payAsYouGo && plan.monthlyPrice > 0 && (
                                                    <p className="text-xs text-gray-500 mt-0.5">per month</p>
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

                    {/* Navigation Buttons */}
                    <div className="flex items-center justify-between bg-white rounded-lg border border-gray-200 p-4 mt-6">
                        <button
                            type="button"
                            onClick={() => router.back()}
                            className="px-4 py-2 text-gray-700 rounded hover:bg-gray-50 transition-colors text-sm font-medium border border-gray-300"
                        >
                            Back
                        </button>
                        <div className="flex gap-1.5">
                            <div className="h-1.5 w-6 rounded-full bg-blue-600" />
                            <div className="h-1.5 w-1.5 rounded-full bg-gray-300" />
                        </div>
                        <button
                            type="button"
                            onClick={handleContinue}
                            disabled={!selectedPlan}
                            className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Continue
                        </button>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
