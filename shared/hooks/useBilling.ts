import { useQuery } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';

interface Feature {
    id: string;
    name: string;
    unit: string;
    price: number;
    slug: string;
}

interface PricingPlan {
    basePrice: number;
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
        appId?: string | null;
        billingId?: string;
        id: string;
        billingName?: string;
        plans: PricingPlan[];
    };
}

export const useBilling = (billingId?: string) => {
    return useQuery<BillingData>({
        queryKey: ['billing', billingId],
        queryFn: async () => {
            const id = billingId || "0a0e11d0-2420-4383-aeda-c2a09c65004a";
            const response = await apiClient.get(API_ENDPOINTS.BILLING_BY_ID(id));

            // Normalize the response structure
            const plansData = response.data?.billing?.plans || response.data?.plans;
            
            return {
                billing: {
                    id: id,
                    billingId: id,
                    appId: response.data?.billing?.appId || response.data?.appId || null,
                    billingName: response.data?.billing?.billingName || response.data?.billingName,
                    plans: plansData || []
                }
            };
        },
        enabled: !!billingId || true, // Only fetch if billingId is provided or use default
        staleTime: 5 * 60 * 1000, // Consider data fresh for 5 minutes
        gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
        retry: 2,
    });
};

export type { PricingPlan, Feature, BillingData };
