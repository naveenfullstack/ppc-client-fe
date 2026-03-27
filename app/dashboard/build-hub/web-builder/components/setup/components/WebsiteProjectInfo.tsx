interface WebsiteProjectInfoProps {
    websiteType: string;
    setWebsiteType: (value: string) => void;
}

export default function WebsiteProjectInfo({
    websiteType,
    setWebsiteType,
}: WebsiteProjectInfoProps) {
    const websiteTypes = [
        {
            value: "business-website",
            label: "Business Website",
            icon: "💼",
            description: "Showcase your company professionally"
        },
        {
            value: "e-commerce",
            label: "Online Store",
            icon: "🛍️",
            description: "Start selling products online"
        },
        {
            value: "portfolio",
            label: "Portfolio",
            icon: "🖼️",
            description: "Showcase your work and personal brand"
        },
        {
            value: "blog",
            label: "Blog",
            icon: "✍️",
            description: "Create a publishing site for articles"
        },
        {
            value: "product",
            label: "Product Website",
            icon: "📱",
            description: "Showcase your product effectively"
        },
        {
            value: "not-sure",
            label: "Not Sure / Other",
            icon: "❓",
            description: "I need help figuring out the best type for my project"
        }
    ];

    return (
        <div className="space-y-5 animate-fadeIn">
            <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    What type of website do you need? 🎯
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                    {websiteTypes.map((type) => (
                        <button
                            key={type.value}
                            type="button"
                            onClick={() => setWebsiteType(type.value)}
                            className={`p-3 rounded-md border text-left transition-all ${websiteType === type.value
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-300 bg-white hover:border-gray-400'
                                }`}
                        >
                            <div className="flex items-start gap-2">
                                <span className="text-xl">{type.icon}</span>
                                <div className="flex-1 min-w-0">
                                    <div className="font-semibold text-sm text-gray-900">
                                        {type.label}
                                    </div>
                                    <div className="text-xs text-gray-500 mt-0.5">
                                        {type.description}
                                    </div>
                                </div>
                                {websiteType === type.value && (
                                    <svg className="w-5 h-5 text-blue-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                    </svg>
                                )}
                            </div>
                        </button>
                    ))}
                </div>
            </div>


        </div>
    );
}
