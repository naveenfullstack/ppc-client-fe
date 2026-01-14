import { useQuery } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/api';
import { getAuthToken } from '@/shared/utils/auth';

interface PaymentMethod {
    cardType: any;
    cardType: any;
    secondary: boolean;
    last4: string;
    default: boolean;
    cardHolderName: string;
    expiryMonth: number;
    expiryYear: number;
    type: string;
    token: string;
}

interface PaymentHistory {
    id: string;
    date: string;
    description: string;
    amount: number;
    status: 'completed' | 'failed';
    method: string;
}

interface Usage {
    staff: number;
    apiRequests: number;
    storage: number;
    webRequests: number;
    bandwidth: number;
    customDomains: number;
}

interface PaymentDue {
    amount: number;
    due: boolean;
    periodStart: string;
    dueDate: string;
    periodEnd: string;
}

interface WorkspaceBilling {
    billingDate: string;
    nextBillingDate: string;
    billingId: string;
    usage: Usage;
    planId: string;
    lastPayment: any;
    annualy: boolean;
    paymentDue: PaymentDue;
}

interface SubscriptionData {
    success: boolean;
    billing: {
        availableCredits: number;
        createdAt: string;
        fileId: string;
        lastCreditAdmin?: string;
        lastCreditUpdate?: string;
        monthToDateCost: number;
        monthlyBudget: any;
        paymentHistory: PaymentHistory[];
        paymentMethods: PaymentMethod[];
        subscriptionId: string;
        subscriptionPlans: any[];
        updatedAt: string;
        workspaceBilling: WorkspaceBilling;
        workspaceId: string;
    };
}

export const useSubscription = (subscriptionId?: string) => {
    return useQuery<SubscriptionData>({
        queryKey: ['subscription', subscriptionId],
        queryFn: async () => {
            if (!subscriptionId) {
                throw new Error('Subscription ID is required');
            }

            const token = getAuthToken();
            const response = await apiClient.get(API_ENDPOINTS.SUBSCRIPTION(subscriptionId), {
                headers: {
                    'Authorization': `Bearer ${token || ''}`
                }
            });

            return response.data;
        },
        enabled: !!subscriptionId, // Only run query if subscriptionId exists
        staleTime: 2 * 60 * 1000, // Consider data fresh for 2 minutes
        gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
        retry: 2,
    });
};

export type { SubscriptionData, PaymentMethod, PaymentHistory, Usage, WorkspaceBilling, PaymentDue };
