import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';

export interface Folder {
    folderId: string;
    folderName: string;
    workspaceId: string;
    parentId?: string | null;
    parentFolderId?: string | null; // Backend uses this field name
    sharedUrls?: string[]; // Array of shared URL tokens
    createdAt: string;
    updatedAt: string;
    children?: Folder[];
}

interface FoldersResponse {
    folders: Folder[];
    count: number;
}

interface FolderTreeResponse {
    tree: Folder[];
    count: number;
}

interface FolderPathResponse {
    path: Array<{
        folderId: string;
        folderName: string;
    }>;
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

export const useFolderTree = (workspaceId: string) => {
    return useQuery<FolderTreeResponse>({
        queryKey: ['folderTree', workspaceId],
        queryFn: async () => {
            const response = await apiClient.get(API_ENDPOINTS.GET_FOLDER_TREE(workspaceId));
            return response.data;
        },
        enabled: !!workspaceId && workspaceId !== 'default-workspace',
        staleTime: 1000 * 60 * 5, // 5 minutes
        refetchOnWindowFocus: false,
    });
};

export const useFolderPath = (folderId: string | null) => {
    return useQuery<FolderPathResponse>({
        queryKey: ['folderPath', folderId],
        queryFn: async () => {
            if (!folderId) {
                return { path: [] };
            }
            const response = await apiClient.get(API_ENDPOINTS.GET_FOLDER_PATH(folderId));
            return response.data;
        },
        enabled: !!folderId,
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
            queryClient.invalidateQueries({ queryKey: ['folderTree', workspaceId] });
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
            queryClient.invalidateQueries({ queryKey: ['folderTree', workspaceId] });
        },
    });
};

export const useCreateFolder = (workspaceId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ folderName, workspaceId, parentFolderId }: { folderName: string; workspaceId: string; parentFolderId?: string | null }) => {
            const response = await apiClient.post(
                API_ENDPOINTS.CREATE_FOLDER,
                { folderName, workspaceId, parentFolderId }
            );
            return response.data;
        },
        onSuccess: () => {
            // Invalidate and refetch folders
            queryClient.invalidateQueries({ queryKey: ['folders', workspaceId] });
            queryClient.invalidateQueries({ queryKey: ['folderTree', workspaceId] });
        },
    });
};
