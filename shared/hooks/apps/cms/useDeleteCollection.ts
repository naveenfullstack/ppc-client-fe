import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';
import Cookies from 'js-cookie';

export const useDeleteCollection = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (collectionId: string) => {
            // Get workspace ID from cookie
            const savedWorkspace = Cookies.get('pepcut_selected_workspace');
            if (!savedWorkspace) {
                throw new Error('No workspace selected');
            }

            const workspaceData = JSON.parse(savedWorkspace);
            const workspaceId = workspaceData.workspaceId;

            if (!workspaceId) {
                throw new Error('Workspace ID not found');
            }

            const response = await apiClient.delete(
                API_ENDPOINTS.DELETE_COLLECTION(collectionId, workspaceId)
            );
            return response.data;
        },
        onSuccess: () => {
            // Invalidate and refetch collections list
            queryClient.invalidateQueries({ queryKey: ['collections'] });
        },
    });
};
