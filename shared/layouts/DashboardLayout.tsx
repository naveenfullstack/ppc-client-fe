import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";
import ProtectedRoute from "@/shared/components/ProtectedRoute";
import { useState, useEffect } from "react";
import { logout } from "@/shared/utils/auth";

interface DashboardLayoutProps {
    children: React.ReactNode;
    className?: string;
    requireDesktop?: boolean;
    menuHidden?: boolean; // Hide sidebar and header, show only children
}

export default function DashboardLayout({ children, className = "text-black", requireDesktop = true, menuHidden = false }: DashboardLayoutProps) {
    const [isLargeScreen, setIsLargeScreen] = useState(true);

    useEffect(() => {
        if (!requireDesktop) return;

        const checkScreenSize = () => {
            setIsLargeScreen(window.innerWidth >= 800);
        };

        checkScreenSize();
        window.addEventListener('resize', checkScreenSize);
        return () => window.removeEventListener('resize', checkScreenSize);
    }, [requireDesktop]);

    // If menuHidden is true, show only children without layout
    if (menuHidden) {
        return (
            <ProtectedRoute>
                <div className={className}>
                    {children}
                </div>
            </ProtectedRoute>
        );
    }

    return (
        <ProtectedRoute>
            <div className="flex min-h-screen bg-white text-black">
                <div className="min-[900px]:flex max-[900px]:hidden w-full max-w-[250px]">
                    <DefaultSideMenu />
                </div>
                <div className="w-full flex flex-col h-screen overflow-x-hidden">
                    <DefaultHeader />
                    <div className={`flex-1 overflow-y-auto overflow-x-hidden bg-gray-50 ${className}`}>
                        {requireDesktop && !isLargeScreen ? (
                            <div className="flex items-center justify-center min-h-[calc(100vh-200px)] p-6">
                                <div className="text-center max-w-md">
                                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gray-100 mb-4">
                                        <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                        </svg>
                                    </div>
                                    <h2 className="text-lg font-semibold text-gray-900 mb-2">Larger Screen Required</h2>
                                    <p className="text-sm text-gray-500 mb-6 leading-relaxed">
                                        This page requires a larger screen for optimal experience. Please access from a tablet, notebook, or desktop device with a screen width of at least 1024px.
                                    </p>
                                    <button
                                        onClick={() => {
                                            logout();
                                            // Navigation is now handled by logout() via window.location.href
                                        }}
                                        className="px-4 py-2 bg-primary hover:bg-primary/90 text-white text-sm font-medium rounded transition-colors inline-flex items-center gap-2"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                        </svg>
                                        Logout
                                    </button>
                                </div>
                            </div>
                        ) : (
                            children
                        )}
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    );
}
