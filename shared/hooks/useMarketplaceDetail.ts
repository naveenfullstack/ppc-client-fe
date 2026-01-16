"use client";

import { useQuery } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/api';
import { getAuthToken } from '@/shared/utils/auth';

export type MarketplaceDetail = {
    success: boolean;
    app: any;
    billing?: any;
};

export default function useMarketplaceDetail(appId?: string) {
    return useQuery<MarketplaceDetail>({
        queryKey: ['marketplace', 'detail', appId],
        queryFn: async () => {
            if (!appId) throw new Error('App ID required');
            const token = getAuthToken();
            const headers: Record<string, string> = {};
            if (token) headers.Authorization = `Bearer ${token}`;

            const res = await apiClient.get(API_ENDPOINTS.MARKETPLACE_DETAILED(appId), { headers });
            return res.data as MarketplaceDetail;
        },
        enabled: !!appId,
        staleTime: 5 * 60 * 1000,
        gcTime: 10 * 60 * 1000,
        retry: 1,
    });
}
