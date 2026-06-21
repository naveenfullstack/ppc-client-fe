"use client";

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { FiPlus } from "react-icons/fi";

export default function LoanPage() {
  return (
    <DashboardLayout menu="book-keeping">
      <div className="p-4 space-y-6">
        <div className="flex items-center justify-between mb-4 gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold text-gray-900">
              Loan Management
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Manage your loan information and payments
            </p>
          </div>
          <button className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors flex items-center gap-1.5 flex-shrink-0">
            <FiPlus className="text-sm" />
            Add a Loan
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="border rounded-lg border-gray-300 p-4 space-y-1 bg-white">
            <h1 className="text-sm text-gray-600">Loans</h1>
            <div className="flex justify-between items-center">
              <p className="font-bold text-2xl">2</p>
            </div>
          </div>

          <div className="border rounded-lg border-gray-300 p-4 space-y-1 bg-white">
            <h1 className="text-sm text-gray-600">Total Debt Paid</h1>
            <div className="flex justify-between items-center">
              <p className="font-bold text-2xl">NZD 2,985,545</p>
            </div>
          </div>

          <div className="border rounded-lg border-gray-300 p-4 space-y-1 bg-white">
            <h1 className="text-sm text-gray-600">Total Loaned Amount</h1>
            <div className="flex justify-between items-center">
              <p className="font-bold text-2xl">NZD 9,224,658.55</p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">
                    Loan Name
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">
                    Loan From
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">
                    Started Date
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">
                    Completing Date
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">
                    Interest
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">
                    Paid
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">
                    Loan Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <p className="text-xs text-gray-500">
                      No loans match your search.
                    </p>
                    <button className="mt-3 px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-900 rounded hover:bg-gray-50 transition-colors">
                      Add a Loan
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
