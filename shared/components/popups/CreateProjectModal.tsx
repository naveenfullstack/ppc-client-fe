"use client";

import { useState } from "react";
import { apiClient, API_ENDPOINTS, API_HEADERS } from "@/shared/config/api";
import { useToast } from "@/shared/components/alerts";
import Cookies from "js-cookie";

interface CreateProjectModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

export default function CreateProjectModal({ isOpen, onClose, onSuccess }: CreateProjectModalProps) {
    const toast = useToast();
    const [websiteName, setWebsiteName] = useState("");
    const [slug, setSlug] = useState("");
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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        try {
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

            const requestBody = {
                name: websiteName,
                slug: slug,
                workspaceId: workspaceId,
            };

            const response = await apiClient.post(API_ENDPOINTS.CREATE_PROJECTS, requestBody, {
                headers: API_HEADERS,
            });

            const projectId = response.data.project?.id;

            // Reset form and close modal
            setWebsiteName("");
            setSlug("");
            setIsSlugManuallyEdited(false);
            setError(null);
            onClose();

            // Navigate to visual builder with the newly created project
            if (projectId) {
                window.location.href = `/dashboard/visual-builder/${projectId}`;
                // Call success callback to refresh project list
                if (onSuccess) {
                    onSuccess();
                }
            }
        } catch (error: any) {
            console.error('Failed to create project:', error);
            const errorMessage = error?.response?.data?.message || 'Failed to create project. Please try again.';
            setError(errorMessage);
            toast.error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        setWebsiteName("");
        setSlug("");
        setIsSlugManuallyEdited(false);
        setError(null);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-md">
                {/* Header */}
                <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-gray-900">Create New Project</h2>
                    <button
                        onClick={handleClose}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Content */}
                <form onSubmit={handleSubmit} className="p-5 space-y-4">
                    {/* Error Message */}
                    {error && (
                        <div className="bg-red-50 border border-red-200 rounded p-2">
                            <p className="text-xs text-red-600">{error}</p>
                        </div>
                    )}

                    {/* Website Name */}
                    <div>
                        <label htmlFor="websiteName" className="block text-xs font-medium text-gray-700 mb-1.5">
                            Project Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            id="websiteName"
                            value={websiteName}
                            onChange={handleWebsiteNameChange}
                            placeholder="e.g., My Portfolio"
                            required
                            className="w-full px-2.5 py-1.5 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder:text-gray-400"
                        />
                    </div>

                    {/* Slug */}
                    <div>
                        <label htmlFor="slug" className="block text-xs font-medium text-gray-700 mb-1.5">
                            Slug <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            id="slug"
                            value={slug}
                            onChange={handleSlugChange}
                            placeholder="my-portfolio"
                            required
                            className="w-full px-2.5 py-1.5 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder:text-gray-400"
                        />
                        <p className="text-xs text-gray-400 mt-1">Auto-generated, you can edit it</p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-end gap-2 pt-3">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={!websiteName || !slug || isLoading}
                            className="px-3 py-1.5 bg-primary hover:bg-primary/90 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-xs font-medium rounded transition-colors flex items-center gap-1.5"
                        >
                            {isLoading && (
                                <svg className="animate-spin h-3 w-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            )}
                            {isLoading ? 'Creating...' : 'Create'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
