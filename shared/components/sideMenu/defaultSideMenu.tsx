"use client";

import { GoHome } from "react-icons/go";
import { LuAppWindow, LuHammer } from "react-icons/lu";
import { FiImage } from "react-icons/fi";
import WorkspaceSelector from "./elements/WorkspaceSelector";
import MenuItem from "./elements/MenuItem";
import { useRouter, usePathname } from "next/navigation";
import { FiDatabase } from "react-icons/fi";
import { MdLockOutline, MdOutlineDesignServices } from "react-icons/md";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import { useSubscription } from "@/shared/hooks/useSubscription";
import { APP_IDS } from "@/shared/config/apps";
import { useState, useEffect } from "react";
import Cookies from "js-cookie";
import { TbWorldWww } from "react-icons/tb";
import { FaRegClock } from "react-icons/fa";

export default function DefaultSideMenu() {
    const router = useRouter();
    const pathname = usePathname();
    const IconSize = "text-lg";
    const { data, isLoading, error } = useWorkspaces();
    const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
    const [mounted, setMounted] = useState(false);

    // Helper function to check if a path matches the current pathname
    const isPathActive = (path?: string): boolean => {
        if (!path) return false;
        return pathname === path || pathname.startsWith(path + '/');
    };

    // Helper function to check if any sub-item is active (recursive)
    const hasActiveSubItem = (subItems?: any[]): boolean => {
        if (!subItems || subItems.length === 0) return false;
        return subItems.some(item =>
            isPathActive(item.href) || hasActiveSubItem(item.subItems)
        );
    };

    // Helper function to enrich menu items with active state
    const enrichMenuItemsWithActiveState = (items: any[]): any[] => {
        return items.map(item => ({
            ...item,
            isActive: isPathActive(item.href),
            shouldOpenSubItems: isPathActive(item.href) || hasActiveSubItem(item.subItems),
            subItems: item.subItems ? enrichMenuItemsWithActiveState(item.subItems) : undefined
        }));
    };

    // Load selected workspace from cookie on mount
    useEffect(() => {
        setMounted(true);
        const saved = Cookies.get('pepcut_selected_workspace');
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
        if (data?.workspaces && data.workspaces.length > 0 && !selectedWorkspaceId) {
            // Check if there's a saved workspace that exists in current workspace list
            const saved = Cookies.get('pepcut_selected_workspace');
            let defaultWorkspace = data.workspaces[0];

            if (saved) {
                try {
                    const savedData = JSON.parse(saved);
                    const foundWorkspace = data.workspaces.find(w => w.workspaceId === savedData.workspaceId);
                    if (foundWorkspace) {
                        defaultWorkspace = foundWorkspace;
                    }
                } catch (e) {
                    // Failed to parse saved workspace
                }
            }

            setSelectedWorkspaceId(defaultWorkspace.workspaceId);
            // Save to secure cookie with httpOnly-like settings
            Cookies.set('pepcut_selected_workspace', JSON.stringify({
                workspaceId: defaultWorkspace.workspaceId,
                companyName: defaultWorkspace.companyName,
                s3Url: defaultWorkspace.s3Url,
                billingID: defaultWorkspace.billingID,
                subscriptionId: defaultWorkspace.subscriptionId,
                planID: defaultWorkspace.planID
            }), {
                expires: 365, // 1 year
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                path: '/'
            });
        }
    }, [data, selectedWorkspaceId]);

    // Get current workspace - either selected or first one
    const currentWorkspace = data?.workspaces?.find(w => w.workspaceId === selectedWorkspaceId)
        || data?.workspaces?.[0];

    // Get other workspaces for dropdown
    const otherWorkspaces = data?.workspaces?.filter(w => w.workspaceId !== currentWorkspace?.workspaceId) || [];

    // Get subscription ID from workspace (use subscriptionId, fallback to billingID)
    const subscriptionId = currentWorkspace?.subscriptionId || currentWorkspace?.billingID;

    // Fetch subscription data
    const { data: subscriptionData } = useSubscription(subscriptionId);

    // Extract subscription plans from the billing data
    const subscriptionPlans = subscriptionData?.billing?.subscriptionPlans || [];

    // Helper function to check if user has access to an app
    const hasAppAccess = (appId: string) => {
        if (!subscriptionPlans || subscriptionPlans.length === 0) {
            return false;
        }
        return subscriptionPlans.some(
            (plan: { appId: string; isActive: boolean }) => plan.appId === appId && plan.isActive === true
        );
    };

    const handleWorkspaceChange = (workspace: { id: string; name: string; logoUrl?: string }) => {
        setSelectedWorkspaceId(workspace.id);
        // Save to secure cookie
        const workspaceData = data?.workspaces?.find(w => w.workspaceId === workspace.id);
        if (workspaceData) {
            Cookies.set('pepcut_selected_workspace', JSON.stringify({
                workspaceId: workspaceData.workspaceId,
                subscriptionId: workspaceData.subscriptionId,
                companyName: workspaceData.companyName,
                s3Url: workspaceData.s3Url,
                billingID: workspaceData.billingID,
                planID: workspaceData.planID
            }), {
                expires: 365, // 1 year
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                path: '/'
            });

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
                        <p className="text-xs text-red-500">{error instanceof Error ? error.message : 'Unknown error'}</p>
                    </div>
                ) : currentWorkspace && data?.workspaces && data.workspaces.length > 1 ? (
                    <WorkspaceSelector
                        currentWorkspace={{
                            id: currentWorkspace.workspaceId,
                            name: (() => {
                                const formatted = currentWorkspace.companyName.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
                                return formatted.length > 12 ? formatted.substring(0, 12) + '..' : formatted;
                            })(),
                            logoUrl: currentWorkspace.s3Url
                        }}
                        workspaces={otherWorkspaces.map(w => ({
                            id: w.workspaceId,
                            name: (() => {
                                const formatted = w.companyName.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
                                return formatted.length > 12 ? formatted.substring(0, 12) + '..' : formatted;
                            })(),
                            logoUrl: w.s3Url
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

                {/* Main Navigation */}
                <div className="border-t border-gray-200 pt-2 mt-2">
                    <div className="text-gray-700 space-y-0.5">
                        {/* Dashboard - No dropdown */}
                        <MenuItem
                            icon={<GoHome className={IconSize} />}
                            label="Dashboard"
                            href="/dashboard"
                            isActive={isPathActive("/dashboard") && pathname === "/dashboard"}
                        />

                        <MenuItem
                            icon={<LuAppWindow className={IconSize} />}
                            label="Tools"
                            href="/dashboard/marketplace"
                            isActive={isPathActive("/dashboard/marketplace")}
                        />

                        {/* Build Hub - 3 Level Menu */}
                        <MenuItem
                            icon={<LuHammer className={IconSize} />}
                            label="Build Hub"
                            shouldOpenSubItems={hasActiveSubItem([{ href: "/dashboard/build-hub/web-builder" }])}
                            subItems={[
                                {
                                    id: "website-management",
                                    label: "Website Management",
                                    href: "/dashboard/build-hub/web-builder",
                                    isActive: isPathActive("/dashboard/build-hub/web-builder"),
                                }
                            ]}
                        />

                        {/* Visual Builder */}
                        <MenuItem
                            icon={<MdOutlineDesignServices className={IconSize} />}
                            label="Visual Builder"
                            shouldOpenSubItems={hasActiveSubItem([{ href: "/dashboard/visual-builder/pages" }])}
                            subItems={[
                                {
                                    id: "overview",
                                    label: "Overview",
                                    href: "/dashboard/visual-builder/overview",
                                    isActive: isPathActive("/dashboard/visual-builder/overview"),
                                },
                                {
                                    id: "Pages",
                                    label: "Pages",
                                    href: "/dashboard/visual-builder/pages",
                                    isActive: isPathActive("/dashboard/visual-builder/pages"),
                                },
                                {
                                    id: "Templates",
                                    label: "Templates",
                                    href: "/dashboard/visual-builder/templates",
                                    isActive: isPathActive("/dashboard/visual-builder/templates"),
                                },
                                {
                                    id: "environments",
                                    label: "Environments",
                                    href: "/dashboard/visual-builder/environments",
                                    isActive: isPathActive("/dashboard/visual-builder/environments"),
                                },
                                {
                                    id: "settings",
                                    label: "Settings",
                                    href: "/dashboard/visual-builder/settings",
                                    isActive: isPathActive("/dashboard/visual-builder/settings"),
                                }
                            ]}
                        />

                        <MenuItem
                            icon={<TbWorldWww className={IconSize} />}
                            label="Domain"
                            href="/dashboard/domain"
                            isActive={isPathActive("/dashboard/domain")}
                        />

                    </div>
                </div>

                {/* Apps Section */}
                {subscriptionPlans.length > 0 && (
                    <div className="border-t border-gray-200 pt-2 mt-2">
                        <p className="uppercase text-xs text-gray-400 px-2 mb-2">Apps</p>
                        <div className="text-gray-700 space-y-0.5">
                            {hasAppAccess((APP_IDS as any).PASSWORD_MANAGER) && (
                                <MenuItem
                                    icon={<MdLockOutline className={IconSize} />}
                                    label="Password Manager"
                                    href="/dashboard/password-manager"
                                    isActive={isPathActive("/dashboard/password-manager")}
                                />
                            )}

                            {hasAppAccess((APP_IDS as any).MEDIA_MANAGER) && (
                                <MenuItem
                                    icon={<FiImage className={IconSize} />}
                                    label="Media"
                                    href="/dashboard/media"
                                    isActive={isPathActive("/dashboard/media")}
                                />
                            )}

                            {/* CMS App - Only show if user has subscribed */}
                            {hasAppAccess(APP_IDS.CMS) && (
                                <MenuItem
                                    icon={<FiDatabase className={IconSize} />}
                                    label="CMS"
                                    href="/dashboard/apps/cms"
                                    isActive={isPathActive("/dashboard/apps/cms")}
                                />
                            )}

                            {hasAppAccess((APP_IDS as any).WORLD_CLOCK) && (
                                <MenuItem
                                    icon={<FaRegClock className={IconSize} />}
                                    label="World Clock"
                                    href="/dashboard/apps/world-clock"
                                    isActive={isPathActive("/dashboard/apps/world-clock")}
                                />
                            )}
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};