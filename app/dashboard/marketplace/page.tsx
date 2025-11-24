"use client"

import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";

export default function Marketplace() {
    return (
        <div className="max-[769px]:hidden flex min-h-screen bg-white text-black">
            <DefaultSideMenu />
            <div className="w-full">
                <DefaultHeader />
                <p>dd</p>
            </div>
        </div>
    );
}