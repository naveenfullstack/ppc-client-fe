"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiClient, API_ENDPOINTS } from "@/shared/config/api";
import Cookies from "js-cookie";

export default function CreateWebsitePage() {
    const router = useRouter();
    const [websiteName, setWebsiteName] = useState("");
    const [slug, setSlug] = useState("");
    const [description, setDescription] = useState("");
    const [tags, setTags] = useState<string[]>([]);
    const [tagInput, setTagInput] = useState("");
    const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const generateSlug = (name: string) => {
        return name
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-')
            .trim();
    };

    const handleWebsiteNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const name = e.target.value;
        setWebsiteName(name);
        if (!isSlugManuallyEdited) {
            setSlug(generateSlug(name));
        }
    };

    const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSlug(e.target.value);
        setIsSlugManuallyEdited(true);
    };

    const handleAddTag = () => {
        const trimmedTag = tagInput.trim();
        if (trimmedTag && !tags.includes(trimmedTag)) {
            setTags([...tags, trimmedTag]);
            setTagInput("");
        }
    };

    const handleRemoveTag = (tagToRemove: string) => {
        setTags(tags.filter(tag => tag !== tagToRemove));
    };

    const handleTagInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleAddTag();
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        try {
            // Get workspaceId from cookie
            let workspaceId = "";
            const saved = Cookies.get('pepcut_selected_workspace');
            if (saved) {
                try {
                    const workspaceData = JSON.parse(saved);
                    workspaceId = workspaceData.workspaceId;
                } catch (e) {
                    console.error('Failed to parse saved workspace:', e);
                    setError('Failed to get workspace information');
                    setIsLoading(false);
                    return;
                }
            }

            if (!workspaceId) {
                setError('No workspace selected');
                setIsLoading(false);
                return;
            }

            // Prepare request body
            const requestBody: {
                name: string;
                slug: string;
                description?: string;
                tags?: string[];
            } = {
                name: websiteName,
                slug: slug,
            };

            // Add optional fields only if they have values
            if (description.trim()) {
                requestBody.description = description;
            }
            if (tags.length > 0) {
                requestBody.tags = tags;
            }

            // Call API
            await apiClient.post(API_ENDPOINTS.ADD_WEBSITE(workspaceId), requestBody);

            // Success - redirect to websites page with timestamp to force refresh
            router.push(`/dashboard/build-hub/web-builder?refresh=${Date.now()}`);
        } catch (error: any) {
            console.error('Failed to create website:', error);
            setError(error?.response?.data?.message || 'Failed to create website. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <DashboardLayout>
            <div className="p-6 max-w-4xl">
                {/* Header */}
                <div className="mb-6">
                    <button
                        onClick={() => router.back()}
                        className="flex items-center gap-2 text-xs text-gray-600 hover:text-gray-900 mb-4"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back to Websites
                    </button>
                    <h1 className="text-xl font-semibold text-gray-900">Create New Website | Web Application</h1>
                    <p className="text-xs text-gray-500 mt-1">Enter your website or webapp details to get started</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Error Message */}
                    {error && (
                        <div className="bg-red-50 border border-red-200 rounded p-3">
                            <p className="text-xs text-red-600">{error}</p>
                        </div>
                    )}

                    {/* Basic Information */}
                    <div className="bg-white rounded border border-gray-200 p-6">
                        <h2 className="text-base font-semibold text-gray-900 mb-4">Basic Information</h2>

                        <div className="space-y-4">
                            <div>
                                <label htmlFor="websiteName" className="block text-xs font-medium text-gray-700 mb-1">
                                    Website or WebApp Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    id="websiteName"
                                    value={websiteName}
                                    onChange={handleWebsiteNameChange}
                                    placeholder="e.g., My Portfolio Website"
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-xs text-gray-900 placeholder:text-gray-400"
                                />
                            </div>

                            <div>
                                <label htmlFor="slug" className="block text-xs font-medium text-gray-700 mb-1">
                                    Slug <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    id="slug"
                                    value={slug}
                                    onChange={handleSlugChange}
                                    placeholder="my-portfolio-website"
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-xs text-gray-900 placeholder:text-gray-400"
                                />
                                <p className="text-xs text-gray-500 mt-1">URL-friendly identifier (auto-generated, but you can edit it)</p>
                            </div>

                            <div>
                                <label htmlFor="description" className="block text-xs font-medium text-gray-700 mb-1">
                                    Description
                                </label>
                                <textarea
                                    id="description"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Brief description of your website..."
                                    rows={3}
                                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-xs text-gray-900 placeholder:text-gray-400 resize-none"
                                />
                            </div>

                            <div>
                                <label htmlFor="tags" className="block text-xs font-medium text-gray-700 mb-1">
                                    Tags
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        id="tags"
                                        value={tagInput}
                                        onChange={(e) => setTagInput(e.target.value)}
                                        onKeyDown={handleTagInputKeyDown}
                                        placeholder="Add a tag..."
                                        className="flex-1 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-xs text-gray-900 placeholder:text-gray-400"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleAddTag}
                                        className="px-3 py-2 bg-primary hover:bg-primary/90 text-white text-xs font-medium rounded transition-colors"
                                    >
                                        Add
                                    </button>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">Press Enter or click Add to add tags</p>
                                {tags.length > 0 && (
                                    <div className="flex flex-wrap gap-2 mt-3">
                                        {tags.map((tag) => (
                                            <span
                                                key={tag}
                                                className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                                            >
                                                {tag}
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveTag(tag)}
                                                    className="hover:text-gray-900"
                                                >
                                                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                                    </svg>
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-end gap-3 pt-4">
                        <button
                            type="button"
                            onClick={() => router.back()}
                            className="px-4 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={!websiteName || !slug || isLoading}
                            className="px-4 py-2 bg-primary hover:bg-primary/90 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-xs font-medium rounded transition-colors flex items-center gap-2"
                        >
                            {isLoading && (
                                <svg className="animate-spin h-3 w-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            )}
                            {isLoading ? 'Creating...' : 'Create Website'}
                        </button>
                    </div>
                </form>
            </div>
        </DashboardLayout>
    );
}
