import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/api';

export interface Folder {
    folderId: string;
    folderName: string;
    workspaceId: string;
    createdAt: string;
    updatedAt: string;
}

interface FoldersResponse {
    folders: Folder[];
    count: number;
}

interface UpdateFolderRequest {
    folderName: string;
}

export const useFolders = (workspaceId: string) => {
    return useQuery<FoldersResponse>({
        queryKey: ['folders', workspaceId],
        queryFn: async () => {
            const response = await apiClient.get(API_ENDPOINTS.GET_FOLDERS(workspaceId));
            return response.data;
        },
        enabled: !!workspaceId && workspaceId !== 'default-workspace',
        staleTime: 1000 * 60 * 5, // 5 minutes
        refetchOnWindowFocus: false,
    });
};

export const useUpdateFolder = (workspaceId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ folderId, folderName }: { folderId: string; folderName: string }) => {
            const response = await apiClient.put(
                API_ENDPOINTS.UPDATE_FOLDER(folderId),
                { folderName }
            );
            return response.data;
        },
        onSuccess: () => {
            // Invalidate and refetch folders
            queryClient.invalidateQueries({ queryKey: ['folders', workspaceId] });
        },
    });
};

export const useDeleteFolder = (workspaceId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (folderId: string) => {
            const response = await apiClient.delete(
                API_ENDPOINTS.DELETE_FOLDER(folderId)
            );
            return response.data;
        },
        onSuccess: () => {
            // Invalidate and refetch folders
            queryClient.invalidateQueries({ queryKey: ['folders', workspaceId] });
        },
    });
};

export const useCreateFolder = (workspaceId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ folderName, workspaceId }: { folderName: string; workspaceId: string }) => {
            const response = await apiClient.post(
                API_ENDPOINTS.CREATE_FOLDER,
                { folderName, workspaceId }
            );
            return response.data;
        },
        onSuccess: () => {
            // Invalidate and refetch folders
            queryClient.invalidateQueries({ queryKey: ['folders', workspaceId] });
        },
    });
};
