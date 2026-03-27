import { Plan } from "@/shared/hooks/useMultipleBilling";
import BillingCycleSelector from "./BillingCycleSelector";
import PlanCard from "./PlanCard";

interface MaintainPlanSelectionProps {
    maintenanceBilling: any;
    isLoadingMaintenanceBilling: boolean;
    selectedPlan: string;
    onSelectPlan: (planId: string) => void;
    billingCycle: "monthly" | "annual";
    onBillingCycleChange: (cycle: "monthly" | "annual") => void;
}

export default function MaintainPlanSelection({
    maintenanceBilling,
    isLoadingMaintenanceBilling,
    selectedPlan,
    onSelectPlan,
    billingCycle,
    onBillingCycleChange,
}: MaintainPlanSelectionProps) {
    // Generate master feature list
    const masterFeatureList: { slug: string; name: string }[] = [];
    if (maintenanceBilling?.plans && maintenanceBilling.plans.length > 0) {
        const masterFeatureSlugs = new Set<string>();
        const allPlansFeatures = maintenanceBilling.plans.flatMap(
            (plan: Plan) => plan.features || []
        );

        allPlansFeatures.forEach((f: any) => {
            if (f.slug && !masterFeatureSlugs.has(f.slug)) {
                masterFeatureList.push({ slug: f.slug, name: f.name });
                masterFeatureSlugs.add(f.slug);
            }
        });
    }

    return (
        <div>
            {isLoadingMaintenanceBilling && <p>Loading plans...</p>}
            {!isLoadingMaintenanceBilling && !maintenanceBilling && (
                <p className="text-sm text-gray-600">
                    Maintenance plans are not available at this moment. Please try again
                    later.
                </p>
            )}

            {maintenanceBilling && (
                <>
                    <BillingCycleSelector
                        billingCycle={billingCycle}
                        onCycleChange={onBillingCycleChange}
                    />

                    <div className={`grid grid-cols-1 md:grid-cols-2 ${maintenanceBilling.plans.length < 4 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-4`}>
                        {maintenanceBilling.plans.map((plan: Plan) => (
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
