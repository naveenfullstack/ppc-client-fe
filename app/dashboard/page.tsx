"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";
import { isAuthenticated } from "@/shared/utils/auth";
import Loader from "@/shared/components/loaders/Loader";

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
    <div>
      {/* Mobile */}
      <div className="min-[769px]:hidden bg-white overflow-y-auto text-black">
        <div className="fixed top-0 w-full">
          <DefaultHeader />
        </div>

      </div>

      {/* Desktop */}
      <div className="max-[769px]:hidden flex min-h-screen bg-white text-black">
        <DefaultSideMenu />
        <div className="w-full">
          <DefaultHeader />
          <p>dd</p>
        </div>
      </div>
    </div>
  );
}