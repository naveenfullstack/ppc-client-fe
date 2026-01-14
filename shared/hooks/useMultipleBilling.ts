import { useQuery } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/api';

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
    name: string;
    description: string;
    id: string;
    monthlyPrice: number;
}

interface Billing {
    amount: any;
    billingPeriod: string;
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
        staleTime: 5 * 60 * 1000, // Consider data fresh for 5 minutes
        gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
        retry: 2,
    });
};

export type { MultipleBillingResponse, Billing, Plan, Feature };
