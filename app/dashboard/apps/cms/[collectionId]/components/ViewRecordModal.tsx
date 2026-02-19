"use client";

import { useState } from 'react';
import { FiX, FiChevronRight, FiArrowLeft } from 'react-icons/fi';

interface ViewRecordModalProps {
    isOpen: boolean;
    onClose: () => void;
    record: any;
    schema: any;
}

interface NavigationStep {
    label: string;
    data: any;
    schema: any;
    path: string[];
}

export default function ViewRecordModal({ isOpen, onClose, record, schema }: ViewRecordModalProps) {
    const [navigationStack, setNavigationStack] = useState<NavigationStep[]>([
        { label: 'Record', data: record, schema: schema, path: [] }
    ]);

    if (!isOpen) return null;

    const currentStep = navigationStack[navigationStack.length - 1];
    const currentData = currentStep.data;
    const currentSchema = currentStep.schema;

    const navigateInto = (key: string, value: any, fieldSchema: any) => {
        setNavigationStack([...navigationStack, {
            label: key,
            data: value,
            schema: fieldSchema,
            path: [...currentStep.path, key]
        }]);
    };

    const navigateBack = () => {
        if (navigationStack.length > 1) {
            setNavigationStack(navigationStack.slice(0, -1));
        }
    };

    const navigateToIndex = (index: number) => {
        setNavigationStack(navigationStack.slice(0, index + 1));
    };

    const renderValue = (key: string, value: any, fieldDef: any) => {
        // Handle array type
        if (Array.isArray(value)) {
            return (
                <button
                    onClick={() => navigateInto(key, value, fieldDef?.fields || {})}
                    className="px-3 py-1.5 text-xs bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors"
                >
                    Array [{value.length} items] →
                </button>
            );
        }

        // Handle object type
        if (value !== null && typeof value === 'object') {
            const fieldCount = Object.keys(value).length;
            return (
                <button
                    onClick={() => navigateInto(key, value, fieldDef?.fields || {})}
                    className="px-3 py-1.5 text-xs bg-purple-50 text-purple-600 rounded hover:bg-purple-100 transition-colors"
                >
                    Object [{fieldCount} fields] →
                </button>
            );
        }

        // Handle primitive values
        if (typeof value === 'boolean') {
            return <span className="text-xs text-gray-700">{value ? 'true' : 'false'}</span>;
        }

        if (value === null || value === undefined) {
            return <span className="text-xs text-gray-400 italic">null</span>;
        }

        // Handle URLs (images)
        if (typeof value === 'string' && (value.startsWith('http://') || value.startsWith('https://'))) {
            if (value.match(/\.(jpg|jpeg|png|gif|webp|avif|svg)(\?|$)/i)) {
                return (
                    <div className="flex items-center gap-2">
                        <img src={value} alt={key} className="w-16 h-16 object-cover rounded border border-gray-200" />
                        <a 
                            href={value} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-xs text-blue-600 hover:underline truncate max-w-xs"
                        >
                            {value}
                        </a>
                    </div>
                );
            }
            return (
                <a 
                    href={value} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 hover:underline"
                >
                    {value}
                </a>
            );
        }

        return <span className="text-xs text-gray-700 break-all">{String(value)}</span>;
    };

    const renderArrayItems = () => {
        if (!Array.isArray(currentData)) return null;

        return currentData.map((item, index) => (
            <div key={index} className="border border-gray-200 rounded p-3 hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-gray-600">Item {index + 1}</span>
                    {typeof item === 'object' && item !== null && (
                        <button
                            onClick={() => navigateInto(`[${index}]`, item, currentSchema)}
                            className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                        >
                            View <FiChevronRight className="text-xs" />
                        </button>
                    )}
                </div>
                {typeof item === 'object' && item !== null ? (
                    <div className="text-xs text-gray-500">
                        {Array.isArray(item) 
                            ? `Array [${item.length} items]`
                            : `Object [${Object.keys(item).length} fields]`
                        }
                    </div>
                ) : (
                    <div className="text-xs text-gray-700">{String(item)}</div>
                )}
            </div>
        ));
    };

    const renderObjectFields = () => {
        if (Array.isArray(currentData) || typeof currentData !== 'object' || currentData === null) {
            return null;
        }

        return Object.entries(currentData).map(([key, value]) => {
            const fieldDef = currentSchema?.[key];

            return (
                <div key={key} className="border-b border-gray-200 last:border-b-0 py-3">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                            <div className="text-xs font-medium text-gray-700 mb-1">{key}</div>
                            <div className="text-xs text-gray-500 mb-2">
                                Type: {fieldDef?.type || (Array.isArray(value) ? 'array' : typeof value)}
                            </div>
                        </div>
                        <div className="flex-shrink-0">
                            {renderValue(key, value, fieldDef)}
                        </div>
                    </div>
                </div>
            );
        });
    };

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg w-full max-w-3xl max-h-[85vh] flex flex-col shadow-xl">
                {/* Header */}
                <div className="border-b border-gray-200 px-6 py-4">
                    <div className="flex items-center justify-between mb-3">
                        <h2 className="text-lg font-semibold text-gray-900">View Record</h2>
                        <button
                            onClick={onClose}
                            className="text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <FiX className="text-xl" />
                        </button>
                    </div>

                    {/* Breadcrumb Navigation */}
                    <div className="flex items-center gap-2 text-sm">
                        {navigationStack.length > 1 && (
                            <button
                                onClick={navigateBack}
                                className="p-1 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition-colors"
                            >
                                <FiArrowLeft />
                            </button>
                        )}
                        <div className="flex items-center gap-1 overflow-x-auto">
                            {navigationStack.map((step, index) => (
                                <div key={index} className="flex items-center gap-1 flex-shrink-0">
                                    {index > 0 && <FiChevronRight className="text-xs text-gray-400" />}
                                    <button
                                        onClick={() => navigateToIndex(index)}
                                        className={`text-xs px-2 py-1 rounded transition-colors ${
                                            index === navigationStack.length - 1
                                                ? 'bg-blue-100 text-blue-700 font-medium'
                                                : 'text-gray-600 hover:bg-gray-100'
                                        }`}
                                    >
                                        {step.label}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    {Array.isArray(currentData) ? (
                        <div className="space-y-3">
                            <div className="text-sm text-gray-600 mb-4">
                                Array with {currentData.length} item{currentData.length !== 1 ? 's' : ''}
                            </div>
                            {renderArrayItems()}
                        </div>
                    ) : typeof currentData === 'object' && currentData !== null ? (
                        <div className="bg-white border border-gray-200 rounded">
                            {renderObjectFields()}
                        </div>
                    ) : (
                        <div className="text-sm text-gray-700">
                            {String(currentData)}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="border-t border-gray-200 px-6 py-4">
                    <div className="flex items-center justify-end">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded transition-colors"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
