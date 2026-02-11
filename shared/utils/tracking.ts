/**
 * Tracking utilities for collecting URL parameters and user geo data
 */

import { isAuthenticated } from './auth';

export interface URLParameters {
    [key: string]: string;
}

export interface VisitorTrackingData {
    sessionId: string;
    date: string;
    paidVisitor: boolean;
    repeatVisitor: boolean;
    operatingSystem: string;
    browser: string;
    trafficSource: string;
    campaign: string;
    page: string;
    countryCode: string;
    country: string;
    city: string;
    socialTraffic: boolean;
    socialTrafficSource: string;
    loggedInUser: boolean;
    timeZone: string;
    ipAddress: string;
}

export interface GeoData {
    status: string;
    country: string;
    countryCode: string;
    region: string;
    regionName: string;
    city: string;
    zip: string;
    lat: number;
    lon: number;
    timezone: string;
    isp: string;
    org: string;
    as: string;
    query: string; // IP address
    message?: string;
}

/**
 * Checks if user is logged in using the auth utility
 * @returns true if user is authenticated, false otherwise
 */
export const isUserLoggedIn = (): boolean => {
    return isAuthenticated();
};

/**
 * Checks if visitor is a repeat visitor and sets cookie if first time
 * @returns true if repeat visitor (cookie exists), false if first time visitor (sets cookie)
 */
export const checkRepeatVisitor = (): boolean => {
    if (typeof document === 'undefined') return false;
    
    const cookieName = 'repeatVisitor';
    const cookies = document.cookie.split(';');
    const repeatVisitorCookie = cookies.find(cookie => cookie.trim().startsWith(`${cookieName}=`));
    
    if (repeatVisitorCookie) {
        // Cookie exists - this is a repeat visitor
        return true;
    } else {
        // Cookie doesn't exist - this is a first time visitor, set the cookie
        // Set cookie to expire in 1 year
        const expirationDate = new Date();
        expirationDate.setFullYear(expirationDate.getFullYear() + 1);
        document.cookie = `${cookieName}=true; expires=${expirationDate.toUTCString()}; path=/; SameSite=Lax`;
        return false;
    }
};

/**
 * Generates a unique ID
 * @returns Unique identifier string
 */
const generateUniqueId = (): string => {
    // Generate 36 random characters by concatenating multiple random strings
    const randomStr = Array.from({ length: 4 }, () => Math.random().toString(36).substr(2)).join('');
    return `${Date.now()}-${randomStr.substr(0, 36)}`;
};

/**
 * Gets or creates a session ID for the current browsing session
 * This ID groups all page views in a single visit together
 * @returns Session ID
 */
export const getSessionId = (): string => {
    if (typeof window === 'undefined') return 'unknown';
    
    const sessionKey = 'sessionId';
    let sessionId = sessionStorage.getItem(sessionKey);
    
    if (!sessionId) {
        // Generate new session ID and store in sessionStorage
        sessionId = generateUniqueId();
        sessionStorage.setItem(sessionKey, sessionId);
    }
    
    return sessionId;
};

/**
 * Collects and logs all URL parameters from the current page
 * @param logToConsole - Whether to log parameters to console (default: true)
 * @returns Object containing all URL parameters
 */
export const collectURLParameters = (logToConsole: boolean = true): URLParameters => {
    if (typeof window === 'undefined') {
        return {};
    }

    const urlParams = new URLSearchParams(window.location.search);
    const params: URLParameters = {};

    // Convert URLSearchParams to object
    urlParams.forEach((value, key) => {
        params[key] = value;
    });

    return params;
};

/**
 * Fetches user IP address and geo location data
 * Note: If this API fails, tracking will still work with 'Unknown' values for geo fields
 * @param logToConsole - Whether to log data to console (default: true)
 * @returns Promise resolving to GeoData object or null if failed
 */
export const fetchGeoData = async (logToConsole: boolean = true): Promise<GeoData | null> => {
    try {
        // Using ipapi.co - free and reliable
        const response = await fetch('https://ipapi.co/json/');
        const data = await response.json();

        if (data.ip) {
            // Map ipapi.co response to GeoData interface
            return {
                status: 'success',
                country: data.country_name || 'Unknown',
                countryCode: data.country_code || 'Unknown',
                region: data.region_code || data.region || 'Unknown',
                regionName: data.region || 'Unknown',
                city: data.city || 'Unknown',
                zip: data.postal || 'Unknown',
                lat: data.latitude || 0,
                lon: data.longitude || 0,
                timezone: data.timezone || 'Unknown',
                isp: data.org || 'Unknown',
                org: data.org || 'Unknown',
                as: data.asn || 'Unknown',
                query: data.ip,
            };
        } else {
            return null;
        }
    } catch (error) {
        return null;
    }
};

