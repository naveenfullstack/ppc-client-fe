'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient, API_CACHE_ENABLED, API_ENDPOINTS } from '@/shared/config/api'
import { useToast } from '@/shared/components/alerts'

interface TimezonePayload {
    name: string;
    timezone: string;
    workspaceId: string;
    countryName: string;
    country: string;
}

const fetchTimezones = async (workspaceId: string) => {
    const response = await apiClient.get(API_ENDPOINTS.GET_WORLD_CLOCK(workspaceId));
    return response.data.map((tz: any) => ({
        id: tz.widgetId,
        name: tz.name,
        timezone: tz.timezone,
    }));
};

const addTimezone = async (payload: TimezonePayload | TimezonePayload[]) => {
    const { data } = await apiClient.post(API_ENDPOINTS.WORLD_CLOCK, payload);
    return data;
};

const deleteTimezone = async (widgetId: string) => {
    await apiClient.delete(API_ENDPOINTS.DELETE_WORLD_CLOCK(widgetId));
};

export const useWorldClock = (workspaceId: string | null) => {
    const queryClient = useQueryClient();
    const { showToast } = useToast();

    const { data: timeZones = [], isLoading, isError } = useQuery({
        queryKey: ['world-clock', workspaceId],
        queryFn: () => fetchTimezones(workspaceId!),
        enabled: !!workspaceId,
        staleTime: API_CACHE_ENABLED ? 5 * 60 * 1000 : 0,
        gcTime: API_CACHE_ENABLED ? 10 * 60 * 1000 : 0,
    });

    const addTimezoneMutation = useMutation({
        mutationFn: addTimezone,
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['world-clock', workspaceId] });
            const count = Array.isArray(data) ? data.length : 1;
            showToast(`${count} timezone(s) added`, 'success');
        },
        onError: () => {
            showToast('Failed to add timezones', 'error');
        }
    });

    const removeTimezoneMutation = useMutation({
        mutationFn: deleteTimezone,
        onSuccess: (_, widgetId) => {
            // Optimistically update the UI
            const previousTimezones = queryClient.getQueryData(['world-clock', workspaceId]) as any[];
            const removed = previousTimezones?.find(tz => tz.id === widgetId);
            if (removed) {
                showToast(`${removed.name} removed`, 'success');
            }
            queryClient.invalidateQueries({ queryKey: ['world-clock', workspaceId] });
        },
        onError: () => {
            showToast('Failed to remove timezone', 'error');
        }
    });

    return {
        timeZones,
        isLoading,
        isError,
        addTimezone: addTimezoneMutation.mutate,
        removeTimezone: removeTimezoneMutation.mutate,
    };
};
