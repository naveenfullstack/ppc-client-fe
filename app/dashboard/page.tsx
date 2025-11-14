"use client";

import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";

export default function Dashboard() {
  return (
    <div className="flex min-h-screen bg-white text-black">
      <DefaultSideMenu />
      <div className="w-full">
        <DefaultHeader/>
        <p>dd</p>
      </div>
    </div>
  );
}