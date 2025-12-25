import { useState, useEffect } from 'react';
import { collectVisitorTrackingData, VisitorTrackingData, isUserLoggedIn, sendTrackingDataToAPI } from '@/shared/utils/tracking';
import { useGeoData } from './useGeoData';

interface UseVisitorTrackingOptions {
    logToConsole?: boolean;
    cacheDuration?: number;
    sendToAPI?: boolean;
    apiEndpoint?: string;
}

/**
 * @param options - Configuration options
 * @returns Object containing tracking data, loading state, and error
 */
export const useVisitorTracking = (options: UseVisitorTrackingOptions = {}) => {
    const {
        logToConsole = true,
        cacheDuration = 24 * 60 * 60 * 1000,
        sendToAPI = false,
        apiEndpoint,
    } = options;

    const [trackingData, setTrackingData] = useState<VisitorTrackingData | null>(null);

    // Fetch geo data with caching (only geo/IP data is cached)
    const { geoData, loading, error } = useGeoData({
        cacheDuration,
        logToConsole: false,
    });

    useEffect(() => {
        if (!loading && geoData) {
            // Check if user is logged in via cookie (fresh check every time)
            const isLoggedIn = isUserLoggedIn();

            // Collect all tracking data (fresh data except cached geo)
            const data = collectVisitorTrackingData(geoData, isLoggedIn, logToConsole);
            setTrackingData(data);

            // Send to API if enabled
            if (sendToAPI) {
                sendTrackingDataToAPI(data, apiEndpoint);
            }
        }
    }, [geoData, loading, logToConsole, sendToAPI, apiEndpoint]);

    // Recollect tracking data when component mounts or page changes
    useEffect(() => {
        if (!loading && geoData && typeof window !== 'undefined') {
            const handlePageChange = () => {
                const isLoggedIn = isUserLoggedIn();
                const data = collectVisitorTrackingData(geoData, isLoggedIn, logToConsole);
                setTrackingData(data);

                // Send to API if enabled
                if (sendToAPI) {
                    sendTrackingDataToAPI(data, apiEndpoint);
                }
            };

            // Listen for route changes (for client-side navigation)
            window.addEventListener('popstate', handlePageChange);

            return () => {
                window.removeEventListener('popstate', handlePageChange);
            };
        }
    }, [geoData, loading, logToConsole, sendToAPI, apiEndpoint]);

    return { trackingData, loading, error };
};
