"use client";

import { GoHome } from "react-icons/go";
import { LuCalendarCheck, LuShoppingCart, LuStore, LuDollarSign, LuShoppingBag, LuUsers, LuAppWindow, LuPackage, LuHammer, LuMegaphone, LuPhone, LuMail } from "react-icons/lu";
import { RiServiceLine } from "react-icons/ri";
import WorkspaceSelector from "./elements/WorkspaceSelector";
import MenuItem from "./elements/MenuItem";


export default function DefaultSideMenu() {
    return (
        <div className="relative border-r h-screen border-black/15 max-w-[250px] w-full">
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
                    onAddNew={() => console.log("Add new workspace")}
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
                            { id: "1", label: "All Bookings", href: "/booking/all", badge: "55" },
                            { id: "2", label: "Appointments", href: "/booking/appointments", badge: "12" },
                            { id: "3", label: "Reservations", href: "/booking/reservation", badge: "8" }
                        ]}
                    />

                    {/* Reporting - With dropdown */}
                    <MenuItem
                        icon={<LuShoppingCart className="text-lg" />}
                        label="Orders"
                        subItems={[
                            { id: "1", label: "Pending", href: "/reporting/analytics", badge: "5" },
                            { id: "2", label: "Completed", href: "/reporting/statistics", badge: "20" },
                            { id: "4", label: "Cancelled", href: "/orders/cancelled" },
                            { id: "5", label: "Refunds", href: "/orders/refunds" }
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
                        icon={<LuStore className="text-lg" />}
                        label="My Shop"
                        href="/dashboard"
                    />

                    <MenuItem
                        icon={<LuDollarSign className="text-lg" />}
                        label="Finance"
                        subItems={[
                            { id: "1", label: "Overview", href: "/reporting/analytics" },
                            { id: "2", label: "Credits", href: "/reporting/analytics" },
                            { id: "3", label: "Transactions", href: "/reporting/analytics" },
                            { id: "4", label: "Budgets", href: "/reporting/statistics" },
                            { id: "5", label: "Payroll", href: "/reporting/statistics" },
                            { id: "6", label: "Taxes", href: "/finance/transactions" },
                            { id: "7", label: "Cash Flow", href: "/finance/cashflow" },
                            { id: "8", label: "Invoices", href: "/finance/invoices" },
                            { id: "9", label: "Online Payments", href: "/finance/online-payments" },
                        ]}
                    />

                    <MenuItem
                        icon={<LuShoppingBag className="text-lg" />}
                        label="Commerce"
                        subItems={[
                            { id: "1", label: "Overview", href: "/reporting/analytics" },
                            { id: "2", label: "Products", href: "/reporting/statistics" },
                            { id: "3", label: "Categories", href: "/orders/cancelled" },
                            { id: "4", label: "Coupons", href: "/orders/refunds" },
                            { id: "5", label: "Delivery", href: "/orders/refunds" },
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
                        href="/dashboard"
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
                            { id: "2", label: "Mobile App", href: "/reporting/statistics" },
                            { id: "3", label: "Desktop App", href: "/orders/cancelled" },
                            { id: "4", label: "Cloud Services", href: "/orders/refunds" },
                            { id: "5", label: "Storage", href: "/orders/refunds" },
                        ]}
                    />

                    <MenuItem
                        icon={<LuMegaphone className="text-lg" />}
                        label="Marketing"
                        subItems={[
                            { id: "1", label: "Overview", href: "/reporting/analytics" },
                            { id: "2", label: "Automation", href: "/reporting/statistics" },
                            { id: "3", label: "Affiliate", href: "/orders/cancelled" },
                            { id: "4", label: "Social Media", href: "/orders/refunds" },
                            { id: "5", label: "Offline Marketing", href: "/orders/refunds" },
                            { id: "6", label: "Email Marketing", href: "/orders/refunds" },
                            { id: "7", label: "Direct Calls", href: "/orders/refunds" },
                            { id: "8", label: "Direct Messaging", href: "/orders/refunds" },
                        ]}
                    />
                </div>

                <p className="uppercase text-xs text-gray-400">Communication</p>

                <div className="text-gray-700 space-y-1">
                    <MenuItem
                        icon={<LuPhone className="text-lg" />}
                        label="Calls & Messages"
                        href="/dashboard"
                    />

                    <MenuItem
                        icon={<LuMail className="text-lg" />}
                        label="Email"
                        href="/dashboard"
                    />
                </div>
            </div>
        </div>
    )
};