import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';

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
      if (!workspaceId) {
        throw new Error('No workspace ID provided');
      }

      const response = await apiClient.get(API_ENDPOINTS.API_KEYS(workspaceId));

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
      const response = await apiClient.post(API_ENDPOINTS.CREATE_API_KEYS, data);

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
      const response = await apiClient.patch(API_ENDPOINTS.UPDATE_DELETE_API_KEYS(keyId), data);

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
      const response = await apiClient.delete(API_ENDPOINTS.UPDATE_DELETE_API_KEYS(keyId));

      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['apiKeys', variables.workspaceId] });
    },
  });
};
