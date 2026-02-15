import { useQuery } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';

export interface PreviewVariant {
    s3Url: string;
    s3Key: string;
    fileType: string;
    assetId: string;
    size: number;
}

export interface Asset {
    private: boolean;
    fileId: string;
    assetId?: string;
    fileName: string;
    filename?: string;
    s3Url: string;
    s3Key: string;
    filetype: string;
    type?: string;
    size: number;
    filesize?: string;
    workspaceId: string;
    workspaceid?: string;
    folderId?: string;
    folderid?: string;
    uploadedby?: string;
    uploadedat?: string;
    createdAt?: string;
    updatedAt?: string;
    subscriptionId?: string;
    preview?: PreviewVariant[];
}

export interface AssetsResponse {
    items: Asset[];
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasMore: boolean;
    totalStorage: number;
    totalImages: number;
    totalVideos: number;
    totalDocuments: number;
}

export const useAssets = (workspaceId: string, limit: number = 50, page: number = 1) => {
    return useQuery<AssetsResponse>({
        queryKey: ['assets', workspaceId, limit, page],
        queryFn: async () => {
            const response = await apiClient.get(API_ENDPOINTS.GET_MEDIA(workspaceId, limit, page));
            return response.data;
        },
        enabled: !!workspaceId && workspaceId !== 'default-workspace',
        staleTime: 1000 * 60 * 5, // 5 minutes
        refetchOnWindowFocus: false,
    });
};

/**
 * Hook to fetch assets from a specific folder
 */
export const useFolderAssets = (workspaceId: string, folderId: string | null, limit: number = 50, page: number = 1) => {
    return useQuery<AssetsResponse>({
        queryKey: ['folderAssets', workspaceId, folderId, limit, page],
        queryFn: async () => {
            if (!folderId) {
                // If no folder, fetch all assets
                const response = await apiClient.get(API_ENDPOINTS.GET_MEDIA(workspaceId, limit, page));
                return response.data;
            }
            // Fetch assets from specific folder
            const response = await apiClient.get(API_ENDPOINTS.FOLDER_MEDIA(workspaceId, folderId, limit, page));
            return response.data;
        },
        enabled: !!workspaceId && workspaceId !== 'default-workspace',
        staleTime: 1000 * 60 * 5, // 5 minutes
        refetchOnWindowFocus: false,
    });
};

/**
 * Hook to fetch nested assets (includes subfolders)
 */
export const useNestedAssets = (workspaceId: string, folderId: string | null, limit: number = 50, page: number = 1) => {
    return useQuery<AssetsResponse>({
        queryKey: ['nestedAssets', workspaceId, folderId, limit, page],
        queryFn: async () => {
            const response = await apiClient.get(API_ENDPOINTS.GET_MEDIA_NESTED(workspaceId, folderId, limit, page));
            return response.data;
        },
        enabled: !!workspaceId && workspaceId !== 'default-workspace',
        staleTime: 1000 * 60 * 5, // 5 minutes
        refetchOnWindowFocus: false,
    });
};

/**
 * Convert bytes to GB with 2 decimal places
 */
export const bytesToGB = (bytes: number): string => {
    const gb = bytes / (1024 * 1024 * 1024);
    return gb.toFixed(2);
};

/**
 * Get file type category from MIME type
 */
export const getFileTypeCategory = (mimeType: string): string => {
    if (mimeType.startsWith('image/')) return 'Image';
    if (mimeType.startsWith('video/')) return 'Video';
    if (mimeType === 'application/pdf') return 'PDF';
    if (mimeType.includes('word')) return 'Document';
    if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return 'Excel';
    if (mimeType.includes('powerpoint') || mimeType.includes('presentation')) return 'PowerPoint';
    return 'Document';
};

/**
 * Format file size to human readable format
 */
export const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
};
