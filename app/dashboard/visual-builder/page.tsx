'use client';

import { useState, useEffect, useRef } from "react";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import CreateProjectModal from "@/shared/components/popups/CreateProjectModal";
import ConfirmDialog from "@/shared/components/popups/ConfirmDialog";
import { useProjects } from "@/shared/hooks/useProjects";
import { useToast } from "@/shared/components/alerts";

interface Page {
    id: string;
    path: string;
}

interface Stage {
    id: string;
    stageName: string;
    domain?: string;
    envirementId?: string;
    pages: Page[];
}

interface Project {
    createdAt: string;
    name: string;
    updatedAt: string;
    favicon: string;
    slug: string;
    id: string;
    stages: Stage[];
}

export default function OverviewPage() {
    const toast = useToast();
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [confirmDialog, setConfirmDialog] = useState<{ isOpen: boolean; projectId: string | null }>({
        isOpen: false,
        projectId: null,
    });
    const [selectedStage, setSelectedStage] = useState<{ [projectId: string]: string }>({});
    const [stageDropdownOpen, setStageDropdownOpen] = useState<{ [projectId: string]: boolean }>({});
    const [stageSearch, setStageSearch] = useState<{ [projectId: string]: string }>({});
    const [createStageModal, setCreateStageModal] = useState<{ isOpen: boolean; projectId: string | null; stageName: string }>({
        isOpen: false,
        projectId: null,
        stageName: "",
    });
    const [isCreatingStage, setIsCreatingStage] = useState(false);
    const { projects, isLoading, error, fetch: fetchProjects, delete: deleteProject, isDeleting } = useProjects();
    const dropdownRef = useRef<{ [projectId: string]: HTMLDivElement | null }>({});

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as HTMLElement;

            // Check if click is outside any dropdown
            Object.keys(stageDropdownOpen).forEach(projectId => {
                if (stageDropdownOpen[projectId]) {
                    const dropdown = dropdownRef.current[projectId];
                    if (dropdown && !dropdown.contains(target)) {
                        setStageDropdownOpen({ ...stageDropdownOpen, [projectId]: false });
                        setStageSearch({ ...stageSearch, [projectId]: '' });
                    }
                }
            });
        };

        if (Object.values(stageDropdownOpen).some(isOpen => isOpen)) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }
    }, [stageDropdownOpen, stageSearch]);

    const handleDeleteClick = (projectId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setConfirmDialog({ isOpen: true, projectId });
    };

    const handleConfirmDelete = async () => {
        if (!confirmDialog.projectId) return;

        try {
            await deleteProject(confirmDialog.projectId);
            toast.success('Project deleted successfully');
            setConfirmDialog({ isOpen: false, projectId: null });
        } catch (err: any) {
            toast.error(err.message || 'Failed to delete project');
        }
    };

    const handleCancelDelete = () => {
        setConfirmDialog({ isOpen: false, projectId: null });
    };

    // Get first page with path "/"
    const getFirstPage = (stages: Stage[]): Page | null => {
        for (const stage of stages) {
            const homePage = stage.pages.find(page => page.path === "/");
            if (homePage) return homePage;
        }
        return stages[0]?.pages[0] || null;
    };

    const handleProjectClick = (project: Project, e: React.MouseEvent) => {
        e.stopPropagation();

        const stageId = selectedStage[project.id] || project.stages[0]?.id;
        const selectedStageObj = project.stages.find(s => s.id === stageId);
        const page = getFirstPage(selectedStageObj ? [selectedStageObj] : project.stages);

        if (!stageId || !page) {
            toast.error('No stage or page found for this project');
            return;
        }

        window.location.href = `/dashboard/visual-builder/${project.id}?stage=${stageId}&page=${page.id}`;
    };

    const handleCreateSuccess = () => {
        setIsCreateModalOpen(false);
        toast.success('Project created successfully');
        fetchProjects();
    };

    const handleCreateStage = async () => {
        if (!createStageModal.projectId || !createStageModal.stageName.trim()) {
            toast.error('Please enter a stage name');
            return;
        }

        setIsCreatingStage(true);
        try {
            // API call to create stage
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/stages`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apiKey': process.env.NEXT_PUBLIC_API_KEY || 'key-2025',
                    'clientId': process.env.NEXT_PUBLIC_CLIENT_ID || 'web-app',
                },
                body: JSON.stringify({
                    projectId: createStageModal.projectId,
                    stageName: createStageModal.stageName,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to create stage');
            }

            toast.success('Stage created successfully');
            setCreateStageModal({ isOpen: false, projectId: null, stageName: "" });
            fetchProjects(); // Refresh projects to include new stage
        } catch (err: any) {
            toast.error(err.message || 'Failed to create stage');
        } finally {
            setIsCreatingStage(false);
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'just now';
        if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
        if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
        return date.toLocaleDateString();
    };

    return (
        <DashboardLayout>
            <div className="p-6 space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-xl font-semibold text-gray-900">Projects</h1>
                        <p className="text-xs text-gray-500 mt-1">Manage and create your projects in one place</p>
                    </div>
                    <button
                        onClick={() => setIsCreateModalOpen(true)}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors flex items-center gap-1.5"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        Create a Project
                    </button>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                        <p className="text-xs text-red-600">{error}</p>
                    </div>
                )}

                {/* Loading State */}
                {isLoading ? (
                    <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                        <div className="flex items-center justify-center gap-2">
                            <svg className="animate-spin h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <p className="text-sm text-gray-500">Loading projects...</p>
                        </div>
                    </div>
                ) : projects.length > 0 ? (
                    // Projects Grid
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                        {projects.map((project: Project) => (
                            <div
                                key={project.id}
                                onClick={(e) => handleProjectClick(project, e)}
                                className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md hover:border-gray-300 transition-all group cursor-pointer"
                            >
                                {/* Header with icon */}
                                <div className="flex items-start gap-3 mb-3 pb-3 border-b border-gray-100">
                                    <div className="w-10 h-10 rounded bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center flex-shrink-0">
                                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                                        </svg>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-sm font-semibold text-gray-900 mb-0.5 truncate group-hover:text-blue-600 transition-colors">{project.name}</h3>
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-xs text-gray-400 font-mono truncate flex-1" title={project.id}>
                                                {project.id.substring(0, 16)}...
                                            </span>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    navigator.clipboard.writeText(project.id);
                                                }}
                                                className="text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
                                                title="Copy Project ID"
                                            >
                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                </svg>
                                            </button>
                                            <button
                                                onClick={(e) => handleDeleteClick(project.id, e)}
                                                disabled={isDeleting === project.id}
                                                className="text-gray-400 hover:text-red-600 transition-colors flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                                                title="Delete Project"
                                            >
                                                {isDeleting === project.id ? (
                                                    <svg className="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                    </svg>
                                                ) : (
                                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Stage Selector Dropdown */}
                                {project.stages && project.stages.length > 0 && (
                                    <div
                                        className="mb-3 space-y-1 relative"
                                        ref={(el) => {
                                            if (el) dropdownRef.current[project.id] = el;
                                        }}
                                    >
                                        <label className="text-xs text-gray-500">Select Envirement</label>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setStageDropdownOpen({ ...stageDropdownOpen, [project.id]: !stageDropdownOpen[project.id] });
                                            }}
                                            className="w-full text-xs border border-gray-200 rounded px-2 py-1.5 bg-white text-gray-900 hover:border-gray-300 focus:border-blue-400 focus:outline-none transition-colors text-left"
                                        >
                                            {project.stages.find(s => s.id === (selectedStage[project.id] || project.stages[0]?.id))?.stageName || 'Select stage'}
                                        </button>

                                        {/* Dropdown Menu */}
                                        {stageDropdownOpen[project.id] && (
                                            <div className="absolute top-full left-0 right-0 mt-1 border border-gray-200 rounded bg-white shadow-lg z-10">
                                                {/* Search Input */}
                                                <input
                                                    type="text"
                                                    placeholder="Search stages..."
                                                    value={stageSearch[project.id] || ''}
                                                    onChange={(e) => {
                                                        e.stopPropagation();
                                                        setStageSearch({ ...stageSearch, [project.id]: e.target.value });
                                                    }}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="w-full text-xs border-b border-gray-200 px-2 py-1.5 outline-none focus:bg-gray-50"
                                                />

                                                {/* Stage List */}
                                                <div className="max-h-48 overflow-y-auto">
                                                    {project.stages
                                                        .filter(stage =>
                                                            stage.stageName.toLowerCase().includes((stageSearch[project.id] || '').toLowerCase())
                                                        )
                                                        .map((stage) => (
                                                            <button
                                                                key={stage.id}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedStage({ ...selectedStage, [project.id]: stage.id });
                                                                    setStageDropdownOpen({ ...stageDropdownOpen, [project.id]: false });
                                                                    setStageSearch({ ...stageSearch, [project.id]: '' });
                                                                }}
                                                                className="w-full text-left text-xs px-2 py-1.5 hover:bg-blue-50 hover:text-blue-600 border-b border-gray-100 last:border-b-0 transition-colors"
                                                            >
                                                                {stage.stageName}
                                                            </button>
                                                        ))}
                                                </div>

                                                {/* Create New Stage Button */}
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setCreateStageModal({ isOpen: true, projectId: project.id, stageName: "" });
                                                        setStageDropdownOpen({ ...stageDropdownOpen, [project.id]: false });
                                                    }}
                                                    className="w-full text-left text-xs px-2 py-1.5 border-t border-gray-200 text-purple-600 hover:bg-purple-50 font-semibold transition-colors flex items-center gap-1"
                                                >
                                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                                    </svg>
                                                    Create New Envirement
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Stats */}
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="text-gray-500">Modified</span>
                                        <span className="text-gray-900 font-medium">{formatDate(project.updatedAt)}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    // Empty State
                    <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        <h3 className="mt-4 text-sm font-medium text-gray-900">No projects found</h3>
                        <p className="mt-1 text-xs text-gray-500">Get started by creating a new project.</p>
                        <div className="mt-6">
                            <button
                                onClick={() => setIsCreateModalOpen(true)}
                                className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors"
                            >
                                Create Project
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Create Project Modal */}
            <CreateProjectModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} onSuccess={handleCreateSuccess} />

            {/* Confirm Delete Dialog */}
            <ConfirmDialog
                isOpen={confirmDialog.isOpen}
                title="Delete Project"
                message="Are you sure you want to delete this project? This action cannot be undone."
                onConfirm={handleConfirmDelete}
                onCancel={handleCancelDelete}
                isLoading={isDeleting === confirmDialog.projectId}
                isDangerous
            />

            {/* Create Stage Modal */}
            {createStageModal.isOpen && (
                <div
                    className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[1000]"
                    onClick={() => setCreateStageModal({ isOpen: false, projectId: null, stageName: "" })}
                >
                    <div
                        className="bg-white rounded-lg shadow-lg p-6 w-[400px] max-w-[90vw] space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-gray-900">Create New Stage</h3>
                            <button
                                onClick={() => setCreateStageModal({ isOpen: false, projectId: null, stageName: "" })}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Stage Name Input */}
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-700">Stage Name</label>
                            <input
                                type="text"
                                placeholder="e.g., production, staging, development"
                                value={createStageModal.stageName}
                                onChange={(e) => setCreateStageModal({ ...createStageModal, stageName: e.target.value })}
                                className="w-full text-xs border border-gray-300 rounded px-3 py-2 text-gray-900 placeholder:text-gray-400 focus:border-blue-400 focus:outline-none transition-colors"
                            />
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-2 pt-2">
                            <button
                                onClick={() => setCreateStageModal({ isOpen: false, projectId: null, stageName: "" })}
                                className="flex-1 px-3 py-2 rounded border border-gray-300 text-xs text-gray-900 hover:bg-gray-50 font-medium transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreateStage}
                                disabled={isCreatingStage}
                                className="flex-1 px-3 py-2 rounded bg-blue-600 text-xs text-white font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                            >
                                {isCreatingStage ? (
                                    <>
                                        <svg className="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Creating...
                                    </>
                                ) : (
                                    'Create Stage'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}