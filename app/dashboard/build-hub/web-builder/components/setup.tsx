"use client";

import { useState, useEffect, JSX } from "react";
import { FaWrench, FaCheck, FaTimes } from "react-icons/fa";
import { MdWeb } from "react-icons/md";
import { useMultipleBilling, Plan } from "@/shared/hooks/useMultipleBilling";
import { BILLING_IDS } from "@/shared/config/billing";

type BuildType = "new" | "maintain" | null;

export default function SetupTab() {
    const [buildType, setBuildType] = useState<BuildType>(null);
    const [currentStep, setCurrentStep] = useState(1);
    const [selectedPlan, setSelectedPlan] = useState<string>('');
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');

    const maintenanceBillingId = buildType === 'maintain' && BILLING_IDS.MAINTANANCE
        ? BILLING_IDS.MAINTANANCE.billingId
        : undefined;

    const { data: maintenanceBillingData, isLoading: isLoadingMaintenanceBilling } = useMultipleBilling(
        maintenanceBillingId ? [maintenanceBillingId] : undefined
    );

    const maintenanceBilling = maintenanceBillingData?.billings?.[0];

    useEffect(() => {
        if (maintenanceBilling?.plans?.length && !selectedPlan) {
            const businessPlan = maintenanceBilling.plans.find((p: Plan) => p.name.toLowerCase() === 'business');
            if (businessPlan) {
                setSelectedPlan(businessPlan.id);
            } else if (maintenanceBilling.plans.length > 0) {
                setSelectedPlan(maintenanceBilling.plans[0].id);
            }
        }
    }, [maintenanceBilling?.plans, selectedPlan]);

    const masterFeatureList: { slug: string, name: string }[] = [];
    if (buildType === 'maintain' && maintenanceBilling?.plans && maintenanceBilling.plans.length > 0) {
        const masterFeatureSlugs = new Set<string>();
        const allPlansFeatures = maintenanceBilling.plans.flatMap((plan: Plan) => plan.features || []);

        allPlansFeatures.forEach((f: any) => {
            if (f.slug && !masterFeatureSlugs.has(f.slug)) {
                masterFeatureList.push({ slug: f.slug, name: f.name });
                masterFeatureSlugs.add(f.slug);
            }
        });
    }

    const steps = [
        { id: 1, name: "Started" },
        { id: 2, name: "Almost there" },
        { id: 3, name: "Step 3" },
        { id: 4, name: "Final step" },
    ];
    const totalSteps = steps.length;

    return (
        <div className={`bg-white border p-4 rounded border-gray-300 ${currentStep === 2 ? "max-w-6xl" : "max-w-4xl"} duration-300 space-y-4`}>
            <div className="flex items-center justify-between gap-2">
                <div>
                    <h2 className="text-xl font-semibold text-gray-900">
                        What are we building?
                    </h2>
                    <p className="text-sm text-gray-500">
                        Tell us your vision so we can get started.
                    </p>
                </div>

            </div>

            {/* Progress Bar */}
            <div className="mt-4 space-y-3">
                <div className="flex justify-between text-xs text-gray-600">
                    <span>Your Progress</span>
                    <span>{Math.round(((currentStep - 1) / (totalSteps - 1)) * 100)}% Complete</span>
                </div>
                <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-blue-600 rounded-full transition-all duration-500 ease-out"
                        style={{ width: `${((currentStep - 1) / (totalSteps - 1)) * 100}%` }}
                    />
                </div>
                <div className="flex justify-start text-xs text-gray-500 w-full">
                    {steps.map((step, index) => (
                        <span key={step.id} className={`text-start ${currentStep >= step.id ? "text-gray-900 font-medium" : ""}`} style={{ width: `${100 / totalSteps}%` }}>
                            {currentStep > step.id ? "✓" : "○"} {step.name}
                        </span>
                    ))}
                </div>
            </div>

            <hr className="text-gray-300" />

            {currentStep === 1 && (
                <div className="flex flex-col sm:flex-row gap-4 py-4">
                    <div
                        onClick={() => setBuildType("new")}
                        className={`relative cursor-pointer border rounded-lg p-6 flex flex-col items-center justify-center text-center transition-all ${buildType === 'new' ? 'border-blue-600 ring-1 ring-blue-600' : 'border-gray-300 hover:border-gray-400'}`}
                    >
                        <div className={`absolute top-2 left-2 w-4 h-4 rounded-full border-1 flex items-center justify-center transition-all ${buildType === 'new' ? 'border-blue-600' : 'border-gray-400'}`}>
                            {buildType === 'new' && <div className="w-2 h-2 bg-blue-600 rounded-full"></div>}
                        </div>
                        <MdWeb className="w-8 h-8 mb-2 text-gray-500" />
                        <h3 className="font-semibold text-gray-900">New Website</h3>
                        <p className="text-sm text-gray-500 mt-1">Build a brand new site from scratch.</p>
                    </div>
                    <div
                        onClick={() => setBuildType("maintain")}
                        className={`relative cursor-pointer border rounded-lg p-6 flex flex-col items-center justify-center text-center transition-all ${buildType === 'maintain' ? 'border-blue-600 ring-1 ring-blue-600' : 'border-gray-300 hover:border-gray-400'}`}
                    >
                        <div className={`absolute top-2 left-2 w-4 h-4 rounded-full border-1 flex items-center justify-center transition-all ${buildType === 'maintain' ? 'border-blue-600' : 'border-gray-400'}`}>
                            {buildType === 'maintain' && <div className="w-2 h-2 bg-blue-600 rounded-full"></div>}
                        </div>
                        <FaWrench className="w-8 h-8 mb-2 text-gray-500" />
                        <h3 className="font-semibold text-gray-900">Maintain My Site</h3>
                        <p className="text-sm text-gray-500 mt-1">Update or manage an existing website.</p>
                    </div>
                </div>
            )}

            {currentStep === 2 && (
                <div>
                    {buildType === 'new' && (
                        <div className="p-4 min-h-48 flex items-center justify-center">
                            UI for New Website Step 2
                        </div>
                    )}
                    {buildType === 'maintain' && (
                        <div>
                            {isLoadingMaintenanceBilling && <p>Loading plans...</p>}
                            {!isLoadingMaintenanceBilling && !maintenanceBilling && (
                                <p className="text-sm text-gray-600">
                                    Maintenance plans are not available at this moment. Please try again later.
                                </p>
                            )}

                            <div className="flex items-center justify-center mb-8">
                                <div className="bg-gray-100 p-1 rounded-lg inline-flex items-center">
                                    <button
                                        type="button"
                                        onClick={() => setBillingCycle('monthly')}
                                        className={`px-5 py-1.5 text-sm font-medium rounded-md transition-all ${billingCycle === 'monthly' ? 'bg-white text-blue-800 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
                                    >
                                        Monthly
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setBillingCycle('annual')}
                                        className={`px-5 py-1.5 text-sm font-medium rounded-md transition-all ${billingCycle === 'annual' ? 'bg-white text-blue-800 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
                                    >
                                        Annual
                                    </button>
                                </div>
                            </div>

                            {maintenanceBilling && (
                                <>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                        {maintenanceBilling.plans.map((plan: Plan) => (
                                            <div
                                                key={plan.id}
                                                onClick={() => setSelectedPlan(plan.id)}
                                                className={`relative border rounded-lg p-4 bg-gray-50 transition-all ${selectedPlan === plan.id
                                                    ? 'border-blue-600 ring-1 ring-blue-600/30 bg-white cursor-pointer'
                                                    : 'border-gray-200 hover:border-gray-300 cursor-pointer'
                                                    }`}
                                            >
                                                {plan.name.toLowerCase() === 'business' && (
                                                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                                                        <span className="bg-blue-600 text-white text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap">Most Popular</span>
                                                    </div>
                                                )}
                                                <div className="flex items-start justify-between mb-1">
                                                    <p className="text-sm font-semibold text-gray-800">{plan.name}</p>
                                                    <div
                                                        className={`w-4 h-4 rounded-full border flex items-center justify-center ${selectedPlan === plan.id
                                                            ? 'border-blue-600 bg-blue-600'
                                                            : 'border-gray-300 bg-white'
                                                            }`}
                                                    >
                                                        {selectedPlan === plan.id && (
                                                            <div className="w-1.5 h-1.5 rounded-full bg-white" />
                                                        )}
                                                    </div>
                                                </div>
                                                <p className="text-xs text-gray-600 h-8 mb-2">{plan.description}</p>
                                                <div className="mb-2">
                                                    {plan.payAsYouGo ? (
                                                        <p className="text-3xl font-bold text-gray-900">Pay as you go</p>
                                                    ) : (plan.monthlyPrice === 0 || plan.monthlyPrice === "0") ? (
                                                        <p className="text-3xl font-bold text-gray-900">FREE</p>
                                                    ) : (
                                                        <>
                                                            {billingCycle === 'annual' && plan.annualPrice && plan.annualPrice > 0 ? (
                                                                <div className="flex items-baseline gap-2">
                                                                    <p className="text-3xl font-bold text-gray-900">
                                                                        ${(parseFloat(plan.annualPrice.toString()) / 12).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}<span className="text-sm font-bold text-gray-900">/mo</span>
                                                                    </p>
                                                                    <span className="text-sm font-medium text-gray-400 line-through">
                                                                        ${parseFloat(plan.monthlyPrice.toString()).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mo
                                                                    </span>
                                                                </div>
                                                            ) : (
                                                                <p className="text-3xl font-bold text-gray-900">
                                                                    ${parseFloat(plan.monthlyPrice.toString()).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}<span className="text-xs font-bold text-gray-900">/mo</span>
                                                                </p>
                                                            )}
                                                        </>
                                                    )}
                                                </div>

                                                <div className="h-8 mb-2 flex items-start">
                                                    {billingCycle === 'annual' && plan.annualPrice && plan.annualPrice > 0 ? (
                                                        <p className="text-xs text-gray-600 mt-1">
                                                            Billed ${parseFloat(plan.annualPrice.toString()).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Annually
                                                        </p>
                                                    ) : billingCycle === 'monthly' && plan.annualPrice && plan.annualPrice > 0 && (parseFloat(plan.monthlyPrice.toString()) * 12) > parseFloat(plan.annualPrice.toString()) ? (
                                                        <p className="text-xs text-green-700 font-medium bg-green-50 px-2 py-0.5 rounded border border-green-200 mt-1">
                                                            Save ${((parseFloat(plan.monthlyPrice.toString()) * 12) - parseFloat(plan.annualPrice.toString())).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/yr with Annual Plan
                                                        </p>
                                                    ) : null}
                                                </div>

                                                <ul className="space-y-3">
                                                    {((): JSX.Element[] => {
                                                        const planFeatureMap = new Map<string, string>();
                                                        plan.features?.forEach((f: any) => {
                                                            planFeatureMap.set(f.slug, f.name);
                                                        });

                                                        return masterFeatureList.map(masterFeature => {
                                                            const planSpecificFeatureName = planFeatureMap.get(masterFeature.slug);
                                                            if (planSpecificFeatureName) {
                                                                return (
                                                                    <li key={masterFeature.slug} className="flex items-start gap-2 text-xs text-gray-700">
                                                                        <svg className="w-3.5 h-3.5 text-green-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                                                        <span>{planSpecificFeatureName}</span>
                                                                    </li>
                                                                );
                                                            } else {
                                                                return (
                                                                    <li key={masterFeature.slug} className="flex items-start gap-2 text-xs text-gray-400">
                                                                        <svg className="w-3.5 h-3.5 text-red-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                                                        <span>{masterFeature.name}</span>
                                                                    </li>
                                                                );
                                                            }
                                                        });
                                                    })()}
                                                </ul>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            )}
            {currentStep === 3 && <div className="p-4 min-h-48 flex items-center justify-center">UI for Step 3</div>}
            {currentStep === 4 && <div className="p-4 min-h-48 flex items-center justify-center">UI for Step 4</div>}

            <div className="flex justify-between pt-4">
                <button
                    onClick={() => {
                        if (currentStep > 1) {
                            setCurrentStep(currentStep - 1);
                        }
                    }}
                    disabled={currentStep === 1}
                    className="rounded-md bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Back
                </button>
                <button
                    onClick={() => {
                        if (currentStep < steps.length) {
                            setCurrentStep(currentStep + 1);
                        }
                    }}
                    disabled={(currentStep === 1 && !buildType) || (currentStep === 2 && buildType === 'maintain' && !selectedPlan) || currentStep === totalSteps}
                    className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-600/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Next Step
                </button>
            </div>
        </div>
    );
}
