"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { isAuthenticated, getUser } from "@/shared/utils/auth";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/auth");
      return;
    }

    const user = getUser();
    const hasWorkspaces = user?.workspaces && user.workspaces.length > 0;
    const isCreateWorkspacePage = pathname === "/dashboard/create-a-workspace";

    // If user has no workspaces and not on create-workspace page, redirect
    if (!hasWorkspaces && !isCreateWorkspacePage) {
      router.push("/dashboard/create-a-workspace");
    }
  }, [router, pathname]);

  return <>{children}</>;
}
