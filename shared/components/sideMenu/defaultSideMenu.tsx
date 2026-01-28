"use client";

import { GoHome } from "react-icons/go";
import { LuAppWindow, LuHammer } from "react-icons/lu";
import { FiImage } from "react-icons/fi";
import WorkspaceSelector from "./elements/WorkspaceSelector";
import MenuItem from "./elements/MenuItem";
import { useRouter } from "next/navigation";
import { AiTwotoneShop } from "react-icons/ai";
import { FiDatabase } from "react-icons/fi";
import { MdLockOutline } from "react-icons/md";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import { useSubscriptionPlans } from "@/shared/hooks/useSubscriptionPlans";
import { useState, useEffect } from "react";
import Cookies from "js-cookie";
import { TbWorldWww } from "react-icons/tb";


export default function DefaultSideMenu() {
    const router = useRouter();
    const IconSize = "text-lg";
    const { data, isLoading, error } = useWorkspaces();
    const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
    const [mounted, setMounted] = useState(false);

    // Load selected workspace from cookie on mount
    useEffect(() => {
        setMounted(true);
        const saved = Cookies.get('pepcut_selected_workspace');
        if (saved) {
            try {
                const workspaceData = JSON.parse(saved);
                setSelectedWorkspaceId(workspaceData.workspaceId);
            } catch (e) {
                console.error('Failed to parse saved workspace:', e);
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
                    console.error('Failed to parse saved workspace:', e);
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

    // Log workspace subscription details initially
    useEffect(() => {
        if (currentWorkspace) {
            console.log('=== Current Workspace Details ===');
            console.log('Workspace:', currentWorkspace);
            console.log('subscriptionId:', currentWorkspace.subscriptionId);
            console.log('billingID:', currentWorkspace.billingID);
            console.log('planID:', currentWorkspace.planID);
            console.log('workspaceId:', currentWorkspace.workspaceId);
        }
    }, [currentWorkspace]);

    // Get other workspaces for dropdown
    const otherWorkspaces = data?.workspaces?.filter(w => w.workspaceId !== currentWorkspace?.workspaceId) || [];

    // Get subscription ID from workspace (use subscriptionId, fallback to billingID)
    const subscriptionId = currentWorkspace?.subscriptionId || currentWorkspace?.billingID;

    // Fetch subscription plans
    const { data: subscriptionPlansData, isLoading: plansLoading, error: plansError } = useSubscriptionPlans(subscriptionId);

    // Debug subscription plans
    useEffect(() => {
        console.log('🔍 DEBUG INFO:');
        console.log('- subscriptionId:', subscriptionId);
        console.log('- plansLoading:', plansLoading);
        console.log('- subscriptionPlansData:', subscriptionPlansData);
        console.log('- plansError:', plansError);
        
        if (subscriptionPlansData?.subscriptionPlans) {
            console.log('📋 Available apps:', subscriptionPlansData.subscriptionPlans.map(p => ({
                appId: p.appId,
                isActive: p.isActive
            })));
            console.log('🎯 CMS Access:', hasAppAccess("ece67550-f25b-4b49-8b03-109bd6387b07"));
        }
    }, [subscriptionId, subscriptionPlansData, plansError, plansLoading]);

    // Helper function to check if user has access to an app
    const hasAppAccess = (appId: string) => {
        if (!subscriptionPlansData?.subscriptionPlans) {
            return false;
        }
        return subscriptionPlansData.subscriptionPlans.some(
            (plan: { appId: string; isActive: boolean }) => plan.appId === appId && plan.isActive === true
        );
    };

    const handleWorkspaceChange = (workspace: { id: string; name: string; logoUrl?: string }) => {
        setSelectedWorkspaceId(workspace.id);
        // Save to secure cookie
        const workspaceData = data?.workspaces?.find(w => w.workspaceId === workspace.id);
        if (workspaceData) {
            // Clear old subscription cache when switching workspaces
            const oldSessionKey = `subscription_plans_${subscriptionId}`;
            sessionStorage.removeItem(oldSessionKey);
            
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
        }
    };

    return (
        <div className="relative border-r h-screen border-black/15 max-w-[250px] w-full bg-white">
            <div className="p-4 h-full space-y-4 overflow-y-auto scrollbar-hide">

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

                <div className="text-gray-700 space-y-1">
                    {/* Dashboard - No dropdown */}
                    <MenuItem
                        icon={<GoHome className={IconSize} />}
                        label="Dashboard"
                        href="/dashboard"
                    />

                </div>

                <p className="uppercase text-xs text-gray-400">Advanced</p>

                <div className="text-gray-700 space-y-1">
                    <MenuItem
                        icon={<FiImage className={IconSize} />}
                        label="Media"
                        href="/dashboard/media"
                    />

                    <MenuItem
                        icon={<TbWorldWww className={IconSize} />}
                        label="Domain"
                        href="/dashboard/domain"
                    />

                    <MenuItem
                        icon={<LuAppWindow className={IconSize} />}
                        label="Marketplace"
                        href="/dashboard/marketplace"
                    />

                    <MenuItem
                        icon={<LuHammer className={IconSize} />}
                        label="Build Hub"
                        subItems={[
                            { id: "1", label: "Web Builder", href: "/dashboard/build-hub/web-builder" },
                        ]}
                    />
                </div>

                <p className="uppercase text-xs text-gray-400">Apps</p>

                <div className="text-gray-700 space-y-1">
                    <MenuItem
                        icon={<MdLockOutline className={IconSize} />}
                        label="Password Manager"
                        href="/dashboard/password-manager"
                    />

                    {/* CMS App - Only show if user has subscribed */}
                    {hasAppAccess("ece67550-f25b-4b49-8b03-109bd6387b07") && (
                        <MenuItem
                            icon={<FiDatabase className={IconSize} />}
                            label="CMS"
                            href="/dashboard/apps/cms"
                        />
                    )}
                </div>

            </div>
        </div>
    )
};