"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { FiPlus, FiCopy, FiCheck } from "react-icons/fi";
import { BiSearch } from "react-icons/bi";

interface Collection {
    collectionId: string;
    name: string;
    dataCount: number;
    description: string;
    tags: string[];
    createdAt: string;
    updatedAt: string;
}

export default function CMSPage() {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState("");
    const [copiedValue, setCopiedValue] = useState<string | null>(null);

    const collections: Collection[] = [
        {
            collectionId: "col_7d8f9a2b3c4e5f6g",
            name: "Blog Posts",
            dataCount: 248,
            description: "All blog articles and posts",
            tags: ["Content", "Published"],
            createdAt: "Jan 15, 2026",
            updatedAt: "Jan 17, 2026"
        },
        {
            collectionId: "col_1a2b3c4d5e6f7g8h",
            name: "Products",
            dataCount: 156,
            description: "E-commerce product catalog",
            tags: ["E-commerce", "Active"],
            createdAt: "Jan 10, 2026",
            updatedAt: "Jan 16, 2026"
        },
        {
            collectionId: "col_9i8h7g6f5e4d3c2b",
            name: "Categories",
            dataCount: 42,
            description: "Product and content categories",
            tags: ["Taxonomy", "System"],
            createdAt: "Jan 8, 2026",
            updatedAt: "Jan 15, 2026"
        },
        {
            collectionId: "col_3e4f5g6h7i8j9k0l",
            name: "Authors",
            dataCount: 18,
            description: "Blog post authors and contributors",
            tags: ["Users", "Content"],
            createdAt: "Jan 5, 2026",
            updatedAt: "Jan 14, 2026"
        },
        {
            collectionId: "col_6m7n8o9p0q1r2s3t",
            name: "Media Assets",
            dataCount: 1024,
            description: "Images, videos, and documents",
            tags: ["Media", "Storage"],
            createdAt: "Jan 3, 2026",
            updatedAt: "Jan 17, 2026"
        }
    ];

    const handleCopy = async (text: string) => {
        await navigator.clipboard.writeText(text);
        setCopiedValue(text);
        setTimeout(() => setCopiedValue(null), 2000);
    };

    const filteredCollections = collections.filter(collection =>
        collection.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        collection.collectionId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        collection.description.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <DashboardLayout>
            <div className="p-6 overflow-x-hidden">
                {/* Header */}
                <div className="mb-6 max-w-full">
                    <div className="flex items-center justify-between mb-4 gap-4">
                        <div className="min-w-0">
                            <h1 className="text-xl font-semibold text-gray-900">Content Management System</h1>
                            <p className="text-xs text-gray-500 mt-1">
                                Manage your content collections
                            </p>
                        </div>
                        <button
                            onClick={() => router.push("/dashboard/apps/cms/create")}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors flex items-center gap-1.5 flex-shrink-0"
                        >
                            <FiPlus className="text-sm" />
                            Create Collection
                        </button>
                    </div>

                    {/* Search */}
                    <div className="flex items-center gap-2 bg-white">
                        <div className="flex-1 relative">
                            <BiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                            <input
                                type="text"
                                placeholder="Search collections..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full text-black pl-9 pr-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>
                    </div>
                </div>

                {/* Collections Table */}
                {filteredCollections.length === 0 ? (
                    <div className="bg-white border border-gray-200 rounded p-12 text-center">
                        <p className="text-xs text-gray-500">No collections found</p>
                        <button
                            onClick={() => router.push("/dashboard/apps/cms/create")}
                            className="mt-3 px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-900 rounded hover:bg-gray-50 transition-colors"
                        >
                            Create Collection
                        </button>
                    </div>
                ) : (
                    <div className="bg-white border border-gray-200 rounded overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-max text-xs">
                                <thead>
                                    <tr className="bg-gray-50 border-b border-gray-200">
                                        <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600">Collection ID</th>
                                        <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600">Collection Name</th>
                                        <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600">Data Count</th>
                                        <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600">Description</th>
                                        <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600">Tags</th>
                                        <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600">Created</th>
                                        <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600">Updated</th>
                                        <th className="text-right py-2.5 px-4 text-xs font-medium text-gray-600">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredCollections.map((collection, index) => (
                                        <tr
                                            key={collection.collectionId}
                                            onClick={() => router.push(`/dashboard/apps/cms/${collection.collectionId}`)}
                                            className={`border-b border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer ${index === filteredCollections.length - 1 ? 'border-b-0' : ''
                                                }`}
                                        >
                                            {/* Collection ID */}
                                            <td className="px-4 py-2.5">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs text-gray-600 font-mono">
                                                        {collection.collectionId}
                                                    </span>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleCopy(collection.collectionId);
                                                        }}
                                                        className="text-gray-400 hover:text-gray-600 transition-colors"
                                                        title="Copy Collection ID"
                                                    >
                                                        {copiedValue === collection.collectionId ? (
                                                            <FiCheck className="text-green-500" />
                                                        ) : (
                                                            <FiCopy />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>

                                            {/* Collection Name */}
                                            <td className="px-4 py-2.5">
                                                <span className="text-xs font-medium text-gray-900">
                                                    {collection.name}
                                                </span>
                                            </td>

                                            {/* Data Count */}
                                            <td className="px-4 py-2.5">
                                                <span className="text-xs text-gray-600">{collection.dataCount}</span>
                                            </td>

                                            {/* Description */}
                                            <td className="px-4 py-2.5">
                                                <span className="text-xs text-gray-600">{collection.description}</span>
                                            </td>

                                            {/* Tags */}
                                            <td className="px-4 py-2.5">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    {collection.tags.map((tag, idx) => (
                                                        <span
                                                            key={idx}
                                                            className="px-2 py-0.5 text-xs bg-gray-100 text-gray-700 rounded"
                                                        >
                                                            {tag}
                                                        </span>
                                                    ))}
                                                </div>
                                            </td>

                                            {/* Created */}
                                            <td className="px-4 py-2.5">
                                                <span className="text-xs text-gray-600 whitespace-nowrap">{collection.createdAt}</span>
                                            </td>

                                            {/* Updated */}
                                            <td className="px-4 py-2.5">
                                                <span className="text-xs text-gray-600 whitespace-nowrap">{collection.updatedAt}</span>
                                            </td>

                                            {/* Actions */}
                                            <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                                                <div className="flex items-center justify-end gap-3">
                                                    <button
                                                        onClick={() => {/* Add edit functionality later */}}
                                                        className="text-xs text-blue-600 hover:underline hover:text-blue-800 transition-colors"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        onClick={() => {/* Add delete functionality later */}}
                                                        className="text-xs text-red-600 hover:underline hover:text-red-800 transition-colors"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}