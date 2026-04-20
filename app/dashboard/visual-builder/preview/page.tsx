"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Cookies from "js-cookie";
import { apiClient, API_ENDPOINTS, API_HEADERS } from "@/shared/config/api";
import ComponentRenderer from "./utils/componentRenderer";

interface PageDetailsResponse {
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

export default function PreviewPage() {
  const searchParams = useSearchParams();
  const [pageData, setPageData] = useState<PageDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPageDetails = async () => {
      try {
        setLoading(true);
        setError(null);

        // Extract parameters from URL query string
        const projectId = searchParams.get("projectId");
        const stageId = searchParams.get("stage");
        const pageId = searchParams.get("page");

        console.log("📍 Extracted URL parameters:", { projectId, stageId, pageId });

        if (!projectId || !stageId || !pageId) {
          console.warn("❌ Missing required parameters:", { projectId, stageId, pageId });
          setError("Missing required parameters");
          setLoading(false);
          return;
        }

        // Get bearer token from cookies
        const token = Cookies.get("pepcut_auth_token");
        if (!token) {
          console.warn("❌ Authentication token not found");
          setError("Authentication token not found");
          setLoading(false);
          return;
        }

        // Build the API endpoint
        const endpoint = API_ENDPOINTS.GET_PAGE_DETAILS(projectId, pageId, stageId);

        console.log("🔗 Fetching page details from:", endpoint);
        console.log("📤 Authorization token present:", !!token);

        // Make the API request with headers and bearer token
        const response = await apiClient.get<PageDetailsResponse>(endpoint, {
          headers: {
            ...API_HEADERS,
            "Authorization": `Bearer ${token}`,
          },
        });

        if (response.data) {
          setPageData(response.data);
          console.log("✅ Page details loaded successfully:", response.data);
        } else {
          console.warn("⚠️ No data received from API");
          setError("No data received from API");
        }
      } catch (err: any) {
        console.error("❌ Error fetching page details:", err);
        console.error("📋 Error details:", {
          message: err.message,
          status: err.response?.status,
          statusText: err.response?.statusText,
          data: err.response?.data,
        });
        setError(err.message || "Failed to load page details");
      } finally {
        setLoading(false);
      }
    };

    fetchPageDetails();
  }, [searchParams]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#181919]">
        <div className="space-y-4 text-center">
          <img src="/images/logo/fav-fav.png" className="w-[60px] mx-auto" alt="logo" />
          <p className="text-white/70 text-sm animate-pulse">Loading Preview...</p>
        </div>
      </div>
    );
  }

  if (error || !pageData) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#181919]">
        <div className="text-center space-y-3">
          <p className="text-red-400 text-sm font-medium">Failed to load preview</p>
          <p className="text-white/50 text-xs max-w-sm">{error || "Unknown error"}</p>
        </div>
      </div>
    );
  }

  const { components = [], css = "" } = pageData;

  return (
    <>
      {css && <style dangerouslySetInnerHTML={{ __html: css }} />}
      <ComponentRenderer components={components} />
    </>
  );
}