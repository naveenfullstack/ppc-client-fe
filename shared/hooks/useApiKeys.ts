import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/api';
import { getAuthToken } from '@/shared/utils/auth';

export interface ApiKeyData {
  keyId: string;
  name: string;
  workspaceId: string;
  active: boolean;
  expire: boolean;
  expireDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiKeysResponse {
  message: string;
  count: number;
  "Total API Keys": number;
  "Active Keys": number;
  "Total Requests": number;
  data: ApiKeyData[];
}

export interface CreateApiKeyRequest {
  name: string;
  workspaceId: string;
  expire: boolean;
  expireDate?: string;
}

export interface UpdateApiKeyRequest {
  name?: string;
  active?: boolean;
  expire?: boolean;
  expireDate?: string;
}

export const useApiKeys = (workspaceId: string) => {
  return useQuery<ApiKeysResponse>({
    queryKey: ['apiKeys', workspaceId],
    queryFn: async () => {
      const token = getAuthToken();

      if (!token) {
        throw new Error('No authentication token found');
      }

      if (!workspaceId) {
        throw new Error('No workspace ID provided');
      }

      const response = await apiClient.get(API_ENDPOINTS.API_KEYS(workspaceId), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      return response.data;
    },
    enabled: !!workspaceId && typeof window !== 'undefined',
    retry: 1,
  });
};

export const useCreateApiKey = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateApiKeyRequest) => {
      const token = getAuthToken();

      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await apiClient.post(API_ENDPOINTS.CREATE_API_KEYS, data, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['apiKeys', variables.workspaceId] });
    },
  });
};

export const useUpdateApiKey = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ keyId, data, workspaceId }: { keyId: string; data: UpdateApiKeyRequest; workspaceId: string }) => {
      const token = getAuthToken();

      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await apiClient.patch(API_ENDPOINTS.UPDATE_DELETE_API_KEYS(keyId), data, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['apiKeys', variables.workspaceId] });
    },
  });
};

export const useDeleteApiKey = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ keyId, workspaceId }: { keyId: string; workspaceId: string }) => {
      const token = getAuthToken();

      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await apiClient.delete(API_ENDPOINTS.UPDATE_DELETE_API_KEYS(keyId), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['apiKeys', variables.workspaceId] });
    },
  });
};
