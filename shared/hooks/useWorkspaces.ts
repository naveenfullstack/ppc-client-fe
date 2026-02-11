import { useQuery } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS, WorkspaceGetResponse } from '@/shared/config/api';
import { getAuthToken, getUser } from '@/shared/utils/auth';

export const useWorkspaces = () => {
  const user = getUser();
  const userId = user?.userId || 'anonymous';
  
  return useQuery<WorkspaceGetResponse>({
    queryKey: ['workspaces', userId], // Include userId to force refetch when user changes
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
    enabled: typeof window !== 'undefined' && !!user, // Only run on client side and when user exists
    retry: false, // Disable retry to see errors immediately
    staleTime: 0, // Always fetch fresh data
    gcTime: 0, // Don't cache after component unmounts
  });
};
