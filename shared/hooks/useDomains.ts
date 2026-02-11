import { useState, useEffect, ReactNode, useRef } from 'react';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';

interface DomainRecord {
  domainId: string;
  domainName: string;
  zoneId: string;
  pepcutDomain: boolean;
  workspaceId: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  cloudflareResponse?: {
    result: {
      original_registrar: ReactNode;
      id: string;
      name: string;
      status: string;
      name_servers: string[];
      original_name_servers: string[];
    };
  };
}

interface DomainStatusResponse {
  workspaceId: string;
  count: number;
  domains: DomainRecord[];
}

export const useDomains = (workspaceId: string | null, autoFetch: boolean = true) => {
  const [domains, setDomains] = useState<DomainRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [count, setCount] = useState<number>(0);
  const isFetchingRef = useRef(false);
  const lastFetchedWorkspaceRef = useRef<string | null>(null);

  const fetchDomains = async () => {
    if (!workspaceId) {
      setDomains([]);
      return;
    }

    // Prevent duplicate calls
    if (isFetchingRef.current) {
      return;
    }

    isFetchingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.post<DomainStatusResponse>(
        API_ENDPOINTS.DOMAIN_STATUS,
        { workspaceId }
      );

      setDomains(response.data.domains);
      setCount(response.data.count);
      lastFetchedWorkspaceRef.current = workspaceId;
    } catch (err: any) {
      console.error('Error fetching domains:', err);
      setError(err.response?.data?.message || 'Failed to fetch domains');
      setDomains([]);
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  };

  const deleteDomain = async (zoneId: string) => {
    try {
      await apiClient.delete(API_ENDPOINTS.DOMAIN_DELETE(zoneId, workspaceId!));

      setDomains((prev) => prev.filter((domain) => domain.zoneId !== zoneId));
      setCount((prev) => prev - 1);
      return { success: true };
    } catch (err: any) {
      console.error('Error deleting domain:', err);
      return {
        success: false,
        error: err.response?.data?.message || 'Failed to delete domain',
      };
    }
  };

  const addDomain = async (domainName: string) => {
    if (!workspaceId) {
      return { success: false, error: 'No workspace selected' };
    }

    try {
      await apiClient.post(
        API_ENDPOINTS.DOMAIN,
        { domainName, workspaceId }
      );

      await fetchDomains();
      return { success: true };
    } catch (err: any) {
      console.error('Error adding domain:', err);
      return {
        success: false,
        error: err.response?.data?.message || 'Failed to add domain',
      };
    }
  };

  useEffect(() => {
    // Only fetch if autoFetch is enabled, workspaceId changed and not already fetching
    if (autoFetch && workspaceId && workspaceId !== lastFetchedWorkspaceRef.current && !isFetchingRef.current) {
      fetchDomains();
    }
  }, [workspaceId, autoFetch]);

  return {
    domains,
    loading,
    error,
    count,
    fetchDomains,
    deleteDomain,
    addDomain,
    isCached: lastFetchedWorkspaceRef.current === workspaceId && domains.length > 0,
  };
};
