import { JSX } from "react";
import { Plan } from "@/shared/hooks/useMultipleBilling";

interface PlanCardProps {
    plan: Plan;
    isSelected: boolean;
    onSelect: () => void;
    billingCycle: "monthly" | "annual";
    masterFeatureList: { slug: string; name: string }[];
}

export default function PlanCard({
    plan,
    isSelected,
    onSelect,
    billingCycle,
    masterFeatureList,
}: PlanCardProps): JSX.Element {
    const renderFeatures = (): JSX.Element[] => {
        const planFeatureMap = new Map<string, string>();
        plan.features?.forEach((f: any) => {
            planFeatureMap.set(f.slug, f.name);
        });

        return masterFeatureList.map((masterFeature) => {
            const planSpecificFeatureName = planFeatureMap.get(masterFeature.slug);
            if (planSpecificFeatureName) {
                return (
                    <li
                        key={masterFeature.slug}
                        className="flex items-start gap-2 text-xs text-gray-700"
                    >
                        <svg
                            className="w-3.5 h-3.5 text-green-500 mt-0.5 flex-shrink-0"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M5 13l4 4L19 7"
                            />
                        </svg>
                        <span>{planSpecificFeatureName}</span>
                    </li>
                );
            } else {
                return (
                    <li
                        key={masterFeature.slug}
                        className="flex items-start gap-2 text-xs text-gray-400"
                    >
                        <svg
                            className="w-3.5 h-3.5 text-red-500 mt-0.5 flex-shrink-0"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                            />
                        </svg>
                        <span>{masterFeature.name}</span>
                    </li>
                );
            }
        });
    };

    return (
        <div
            onClick={onSelect}
            className={`relative border rounded-lg p-4 bg-gray-50 transition-all ${
                isSelected
                    ? "border-blue-600 ring-1 ring-blue-600/30 bg-white cursor-pointer"
                    : "border-gray-200 hover:border-gray-300 cursor-pointer"
            }`}
        >
            {plan.name.toLowerCase() === "business" && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                    <span className="bg-blue-600 text-white text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap">
                        Most Popular
                    </span>
                </div>
            )}

            <div className="flex items-start justify-between mb-1">
                <p className="text-sm font-semibold text-gray-800">{plan.name}</p>
                <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        isSelected ? "border-blue-600 bg-blue-600" : "border-gray-300 bg-white"
                    }`}
                >
                    {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                </div>
            </div>

            <p className="text-xs text-gray-600 mb-2">{plan.description}</p>

            <div className="mb-2">
                {plan.payAsYouGo ? (
                    <p className="text-3xl font-bold text-gray-900">Pay as you go</p>
                ) : plan.monthlyPrice === 0 || plan.monthlyPrice === "0" ? (
                    <p className="text-3xl font-bold text-gray-900">FREE</p>
                ) : plan.oneTime ? (
                    <>
                        <p className="text-3xl font-bold text-gray-900">
                            ${parseFloat(plan.monthlyPrice.toString()).toLocaleString("en-US", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                            })}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">One-time payment. <strong>No monthly fees.</strong></p>
                    </>
                ) : (
                    <>
                        {billingCycle === "annual" &&
                        plan.annualPrice &&
                        plan.annualPrice > 0 ? (
                            <div className="flex items-baseline gap-2">
                                <p className="text-3xl font-bold text-gray-900">
                                    $
                                    {(
                                        parseFloat(plan.annualPrice.toString()) / 12
                                    ).toLocaleString("en-US", {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                    })}
                                    <span className="text-sm font-bold text-gray-900">
                                        /mo
                                    </span>
                                </p>
                                <span className="text-sm font-medium text-gray-400 line-through">
                                    $
                                    {parseFloat(plan.monthlyPrice.toString()).toLocaleString(
                                        "en-US",
                                        {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2,
                                        }
                                    )}
                                    /mo
                                </span>
                            </div>
                        ) : (
                            <p className="text-3xl font-bold text-gray-900">
                                $
                                {parseFloat(plan.monthlyPrice.toString()).toLocaleString(
                                    "en-US",
                                    {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                    }
                                )}
                                <span className="text-xs font-bold text-gray-900">/mo</span>
                            </p>
                        )}
                    </>
                )}
            </div>

            <div className="mb-2 flex items-start">
                {billingCycle === "annual" &&
                plan.annualPrice &&
                plan.annualPrice > 0 &&
                !plan.oneTime ? (
                    <p className="text-xs text-gray-600 mt-1">
                        Billed $
                        {parseFloat(plan.annualPrice.toString()).toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}{" "}
                        Annually
                    </p>
                ) : billingCycle === "monthly" &&
                  plan.annualPrice &&
                  plan.annualPrice > 0 &&
                  !plan.oneTime &&
                  parseFloat(plan.monthlyPrice.toString()) * 12 >
                    parseFloat(plan.annualPrice.toString()) ? (
                    <p className="text-xs text-green-700 font-medium bg-green-50 px-2 py-0.5 rounded border border-green-200 mt-1">
                        Save $
                        {(
                            parseFloat(plan.monthlyPrice.toString()) * 12 -
                            parseFloat(plan.annualPrice.toString())
                        ).toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}
                        /yr with Annual Plan
                    </p>
                ) : null}
            </div>

            <ul className="space-y-3">{renderFeatures()}</ul>
        </div>
    );
}
