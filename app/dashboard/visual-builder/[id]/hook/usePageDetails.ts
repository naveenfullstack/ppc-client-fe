import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { API_ENDPOINTS, API_HEADERS, apiClient } from '@/shared/config/api';
import Cookies from 'js-cookie';

export interface PageDetailsResponse {
  path: string;
  css: string;
  components: any[];
  functions: any[];
  variable: any[];
  html: string;
  id: string;
  seo: {
    socialImage: string;
    description: string;
    socialDescription: string;
    title: string;
    keywords: string[];
    socialTitle: string;
  };
}

interface UsePageDetailsReturn {
  pageData: PageDetailsResponse | null;
  loading: boolean;
  error: string | null;
}

export const DEFAULT_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Exported Page</title>
    <!-- Tailwind CSS -->
    <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"><\/script>
    <style>
        * {
          box-sizing: border-box;
        }
        body {
          margin: 0;
        }
        
    </style>
</head>
<body>
    <!-- Add your HTML here -->

    <script>
        // Your JavaScript code here
        // Initialize event listeners and interactive features
        
        document.addEventListener('DOMContentLoaded', function() {
            // Add your custom JavaScript code below
            console.log('Page loaded');
        });
    <\/script>
</body>
</html>`;

export const DEFAULT_CSS = `* {
  box-sizing: border-box;
}
body {
  margin: 0;
}`;

export const DEFAULT_JS = `// Your JavaScript code here
// Initialize event listeners and interactive features

document.addEventListener('DOMContentLoaded', function() {
    // Add your custom JavaScript code below
    console.log('Page loaded');
});`;

/**
 * Hook to fetch page details from API
 * Loads HTML, CSS, and other page configuration
 * Falls back to default content if API returns empty html
 */
export function usePageDetails(): UsePageDetailsReturn {
  const params = useParams();
  const searchParams = useSearchParams();
  const [pageData, setPageData] = useState<PageDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPageDetails = async () => {
      try {
        setLoading(true);
        setError(null);

        // Extract params from URL
        // The [id] is the projectId from dynamic route
        const projectId = Array.isArray(params.id) ? params.id[0] : params.id;
        // URL params use 'stage' and 'page'
        const stageId = searchParams.get('stage');
        const pageId = searchParams.get('page');

        console.log('📍 Extracted URL parameters:', { projectId, stageId, pageId });

        if (!projectId || !stageId || !pageId) {
          console.warn('❌ Missing required parameters:', { projectId, stageId, pageId });
          setPageData(null);
          setLoading(false);
          return;
        }

        // Get bearer token from cookies
        const token = Cookies.get('pepcut_auth_token');
        if (!token) {
          console.warn('❌ Authentication token not found');
          setError('Authentication token not found');
          setLoading(false);
          return;
        }

        // Build the API endpoint
        const endpoint = API_ENDPOINTS.GET_PAGE_DETAILS(projectId, pageId, stageId);

        console.log('🔗 Fetching page details from:', endpoint);
        console.log('📤 Authorization token present:', !!token);

        // Make the API request with headers and bearer token
        const response = await apiClient.get<PageDetailsResponse>(endpoint, {
          headers: {
            ...API_HEADERS,
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.data) {
          // If html is empty, we'll use the default template in the component
          setPageData(response.data);
          console.log('✅ Page details loaded successfully:', response.data);
        } else {
          console.warn('⚠️ No data received from API');
          setError('No data received from API');
        }
      } catch (err: any) {
        console.error('❌ Error fetching page details:', err);
        console.error('📋 Error details:', {
          message: err.message,
          status: err.response?.status,
          statusText: err.response?.statusText,
          data: err.response?.data,
        });
        setError(err.message || 'Failed to load page details');
        setPageData(null);
      } finally {
        setLoading(false);
      }
    };

    fetchPageDetails();
  }, [params.id, searchParams]);

  return { pageData, loading, error };
}
