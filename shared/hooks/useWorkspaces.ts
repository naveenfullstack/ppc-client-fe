import { useQuery } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS, WorkspaceGetResponse } from '@/api';
import { getAuthToken } from '@/shared/utils/auth';

export const useWorkspaces = () => {
  return useQuery<WorkspaceGetResponse>({
    queryKey: ['workspaces'],
    queryFn: async () => {
      const token = getAuthToken();

      if (!token) {
        throw new Error('No authentication token found');
      }

      console.log('Fetching workspaces from:', API_ENDPOINTS.WORKSPACE);

      const response = await apiClient.get(API_ENDPOINTS.WORKSPACE, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('Workspace response:', response.data);
      return response.data;
    },
    enabled: typeof window !== 'undefined', // Only run on client side
    retry: false, // Disable retry to see errors immediately
  });
};
