interface BillingCycleSelectorProps {
    billingCycle: "monthly" | "annual";
    onCycleChange: (cycle: "monthly" | "annual") => void;
}

export default function BillingCycleSelector({
    billingCycle,
    onCycleChange,
}: BillingCycleSelectorProps) {
    return (
        <div className="flex items-center justify-center mb-8">
            <div className="bg-gray-100 p-1 rounded-lg inline-flex items-center">
                <button
                    type="button"
                    onClick={() => onCycleChange("monthly")}
                    className={`px-5 py-1.5 text-sm font-medium rounded-md transition-all ${
                        billingCycle === "monthly"
                            ? "bg-white text-blue-800 shadow-sm"
                            : "text-gray-600 hover:text-gray-900"
                    }`}
                >
                    Monthly
                </button>
                <button
                    type="button"
                    onClick={() => onCycleChange("annual")}
                    className={`px-5 py-1.5 text-sm font-medium rounded-md transition-all ${
                        billingCycle === "annual"
                            ? "bg-white text-blue-800 shadow-sm"
                            : "text-gray-600 hover:text-gray-900"
                    }`}
                >
                    Annual
                </button>
            </div>
        </div>
    );
}
