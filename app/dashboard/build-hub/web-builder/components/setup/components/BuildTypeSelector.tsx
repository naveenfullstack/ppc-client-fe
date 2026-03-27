import { MdWeb } from "react-icons/md";
import { FaWrench } from "react-icons/fa";
import { FaRegChartBar } from "react-icons/fa6";

type BuildType = "new" | "maintain" | "analytics" | null;

interface BuildTypeSelectorProps {
    buildType: BuildType;
    onSelect: (type: "new" | "maintain" | "analytics") => void;
}

export default function BuildTypeSelector({ buildType, onSelect }: BuildTypeSelectorProps) {
    const options = [
        {
            id: "new",
            icon: MdWeb,
            title: "New Website",
            description: "Build a brand new site from scratch.",
        },
        {
            id: "maintain",
            icon: FaWrench,
            title: "Maintain My Site",
            description: "Manage an existing website.",
        },
        {
            id: "analytics",
            icon: FaRegChartBar,
            title: "Metrics Only",
            description: "View your Website Metrics",
        },
    ];

    return (
        <div className="flex grid grid-cols-3 gap-4 py-4">
            {options.map((option) => {
                const Icon = option.icon;
                const isSelected = buildType === option.id;

                return (
                    <div
                        key={option.id}
                        onClick={() => onSelect(option.id as "new" | "maintain" | "analytics")}
                        className={`relative cursor-pointer border rounded-lg p-6 flex flex-col items-center justify-center text-center transition-all ${isSelected ? "border-blue-600 ring-1 ring-blue-600" : "border-gray-300 hover:border-gray-400"
                            }`}
                    >
                        <div
                            className={`absolute top-2 left-2 w-4 h-4 rounded-full border-1 flex items-center justify-center transition-all ${isSelected ? "border-blue-600" : "border-gray-400"
                                }`}
                        >
                            {isSelected && <div className="w-2 h-2 bg-blue-600 rounded-full"></div>}
                        </div>
                        <Icon className="w-8 h-8 mb-2 text-gray-500" />
                        <h3 className="font-semibold text-gray-900">{option.title}</h3>
                        <p className="text-sm text-gray-500 mt-1">{option.description}</p>
                    </div>
                );
            })}
        </div>
    );
}
