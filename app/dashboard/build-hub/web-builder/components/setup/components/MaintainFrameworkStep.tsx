import React from "react";

export const maintainFrameworks = [
    { id: 'WordPress', name: 'WordPress', icon: '📝' },
    { id: 'Shopify', name: 'Shopify', icon: '🛍️' },
    { id: 'React', name: 'React', icon: '⚛️' },
    { id: 'Next.js', name: 'Next.js', icon: '▲' },
    { id: 'Node.js', name: 'Node.js', icon: '🟢' },
    { id: 'PHP', name: 'PHP / Laravel', icon: '🐘' },
    { id: 'Other', name: 'Other', icon: '⚙️' },
];

interface MaintainFrameworkStepProps {
    framework: string;
    setFramework: (val: string) => void;
    customFramework: string;
    setCustomFramework: (val: string) => void;
}

export function MaintainFrameworkStep({
    framework,
    setFramework,
    customFramework,
    setCustomFramework
}: MaintainFrameworkStepProps) {
    return (
        <div className="space-y-6 animate-in fade-in">
            <div>
                <h3 className="text-lg font-semibold text-gray-900">Website Framework</h3>
                <p className="text-sm text-gray-500 mt-1">What technology or platform is your website built on?</p>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {maintainFrameworks.map((fw) => (
                    <button
                        key={fw.id}
                        onClick={() => setFramework(fw.id)}
                        className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all duration-200 ${
                            framework === fw.id
                                ? "border-blue-600 bg-blue-50/50 shadow-sm"
                                : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                        }`}
                    >
                        <span className="text-3xl mb-2">{fw.icon}</span>
                        <span className={`text-sm font-medium ${framework === fw.id ? "text-blue-900" : "text-gray-700"}`}>
                            {fw.name}
                        </span>
                    </button>
                ))}
            </div>

            {framework === 'Other' && (
                <div className="mt-4 animate-in slide-in-from-top-2">
                    <label htmlFor="customFramework" className="block text-sm font-medium text-gray-700 mb-1">Please specify your framework/CMS</label>
                    <input
                        id="customFramework"
                        type="text"
                        value={customFramework}
                        onChange={(e) => setCustomFramework(e.target.value)}
                        placeholder="e.g., Vue.js, Magento, Django..."
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                </div>
            )}
        </div>
    );
}
