import { useQuery } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS, API_HEADERS } from '@/shared/config/api';
import { getAuthToken } from '@/shared/utils/auth';

interface Attachment {
    assetId: string;
    s3Url: string;
    FileName: string;
    fileType: string;
}

interface ProcessStep {
    processId: string;
    name: string;
    domain: string;
    createdDate: string;
    lastUpdatedDate: string;
    isCompleted: boolean;
    attachments: Attachment[];
}

interface Requirement {
    notes: string;
    attachments: Attachment[];
    designURL: string;
    priority: "low" | "medium" | "high";
    expectedFunctionalities: string[];
}

export interface WorkRequest {
    requestId: string;
    projectName: string;
    type: string;
    description: string;
    workspaceId: string;
    projectId?: string;
    expectedDeliveryDate: string;
    budget: number;
    noBudget: boolean;
    requirement: Requirement;
    process: ProcessStep[];
    isCompleted: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface WorkRequestsResponse {
    workRequests: WorkRequest[];
    count: number;
}

export const useWorkRequests = (workspaceId: string) => {
    return useQuery<WorkRequestsResponse>({
        queryKey: ['workRequests', workspaceId],
        queryFn: async () => {
            const token = getAuthToken();

            if (!token) {
                throw new Error('No authentication token found');
            }

            console.log('Fetching work requests for workspace:', workspaceId);

            const response = await apiClient.get(API_ENDPOINTS.WORK_REQ, {
                params: {
                    workspaceId: workspaceId
                },
                headers: {
                    ...API_HEADERS,
                    'Authorization': `Bearer ${token}`
                }
            });

            console.log('Work requests response:', response.data);
            return response.data;
        },
        enabled: !!workspaceId && typeof window !== 'undefined',
        retry: false,
    });
};
