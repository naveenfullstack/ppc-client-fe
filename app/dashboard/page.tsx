"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";
import { isAuthenticated, getUser } from "@/shared/utils/auth";
import Loader from "@/shared/components/loaders/Loader";
import ProtectedRoute from "@/shared/components/ProtectedRoute";

// Icons
import { FcTemplate } from "react-icons/fc";

export default function Dashboard() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // Check if user is authenticated
    if (!isAuthenticated()) {
      router.push("/auth");
    } else {
      setChecking(false);
    }
  }, [router]);

  if (checking) {
    return <Loader message="Verifying access..." />;
  }

  return (
    <ProtectedRoute>
      <>
        {/* Mobile */}
        <div className="min-[769px]:hidden bg-white overflow-y-auto text-black">
          <div className="fixed top-0 w-full">
            <DefaultHeader />
            <div className="p-4">
              <div className="flex justify-center">

                <div className="space-y-3">
                  <div className="flex justify-center">
                    <div className="bg-black/20 w-16 h-16 rounded flex justify-center items-center"></div>
                  </div>
                  <p className="w-full text-center text-sm capitalize text-gray-700">dashboard</p>
                </div>

              </div>
            </div>
          </div>

        </div>

        {/* Desktop */}
        <div className="max-[769px]:hidden flex min-h-screen bg-white text-black">
          <DefaultSideMenu />
          <div className="w-full flex flex-col h-screen">
            <DefaultHeader />

            {/* Welcome Section */}
            <div className="p-6 overflow-y-auto flex-1">
              {/* Welcome Header */}
              <div className="mb-6">
                <div className="bg-gradient-to-r relative from-blue-600 via-blue-700 to-indigo-800 rounded-xl px-8 py-10 text-white relative overflow-hidden min-h-[250px] flex items-center">
                  {/* Decorative Elements */}
                  <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -mr-48 -mt-48"></div>
                  <div className="absolute bottom-0 left-1/3 w-72 h-72 bg-purple-500/20 rounded-full blur-3xl -mb-36"></div>
                  <div className="absolute top-1/2 right-1/4 w-64 h-64 bg-indigo-400/10 rounded-full blur-2xl"></div>

                  {/* Geometric Shapes */}
                  <div className="absolute top-8 right-12 w-16 h-16 border-2 border-white/20 rounded-lg rotate-12"></div>
                  <div className="absolute bottom-12 right-32 w-12 h-12 bg-white/10 rounded-full"></div>
                  <div className="absolute top-16 right-1/3 w-8 h-8 border-2 border-white/20 rounded-full"></div>

                  <div className="relative z-10 flex items-center justify-between w-full">
                    <div className="max-w-2xl">
                      <div className="inline-flex items-center bg-white/20 backdrop-blur-sm rounded-full px-4 py-1.5 mb-4">
                        <span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></span>
                        <span className="text-xs font-medium">All Systems Operational</span>
                      </div>
                      <h1 className="text-4xl font-bold mb-3 leading-tight">Welcome to Pepcut!</h1>
                      <p className="text-blue-100 text-lg mb-6">Your all-in-one business management platform. Let's get started on building something amazing.</p>
                      <div className="flex items-center gap-4">
                        <button className="bg-white text-blue-700 px-5 py-2.5 rounded-lg font-semibold hover:bg-blue-50 transition-colors text-sm">
                          Create Workspace
                        </button>
                        {/* <button className="bg-white/10 backdrop-blur-sm text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-white/20 transition-colors text-sm border border-white/20">
                          Watch Tutorial
                        </button> */}
                      </div>
                    </div>
                  </div>

                  <button className="text-white/70 hover:text-white text-sm font-medium transition-colors absolute top-6 right-6">
                    Dismiss
                  </button>
                </div>
              </div>

              {/* Current Billing & Resource Usage */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                {/* Current Billing */}
                <div className="bg-white border border-gray-200 rounded-lg p-5">
                  <h3 className="text-base font-semibold text-gray-900 mb-4">Current Billing</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Active Plan</span>
                      <span className="text-sm font-semibold text-gray-900">Starter (Free)</span>
                    </div>
                    <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Usage This Month</span>
                      <span className="text-sm font-semibold text-gray-900">$0.00</span>
                    </div>
                    <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Next Billing Date</span>
                      <span className="text-sm font-semibold text-gray-900">—</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Payment Method</span>
                      <span className="text-sm text-gray-500">No card added</span>
                    </div>
                  </div>
                  <button className="w-full mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
                    Upgrade to Pro
                  </button>
                </div>

                {/* Resource Usage */}
                <div className="bg-white border border-gray-200 rounded-lg p-5">
                  <h3 className="text-base font-semibold text-gray-900 mb-4">Resource Usage</h3>
                  <div className="space-y-4">

                    {/* Storage */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-medium text-gray-700">Storage</span>
                        <span className="text-xs text-gray-500">0.5 GB / 1 GB</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1.5">
                        <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: '50%' }}></div>
                      </div>
                    </div>

                    {/* Bandwidth */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-medium text-gray-700">Bandwidth</span>
                        <span className="text-xs text-gray-500">2.3 GB / 5 GB</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1.5">
                        <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: '46%' }}></div>
                      </div>
                    </div>

                    {/* Web Requests */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-medium text-gray-700">Web Requests</span>
                        <span className="text-xs text-gray-500">45.2K / 100K</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1.5">
                        <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: '45%' }}></div>
                      </div>
                    </div>

                    {/* Staff Members */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-medium text-gray-700">Staff Members</span>
                        <span className="text-xs text-gray-500">1 / 2</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1.5">
                        <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: '50%' }}></div>
                      </div>
                    </div>

                    {/* API Calls */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-medium text-gray-700">API Calls</span>
                        <span className="text-xs text-gray-500">12.5K / 50K</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1.5">
                        <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: '25%' }}></div>
                      </div>
                    </div>

                  </div>
                </div>
              </div>

              {/* Staff Members List */}
              <div className="mb-6">
                <div className="bg-white border border-gray-200 rounded-lg p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-semibold text-gray-900">Staff Members</h3>
                    <span className="text-sm text-gray-500">2 members</span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-3 px-2 text-xs font-medium text-gray-600 uppercase w-12">
                            <input type="checkbox" className="rounded border-gray-300" />
                          </th>
                          <th className="text-left py-3 px-3 text-xs font-medium text-gray-600 uppercase">Name</th>
                          <th className="text-left py-3 px-3 text-xs font-medium text-gray-600 uppercase">Workspace</th>
                          <th className="text-left py-3 px-3 text-xs font-medium text-gray-600 uppercase">Email</th>
                          <th className="text-left py-3 px-3 text-xs font-medium text-gray-600 uppercase">Permissions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {/* User 1 */}
                        <tr className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-2">
                            <input type="checkbox" className="rounded border-gray-300" />
                          </td>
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

                        {/* User 2 */}
                        <tr className="hover:bg-gray-50">
                          <td className="py-3 px-2">
                            <input type="checkbox" className="rounded border-gray-300" />
                          </td>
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
                    <button className="text-sm text-blue-600 font-medium hover:text-blue-700">
                      + Add Member
                    </button>
                    <span className="text-xs text-gray-500">1 / 2 slots used</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </>
    </ProtectedRoute>
  );
}