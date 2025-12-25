/**
 * Tracking utilities for collecting URL parameters and user geo data
 */

import { isAuthenticated } from './auth';

export interface URLParameters {
    [key: string]: string;
}

export interface VisitorTrackingData {
    visitorId: string;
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
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Gets or creates a unique visitor ID for the current session
 * This ID is unique per browsing session and resets when browser is closed
 * @returns Unique visitor ID
 */
export const getVisitorId = (): string => {
    if (typeof window === 'undefined') return 'unknown';
    
    const visitorKey = 'visitorId';
    let visitorId = sessionStorage.getItem(visitorKey);
    
    if (!visitorId) {
        // Generate new visitor ID and store in sessionStorage
        visitorId = generateUniqueId();
        sessionStorage.setItem(visitorKey, visitorId);
    }
    
    return visitorId;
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

    if (logToConsole) {
        const paramCount = Object.keys(params).length;

        if (paramCount > 0) {
            console.log('=== URL Parameters ===');
            console.log(`Total Parameters: ${paramCount}`);
            console.log('---');

            // Log each parameter
            Object.entries(params).forEach(([key, value], index) => {
                console.log(`${index + 1}. ${key}:`, value);
            });

            console.log('---');
            console.log('All Parameters Object:', params);
            console.log('=====================');
        } else {
            console.log('=== URL Parameters ===');
            console.log('No URL parameters found');
            console.log('=====================');
        }
    }

    return params;
};

/**
 * Fetches user IP address and geo location data
 * @param logToConsole - Whether to log data to console (default: true)
 * @returns Promise resolving to GeoData object or null if failed
 */
export const fetchGeoData = async (logToConsole: boolean = true): Promise<GeoData | null> => {
    try {
        // Using ip-api.com - free and reliable
        const response = await fetch('http://ip-api.com/json/?fields=status,message,country,countryCode,region,regionName,city,zip,lat,lon,timezone,isp,org,as,query');
        const data: GeoData = await response.json();

        if (data.status === 'success') {
            if (logToConsole) {
                console.log('=== User Geo Data ===');
                console.log('IP Address:', data.query);
                console.log('City:', data.city);
                console.log('Country:', data.country);
                console.log('Country Code:', data.countryCode);
                console.log('Timezone:', data.timezone);
                console.log('====================');
            }
            return data;
        } else {
            if (logToConsole) {
                console.error('Geo data error:', data.message);
            }
            return null;
        }
    } catch (error) {
        if (logToConsole) {
            console.error('Error fetching geo data:', error);
        }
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
 * @param geoData - Geo location data from IP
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
    
    // Get visitor ID (unique per user, persists across sessions)
    const visitorId = getVisitorId();
    
    // Get session ID (unique per browsing session)
    const sessionId = getSessionId();

    // Build tracking data object
    const trackingData: VisitorTrackingData = {
        visitorId,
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

    if (logToConsole) {
        console.log('=== Visitor Tracking Data ===');
        console.log(JSON.stringify(trackingData, null, 4));
        console.log('============================');
    }

    return trackingData;
};
/**
 * Sends visitor tracking data to backend API
 * @param trackingData - The tracking data to send
 * @param apiEndpoint - The API endpoint to send data to (optional, uses default)
 * @returns Promise that resolves when data is sent
 */
export const sendTrackingDataToAPI = async (
    trackingData: VisitorTrackingData,
    apiEndpoint?: string
): Promise<void> => {
    const endpoint = apiEndpoint || '/api/analytics/track';
    
    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(trackingData),
        });
        
        if (!response.ok) {
            console.error('Failed to send tracking data:', response.statusText);
        }
    } catch (error) {
        console.error('Error sending tracking data to API:', error);
    }
};