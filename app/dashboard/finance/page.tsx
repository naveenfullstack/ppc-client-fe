"use client";

import { useRef, useEffect, useState } from "react";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { PiChartLineUp, PiChartLineDown } from "react-icons/pi";
import { Line } from "react-chartjs-2";
import type { ChartOptions } from "chart.js";
import { RiMoneyDollarCircleLine } from "react-icons/ri";
import { MdMoneyOff } from "react-icons/md";
import { IoDocumentTextOutline } from "react-icons/io5";
import { FaRegUser } from "react-icons/fa";
import GetStarted from "./getStarted";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import countries from "@/shared/json/countries.json";
import Cookies from "js-cookie";
import type { Workspace } from "@/shared/config/api";
import FinanceSkeleton from "@/shared/components/skeletons/finance/FinanceSkeleton";

const COOKIE_KEY = "pepcut_selected_workspace";

type WorkspaceWithBalance = Workspace & {
  businessBalance?: number | null;
  businessCurrency?: string | null;
};

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
);

// ─── Chart Configuration Setup ─────────────────────────────────────────────
const setupChartConfig = () => {
  // Get last 12 months labels
  const getLast12Months = (): string[] => {
    const months: string[] = [];
    const today = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      months.push(
        d.toLocaleString("default", { month: "short", year: "2-digit" }),
      );
    }
    return months;
  };

  const labels = getLast12Months();

  const chartData = {
    labels,
    datasets: [
      {
        label: "Income",
        data: [
          2200000, 2500000, 2800000, 2200000, 2900000, 2500000, 3100000,
          3800000, 3300000, 3700000, 3200000, 4500000,
        ],
        borderColor: "#3b82f6",
        backgroundColor: "rgba(59,130,246,0.08)",
        tension: 0.4,
        fill: true,
        pointRadius: 5,
        pointBackgroundColor: "#3b82f6",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
      },
      {
        label: "Expenses",
        data: [
          1200000, 1400000, 1600000, 1800000, 1500000, 1900000, 1100000,
          1950000, 1200000, 1400000, 1100000, 1300000,
        ],
        borderColor: "#ef4444",
        backgroundColor: "rgba(239,68,68,0.08)",
        tension: 0.4,
        fill: true,
        pointRadius: 5,
        pointBackgroundColor: "#ef4444",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
      },
      {
        label: "Refunds",
        data: [
          120000, 150000, 175000, 160000, 200000, 185000, 210000, 195000,
          220000, 240000, 215000, 230000,
        ],
        borderColor: "#f59e0b",
        backgroundColor: "rgba(245,158,11,0.07)",
        tension: 0.4,
        fill: true,
        pointRadius: 5,
        pointBackgroundColor: "#f59e0b",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
      },
    ],
  };

  const buildChartOptions = (containerWidth: number): ChartOptions<"line"> => {
    const rotation = containerWidth < 500 ? 60 : containerWidth < 700 ? 45 : 0;
    const fontSize = containerWidth < 500 ? 9 : containerWidth < 700 ? 10 : 11;

    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "top" as const,
          labels: {
            usePointStyle: true,
            padding: 20,
            font: { size: 12, weight: 500 },
          },
        },
        tooltip: {
          backgroundColor: "rgba(0,0,0,0.8)",
          padding: 12,
          titleFont: { size: 13, weight: "bold" as const },
          bodyFont: { size: 12 },
          callbacks: {
            label: (ctx: any) =>
              " " + ctx.dataset.label + ": $" + ctx.parsed.y.toLocaleString(),
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: (value: any) => "$" + (value / 1000000).toFixed(1) + "M",
            font: { size: 11 },
          },
          grid: { color: "rgba(0,0,0,0.05)" },
        },
        x: {
          grid: { display: false },
          ticks: {
            autoSkip: false,
            maxRotation: rotation,
            minRotation: rotation,
            font: { size: fontSize },
          },
        },
      },
    };
  };

  return { chartData, buildChartOptions };
};

