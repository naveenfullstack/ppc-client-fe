"use client";

import { API_CACHE_ENABLED } from '@/shared/config/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode, useState } from 'react';

export default function QueryProvider({ children }: { children: ReactNode }) {
    const [queryClient] = useState(() => new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: API_CACHE_ENABLED ? 5 * 60 * 1000 : 0,
                cacheTime: API_CACHE_ENABLED ? 10 * 60 * 1000 : 0,
                gcTime: API_CACHE_ENABLED ? 10 * 60 * 1000 : 0,
                refetchOnWindowFocus: false,
                retry: 1,
            },
        },
    }));

    return (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    );
}
