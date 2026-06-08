"use client";

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useEffect, useState } from "react";
import { IoIosSearch } from "react-icons/io";
import Cookies from "js-cookie";
import { useToast } from "@/shared/components/alerts";
import { apiClient, API_ENDPOINTS } from "@/shared/config/api";

interface ActiveNumber {
  number_id: string;
  account_sid?: string;
  sid?: string;
  beta?: boolean;
  workspace_id?: string;
  phone_number: string;
  fax?: boolean;
  voice?: boolean;
  sms?: boolean;
  mms?: boolean;
  active?: boolean;
  sms_url?: string;
  voice_url?: string;
  type?: string;
  base_price?: string;
}

export default function ActiveNumbersPage() {
  const { success, error: showError } = useToast();
  const [numbers, setNumbers] = useState<ActiveNumber[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);

  useEffect(() => {
    const saved = Cookies.get("pepcut_selected_workspace");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setWorkspaceId(parsed.workspaceId || null);
      } catch (err) {
        showError("Could not read selected workspace");
      }
    }
  }, [showError]);

  useEffect(() => {
    const fetchActive = async () => {
      if (!workspaceId) return;
      setIsLoading(true);
      try {
        const res = await apiClient.get(
          API_ENDPOINTS.ACTIVE_NUMBERS(workspaceId),
        );
        const data = res?.data;
        if (data?.success) {
          setNumbers(data.numbers || []);
        } else {
          showError(data?.message || "Failed to load active numbers");
        }
      } catch (err: any) {
        console.error(err);
        const backendMessage = err?.response?.data?.message || err?.message;
        showError(backendMessage || "Failed to load active numbers");
      } finally {
        setIsLoading(false);
      }
    };

    fetchActive();
  }, [workspaceId, showError]);

  return (
    <DashboardLayout menu="cellular">
      <div className="p-4 space-y-6">
        <h1 className="text-2xl font-semibold text-gray-900">Active Numbers</h1>

        <div className="bg-white border border-gray-200 rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">
                    Number
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">
                    Friendly Name
                  </th>
                  <th className="px-3 py-2 text-center text-xs font-normal text-gray-500 min-w-[60px]">
                    Voice
                  </th>
                  <th className="px-3 py-2 text-center text-xs font-normal text-gray-500 min-w-[60px]">
                    SMS
                  </th>
                  <th className="px-3 py-2 text-center text-xs font-normal text-gray-500 min-w-[60px]">
                    MMS
                  </th>
                  <th className="px-3 py-2 text-center text-xs font-normal text-gray-500 min-w-[60px]">
                    Fax
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[80px]">
                    Beta
                  </th>
                  <th className="pl-8 pr-3 py-2 text-center text-xs font-normal text-gray-500 min-w-[150px] sticky right-0 bg-gray-50">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr className="border-b border-gray-100 bg-white">
                    <td
                      colSpan={9}
                      className="px-3 py-4 text-center text-sm text-gray-500"
                    >
                      Loading active numbers...
                    </td>
                  </tr>
                ) : numbers.length === 0 ? (
                  <tr className="border-b border-gray-100 bg-white">
                    <td
                      colSpan={9}
                      className="px-3 py-4 text-center text-sm text-gray-500"
                    >
                      No active numbers found.
                    </td>
                  </tr>
                ) : (
                  numbers.map((n) => (
                    <tr
                      key={n.number_id}
                      className="border-b border-gray-100 hover:bg-gray-50 bg-white"
                    >
                      <td className="px-3 py-2.5 text-xs text-gray-900">
                        {n.phone_number}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-600">
                        {/* name not provided by API */}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-center ${n.voice ? "text-green-600" : "text-red-500"}`}
                      >
                        {n.voice ? "✓" : "✕"}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-center ${n.sms ? "text-green-600" : "text-red-500"}`}
                      >
                        {n.sms ? "✓" : "✕"}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-center ${n.mms ? "text-green-600" : "text-red-500"}`}
                      >
                        {n.mms ? "✓" : "✕"}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-center ${n.fax ? "text-green-600" : "text-red-500"}`}
                      >
                        {n.fax ? "✓" : "✕"}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-400">
                        {n.beta ? "Beta" : "—"}
                      </td>
                      <td className="pl-8 pr-3 py-2.5 sticky right-0 bg-gray-50">
                        <div className="flex justify-center">
                          <button className="text-xs text-blue-600 hover:underline font-medium">
                            Release Number
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
