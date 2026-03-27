import { Plan } from "@/shared/hooks/useMultipleBilling";
import BillingCycleSelector from "./BillingCycleSelector";
import PlanCard from "./PlanCard";

interface WebsitePlanSelectionProps {
    websiteBilling: any;
    isLoadingWebsiteBilling: boolean;
    selectedPlan: string;
    onSelectPlan: (planId: string) => void;
    billingCycle: "monthly" | "annual";
    onBillingCycleChange: (cycle: "monthly" | "annual") => void;
}

export default function WebsitePlanSelection({
    websiteBilling,
    isLoadingWebsiteBilling,
    selectedPlan,
    onSelectPlan,
    billingCycle,
    onBillingCycleChange,
}: WebsitePlanSelectionProps) {
    // Generate master feature list
    const masterFeatureList: { slug: string; name: string }[] = [];
    if (websiteBilling?.plans && websiteBilling.plans.length > 0) {
        const masterFeatureSlugs = new Set<string>();
        const allPlansFeatures = websiteBilling.plans.flatMap(
            (plan: Plan) => plan.features || []
        );

        allPlansFeatures.forEach((f: any) => {
            if (f.slug && !masterFeatureSlugs.has(f.slug)) {
                masterFeatureList.push({ slug: f.slug, name: f.name });
                masterFeatureSlugs.add(f.slug);
            }
        });
    }

    // Check if plans are one-time pricing
    const isOneTimePricing = websiteBilling?.plans?.[0]?.oneTime === true;

    return (
        <div>
            {isLoadingWebsiteBilling && <p>Loading website packages...</p>}
            {!isLoadingWebsiteBilling && !websiteBilling && (
                <p className="text-sm text-gray-600">
                    Website packages are not available at this moment. Please try again later.
                </p>
            )}

            {websiteBilling && (
                <>
                    {!isOneTimePricing && (
                        <BillingCycleSelector
                            billingCycle={billingCycle}
                            onCycleChange={onBillingCycleChange}
                        />
                    )}

                    <div className={`grid grid-cols-1 md:grid-cols-2 ${websiteBilling.plans.length < 4 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-4`}>
                        {websiteBilling.plans.map((plan: Plan) => (
                            <PlanCard
                                key={plan.id}
                                plan={plan}
                                isSelected={selectedPlan === plan.id}
                                onSelect={() => onSelectPlan(plan.id)}
                                billingCycle={billingCycle}
                                masterFeatureList={masterFeatureList}
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
