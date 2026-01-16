import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";
import ProtectedRoute from "@/shared/components/ProtectedRoute";

interface DashboardLayoutProps {
    children: React.ReactNode;
    className?: string;
}

export default function DashboardLayout({ children, className = "" }: DashboardLayoutProps) {
    return (
        <ProtectedRoute>
            <div className="flex min-h-screen bg-white text-black">
                <div className="min-[900px]:flex max-[900px]:hidden w-full max-w-[250px]">
                    <DefaultSideMenu />
                </div>
                <div className="w-full flex flex-col h-screen">
                    <DefaultHeader />
                    <div className={`flex-1 overflow-y-auto bg-gray-50 ${className}`}>
                        {children}
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    );
}
