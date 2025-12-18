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
          <div className="w-full">
            <DefaultHeader />
            <p>dd</p>
          </div>
        </div>
      </>
    </ProtectedRoute>
  );
}