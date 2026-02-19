import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';
import Cookies from 'js-cookie';

interface CollectionResponse {
    collection: {
        receiveEmail: string;
        sendEmail: boolean;
        collectionId: string;
        name: string;
        description: string;
        tags: string[];
        workspaceId: string;
        schema: any;
        records: any[];
        createdAt: string;
        updatedAt: string;
    };
}

export const useCollection = (collectionId: string, options?: Partial<UseQueryOptions<CollectionResponse>>) => {
    return useQuery<CollectionResponse>({
        queryKey: ['collection', collectionId],
        queryFn: async () => {
            // Get workspaceId from cookie
            const savedWorkspace = Cookies.get('pepcut_selected_workspace');
            let workspaceId = '';
            
            if (savedWorkspace) {
                try {
                    const workspaceData = JSON.parse(savedWorkspace);
                    workspaceId = workspaceData.workspaceId;
                } catch (e) {
                    console.error('Failed to parse workspace data:', e);
                }
            }

            if (!workspaceId) {
                throw new Error('No workspace selected');
            }

            const response = await apiClient.get(API_ENDPOINTS.GET_COLLECTION_BY_ID(collectionId, workspaceId));
            return response.data;
        },
        enabled: typeof window !== 'undefined' && !!collectionId && (options?.enabled !== false),
        staleTime: 1000 * 30, // 30 seconds - shorter cache to reflect schema updates faster
        ...options,
    });
};
