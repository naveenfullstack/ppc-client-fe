interface WebsiteBasicInfoProps {
    websiteName: string;
    setWebsiteName: (value: string) => void;
    websiteType: string;
    setWebsiteType: (value: string) => void;
    description: string;
    setDescription: (value: string) => void;
}

export default function WebsiteBasicInfo({
    websiteName,
    setWebsiteName,
    websiteType,
    setWebsiteType,
    description,
    setDescription,
}: WebsiteBasicInfoProps) {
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
            value: "custom",
            label: "Custom Project",
            icon: "⚡",
            description: "Something unique in mind"
        },
        {
            value: "saas",
            label: "SaaS",
            icon: "☁️",
            description: "Software as a Service platform"
        }
    ];

    return (
        <div className="space-y-5 animate-fadeIn">
            <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    What should we call your project? ✏️
                </label>
                <input
                    type="text"
                    value={websiteName}
                    onChange={(e) => setWebsiteName(e.target.value)}
                    placeholder="e.g., My Awesome Startup, John's Portfolio..."
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    autoFocus
                />
                <p className="mt-1 text-xs text-gray-500">Don't worry, you can always change this later</p>
            </div>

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

            <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Tell us a bit more (optional) 💬
                </label>
                <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What's your vision? What makes your project special? (You can skip this for now)"
                    rows={3}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 resize-none"
                />
            </div>
        </div>
    );
}
