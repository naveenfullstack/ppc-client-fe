import { useQuery } from '@tanstack/react-query';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';
import { useParams } from 'next/navigation';
import Cookies from 'js-cookie';

interface AnalyticsData {
    totalWebsiteVisitors: number;
    totalWebsiteVisitorsLastMonth: number | null;
    paidWebsiteVisitors: number;
    paidWebsiteVisitorsLastMonth: number | null;
    repeatVisitorRate: number;
    repeatVisitorRateLastMonth: number | null;
    visitorsOverTime: {
        annual: any[];
        today: number[];
        yesterday: number[];
    };
    trafficSource: Array<{
        source: string;
        yesterdayVisitors: number;
        todayVisitors: number;
    }>;
    browserType: Array<{
        browser: string;
        yesterdayVisitors: number;
        todayVisitors: number;
    }>;
    operatingSystem: Array<{
        os: string;
        yesterdayVisitors: number;
        todayVisitors: number;
    }>;
    social: Array<{
        platform: string;
        yesterdayVisitors: number;
        todayVisitors: number;
    }>;
    byPage: Array<{
        page: string;
        yesterdayVisitors: number;
        todayVisitors: number;
    }>;
    byCountry: Array<{
        country: string;
        yesterdayVisitors: number;
        todayVisitors: number;
    }>;
    byMetrix: {
        uniqueVisitors: number;
        requests: number;
    };
    byCampaign: Array<{
        campaign: string;
        yesterdayVisitors: number;
        todayVisitors: number;
    }>;
}

interface UseAnalyticsParams {
    workspaceId: string;
    projectId: string;
    isPublished: boolean;
}

export const useAnalytics = ({ workspaceId, projectId, isPublished }: UseAnalyticsParams) => {
    return useQuery<AnalyticsData>({
        queryKey: ['analytics', workspaceId, projectId],
        queryFn: async () => {
            console.log('Fetching analytics for:', { workspaceId, projectId });
            
            const response = await apiClient.get(
                API_ENDPOINTS.USER_ANALYTICS(workspaceId, projectId)
            );

            return response.data;
        },
        enabled: typeof window !== 'undefined' && !!workspaceId && !!projectId && isPublished,
        retry: false,
        staleTime: 5 * 60 * 1000, // 5 minutes
        refetchOnWindowFocus: false,
    });
};
