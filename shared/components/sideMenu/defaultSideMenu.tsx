"use client";

import { GoHome } from "react-icons/go";
import { LuAppWindow, LuHammer } from "react-icons/lu";
import { FiImage } from "react-icons/fi";
import WorkspaceSelector from "./elements/WorkspaceSelector";
import MenuItem from "./elements/MenuItem";
import { useRouter } from "next/navigation";
import { AiTwotoneShop } from "react-icons/ai";
import { FaRegUser } from "react-icons/fa6";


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

                </div>

                <p className="uppercase text-xs text-gray-400">Advanced</p>

                <div className="text-gray-700 space-y-1">
                    <MenuItem
                        icon={<FiImage className="text-lg" />}
                        label="Media"
                        href="/dashboard/media"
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
                        ]}
                    />
                </div>

                <p className="uppercase text-xs text-gray-400">Management</p>

                <div className="text-gray-700 space-y-1">
                    <MenuItem
                        icon={<FaRegUser className="text-lg" />}
                        label="Users"
                        href="/dashboard/users"
                    />
                </div>

                <p className="uppercase text-xs text-gray-400">Apps</p>

                <div className="text-gray-700 space-y-1">
                    <MenuItem
                        icon={<AiTwotoneShop className="text-lg" />}
                        label="E - Commerce"
                        subItems={[
                            { id: "1", label: "Overview", href: "/reporting/analytics" },
                            { id: "2", label: "Template", href: "/reporting/analytics" },
                            { id: "3", label: "Products", href: "/reporting/analytics" },
                            { id: "4", label: "Categories", href: "/reporting/analytics" },
                            { id: "5", label: "Coupons", href: "/reporting/analytics" },
                            { id: "6", label: "Customers", href: "/reporting/analytics" },
                        ]}
                    />

                    <MenuItem
                        icon={<LuAppWindow className="text-lg" />}
                        label="Inventory Management"
                        subItems={[
                            { id: "1", label: "Overview", href: "/reporting/analytics" },
                            { id: "2", label: "Products", href: "/reporting/analytics" },
                            { id: "3", label: "Suppliers", href: "/reporting/analytics" },
                            { id: "4", label: "Stock Moves", href: "/reporting/analytics" },
                            { id: "5", label: "Locations", href: "/reporting/analytics" }
                        ]}
                    />
                </div>

            </div>
        </div>
    )
};