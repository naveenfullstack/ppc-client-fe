"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { isAuthenticated } from "@/shared/utils/auth";
import { clearWorkspace } from "@/shared/utils/workspaceGuard";
import Loader from "@/shared/components/loaders/Loader";
import Link from "next/link";
import Cookies from "js-cookie";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import type { Workspace } from "@/shared/config/api";
import { useQueryClient } from "@tanstack/react-query";
import { MdOutlineContentCopy } from "react-icons/md";
import { useToast } from '@/shared/components/alerts';

import {
  FiPlus,
  FiSearch,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiEdit2,
  FiArrowUpRight,
  FiTrendingDown,
} from "react-icons/fi";
import {
  HiOutlineOfficeBuilding,
  HiOutlineAcademicCap,
  HiOutlineTemplate,
} from "react-icons/hi";

// ─── Service icon configs ───────────────────────────────────────────────────
const RECENT_SERVICES = [
  { name: "Media", abbr: "M", bg: "bg-orange-500", text: "text-white", href: "/dashboard/media" },
  {
    name: "Domains",
    abbr: "D",
    bg: "bg-rose-600",
    text: "text-white",
    href: "/dashboard/domains",
  },
  { name: "Password Manager", abbr: "P", bg: "bg-emerald-600", text: "text-white", href: "/dashboard/password-manager" },
  {
    name: "Content Management System",
    abbr: "CMS",
    bg: "bg-sky-600",
    text: "text-white",
    href: "/dashboard/apps/cms",
  },
  { name: "World Clock", abbr: "WC", bg: "bg-red-700", text: "text-white", href: "/dashboard/apps/world-clock" },
  { name: "Pepcut Finance", abbr: "B", bg: "bg-orange-600", text: "text-white", href: "/dashboard/finance" },
  { name: "Cellular Numbers", abbr: "C", bg: "bg-blue-600", text: "text-white", href: "/dashboard/cellular" }
];

// ─── Bar chart data ──────────────────────────────────────────────────────────
const BARS = [
  { blue: 30, pink: 0 },
  { blue: 50, pink: 20 },
  { blue: 40, pink: 58 },
  { blue: 55, pink: 44 },
  { blue: 35, pink: 68 },
  { blue: 22, pink: 54 },
  { blue: 46, pink: 30 },
];
const MAX_BAR = 90;

// ─── Sub-components ──────────────────────────────────────────────────────────

function WidgetShell({
  title,
  action,
  children,
}: {
  title: string;
  infoTag?: boolean;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
          {title}
        </div>
        <div className="flex items-center gap-2">
          {action}
        </div>
      </div>
      {children}
    </div>
  );
}

