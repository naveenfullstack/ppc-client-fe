"use client";

import { GoHome } from "react-icons/go";
import { LuUsers, LuAppWindow, LuHammer } from "react-icons/lu";
import { FiImage } from "react-icons/fi";
import { RiServiceLine } from "react-icons/ri";
import WorkspaceSelector from "./elements/WorkspaceSelector";
import MenuItem from "./elements/MenuItem";
import { useRouter } from "next/navigation";
import { AiTwotoneShop } from "react-icons/ai";


export default function DefaultSideMenu() {
    const router = useRouter();
    return (
        <div className="relative border-r h-screen border-black/15 max-w-[250px] w-full bg-white">
            <div className="p-4 h-full space-y-4 overflow-y-auto scrollbar-hide">
                <div className="flex items-center gap-4">
                    <img src="/images/logo/logo.svg" alt="dashboard-logo" />
                    <img src="/images/logo/logo-dark.svg" alt="dashboard-logo" className="hidden" />
                </div>

                <WorkspaceSelector
                    currentWorkspace={{ id: "1", name: "Fitwin Finance" }}
                    workspaces={[
                        { id: "2", name: "FitPay" },
                        { id: "3", name: "FitPay" }
                    ]}
                    onAddNew={() => router.push("/dashboard/create-a-workspace")}
                />

                <div className="text-gray-700 space-y-1">
                    {/* Dashboard - No dropdown */}
                    <MenuItem
                        icon={<GoHome className="text-lg" />}
                        label="Dashboard"
                        href="/dashboard"
                    />

                    <MenuItem
                        icon={<RiServiceLine className="text-lg" />}
                        label="Services"
                        href="/dashboard"
                    />

                    <MenuItem
                        icon={<LuUsers className="text-lg" />}
                        label="Custormers"
                        href="/settings"
                    />

                </div>

                <p className="uppercase text-xs text-gray-400">Advanced</p>

                <div className="text-gray-700 space-y-1">
                    <MenuItem
                        icon={<FiImage className="text-lg" />}
                        label="Media"
                        href="/dashboard/marketplace"
                    />

                    <MenuItem
                        icon={<LuAppWindow className="text-lg" />}
                        label="Marketplace"
                        href="/dashboard/marketplace"
                    />

                    <MenuItem
                        icon={<LuHammer className="text-lg" />}
                        label="Build Hub"
                        subItems={[
                            { id: "1", label: "Web Builder", href: "/reporting/analytics" },
                            { id: "5", label: "Storage", href: "/orders/refunds" },
                        ]}
                    />
                </div>

                <p className="uppercase text-xs text-gray-400">Apps</p>

                <div className="text-gray-700 space-y-1">
                    <MenuItem
                        icon={<AiTwotoneShop className="text-lg" />}
                        label="E - Commerce"
                        href="/dashboard/marketplace"
                    />

                    <MenuItem
                        icon={<LuAppWindow className="text-lg" />}
                        label="Inventory Management"
                        href="/dashboard/marketplace"
                    />
                </div>

            </div>
        </div>
    )
};