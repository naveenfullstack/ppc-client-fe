import { useQuery } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';
import Cookies from 'js-cookie';

interface Collection {
    collectionId: string;
    name: string;
    description: string;
    tags: string[];
    dataCount: number;
    sendEmail: boolean;
    receiveEmail: string;
    createdAt: string;
    updatedAt: string;
}

interface CollectionsResponse {
    collections: Collection[];
    count: number;
}

export const useCollections = (workspaceId?: string) => {
    return useQuery<CollectionsResponse>({
        queryKey: ['collections', workspaceId],
        queryFn: async () => {
            // Get workspaceId from cookie if not provided
            let activeWorkspaceId = workspaceId;
            
            if (!activeWorkspaceId) {
                const savedWorkspace = Cookies.get('pepcut_selected_workspace');
                if (savedWorkspace) {
                    try {
                        const workspaceData = JSON.parse(savedWorkspace);
                        activeWorkspaceId = workspaceData.workspaceId;
                    } catch (e) {
                        console.error('Failed to parse workspace data:', e);
                    }
                }
            }

            if (!activeWorkspaceId) {
                throw new Error('No workspace selected');
            }

            const response = await apiClient.get(API_ENDPOINTS.GET_COLLECTIONS(activeWorkspaceId));
            return response.data;
        },
        enabled: typeof window !== 'undefined',
        staleTime: 1000 * 60 * 5, // 5 minutes
    });
};
