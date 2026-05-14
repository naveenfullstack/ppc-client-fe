"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { isAuthenticated } from "@/shared/utils/auth";
import { clearWorkspace } from "@/shared/utils/workspaceGuard";
import Loader from "@/shared/components/loaders/Loader";
import Link from "next/link";
import { useQueryClient } from '@tanstack/react-query';

export default function Dashboard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // Check if user is authenticated
    if (!isAuthenticated()) {
      // Clear workspace state and cookie when not authenticated
      clearWorkspace();
      router.push("/auth");
    } else {
      setChecking(false);
    }
  }, [router]);

  // Listen for logout events to clear query cache
  useEffect(() => {
    const handleLogout = () => {
      clearWorkspace();
      // Clear all React Query cache
      queryClient.clear();
    };

    window.addEventListener('user-logged-out', handleLogout);
    return () => window.removeEventListener('user-logged-out', handleLogout);
  }, [queryClient]);

  if (checking) {
    return <Loader message="Verifying access..." />;
  }

  return (
    <DashboardLayout>
      <div className="p-6 flex gap-4">

        {/* Left Section */}
        <div className="w-full">
          {/* Welcome Banner */}
          <div className="mb-6">
            <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-lg px-6 py-8 text-white relative overflow-hidden">
              {/* Subtle decorative elements */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
              <div className="absolute bottom-0 right-1/4 w-48 h-48 bg-white/5 rounded-full blur-2xl"></div>

              <div className="relative z-10 flex items-center justify-between">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center bg-white/10 rounded-full px-3 py-1 mb-3">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full mr-2"></span>
                    <span className="text-xs font-medium">All Systems Operational</span>
                  </div>
                  <h1 className="text-2xl font-semibold mb-2">Welcome to Pepcut</h1>
                  <p className="text-gray-300 text-sm mb-4">Your all-in-one business management platform. Let's get started on building something amazing.</p>
                  <Link
                    href="/dashboard/create-a-workspace"
                    className="inline-block bg-white text-gray-900 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-100 transition-colors"
                  >
                    Create Workspace
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Featured Apps */}
          <div className="w-full bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-semibold text-gray-900">Featured Apps</h3>
                <p className="text-xs text-gray-500 mt-1">Explore our most popular applications</p>
              </div>
              <Link
                href="/dashboard/marketplace"
                className="text-xs font-medium text-blue-600"
              >
                View All →
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {/* CMS App */}
              <Link
                href={`/dashboard/apps/cms`}
                className="bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-xl p-4"
              >
                <div className="flex flex-col items-center space-y-3">
                  <div className="w-14 h-14 rounded-xl overflow-hidden">
                    <img
                      src="https://pepcut-admin-leads-prod-522419251736.s3.amazonaws.com/leads/042326c1-ec3d-495e-9ff4-e1921e164469.svg"
                      className="w-full h-full object-contain"
                      alt="CMS"
                    />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-semibold text-gray-900">CMS</p>
                    <p className="text-xs text-gray-500 mt-0.5">Content Management</p>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}