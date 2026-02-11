import { useQuery } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS, User } from '@/shared/config/api';

export const useUserData = () => {
    return useQuery<{ user: User }>({
        queryKey: ['userData'],
        queryFn: async () => {
            const response = await apiClient.get(API_ENDPOINTS.USER_DATA);
            return response.data;
        },
        staleTime: 5 * 60 * 1000, // Consider data fresh for 5 minutes
        gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
        retry: 2,
    });
};