function WelcomeWidget() {
  const items = [
    {
      icon: <HiOutlineOfficeBuilding className="text-blue-500" size={32} />,
      title: "Getting started with Pepcut",
      desc: "Learn the fundamentals and find valuable information to get the most out of Pepcut.",
    },
    {
      icon: <HiOutlineAcademicCap className="text-blue-500" size={32} />,
      title: "Training and certification",
      desc: "Learn from Pepcut experts and advance your skills and knowledge.",
    },
    {
      icon: <HiOutlineTemplate className="text-blue-500" size={32} />,
      title: "Pepcut Builder Center",
      desc: "Learn and build with resources specifically designed for builders.",
    },
  ];
  return (
    <WidgetShell title="Welcome to Pepcut" infoTag={false}>
      <div className="divide-y divide-gray-100">
        {items.map((item, i) => (
          <div key={i} className="flex items-start gap-3 px-4 py-3">
            <div className="flex-shrink-0 mt-0.5">{item.icon}</div>
            <div>
              <p className="text-sm text-blue-600 hover:underline cursor-pointer mb-0.5">
                {item.title}
              </p>
              <p className="text-xs text-gray-500 leading-relaxed">
                {item.desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </WidgetShell>
  );
}

function RecentlyVisited() {
  return (
    <WidgetShell title="Recently visited">
      <div className="grid grid-cols-2 divide-x divide-y divide-gray-100">
        {RECENT_SERVICES.map((svc, i) => (
          <a
            key={i}
            href={svc.href}
            className="flex items-center gap-2.5 px-4 py-2.5 group"
          >
            <span
              className={`w-7 h-7 rounded flex items-center justify-center text-xs font-bold flex-shrink-0 ${svc.bg} ${svc.text}`}
            >
              {svc.abbr}
            </span>
            <span className="text-sm text-blue-600 group-hover:underline leading-tight">
              {svc.name}
            </span>
          </a>
        ))}
      </div>
      <div className="px-4 py-2.5 flex items-center justify-between border-t border-gray-100">
        <a href="#" className="text-xs text-blue-600 hover:underline">
          View all services
        </a>
      </div>
    </WidgetShell>
  );
}

function WorkspaceWidget({
  workspace,
  workspaces,
  isLoading,
  error,
}: {
  workspace: Workspace | null;
  workspaces: Workspace[];
  isLoading: boolean;
  error: unknown;
}) {
  const toast = useToast();
  return (
    <WidgetShell
      title={workspace ? "Workspace overview" : "Workspace setup"}
      action={
        <Link
          href="/dashboard/create-a-workspace"
          className="flex items-center gap-1 text-xs border border-gray-300 text-blue-600 px-2.5 py-1 rounded hover:bg-gray-50 transition-colors"
        >
          <FiPlus size={12} /> Create workspace
        </Link>
      }
    >
      <div className="px-4 py-1.5 border-b border-gray-100 text-xs text-gray-400">
        {workspace
          ? `Current workspace: ${workspace.companyName}`
          : "No current workspace selected"}
      </div>

      {isLoading ? (
        <div className="space-y-3 px-4 py-4">
          <div className="h-4 bg-gray-100 rounded w-2/3 animate-pulse"></div>
          <div className="h-4 bg-gray-100 rounded w-1/2 animate-pulse"></div>
          <div className="h-48 bg-gray-100 rounded animate-pulse"></div>
        </div>
      ) : error ? (
        <div className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          Failed to load workspaces.
        </div>
      ) : workspaces.length === 0 ? (
        <div className="space-y-3 px-4 py-4">
          <p className="text-sm font-semibold text-gray-800">
            No workspaces yet
          </p>
          <p className="text-xs text-gray-500 leading-relaxed">
            Create a workspace to manage billing, team access, and projects.
          </p>
          <Link
            href="/dashboard/create-a-workspace"
            className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            <FiPlus size={14} /> Create workspace
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Workspace</th>
                <th className="px-4 py-3">Admins</th>
                <th className="px-4 py-3">Members</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {workspaces.map((workspaceItem) => (
                <tr
                  key={workspaceItem.workspaceId}
                  className="hover:bg-gray-50"
                >
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900 flex items-center gap-2">
                      {workspaceItem.companyName}
                      {workspaceItem.workspaceId === workspace?.workspaceId && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-blue-50 text-blue-600 rounded-full">
                          Current
                        </span>
                      )}
                      <button
                        onClick={async (e) => {
                          e.preventDefault();
                          try {
                            await navigator.clipboard.writeText(String(workspaceItem.workspaceId));
                            toast.success('Workspace ID copied', { description: workspaceItem.workspaceId });
                          } catch (err) {
                            toast.error('Failed to copy workspace ID');
                          }
                        }}
                        aria-label="Copy workspace id"
                        className="text-gray-500 hover:text-blue-600 cursor-pointer"
                      >
                        <MdOutlineContentCopy />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {workspaceItem.superAdmins?.length ?? 0}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {workspaceItem.superAdmins?.length ?? 0}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => {
                        try {
                          Cookies.set(
                            "pepcut_selected_workspace",
                            JSON.stringify({
                              workspaceId: workspaceItem.workspaceId,
                              companyName: workspaceItem.companyName,
                              s3Url: workspaceItem.s3Url,
                              subscriptionId: workspaceItem.subscriptionId,
                              billingID: workspaceItem.billingID,
                              planID: workspaceItem.planID,
                            }),
                            {
                              expires: 365,
                              secure: process.env.NODE_ENV === "production",
                              sameSite: "lax",
                              path: "/",
                            },
                          );
                        } catch (e) {
                          // ignore cookie errors
                        }
                        window.location.reload();
                      }}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      Switch
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </WidgetShell>
  );
}

function RightColumn({
  workspace,
  workspaces,
  isLoading,
  error,
}: {
  workspace: Workspace | null;
  workspaces: Workspace[];
  isLoading: boolean;
  error: unknown;
}) {
  return (
    <div className="flex flex-col gap-4">
      <WorkspaceWidget
        workspace={workspace}
        workspaces={workspaces}
        isLoading={isLoading}
        error={error}
      />
      <CostWidget />
    </div>
  );
}

function CostWidget() {
  return (
    <WidgetShell title="Cost and usage">
      <div className="px-4 pt-4 pb-3 space-y-3">
        {/* Metrics */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-gray-50 rounded p-3 border border-gray-200">
            <p className="text-xs text-gray-500 mb-1">Current month</p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-medium text-gray-900">$0.75</span>
              <span className="flex items-center gap-0.5 text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">
                <FiTrendingDown size={10} /> 31%
              </span>
            </div>
          </div>
          <div className="bg-gray-50 rounded p-3 border border-gray-200">
            <p className="text-xs text-gray-500 mb-1">Forecasted month end</p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-medium text-gray-900">$0.81</span>
              <span className="flex items-center gap-0.5 text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">
                <FiTrendingDown size={10} /> 28%
              </span>
            </div>
          </div>
        </div>

        {/* Bar chart */}
        <div>
          <div className="flex items-end gap-1 h-24 border-l border-b border-gray-200 pl-1 relative">
            {BARS.map((b, i) => (
              <div key={i} className="flex-1 flex items-end gap-px h-full">
                <div
                  className="flex-1 bg-blue-400 rounded-t"
                  style={{ height: `${(b.blue / MAX_BAR) * 100}%` }}
                />
                <div
                  className="flex-1 bg-pink-400 rounded-t"
                  style={{ height: `${(b.pink / MAX_BAR) * 100}%` }}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-4 mt-2">
            {[
              ["bg-blue-400", "Other"],
              ["bg-pink-400", "Tax"],
            ].map(([c, l]) => (
              <div
                key={l}
                className="flex items-center gap-1.5 text-xs text-gray-500"
              >
                <div className={`w-2.5 h-2.5 rounded-full ${c}`} />
                {l}
              </div>
            ))}
          </div>
        </div>
      </div>
    </WidgetShell>
  );
}

// ─── Page header ─────────────────────────────────────────────────────────────
function ConsoleHeader() {
  return (
    <div className="flex items-center justify-between mb-5">
      <div className="flex items-center gap-2">
        <h1 className="text-xl font-medium text-gray-900">Console Home</h1>
      </div>
      <div className="flex items-center gap-2">
        <button className="flex items-center gap-1.5 text-sm bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700 transition-colors font-medium">
          <FiPlus size={13} /> Add widgets
        </button>
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    data: workspacesData,
    isLoading: workspacesLoading,
    error: workspacesError,
  } = useWorkspaces();
  const [selectedWorkspace, setSelectedWorkspace] = useState<Workspace | null>(
    null,
  );
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!workspacesData?.workspaces) return;

    const saved = Cookies.get("pepcut_selected_workspace");
    let workspaceId: string | null = null;

    if (saved) {
      try {
        const savedWorkspace = JSON.parse(saved);
        workspaceId = savedWorkspace.workspaceId;
      } catch {
        workspaceId = null;
      }
    }

    const foundWorkspace = workspaceId
      ? workspacesData.workspaces.find(
          (workspace) => workspace.workspaceId === workspaceId,
        )
      : undefined;

    const current = foundWorkspace ?? workspacesData.workspaces[0] ?? null;
    setSelectedWorkspace(current);
  }, [workspacesData]);

  useEffect(() => {
    if (!isAuthenticated()) {
      clearWorkspace();
      router.push("/auth");
    } else {
      setChecking(false);
    }
  }, [router]);

  useEffect(() => {
    const handleLogout = () => {
      clearWorkspace();
      queryClient.clear();
    };
    window.addEventListener("user-logged-out", handleLogout);
    return () => window.removeEventListener("user-logged-out", handleLogout);
  }, [queryClient]);

  if (checking) return <Loader message="Verifying access..." />;

  return (
    <DashboardLayout sideMenu={false}>
      <div className="w-full max-w-[1400px] mx-auto px-5 py-5 bg-gray-50 min-h-screen">
        <ConsoleHeader />

        {/* Two-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* Left column (Welcome on top) */}
          <div className="flex flex-col gap-4">
            <WelcomeWidget />
            <RecentlyVisited />
          </div>

          {/* Right column (composed by RightColumn) */}
          <RightColumn
            workspace={selectedWorkspace}
            workspaces={workspacesData?.workspaces ?? []}
            isLoading={workspacesLoading}
            error={workspacesError}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}