/**
 * Detects the user's operating system
 * @returns Operating system name
 */
export const detectOperatingSystem = (): string => {
    if (typeof window === 'undefined') return 'Unknown';

    const userAgent = window.navigator.userAgent.toLowerCase();

    if (userAgent.includes('win')) return 'Windows';
    if (userAgent.includes('mac')) return 'MacOS';
    if (userAgent.includes('linux')) return 'Linux';
    if (userAgent.includes('android')) return 'Android';
    if (userAgent.includes('ios') || userAgent.includes('iphone') || userAgent.includes('ipad')) return 'iOS';

    return 'Unknown';
};

/**
 * Detects the user's browser
 * @returns Browser name
 */
export const detectBrowser = (): string => {
    if (typeof window === 'undefined') return 'Unknown';

    const userAgent = window.navigator.userAgent.toLowerCase();

    if (userAgent.includes('edg')) return 'Edge';
    if (userAgent.includes('chrome')) return 'Chrome';
    if (userAgent.includes('firefox')) return 'Firefox';
    if (userAgent.includes('safari') && !userAgent.includes('chrome')) return 'Safari';
    if (userAgent.includes('opera') || userAgent.includes('opr')) return 'Opera';

    return 'Unknown';
};

/**
 * Gets the current page path
 * @returns Current page path
 */
export const getCurrentPage = (): string => {
    if (typeof window === 'undefined') return '/';
    return window.location.pathname;
};

/**
 * Collects comprehensive visitor tracking data
 * Note: If geoData is null (API failed), uses 'Unknown' for geo fields to ensure data is still sent
 * @param geoData - Geo location data from IP (can be null if API failed)
 * @param isLoggedIn - Whether the user is logged in
 * @param logToConsole - Whether to log data to console (default: true)
 * @returns Complete visitor tracking data object
 */
export const collectVisitorTrackingData = (
    geoData: GeoData | null,
    isLoggedIn: boolean = false,
    logToConsole: boolean = true
): VisitorTrackingData => {
    // Collect URL parameters
    const urlParams = collectURLParameters(false);
    
    // Check if repeat visitor (this also sets cookie if first time)
    const isRepeatVisitor = checkRepeatVisitor();
    
    // Get session ID (unique per browsing session)
    const sessionId = getSessionId();

    // Build tracking data object
    const trackingData: VisitorTrackingData = {
        sessionId,
        date: new Date().toISOString(),
        paidVisitor: urlParams.paidVisitor === 'true' || urlParams.paid === 'true',
        repeatVisitor: isRepeatVisitor,
        operatingSystem: detectOperatingSystem(),
        browser: detectBrowser(),
        trafficSource: urlParams.trafficSource || urlParams.source || urlParams.utm_source || 'Direct',
        campaign: urlParams.campaign || urlParams.utm_campaign || '',
        page: getCurrentPage(),
        countryCode: geoData?.countryCode || 'Unknown',
        country: geoData?.country || 'Unknown',
        city: geoData?.city || 'Unknown',
        socialTraffic: urlParams.socialTraffic === 'true' || urlParams.social === 'true',
        socialTrafficSource: urlParams.socialTrafficSource || urlParams.socialSource || urlParams.utm_social || '',
        loggedInUser: isLoggedIn,
        timeZone: geoData?.timezone || 'Unknown',
        ipAddress: geoData?.query || 'Unknown',
    };

    return trackingData;
};
/**
 * Sends visitor tracking data to backend API
 * @param trackingData - The tracking data to send
 * @returns Promise that resolves when data is sent
 */
export const sendTrackingDataToAPI = async (
    trackingData: VisitorTrackingData
): Promise<void> => {
    try {
        const { apiClient, API_ENDPOINTS } = await import('@/shared/config/api');
        
        // Remove date field as API will add it
        const { date, ...dataToSend } = trackingData;
        
        await apiClient.post(API_ENDPOINTS.ANALYTICS, dataToSend);
    } catch (error) {
        // Silent fail - don't block user experience
    }
};