import { useQuery } from "@tanstack/react-query";
import { apiClient, API_ENDPOINTS } from "@/shared/config/api";

export interface SubscriptionPlan {
    billingId: string;
    planId: string;
    appId: string;
    isAnnual: boolean;
    subscribedDate: string;
    nextBillingDate: string;
    isActive: boolean;
    failedPaymentAttempts: number;
    hasUnpaidInvoice: boolean;
    usage: Record<string, any>;
}

export interface SubscriptionPlansResponse {
    success: boolean;
    subscriptionPlans: SubscriptionPlan[];
}

export const useSubscriptionPlans = (subscriptionId: string | undefined) => {
    return useQuery<SubscriptionPlansResponse>({
        queryKey: ['subscriptionPlans', subscriptionId],
        queryFn: async () => {
            if (!subscriptionId) {
                throw new Error('Subscription ID is required');
            }

            // Check sessionStorage first
            const sessionKey = `subscription_plans_${subscriptionId}`;
            const cachedData = sessionStorage.getItem(sessionKey);
            
            if (cachedData) {
                console.log('📦 Using cached subscription plans from session');
                return JSON.parse(cachedData);
            }

            // Fetch from API if not in session
            console.log('📡 Calling SUBSCRIPTION_PLANS API with subscriptionId:', subscriptionId);
            const response = await apiClient.get(API_ENDPOINTS.SUBSCRIPTION_PLANS(subscriptionId));
            console.log('✅ API Response:', response.data);
            
            // Store in sessionStorage
            sessionStorage.setItem(sessionKey, JSON.stringify(response.data));
            
            return response.data;
        },
        enabled: !!subscriptionId,
        staleTime: Infinity, // Never consider data stale
        gcTime: Infinity, // Keep in cache forever (until page refresh)
        refetchOnWindowFocus: false,
        refetchOnMount: false,
        refetchOnReconnect: false,
    });
};
