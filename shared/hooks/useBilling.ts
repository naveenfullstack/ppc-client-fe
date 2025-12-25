import { useQuery } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/api';
import { getAuthToken } from '@/shared/utils/auth';

interface Feature {
    id: string;
    name: string;
    unit: string;
    price: number;
    slug: string;
}

interface PricingPlan {
    id: string;
    name: string;
    description: string;
    features: Feature[];
    monthlyPrice: number;
    annualPrice: number;
    payAsYouGo: boolean;
    popular?: boolean;
}

interface BillingData {
    billing: {
        id: string;
        plans: PricingPlan[];
    };
}

const BILLING_ID = "0a0e11d0-2420-4383-aeda-c2a09c65004a";

export const useBilling = () => {
    return useQuery<BillingData>({
        queryKey: ['billing', BILLING_ID],
        queryFn: async () => {
            const token = getAuthToken();
            const response = await apiClient.get(API_ENDPOINTS.BILLING_BY_ID(BILLING_ID), {
                headers: {
                    'Authorization': `Bearer ${token || ''}`
                }
            });

            // Normalize the response structure
            const plansData = response.data?.billing?.plans || response.data?.plans;
            
            return {
                billing: {
                    id: BILLING_ID,
                    plans: plansData || []
                }
            };
        },
        staleTime: 5 * 60 * 1000, // Consider data fresh for 5 minutes
        gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
        retry: 2,
    });
};

export type { PricingPlan, Feature, BillingData };
