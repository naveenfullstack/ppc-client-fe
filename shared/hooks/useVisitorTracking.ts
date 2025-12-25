import { useState, useEffect } from 'react';
import { collectVisitorTrackingData, VisitorTrackingData, isUserLoggedIn, sendTrackingDataToAPI } from '@/shared/utils/tracking';
import { useGeoData } from './useGeoData';

interface UseVisitorTrackingOptions {
    logToConsole?: boolean;
    cacheDuration?: number;
    sendToAPI?: boolean;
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
    } = options;

    const [trackingData, setTrackingData] = useState<VisitorTrackingData | null>(null);

    // Fetch geo data with caching (only geo/IP data is cached)
    const { geoData, loading, error } = useGeoData({
        cacheDuration,
        logToConsole: false,
    });

    useEffect(() => {
        if (!loading) {
            // Check if user is logged in via cookie (fresh check every time)
            const isLoggedIn = isUserLoggedIn();

            // Collect all tracking data (even if geoData is null, will use 'Unknown' for geo fields)
            const data = collectVisitorTrackingData(geoData, isLoggedIn, logToConsole);
            setTrackingData(data);

            // Send to API if enabled (send available data even if geo fetch failed)
            if (sendToAPI) {
                sendTrackingDataToAPI(data);
            }
        }
    }, [geoData, loading, logToConsole, sendToAPI]);

    // Recollect tracking data when component mounts or page changes
    useEffect(() => {
        if (!loading && typeof window !== 'undefined') {
            const handlePageChange = () => {
                const isLoggedIn = isUserLoggedIn();
                // Send available data even if geo is null
                const data = collectVisitorTrackingData(geoData, isLoggedIn, logToConsole);
                setTrackingData(data);

                // Send to API if enabled
                if (sendToAPI) {
                    sendTrackingDataToAPI(data);
                }
            };

            // Listen for route changes (for client-side navigation)
            window.addEventListener('popstate', handlePageChange);

            return () => {
                window.removeEventListener('popstate', handlePageChange);
            };
        }
    }, [geoData, loading, logToConsole, sendToAPI]);

    return { trackingData, loading, error };
};