const { chartData, buildChartOptions } = setupChartConfig();

export default function BookKeepingPage() {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const [chartWidth, setChartWidth] = useState(800);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(
    null,
  );
  const [currentWorkspace, setCurrentWorkspace] =
    useState<WorkspaceWithBalance | null>(null);

  const { data: workspacesData, isLoading: workspacesLoading } =
    useWorkspaces();

  const handleFinanceStarted = (
    startingBalance: number,
    businessCurrency: string,
  ) => {
    setCurrentWorkspace((prev) =>
      prev
        ? {
            ...prev,
            businessBalance: startingBalance,
            businessCurrency,
          }
        : prev,
    );
  };

  const getCurrencySymbol = (countryCode?: string | null) => {
    if (!countryCode) return "$";
    const normalized = countryCode.toUpperCase();
    const matched = countries.find(
      (country) => country.code?.toUpperCase() === normalized,
    );
    return matched?.currencySymble ?? "$";
  };

  const businessCurrencySymbol = getCurrencySymbol(
    currentWorkspace?.businessCurrency,
  );

  useEffect(() => {
    const saved = Cookies.get(COOKIE_KEY);
    if (!saved) return;

    try {
      const savedWorkspace = JSON.parse(saved);
      if (savedWorkspace?.workspaceId) {
        setSelectedWorkspaceId(savedWorkspace.workspaceId);
      }
    } catch {
      // Ignore invalid cookie value
    }
  }, []);

  useEffect(() => {
    if (!workspacesData?.workspaces) return;

    const savedId =
      selectedWorkspaceId ??
      (() => {
        const saved = Cookies.get(COOKIE_KEY);
        if (!saved) return null;
        try {
          const savedWorkspace = JSON.parse(saved);
          return savedWorkspace.workspaceId;
        } catch {
          return null;
        }
      })();

    const foundWorkspace = savedId
      ? workspacesData.workspaces.find(
          (workspace) => workspace.workspaceId === savedId,
        )
      : undefined;

    const current = (foundWorkspace ??
      workspacesData.workspaces[0] ??
      null) as WorkspaceWithBalance | null;
    setCurrentWorkspace(current);
  }, [workspacesData, selectedWorkspaceId]);

  const businessBalance = currentWorkspace?.businessBalance ?? null;

  // Watch chart container width → update tick density
  useEffect(() => {
    const el = chartContainerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setChartWidth(entry.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (workspacesLoading || !currentWorkspace) {
    return (
      <DashboardLayout menu="book-keeping">
        <FinanceSkeleton />
      </DashboardLayout>
    );
  }

  function currencyFormatter(value: number) {
    if (businessCurrencySymbol === "₩") {
      return businessCurrencySymbol + " " + value.toLocaleString("ko-KR");
    }
    return businessCurrencySymbol + " " + value.toLocaleString("en-US");
  }

  return (
    <DashboardLayout menu="book-keeping">
      {currentWorkspace?.businessBalance == null ? (
        <GetStarted
          workspaceId={currentWorkspace?.workspaceId ?? ""}
          onStarted={handleFinanceStarted}
        />
      ) : (
        <div className="p-4 pt-12 w-[100%] mx-auto max-w-[1400px] space-y-10">
          {/* ── Balance ── */}
          <div className="space-y-4">
            <p className="font-bold text-7xl">
              {currencyFormatter(currentWorkspace?.businessBalance ?? 0)}
            </p>
            <p className="text-lg text-gray-600">Business balance</p>
          </div>

          {/* ── Quick Access ── */}
          <div className="space-y-6">
            <p className="font-medium">Quick Access</p>
            <div className="flex flex-wrap items-center gap-16">
              <div className="w-fit space-y-2 group hover:cursor-pointer">
                <div className="w-full flex justify-center">
                  <PiChartLineUp className="text-5xl bg-gray-200 group-hover:bg-gray-300 duration-300 p-3 rounded-full" />
                </div>
                <p className="text-center text-sm group-hover:underline">
                  Add Income
                </p>
              </div>

              <div className="w-fit space-y-2 group hover:cursor-pointer">
                <div className="w-full flex justify-center">
                  <PiChartLineDown className="text-5xl bg-gray-200 group-hover:bg-gray-300 duration-300 p-3 rounded-full" />
                </div>
                <p className="text-center text-sm group-hover:underline">
                  Add Expenses
                </p>
              </div>

              <div className="w-fit space-y-2 group hover:cursor-pointer">
                <div className="w-full flex justify-center">
                  <RiMoneyDollarCircleLine className="text-5xl bg-gray-200 group-hover:bg-gray-300 duration-300 p-3 rounded-full" />
                </div>
                <p className="text-center text-sm group-hover:underline">
                  Add Loans
                </p>
              </div>

              <div className="w-fit space-y-2 group hover:cursor-pointer">
                <div className="w-full flex justify-center">
                  <MdMoneyOff className="text-5xl bg-gray-200 group-hover:bg-gray-300 duration-300 p-3 rounded-full" />
                </div>
                <p className="text-center text-sm group-hover:underline">
                  Add Purchase
                </p>
              </div>

              <div className="w-fit space-y-2 group hover:cursor-pointer">
                <div className="w-full flex justify-center">
                  <IoDocumentTextOutline className="text-5xl bg-gray-200 group-hover:bg-gray-300 duration-300 p-3 rounded-full" />
                </div>
                <p className="text-center text-sm group-hover:underline">
                  Create Invoice
                </p>
              </div>

              <div className="w-fit space-y-2 group hover:cursor-pointer">
                <div className="w-full flex justify-center">
                  <FaRegUser className="text-5xl bg-gray-200 group-hover:bg-gray-300 duration-300 p-3 rounded-full" />
                </div>
                <p className="text-center text-sm group-hover:underline">
                  Add Vendor
                </p>
              </div>
            </div>
          </div>

          {/* ── Business Performance ── */}
          <div className="space-y-6">
            <div>
              <p className="font-medium">Business Performance</p>
              <p className="text-sm text-gray-600">
                All comparisons to previous 30 days
              </p>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="border rounded-lg border-gray-300 p-4 space-y-1 bg-white">
                <h1 className="font-medium">Total Income</h1>
                <div className="flex justify-between items-center">
                  <p className="font-bold text-2xl">
                    {currencyFormatter(4699788)}
                  </p>
                  <p className="text-green-600">+ 35%</p>
                </div>
              </div>

              <div className="border rounded-lg border-gray-300 p-4 space-y-1 bg-white">
                <h1 className="font-medium">Expenses</h1>
                <div className="flex justify-between items-center">
                  <p className="font-bold text-2xl">
                    {currencyFormatter(2985545)}
                  </p>
                  <p className="text-red-600">+ 8%</p>
                </div>
              </div>

              <div className="border rounded-lg border-gray-300 p-4 space-y-1 bg-white">
                <h1 className="font-medium">Pending Invoices Value</h1>
                <div className="flex justify-between items-center">
                  <p className="font-bold text-2xl">
                    {currencyFormatter(86500)}
                  </p>
                  <p className="text-green-600">+ 12%</p>
                </div>
              </div>

              <div className="border rounded-lg border-gray-300 p-4 space-y-1 bg-white">
                <h1 className="font-medium">Refunds &amp; Chargebacks</h1>
                <div className="flex justify-between items-center">
                  <p className="font-bold text-2xl">
                    {currencyFormatter(224658.55)}
                  </p>
                  <p className="text-green-600">- 2.8%</p>
                </div>
              </div>
            </div>

            {/* Chart card */}
            <div className="bg-white border border-gray-300 rounded-lg p-6">
              <div className="space-y-4">
                {/* Chart — ResizeObserver watches this div */}
                <div ref={chartContainerRef} style={{ height: 350 }}>
                  <Line
                    data={chartData}
                    options={buildChartOptions(chartWidth)}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
