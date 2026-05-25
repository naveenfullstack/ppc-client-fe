"use client";

// Prevent static generation for this blocked route
export const dynamic = "force-dynamic";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import { useBilling } from "@/shared/hooks/useBilling";
import { loadSignedUrl, validateFile } from "@/shared/utils/s3Upload";
import { apiClient, API_ENDPOINTS, ACTIVE_ENV } from "@/shared/config/api";
import { getAuthToken } from "@/shared/utils/auth";
import Cookies from "js-cookie";
import WorkspaceSettingsSkeleton from "@/shared/components/skeletons/WorkspaceSettingsSkeleton";

export default function WorkspaceSettings() {
  const router = useRouter();
  const { data: workspacesData, refetch } = useWorkspaces();
  const { data: billingData } = useBilling();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedWorkspace, setSelectedWorkspace] = useState<any>(null);
  const [companyName, setCompanyName] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [signedImageUrl, setSignedImageUrl] = useState<string | null>(null);
  const [signedAdminImageUrls, setSignedAdminImageUrls] = useState<
    Record<string, string>
  >({});

  // Get current plan details
  const currentPlan = billingData?.billing?.plans?.find(
    (plan) => plan.id === selectedWorkspace?.planID,
  );

  // Load selected workspace from cookie
  useEffect(() => {
    const saved = Cookies.get("pepcut_selected_workspace");
    if (saved && workspacesData?.workspaces) {
      try {
        const workspaceData = JSON.parse(saved);
        const workspace = workspacesData.workspaces.find(
          (w) => w.workspaceId === workspaceData.workspaceId,
        );
        if (workspace) {
          setSelectedWorkspace(workspace);
          setCompanyName(workspace.companyName);
        }
      } catch (e) {
        console.error("Failed to parse saved workspace:", e);
      }
    }
  }, [workspacesData]);

  useEffect(() => {
    const loadSignedUrlForWorkspace = async () => {
      if (!selectedWorkspace?.s3Url) {
        setSignedImageUrl(null);
        return;
      }

      try {
        const result = await loadSignedUrl({
          s3Url: selectedWorkspace.s3Url,
          expireTime: 3600,
          forceDownload: false,
        });

        if (result.success && result.signedUrl) {
          setSignedImageUrl(result.signedUrl);
        } else {
          setSignedImageUrl(selectedWorkspace.s3Url);
        }
      } catch (error) {
        console.error("Failed to generate signed image URL:", error);
        setSignedImageUrl(selectedWorkspace.s3Url);
      }
    };

    loadSignedUrlForWorkspace();
  }, [selectedWorkspace]);

  useEffect(() => {
    const loadAdminSignedUrls = async () => {
      if (!selectedWorkspace?.superAdmins?.length) {
        setSignedAdminImageUrls({});
        return;
      }

      const results: Record<string, string> = {};

      await Promise.all(
        selectedWorkspace.superAdmins.map(async (admin: any, index: number) => {
          if (!admin?.s3Url) return;

          try {
            const result = await loadSignedUrl({
              s3Url: admin.s3Url,
              expireTime: 3600,
              forceDownload: false,
            });

            const key = admin.userId || admin.email || String(index);
            results[key] =
              result.success && result.signedUrl
                ? result.signedUrl
                : admin.s3Url;
          } catch (error) {
            console.error(
              "Failed to generate signed admin image URL for admin:",
              admin,
              error,
            );
          }
        }),
      );

      setSignedAdminImageUrls(results);
    };

    loadAdminSignedUrls();
  }, [selectedWorkspace?.superAdmins]);

  const getS3KeyFromUrl = (s3Url?: string | null): string | null => {
    if (!s3Url) return null;
    try {
      const url = new URL(s3Url);
      return url.pathname.replace(/^\/+/, "");
    } catch {
      return s3Url.split("?")[0].replace(/^\/+/, "");
    }
  };

  const deleteOldImageFromS3 = async (assetIdOrKey: string) => {
    try {
      const bucketName = `${process.env.NEXT_PUBLIC_S3_BUCKET_NAME}-${ACTIVE_ENV}`;
      const token = getAuthToken();

      await apiClient.post(API_ENDPOINTS.DELETE_INTERNAL, {
        data: {
          bucketName,
          s3Key: assetIdOrKey,
        },
        headers: {
          Authorization: token ? `Bearer ${token}` : undefined,
        },
      });

      console.log("Old workspace image deleted from S3:", assetIdOrKey);
    } catch (error) {
      console.error("Error deleting old workspace image from S3:", error);
    }
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateFile(file, {
      allowedTypes: ["image/jpeg", "image/jpg", "image/png", "image/gif"],
      maxSizeMB: 2,
    });

    if (!validation.valid) {
      setMessage({ type: "error", text: validation.error || "Invalid file" });
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setMessage(null);

    try {
      // Delete old image if exists, using assetId or fallback from s3Url
      const oldImageKey =
        selectedWorkspace?.assetId || getS3KeyFromUrl(selectedWorkspace?.s3Url);
      if (oldImageKey) {
        await deleteOldImageFromS3(oldImageKey);
      }

      // Prepare form data and upload via API_ENDPOINTS.UPLOAD_INTERNAL
      const formData = new FormData();
      formData.append("file", file);

      const token = getAuthToken();

      const uploadResponse = await apiClient.post(
        API_ENDPOINTS.UPLOAD_INTERNAL,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            // Authorization will also be attached by interceptor but include explicitly for parity
            Authorization: token ? `Bearer ${token}` : undefined,
          },
          onUploadProgress: (progressEvent: any) => {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / (progressEvent.total || file.size),
            );
            setUploadProgress(percentCompleted);
          },
        },
      );

      const uploadData = uploadResponse?.data;

      if (uploadData && uploadData.success) {
        const s3Url = uploadData.s3Url;
        const s3Key = uploadData.s3Key;

        // Update workspace with new assetId (use s3Key) and s3Url
        const response = await apiClient.put(
          API_ENDPOINTS.WORKSPACE_UPDATE(selectedWorkspace.workspaceId),
          { assetId: s3Key, s3Url },
          {
            headers: {
              Authorization: token ? `Bearer ${token}` : undefined,
            },
          },
        );

        if (response.data.workspace) {
          setMessage({
            type: "success",
            text: "Workspace image updated successfully!",
          });

          // Update cookie with new data
          Cookies.set(
            "pepcut_selected_workspace",
            JSON.stringify({
              workspaceId: response.data.workspace.workspaceId,
              companyName: response.data.workspace.companyName,
              s3Url: response.data.workspace.s3Url,
              billingID: response.data.workspace.billingID,
              planID: response.data.workspace.planID,
            }),
            {
              expires: 365,
              secure: process.env.NODE_ENV === "production",
              sameSite: "lax",
              path: "/",
            },
          );

          // Refetch workspaces to update UI
          await refetch();

          setTimeout(() => setMessage(null), 3000);
        }
      } else {
        setMessage({
          type: "error",
          text: uploadData?.error || "Upload failed",
        });
      }
    } catch (error: any) {
      setMessage({
        type: "error",
        text: error.message || "Failed to update workspace image",
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleSaveChanges = async () => {
    if (!selectedWorkspace) return;

    setIsSaving(true);
    setMessage(null);

    try {
      const token = getAuthToken();
      const response = await apiClient.put(
        API_ENDPOINTS.WORKSPACE_UPDATE(selectedWorkspace.workspaceId),
        { companyName },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.data.workspace) {
        setMessage({
          type: "success",
          text: "Workspace updated successfully!",
        });

        // Update cookie
        Cookies.set(
          "pepcut_selected_workspace",
          JSON.stringify({
            workspaceId: response.data.workspace.workspaceId,
            companyName: response.data.workspace.companyName,
            s3Url: response.data.workspace.s3Url,
            billingID: response.data.workspace.billingID,
            planID: response.data.workspace.planID,
          }),
          {
            expires: 365,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
          },
        );

        await refetch();
        setTimeout(() => setMessage(null), 3000);
      }
    } catch (error: any) {
      setMessage({
        type: "error",
        text: error.response?.data?.error || "Failed to update workspace",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (!selectedWorkspace) {
    return (
      <DashboardLayout className="p-6">
        <WorkspaceSettingsSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout className="p-6">
      <div className="max-w-4xl space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Workspace Settings</h1>

        {/* Success/Error Message */}
        {message && (
          <div
            className={`p-4 rounded-lg ${message.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}
          >
            {message.text}
          </div>
        )}

        {/* Workspace Image */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <div className="flex items-start gap-6">
            <div className="relative">
              <img
                src={
                  signedImageUrl ||
                  selectedWorkspace.s3Url ||
                  "/images/company.jpg"
                }
                alt={selectedWorkspace.companyName}
                className="w-20 h-20 rounded-lg object-cover border border-gray-200"
              />
              {isUploading && (
                <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                  <span className="text-white text-xs font-semibold">
                    {uploadProgress}%
                  </span>
                </div>
              )}
            </div>
            <div className="flex-1">
              <input
                ref={fileInputRef}
                type="file"
                id="workspaceImage"
                accept="image/png,image/jpeg,image/jpg,image/gif"
                onChange={handleImageChange}
                className="hidden"
                disabled={isUploading}
              />
              <label
                htmlFor="workspaceImage"
                className={`px-4 py-2 bg-primary text-white text-sm rounded hover:opacity-95 transition-opacity inline-flex items-center gap-2 cursor-pointer ${isUploading ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                <span className="text-lg leading-none">+</span>
                <span>{isUploading ? "Uploading..." : "Change Image"}</span>
              </label>
              <p className="text-xs text-gray-500 mt-2">
                We support PNG, JPEGs and GIFs under 2MB
              </p>
            </div>
          </div>
        </div>

        {/* Workspace Details */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-900">
              Workspace Details
            </h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Name
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter company name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Workspace ID
              </label>
              <input
                type="text"
                value={selectedWorkspace.workspaceId}
                disabled
                className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-500"
              />
            </div>
          </div>
        </div>

        {/* Super Admins */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">
            Super Admins ({selectedWorkspace.superAdmins?.length || 0})
          </h2>
          <div className="space-y-3">
            {selectedWorkspace.superAdmins?.map((admin: any, index: number) => {
              const adminKey = admin.userId || admin.email || String(index);
              const signedAdminUrl = signedAdminImageUrls[adminKey];

              const getAdminImageUrl = () => {
                if (signedAdminUrl) {
                  return signedAdminUrl;
                }
                if (admin.s3Url) {
                  return admin.s3Url;
                }
                return `https://ui-avatars.com/api/?name=${encodeURIComponent(`${admin.firstName || ""} ${admin.lastName || ""}`)}&background=182E91&color=fff&size=128`;
              };

              return (
                <div
                  key={index}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg transition-colors"
                >
                  <img
                    src={getAdminImageUrl()}
                    alt={`${admin.firstName} ${admin.lastName}`}
                    className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {admin.firstName} {admin.lastName}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {admin.email}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            onClick={handleSaveChanges}
            disabled={isSaving || !companyName.trim()}
            className="bg-primary text-white px-6 py-2 rounded text-sm hover:opacity-95 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
