"use client";

import { useQuery } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/api';
import { getAuthToken } from '@/shared/utils/auth';

export type MarketplaceApp = {
    appId: string;
    appName: string;
    appIcon?: { s3Url?: string; assetId?: string } | null;
    description?: string;
    billingId?: string;
    requiredAppIds?: string[];
    startingPrice?: number;
};

type MarketplaceResponse = {
    success: boolean;
    count: number;
    apps: MarketplaceApp[];
};

const MARKETPLACE_CACHE_KEY = ['marketplace', 'apps'];

export default function useMarketplace() {
    return useQuery<MarketplaceResponse, unknown>({
        queryKey: MARKETPLACE_CACHE_KEY,
        queryFn: async () => {
            const token = getAuthToken();
            const headers: Record<string, string> = {};
            if (token) headers.Authorization = `Bearer ${token}`;

            const res = await apiClient.get(API_ENDPOINTS.MARKETPLACE, { headers });
            return res.data as MarketplaceResponse;
        },
        staleTime: 5 * 60 * 1000, // 5 minutes
        gcTime: 10 * 60 * 1000, // 10 minutes (garbage collection)
        refetchOnWindowFocus: false,
        retry: 1,
    });
}
