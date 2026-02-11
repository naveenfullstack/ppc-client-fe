import { useState, useEffect, useRef } from 'react';
import { apiClient, API_ENDPOINTS } from '../config/api';
import Cookies from 'js-cookie';

export interface CloudflareDNSRecord {
    id: string;
    name: string;
    type: string;
    content: string;
    proxiable: boolean;
    proxied: boolean;
    ttl: number;
    priority?: number;
    settings?: any;
    meta?: any;
    comment?: string | null;
    tags?: string[];
    created_on: string;
    modified_on: string;
    // Additional fields for different record types
    data?: {
        flags?: number;
        tag?: string;
        algorithm?: number;
        certificate?: string;
        key_tag?: number;
        digest_type?: number;
        digest?: string;
        protocol?: number;
        public_key?: string;
        weight?: number;
        port?: number;
        target?: string;
        order?: number;
        preference?: number;
        service?: string;
        regex?: string;
        replacement?: string;
        usage?: number;
        selector?: number;
        matching_type?: number;
        fingerprint?: string;
        value?: string;
    };
}

export interface CloudflareDNSResponse {
    success: boolean;
    result: CloudflareDNSRecord[];
    result_info: {
        page: number;
        per_page: number;
        count: number;
        total_count: number;
        total_pages: number;
    };
}

export interface DNSRecord {
    id: string;
    type: string;
    name: string;
    value: string;
    ttl: number;
    priority?: number;
    proxied?: boolean;
}

export interface DNSFilters {
    type?: string;
    name?: string;
    content?: string;
    page?: number;
    per_page?: number;
}

export interface DNSResultInfo {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
}

export function useDNSRecords(zoneId: string, filters: DNSFilters = {}) {
    const [dnsRecords, setDnsRecords] = useState<DNSRecord[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [resultInfo, setResultInfo] = useState<DNSResultInfo | null>(null);
    const isFetchingRef = useRef(false);

    const fetchDNSRecords = async () => {
        if (isFetchingRef.current) return;

        const workspaceCookie = Cookies.get('pepcut_selected_workspace');
        if (!workspaceCookie || !zoneId) {
            setError('Missing workspace ID or zone ID');
            return;
        }

        let workspaceId: string;
        try {
            const workspaceData = JSON.parse(workspaceCookie);
            workspaceId = workspaceData.workspaceId;
        } catch (e) {
            setError('Failed to parse workspace data');
            return;
        }

        if (!workspaceId) {
            setError('Invalid workspace ID');
            return;
        }

        isFetchingRef.current = true;
        setLoading(true);
        setError(null);

        try {
            // Build query parameters
            const queryParams = new URLSearchParams();
            if (filters.type) queryParams.append('type', filters.type);
            if (filters.name) queryParams.append('name', filters.name);
            if (filters.content) queryParams.append('content', filters.content);
            queryParams.append('page', String(filters.page || 1));
            queryParams.append('per_page', String(filters.per_page || 100));

            const url = `${API_ENDPOINTS.DNS(zoneId, workspaceId)}?${queryParams.toString()}`;
            const response = await apiClient.get<CloudflareDNSResponse>(url);

            if (response.data.success && response.data.result) {
                // Map Cloudflare records to our DNSRecord format
                const mappedRecords: DNSRecord[] = response.data.result.map((record) => ({
                    id: record.id,
                    type: record.type,
                    name: record.name,
                    value: record.content,
                    ttl: record.ttl,
                    priority: record.priority,
                    proxied: record.proxied
                }));

                setDnsRecords(mappedRecords);
                setResultInfo(response.data.result_info);
            } else {
                setError('Failed to fetch DNS records');
            }
        } catch (err: any) {
            console.error('Error fetching DNS records:', err);
            setError(err.response?.data?.message || err.message || 'Failed to fetch DNS records');
        } finally {
            setLoading(false);
            isFetchingRef.current = false;
        }
    };

    useEffect(() => {
        if (zoneId) {
            fetchDNSRecords();
        }
    }, [zoneId, filters.type, filters.name, filters.content, filters.page, filters.per_page]);

    return {
        dnsRecords,
        loading,
        error,
        resultInfo,
        refetch: fetchDNSRecords
    };
}
