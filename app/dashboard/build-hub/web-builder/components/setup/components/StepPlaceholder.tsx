interface StepPlaceholderProps {
    stepNumber: number;
}

export default function StepPlaceholder({ stepNumber }: StepPlaceholderProps) {
    return (
        <div className="p-4 min-h-48 flex items-center justify-center">
            <p className="text-gray-600">UI for Step {stepNumber}</p>
        </div>
    );
}
