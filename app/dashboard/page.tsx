"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { isAuthenticated, getUser } from "@/shared/utils/auth";
import Loader from "@/shared/components/loaders/Loader";
import Link from "next/link";
import Cookies from "js-cookie";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import { Workspace } from "@/api";

export default function Dashboard() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [selectedWorkspace, setSelectedWorkspace] = useState<Workspace | null>(null);
  const user = getUser();
  const { data: workspacesData } = useWorkspaces();

  useEffect(() => {
    // Check if user is authenticated
    if (!isAuthenticated()) {
      router.push("/auth");
    } else {
      setChecking(false);
    }
  }, [router]);

  // Load selected workspace from cookie
  useEffect(() => {
    const saved = Cookies.get('pepcut_selected_workspace');
    if (saved && workspacesData?.workspaces) {
      try {
        const workspaceData = JSON.parse(saved);
        const workspace = workspacesData.workspaces.find(w => w.workspaceId === workspaceData.workspaceId);
        if (workspace) {
          setSelectedWorkspace(workspace);
        }
      } catch (e) {
        console.error('Failed to parse saved workspace:', e);
      }
    } else if (workspacesData?.workspaces && workspacesData.workspaces.length > 0) {
      // If no saved workspace, use the first one
      setSelectedWorkspace(workspacesData.workspaces[0]);
    }
  }, [workspacesData]);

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
            <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-blue-800 rounded-lg px-6 py-8 text-white relative overflow-hidden">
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
                href="/dashboard/marketplace/ece67550-f25b-4b49-8b03-109bd6387b07"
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

          {/* Staff Members List */}
          {/* <div className="mb-6">
          <div className="bg-white border border-gray-200 rounded-lg p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900">Staff Members</h3>
              <span className="text-xs text-gray-500">2 members</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-3 text-xs font-medium text-gray-600 uppercase">Name</th>
                    <th className="text-left py-3 px-3 text-xs font-medium text-gray-600 uppercase">Workspace</th>
                    <th className="text-left py-3 px-3 text-xs font-medium text-gray-600 uppercase">Email</th>
                    <th className="text-left py-3 px-3 text-xs font-medium text-gray-600 uppercase">Permissions</th>
                  </tr>
                </thead>
                <tbody>

                  <tr className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                          DR
                        </div>
                        <span className="text-sm font-medium text-gray-900">Darlene Robertson</span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="bg-gray-100 text-gray-700 text-xs px-2.5 py-1 rounded font-medium">Sales Hub</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-sm text-gray-600">afina.lawson@example.com</td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full font-medium">Edit</span>
                        <span className="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full font-medium">View</span>
                        <span className="bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded-full font-medium">Create</span>
                      </div>
                    </td>
                  </tr>

                  <tr className="hover:bg-gray-50">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                          AB
                        </div>
                        <span className="text-sm font-medium text-gray-900">Annette Black</span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="bg-gray-100 text-gray-700 text-xs px-2.5 py-1 rounded font-medium">Finance Dept</span>
                        <span className="bg-gray-100 text-gray-700 text-xs px-2.5 py-1 rounded font-medium">Development</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-sm text-gray-600">bill.sanders@example.com</td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full font-medium">Admin</span>
                        <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full font-medium">Edit</span>
                        <span className="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full font-medium">View</span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200 flex items-center justify-between">
              <button className="bg-primary text-white px-3 py-1.5 rounded-md text-xs font-medium hover:bg-primary/90 transition-colors">
                Add Member
              </button>
              <span className="text-xs text-gray-500">1 / 2 slots used</span>
            </div>
          </div>
        </div> */}
        </div>

        {/* Right Section */}
        <div className="max-[1200px]:hidden min-w-[320px] max-w-[320px] space-y-4">
          {selectedWorkspace ? (
            <>
              {/* Workspace Profile Card */}
              <div className="bg-white border border-gray-200 rounded-lg p-5 space-y-4">
                {/* Logo & Name */}
                <div className="text-center space-y-3">
                  {selectedWorkspace.s3Url ? (
                    <div className="flex justify-center">
                      <img
                        className="w-20 h-20 rounded-full object-cover ring-4 ring-blue-50"
                        src={selectedWorkspace.s3Url}
                        alt="workspace-logo"
                      />
                    </div>
                  ) : (
                    <div className="flex justify-center">
                      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-2xl font-bold ring-4 ring-blue-50">
                        {selectedWorkspace.companyName.charAt(0)}
                      </div>
                    </div>
                  )}
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 capitalize">{selectedWorkspace.companyName}</h2>
                    <p className="text-xs text-gray-500 mt-1">@{selectedWorkspace.workspaceId.substring(0, 12)}...</p>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="flex gap-2">
                  <button className="flex-1 p-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                    <svg className="w-4 h-4 mx-auto text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </button>
                  <button className="flex-1 p-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                    <svg className="w-4 h-4 mx-auto text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                  </button>
                  <button className="flex-1 p-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                    <svg className="w-4 h-4 mx-auto text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </button>
                </div>

                <hr className="border-gray-200" />

                {/* Workspace Stats */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-gray-700 uppercase">Workspace Info</h3>

                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                        <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                      <span className="text-sm text-gray-700">Super Admins</span>
                    </div>
                    <span className="text-sm font-semibold text-gray-900">{selectedWorkspace.superAdmins?.length || 0}</span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                        <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                      </div>
                      <span className="text-sm text-gray-700">Total Members</span>
                    </div>
                    <span className="text-sm font-semibold text-gray-900">{selectedWorkspace.superAdmins?.length || 0}</span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                        <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <span className="text-sm text-gray-700">Created</span>
                    </div>
                    <span className="text-xs font-medium text-gray-900">{new Date(selectedWorkspace.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                </div>

                <hr className="border-gray-200" />

                {/* Team Members Preview */}
                {selectedWorkspace.superAdmins && selectedWorkspace.superAdmins.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-gray-700 uppercase">Team Members</h3>
                      <span className="text-xs text-gray-500">{selectedWorkspace.superAdmins.length} {selectedWorkspace.superAdmins.length === 1 ? 'member' : 'members'}</span>
                    </div>

                    <div className="space-y-2">
                      {selectedWorkspace.superAdmins.slice(0, 3).map((admin, index) => (
                        <div key={index} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg transition-colors">
                          {admin.profileImage ? (
                            <img
                              className="w-9 h-9 rounded-full object-cover"
                              src={admin.profileImage}
                              alt={admin.firstName}
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xs font-semibold">
                              {admin.firstName?.charAt(0)}{admin.lastName?.charAt(0)}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{admin.firstName} {admin.lastName}</p>
                            <p className="text-xs text-gray-500 truncate">{admin.email}</p>
                          </div>
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded">Admin</span>
                        </div>
                      ))}
                    </div>

                    {selectedWorkspace.superAdmins.length > 3 && (
                      <button className="w-full text-center text-xs text-blue-600 hover:text-blue-700 font-medium py-2">
                        View all {selectedWorkspace.superAdmins.length} members
                      </button>
                    )}
                  </div>
                )}

                {/* Settings Button */}
                <Link
                  href="/dashboard/workspace-settings"
                  className="block w-full text-center bg-primary text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
                >
                  Workspace Settings
                </Link>
              </div>
            </>
          ) : (
            /* No Workspace */
            <div className="bg-white border border-gray-200 rounded-lg p-5">
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-3">
                    <svg className="w-6 h-6 text-gray-400 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  </div>
                  <p className="text-xs text-gray-500">Loading workspace data...</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}