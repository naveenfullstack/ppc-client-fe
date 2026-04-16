import { useState, useEffect } from 'react';
import { apiClient, API_ENDPOINTS, API_HEADERS } from '@/shared/config/api';
import Cookies from 'js-cookie';

export interface Project {
    id: string;
    name: string;
    slug: string;
    workspaceId: string;
    billingId: string;
    planId: string;
    favicon: string;
    breakpoints: any[];
    state: any[];
    globalComponents: any[];
    stages: any[];
    createdAt: string;
    updatedAt: string;
}

interface UseProjectsReturn {
    projects: Project[];
    isLoading: boolean;
    error: string | null;
    fetch: () => Promise<void>;
    delete: (projectId: string) => Promise<void>;
    isDeleting: string | null;
}

export const useProjects = (): UseProjectsReturn => {
    const [projects, setProjects] = useState<Project[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState<string | null>(null);

    const getWorkspaceId = (): string => {
        const saved = Cookies.get('pepcut_selected_workspace');
        if (saved) {
            try {
                const workspaceData = JSON.parse(saved);
                return workspaceData.workspaceId;
            } catch (e) {
                console.error('Failed to parse saved workspace:', e);
                throw new Error('Failed to get workspace information');
            }
        }
        throw new Error('No workspace selected');
    };

    const fetchProjects = async () => {
        try {
            setIsLoading(true);
            setError(null);

            const workspaceId = getWorkspaceId();

            const response = await apiClient.get(API_ENDPOINTS.GET_PROJECTS(workspaceId), {
                headers: API_HEADERS,
            });

            setProjects(response.data.projects || response.data || []);
        } catch (err: any) {
            console.error('Failed to fetch projects:', err);
            setError(err.message || 'Failed to load projects. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const deleteProject = async (projectId: string) => {
        try {
            setIsDeleting(projectId);
            await apiClient.delete(API_ENDPOINTS.DELETE_PROJECT(projectId), {
                headers: API_HEADERS,
            });

            // Remove from list
            setProjects(projects.filter(p => p.id !== projectId));
        } catch (err: any) {
            console.error('Failed to delete project:', err);
            throw new Error(err?.response?.data?.message || 'Failed to delete project');
        } finally {
            setIsDeleting(null);
        }
    };

    useEffect(() => {
        fetchProjects();
    }, []);

    return {
        projects,
        isLoading,
        error,
        fetch: fetchProjects,
        delete: deleteProject,
        isDeleting,
    };
};
