import React from "react";
import Image from "next/image";

export const maintainFrameworks = [
    { id: 'WordPress', name: 'WordPress', icon: '/images/icons/logos/WordPress.png' },
    { id: 'Shopify', name: 'Shopify', icon: '/images/icons/logos/shopify-logo.svg' },
    { id: 'Wix', name: 'Wix', icon: '/images/icons/logos/wix.svg' },
    { id: 'Webflow', name: 'Webflow', icon: '/images/icons/logos/webflow.svg' },
    { id: 'Framer', name: 'Framer', icon: '/images/icons/logos/framer.svg' },
    { id: 'Squarespace', name: 'Squarespace', icon: '/images/icons/logos/squarespace.svg' },
    { id: 'Code', name: 'code', icon: '/images/icons/logos/code.svg' },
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
                        <Image
                            src={fw.icon}
                            alt={fw.name}
                            width={48}
                            height={48}
                            className="mb-2"
                        />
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
