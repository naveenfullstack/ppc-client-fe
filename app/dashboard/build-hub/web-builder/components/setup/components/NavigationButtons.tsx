interface NavigationButtonsProps {
    currentStep: number;
    totalSteps: number;
    canGoNext: boolean;
    onBack: () => void;
    onNext: () => void;
}

export default function NavigationButtons({
    currentStep,
    totalSteps,
    canGoNext,
    onBack,
    onNext,
}: NavigationButtonsProps) {
    return (
        <div className="flex justify-between pt-4">
            <button
                onClick={onBack}
                disabled={currentStep === 1}
                className="rounded-md bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                Back
            </button>
            <button
                onClick={onNext}
                disabled={!canGoNext || currentStep === totalSteps}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-600/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                Next Step
            </button>
        </div>
    );
}
