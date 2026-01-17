"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { FiPlus, FiArrowLeft, FiChevronRight } from "react-icons/fi";
import { BiSearch } from "react-icons/bi";

interface CollectionData {
    name: string;
    description: string;
    tags: string[];
    schema: any;
    records: any[];
}

interface NavigationPath {
    label: string;
    recordIndex?: number;
    fieldPath: string[];
}

export default function CollectionDetailPage() {
    const router = useRouter();
    const params = useParams();
    const collectionId = params.collectionId as string;
    const [searchQuery, setSearchQuery] = useState("");
    const [navigationPath, setNavigationPath] = useState<NavigationPath[]>([]);

    // Demo data - will be replaced with API call
    const collectionData: CollectionData = {
        name: "Media",
        description: "A collection of media items uploaded by users.",
        tags: ["video", "image", "audio"],
        schema: {
            name: "Sample text",
            discription: "Sample text",
            projects: [
                {
                    name: "Sample text",
                    assetId: "Sample text",
                    s3Url: "Sample text",
                    buttonText: "Sample text",
                    navigationUrl: "Sample text"
                }
            ]
        },
        records: [
            {
                name: "Homepage Banner",
                discription: "Main banner for homepage",
                projects: [
                    {
                        name: "Project Alpha",
                        assetId: "asset_001",
                        s3Url: "https://s3.example.com/banner.jpg",
                        buttonText: "Learn More",
                        navigationUrl: "/projects/alpha",
                        test: [
                            {
                                name: "Project Alpha",
                                assetId: "asset_001",
                                s3Url: "https://s3.example.com/banner.jpg",
                                buttonText: "Learn More",
                                navigationUrl: "/projects/alpha",
                            }
                        ]
                    }
                ]
            },
            {
                name: "Product Image",
                discription: "Featured product showcase",
                projects: [
                    {
                        name: "E-commerce Site",
                        assetId: "asset_002",
                        s3Url: "https://s3.example.com/product.jpg",
                        buttonText: "Buy Now",
                        navigationUrl: "/products/featured"
                    }
                ]
            },
            {
                name: "Video Tutorial",
                discription: "How-to guide video",
                projects: [
                    {
                        name: "Learning Platform",
                        assetId: "asset_003",
                        s3Url: "https://s3.example.com/tutorial.mp4",
                        buttonText: "Watch Now",
                        navigationUrl: "/learn/tutorials"
                    }
                ]
            }
        ]
    };

    // Get nested value from object using path array
    const getNestedValue = (obj: any, path: string[]): any => {
        let current = obj;
        for (const key of path) {
            if (current === null || current === undefined) return null;
            current = current[key];
        }
        return current;
    };

    // Get current data based on navigation path
    const getCurrentData = (): any[] => {
        if (navigationPath.length === 0) {
            return collectionData.records;
        }

        const lastNav = navigationPath[navigationPath.length - 1];
        if (lastNav.recordIndex !== undefined) {
            const record = collectionData.records[lastNav.recordIndex];
            const nestedData = getNestedValue(record, lastNav.fieldPath);
            return Array.isArray(nestedData) ? nestedData : [nestedData];
        }

        return collectionData.records;
    };

    // Function to flatten nested objects for display
    const flattenObject = (obj: any, prefix = '', recordIndex?: number, parentPath: string[] = []): any => {
        const flattened: any = {};

        for (const key in obj) {
            const value = obj[key];
            const newKey = prefix ? `${prefix}.${key}` : key;
            const currentPath = [...parentPath, key];

            if (Array.isArray(value)) {
                // For arrays, show count with click handler metadata
                flattened[newKey] = {
                    display: `[${value.length} items]`,
                    isArray: true,
                    recordIndex,
                    fieldPath: currentPath,
                    count: value.length
                };
            } else if (value !== null && typeof value === 'object') {
                Object.assign(flattened, flattenObject(value, newKey, recordIndex, currentPath));
            } else {
                flattened[newKey] = value;
            }
        }

        return flattened;
    };

    // Get column names from current data
    const getColumns = () => {
        const currentData = getCurrentData();
        if (!currentData || currentData.length === 0) return [];
        const flattened = flattenObject(currentData[0]);
        return Object.keys(flattened);
    };

    const columns = getColumns();

    // Navigate into array field
    const navigateToArray = (recordIndex: number, fieldPath: string[], label: string) => {
        setNavigationPath([...navigationPath, { label, recordIndex, fieldPath }]);
        setSearchQuery("");
    };

    // Navigate back
    const navigateBack = () => {
        if (navigationPath.length > 0) {
            setNavigationPath(navigationPath.slice(0, -1));
            setSearchQuery("");
        }
    };

    // Filter records based on search
    const currentData = getCurrentData();
    const filteredRecords = currentData.filter(record => {
        const flatRecord = flattenObject(record);
        return Object.values(flatRecord).some(value => {
            const displayValue =
                typeof value === 'object' && value !== null && 'display' in value
                    ? (value as { display: unknown }).display
                    : value;
            return String(displayValue).toLowerCase().includes(searchQuery.toLowerCase());
        });
    });

    return (
        <DashboardLayout>
            <div className="p-6 overflow-x-hidden">
                {/* Header */}
                <div className="mb-6">
                    <div className="flex items-center gap-3 mb-4">
                        <button
                            onClick={() => navigationPath.length > 0 ? navigateBack() : router.push("/dashboard/apps/cms")}
                            className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition-colors"
                        >
                            <FiArrowLeft className="text-sm" />
                        </button>
                        <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                                <h1 className="text-xl font-semibold text-gray-900">{collectionData.name}</h1>
                                {navigationPath.length === 0 && (
                                    <div className="flex items-center gap-1.5">
                                        {collectionData.tags.map((tag, idx) => (
                                            <span
                                                key={idx}
                                                className="px-2 py-0.5 text-xs bg-gray-100 text-gray-700 rounded"
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                            {navigationPath.length === 0 ? (
                                <p className="text-xs text-gray-500">{collectionData.description}</p>
                            ) : (
                                <div className="flex items-center gap-1 text-xs text-gray-500">
                                    <button
                                        onClick={() => setNavigationPath([])}
                                        className="hover:text-gray-700 hover:underline"
                                    >
                                        All Records
                                    </button>
                                    {navigationPath.map((nav, idx) => (
                                        <div key={idx} className="flex items-center gap-1">
                                            <FiChevronRight className="text-xs text-gray-400" />
                                            <button
                                                onClick={() => setNavigationPath(navigationPath.slice(0, idx + 1))}
                                                className={`hover:text-gray-700 ${idx === navigationPath.length - 1 ? 'font-medium text-gray-700' : 'hover:underline'}`}
                                            >
                                                {nav.label}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        <button
                            onClick={() => {/* Add create record functionality */ }}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors flex items-center gap-1.5"
                        >
                            <FiPlus className="text-sm" />
                            Add Record
                        </button>
                    </div>

                    {/* Search */}
                    <div className="flex items-center gap-2">
                        <div className="flex-1 relative">
                            <BiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                            <input
                                type="text"
                                placeholder="Search records..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full text-black pl-9 pr-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>
                    </div>
                </div>

                {/* Records Table */}
                {filteredRecords.length === 0 ? (
                    <div className="bg-white border border-gray-200 rounded p-12 text-center">
                        <p className="text-xs text-gray-500">No records found</p>
                        <button
                            onClick={() => {/* Add create record functionality */ }}
                            className="mt-3 px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                        >
                            Add First Record
                        </button>
                    </div>
                ) : (
                    <div className="bg-white border border-gray-200 rounded overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-max text-xs">
                                <thead>
                                    <tr className="bg-gray-50 border-b border-gray-200">
                                        {columns.map((column) => (
                                            <th key={column} className="text-left py-2.5 px-4 text-xs font-medium text-gray-600 min-w-[120px] whitespace-nowrap">
                                                {column}
                                            </th>
                                        ))}
                                        <th className="text-right py-2.5 px-4 text-xs font-medium text-gray-600 min-w-[120px] whitespace-nowrap">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredRecords.map((record, index) => {
                                        const actualIndex = currentData.indexOf(record);
                                        const flatRecord = flattenObject(record, '', actualIndex);
                                        return (
                                            <tr
                                                key={index}
                                                className={`border-b border-gray-200 hover:bg-gray-50 transition-colors ${index === filteredRecords.length - 1 ? 'border-b-0' : ''
                                                    }`}
                                            >
                                                {columns.map((column) => {
                                                    const cellValue = flatRecord[column];
                                                    const isArrayCell = typeof cellValue === 'object' && cellValue?.isArray;

                                                    return (
                                                        <td key={column} className="px-4 py-2.5 min-w-[120px]">
                                                            {isArrayCell ? (
                                                                <button
                                                                    onClick={() => navigateToArray(
                                                                        cellValue.recordIndex,
                                                                        cellValue.fieldPath,
                                                                        `${column} (${cellValue.count} items)`
                                                                    )}
                                                                    className="text-xs text-blue-600 hover:underline whitespace-nowrap"
                                                                >
                                                                    {cellValue.display}
                                                                </button>
                                                            ) : (
                                                                <span className="text-xs text-gray-600 whitespace-nowrap">
                                                                    {cellValue || '-'}
                                                                </span>
                                                            )}
                                                        </td>
                                                    );
                                                })}
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center justify-end gap-3">
                                                        <button
                                                            onClick={() => {/* Add edit functionality */ }}
                                                            className="text-xs text-blue-600 hover:underline"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => {/* Add delete functionality */ }}
                                                            className="text-xs text-red-600 hover:underline"
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Record Count */}
                <div className="mt-4 text-xs text-gray-500">
                    Showing {filteredRecords.length} of {currentData.length} {navigationPath.length > 0 ? 'items' : 'records'}
                </div>
            </div>
        </DashboardLayout>
    );
}
