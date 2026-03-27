interface ProgressBarProps {
    currentStep: number;
    totalSteps: number;
    steps: { id: number; name: string }[];
}

export default function ProgressBar({ currentStep, totalSteps, steps }: ProgressBarProps) {
    return (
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
                {steps.map((step) => (
                    <span
                        key={step.id}
                        className={`text-start ${currentStep >= step.id ? "text-gray-900 font-medium" : ""}`}
                        style={{ width: `${100 / totalSteps}%` }}
                    >
                        {currentStep > step.id ? "✓" : "○"} {step.name}
                    </span>
                ))}
            </div>
        </div>
    );
}
