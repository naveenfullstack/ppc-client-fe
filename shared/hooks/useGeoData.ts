import { useState, useEffect } from 'react';
import { fetchGeoData, GeoData } from '@/shared/utils/tracking';

interface UseGeoDataOptions {
  cacheKey?: string;
  cacheDuration?: number; // in milliseconds
  logToConsole?: boolean;
}

interface CachedGeoData {
  data: GeoData;
  timestamp: number;
}

/**
 * Custom hook to fetch and cache user geo data
 * @param options - Configuration options
 * @returns Object containing geo data, loading state, and error
 */
export const useGeoData = (options: UseGeoDataOptions = {}) => {
  const {
    cacheKey = 'user_geo_data',
    cacheDuration = 24 * 60 * 60 * 1000, // 24 hours default
    logToConsole = true,
  } = options;

  const [geoData, setGeoData] = useState<GeoData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadGeoData = async () => {
      try {
        // Check if data exists in cache
        const cachedDataStr = localStorage.getItem(cacheKey);
        
        if (cachedDataStr) {
          const cachedData: CachedGeoData = JSON.parse(cachedDataStr);
          const now = Date.now();
          const isExpired = now - cachedData.timestamp > cacheDuration;

          if (!isExpired) {
            // Use cached data
            if (logToConsole) {
              console.log('=== Using Cached Geo Data ===');
              console.log('IP Address:', cachedData.data.query);
              console.log('City:', cachedData.data.city);
              console.log('Country:', cachedData.data.country);
              console.log('Cached at:', new Date(cachedData.timestamp).toLocaleString());
              console.log('===========================');
            }
            setGeoData(cachedData.data);
            setLoading(false);
            return;
          } else {
            // Cache expired, remove it
            localStorage.removeItem(cacheKey);
            if (logToConsole) {
              console.log('Geo data cache expired, fetching new data...');
            }
          }
        }

        // Fetch new data
        const data = await fetchGeoData(logToConsole);
        
        if (data) {
          // Cache the new data
          const cacheData: CachedGeoData = {
            data,
            timestamp: Date.now(),
          };
          localStorage.setItem(cacheKey, JSON.stringify(cacheData));
          setGeoData(data);
        } else {
          setError('Failed to fetch geo data');
          setGeoData(null);
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
        setError(errorMessage);
        setGeoData(null);
        if (logToConsole) {
          console.error('Error in useGeoData:', errorMessage);
        }
      } finally {
        setLoading(false);
      }
    };

    loadGeoData();
  }, [cacheKey, cacheDuration, logToConsole]);

  return { geoData, loading, error };
};
