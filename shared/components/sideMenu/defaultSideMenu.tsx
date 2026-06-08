"use client";

import WorkspaceSelector from "./elements/WorkspaceSelector";
import { useRouter } from "next/navigation";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import { useState, useEffect } from "react";
import Cookies from "js-cookie";
import MenuItem from "./elements/MenuItem";
import { GoHome } from "react-icons/go";
import { FiImage } from "react-icons/fi";

// Menus
import { MainNavigation, BookKeepingMenu } from "./elements/menus";
import { CelluarMenu } from "./elements/menus";

type DefaultSideMenuProps = {
  menu?: string;
};

export default function DefaultSideMenu({ menu }: DefaultSideMenuProps) {
  const router = useRouter();
  const IconSize = "text-lg";
  const { data, isLoading, error } = useWorkspaces();
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(
    null,
  );
  const [mounted, setMounted] = useState(false);

  // Load selected workspace from cookie on mount
  useEffect(() => {
    setMounted(true);
    const saved = Cookies.get("pepcut_selected_workspace");
    if (saved) {
      try {
        const workspaceData = JSON.parse(saved);
        setSelectedWorkspaceId(workspaceData.workspaceId);
      } catch (e) {
        // Failed to parse saved workspace
      }
    }
  }, []);

  // Set default workspace to first one from API if none selected
  useEffect(() => {
    if (
      data?.workspaces &&
      data.workspaces.length > 0 &&
      !selectedWorkspaceId
    ) {
      // Check if there's a saved workspace that exists in current workspace list
      const saved = Cookies.get("pepcut_selected_workspace");
      let defaultWorkspace = data.workspaces[0];

      if (saved) {
        try {
          const savedData = JSON.parse(saved);
          const foundWorkspace = data.workspaces.find(
            (w) => w.workspaceId === savedData.workspaceId,
          );
          if (foundWorkspace) {
            defaultWorkspace = foundWorkspace;
          }
        } catch (e) {
          // Failed to parse saved workspace
        }
      }

      setSelectedWorkspaceId(defaultWorkspace.workspaceId);
      // Save to secure cookie with httpOnly-like settings
      Cookies.set(
        "pepcut_selected_workspace",
        JSON.stringify({
          workspaceId: defaultWorkspace.workspaceId,
          companyName: defaultWorkspace.companyName,
          s3Url: defaultWorkspace.s3Url,
          billingID: defaultWorkspace.billingID,
          subscriptionId: defaultWorkspace.subscriptionId,
          planID: defaultWorkspace.planID,
        }),
        {
          expires: 365, // 1 year
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
        },
      );
    }
  }, [data, selectedWorkspaceId]);

  // Get current workspace - either selected or first one
  const currentWorkspace =
    data?.workspaces?.find((w) => w.workspaceId === selectedWorkspaceId) ||
    data?.workspaces?.[0];

  // Get other workspaces for dropdown
  const otherWorkspaces =
    data?.workspaces?.filter(
      (w) => w.workspaceId !== currentWorkspace?.workspaceId,
    ) || [];

  const handleWorkspaceChange = (workspace: {
    id: string;
    name: string;
    logoUrl?: string;
  }) => {
    setSelectedWorkspaceId(workspace.id);
    // Save to secure cookie
    const workspaceData = data?.workspaces?.find(
      (w) => w.workspaceId === workspace.id,
    );
    if (workspaceData) {
      Cookies.set(
        "pepcut_selected_workspace",
        JSON.stringify({
          workspaceId: workspaceData.workspaceId,
          subscriptionId: workspaceData.subscriptionId,
          companyName: workspaceData.companyName,
          s3Url: workspaceData.s3Url,
          billingID: workspaceData.billingID,
          planID: workspaceData.planID,
        }),
        {
          expires: 365, // 1 year
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
        },
      );

      // Hard refresh to reload all data for the new workspace
      window.location.reload();
    }
  };

  return (
    <div className="relative border-r h-screen border-black/15 max-w-[250px] w-full bg-white">
      <div className="p-4 h-full space-y-2 overflow-y-auto scrollbar-hide">
        {!mounted || isLoading ? (
          <div className="flex gap-3 w-full border p-2 rounded border-black/15">
            <div className="bg-gray-200 w-9 h-9 rounded flex-shrink-0 animate-pulse"></div>
            <div className="flex-1 space-y-2">
              <div className="h-3 bg-gray-200 rounded w-20 animate-pulse"></div>
              <div className="h-4 bg-gray-200 rounded w-32 animate-pulse"></div>
            </div>
          </div>
        ) : error ? (
          <div className="flex flex-col gap-2 w-full border p-2 rounded border-red-200 bg-red-50">
            <p className="text-xs text-red-600">Failed to load workspaces</p>
            <p className="text-xs text-red-500">
              {error instanceof Error ? error.message : "Unknown error"}
            </p>
          </div>
        ) : currentWorkspace &&
          data?.workspaces &&
          data.workspaces.length > 1 ? (
          <WorkspaceSelector
            currentWorkspace={{
              id: currentWorkspace.workspaceId,
              name: (() => {
                const formatted = currentWorkspace.companyName
                  .split(" ")
                  .map(
                    (word) =>
                      word.charAt(0).toUpperCase() +
                      word.slice(1).toLowerCase(),
                  )
                  .join(" ");
                return formatted.length > 12
                  ? formatted.substring(0, 12) + ".."
                  : formatted;
              })(),
              logoUrl: currentWorkspace.s3Url,
            }}
            workspaces={otherWorkspaces.map((w) => ({
              id: w.workspaceId,
              name: (() => {
                const formatted = w.companyName
                  .split(" ")
                  .map(
                    (word) =>
                      word.charAt(0).toUpperCase() +
                      word.slice(1).toLowerCase(),
                  )
                  .join(" ");
                return formatted.length > 12
                  ? formatted.substring(0, 12) + ".."
                  : formatted;
              })(),
              logoUrl: w.s3Url,
            }))}
            onWorkspaceChange={handleWorkspaceChange}
            onAddNew={() => router.push("/dashboard/create-a-workspace")}
          />
        ) : !currentWorkspace ? (
          <button
            onClick={() => router.push("/dashboard/create-a-workspace")}
            className="w-full border p-2 rounded border-black/15 hover:bg-gray-50 transition-colors text-sm"
          >
            Create Workspace
          </button>
        ) : null}

        <div className="text-gray-700 space-y-0.5">
          <MenuItem
            icon={<GoHome className={IconSize} />}
            label="Home"
            href="/dashboard"
          />
          <MenuItem
            icon={<FiImage className={IconSize} />}
            label="Media"
            href="/dashboard/media"
          />
        </div>

        {menu === undefined && <MainNavigation iconSize={IconSize} />}

        {menu === "book-keeping" && <BookKeepingMenu iconSize={IconSize} />}

        {menu === "cellular" && <CelluarMenu iconSize={IconSize} />}
      </div>
    </div>
  );
}
