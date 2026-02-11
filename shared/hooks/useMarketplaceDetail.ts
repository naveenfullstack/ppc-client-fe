"use client";

import { useQuery } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';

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

            const res = await apiClient.get(API_ENDPOINTS.MARKETPLACE_DETAILED(appId));
            return res.data as MarketplaceDetail;
        },
        enabled: !!appId,
        staleTime: 5 * 60 * 1000,
        gcTime: 10 * 60 * 1000,
        retry: 1,
    });
}
