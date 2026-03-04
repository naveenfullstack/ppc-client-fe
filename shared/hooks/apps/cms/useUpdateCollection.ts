import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';
import Cookies from 'js-cookie';

interface UpdateCollectionPayload {
    name?: string;
    description?: string;
    tags?: string[];
    newSchemaFields?: any;
    records?: any[];
}

export const useUpdateCollection = (collectionId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: UpdateCollectionPayload) => {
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

            const response = await apiClient.put(
                API_ENDPOINTS.UPDATE_COLLECTION(collectionId, workspaceId),
                data
            );
            return response.data;
        },
        onSuccess: () => {
            // Invalidate and refetch collection data
            queryClient.invalidateQueries({ queryKey: ['collection', collectionId] });
            queryClient.invalidateQueries({ queryKey: ['collections'] });
        },
    });
};
