import { useQuery } from '@tanstack/react-query';
import { apiClient, API_CACHE_ENABLED, API_ENDPOINTS } from '@/shared/config/api';

interface Feature {
    name: string;
    unit: string;
    id: string;
    price: number;
    slug: string;
}

interface Plan {
    features: Feature[];
    annualPrice: number;
    payAsYouGo: boolean;
    oneTime?: boolean;
    name: string;
    description: string;
    id: string;
    monthlyPrice: number | string;
}

interface Billing {
    amount: any;
    billingPeriod: string;
    planName: any;
    billingId: string;
    billingName: string;
    createdAt: string;
    plans: Plan[];
    updatedAt: string;
    userId: string;
}

interface MultipleBillingResponse {
    billings: Billing[];
    requestedCount: number;
    foundCount: number;
}

export const useMultipleBilling = (billingIds?: string[]) => {
    return useQuery<MultipleBillingResponse>({
        queryKey: ['multipleBilling', billingIds],
        queryFn: async () => {
            if (!billingIds || billingIds.length === 0) {
                return {
                    billings: [],
                    requestedCount: 0,
                    foundCount: 0
                };
            }

            // Remove duplicates
            const uniqueBillingIds = Array.from(new Set(billingIds.filter(Boolean)));

            const response = await apiClient.post(API_ENDPOINTS.MULTIPLE_BILLING, {
                billingIds: uniqueBillingIds
            });

            return response.data;
        },
        enabled: !!billingIds && billingIds.length > 0,
        staleTime: API_CACHE_ENABLED ? 5 * 60 * 1000 : 0,
        gcTime: API_CACHE_ENABLED ? 10 * 60 * 1000 : 0,
        retry: 2,
    });
};

export type { MultipleBillingResponse, Billing, Plan, Feature };
