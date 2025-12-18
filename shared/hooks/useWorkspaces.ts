import { useQuery } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS, WorkspaceGetResponse } from '@/api';
import { getUser } from '@/shared/utils/auth';

export const useWorkspaces = () => {
  return useQuery<WorkspaceGetResponse>({
    queryKey: ['workspaces'],
    queryFn: async () => {
      const user = getUser();
      
      console.log('User data:', user);
      
      if (!user) {
        throw new Error('No user found');
      }

      // Get workspaceIds from user object - check both workspaces and workspaceIds properties
      const workspaceIds = (user as any).workspaces || user.workspaceIds || [];
      
      console.log('Workspace IDs:', workspaceIds);

      if (workspaceIds.length === 0) {
        throw new Error('No workspace IDs found in user data');
      }

      console.log('Fetching workspaces from:', API_ENDPOINTS.WORKSPACE_GET);
      console.log('Request body:', { workspaceId: workspaceIds });

      const response = await apiClient.post(API_ENDPOINTS.WORKSPACE_GET, {
        workspaceId: workspaceIds
      }, {
        headers: {
          'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('pepcut_auth_token') : ''}`
        }
      });

      console.log('Workspace response:', response.data);
      return response.data;
    },
    enabled: typeof window !== 'undefined', // Only run on client side
    retry: false, // Disable retry to see errors immediately
  });
};
