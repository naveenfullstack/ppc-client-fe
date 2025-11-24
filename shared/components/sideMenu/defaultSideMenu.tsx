"use client";

import { GoHome } from "react-icons/go";
import { LuCalendarCheck, LuShoppingCart, LuStore, LuDollarSign, LuShoppingBag, LuUsers, LuAppWindow, LuPackage, LuHammer, LuMegaphone, LuPhone, LuMail } from "react-icons/lu";
import { RiServiceLine } from "react-icons/ri";
import WorkspaceSelector from "./elements/WorkspaceSelector";
import MenuItem from "./elements/MenuItem";
import { useRouter } from "next/navigation";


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

                    {/* Booking - With dropdown */}
                    <MenuItem
                        icon={<LuCalendarCheck className="text-lg" />}
                        label="Bookings"
                        badge="55"
                        subItems={[
                            { id: "1", label: "All Bookings", href: "/dashboard/bookings/all", badge: "55" },
                            { id: "2", label: "Appointments", href: "/dashboard/bookings/appointments", badge: "12" },
                            { id: "3", label: "Reservations", href: "/dashboard/bookings/reservation", badge: "8" }
                        ]}
                    />
                </div>

                <p className="uppercase text-xs text-gray-400">Admin</p>

                <div className="text-gray-700 space-y-1">
                    <MenuItem
                        icon={<RiServiceLine className="text-lg" />}
                        label="Services"
                        href="/dashboard"
                    />

                    <MenuItem
                        icon={<LuDollarSign className="text-lg" />}
                        label="Finance"
                        subItems={[
                            { id: "1", label: "Overview", href: "/reporting/analytics" },
                            { id: "2", label: "Credits", href: "/reporting/analytics" },
                        ]}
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
                        icon={<LuAppWindow className="text-lg" />}
                        label="Marketplace"
                        href="/dashboard/marketplace"
                    />

                    <MenuItem
                        icon={<LuPackage className="text-lg" />}
                        label="Installed Apps"
                        href="/dashboard"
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
            </div>
        </div>
    )
};