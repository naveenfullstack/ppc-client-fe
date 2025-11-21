"use client";

import { IoSettingsOutline, IoNotificationsOutline, IoHomeOutline, IoCodeSharp, IoLogOutOutline } from "react-icons/io5";
import { LuUser, LuDollarSign } from "react-icons/lu";
import { FiUsers } from "react-icons/fi";
import { FaRegQuestionCircle } from "react-icons/fa";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { logout } from "@/shared/utils/auth";
import { RiMenu2Fill, RiMenuUnfold4Line } from "react-icons/ri";
import { IoMdAdd } from "react-icons/io";

export default function DefaultHeader() {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  const handleMouseEnter = () => {
    setIsMenuOpen(true);
  };

  const handleMouseLeave = () => {
    setIsMenuOpen(false);
  };

  const handleClick = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleLogout = () => {
    logout();
    router.push("/auth");
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };

    if (isMenuOpen || isMobileMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isMenuOpen, isMobileMenuOpen]);

  return (
    <div className="p-4 py-3 border-b border-black/15 flex items-center max-[769px]:justify-between min-[769px]:justify-end">

      <div
        ref={mobileMenuRef}
        className={`text-gray-700 px-2 space-y-4 min-[769px]:hidden absolute top-0 bg-white border-r border-black/15 h-screen w-full max-w-[80px] py-4 transition-all duration-300 ease-in-out ${isMobileMenuOpen ? 'left-0' : 'left-[-150px]'
          }`}
      >
        <div className="w-full flex justify-center">
          <RiMenuUnfold4Line
            className="text-2xl hover:cursor-pointer"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        </div>

        <div className="bg-black/10 w-full h-[60px] rounded"></div>
        <div className="bg-black/10 w-full h-[60px] rounded"></div>

        <div className="flex w-full justify-center items-center h-[60px]">
          <IoMdAdd className="text-2xl" />
        </div>
      </div>

      <div className="flex items-center gap-4 min-[769px]:hidden">
        <RiMenu2Fill
          className="text-2xl text-gray-400 hover:cursor-pointer"
          onClick={() => setIsMobileMenuOpen(true)}
        />
        <img src="/images/logo/logo.svg" alt="dashboard-logo" />
      </div>

      <div className="flex items-center gap-6 text-gray-700 relative">
        <IoNotificationsOutline className="text-xl hover:cursor-pointer z-10 relative" />
        <IoSettingsOutline className="text-xl hover:cursor-pointer z-10 relative" />

        <div
          ref={menuRef}
          className="relative z-10"
        >
          <img
            className="rounded-full w-8 h-8 object-cover hover:cursor-pointer relative z-10"
            src="https://media.istockphoto.com/id/1682296067/photo/happy-studio-portrait-or-professional-man-real-estate-agent-or-asian-businessman-smile-for.jpg?s=612x612&w=0&k=20&c=9zbG2-9fl741fbTWw5fNgcEEe4ll-JegrGlQQ6m54rg="
            alt="profile-img"
            onMouseEnter={handleMouseEnter}
            onClick={handleClick}
          />

          {/* Top Menu Expand */}
          {isMenuOpen && (
            <div onMouseLeave={handleMouseLeave} className="absolute min-w-[250px] top-14 right-0 z-[5]">
              <div className="w-full py-4 border rounded-lg border-black/15 bg-white shadow-lg space-y-3">
                <div className="flex gap-2 px-4">
                  <img className="rounded-full w-10 h-10 object-cover hover:cursor-pointer" src="https://media.istockphoto.com/id/1682296067/photo/happy-studio-portrait-or-professional-man-real-estate-agent-or-asian-businessman-smile-for.jpg?s=612x612&w=0&k=20&c=9zbG2-9fl741fbTWw5fNgcEEe4ll-JegrGlQQ6m54rg=" alt="profile-img" />
                  <div className="w-full">
                    <p className="break-normal">Naveen Dissanayaka</p>
                    <p className="text-sm text-black/60 break-all">contact@naveend.com</p>
                  </div>
                </div>
                <hr className="text-black/15" />
                <div className="px-4 text-gray-700 space-y-4">
                  <div>
                    <Link href="/dashboard/profile">
                      <div className="flex items-center gap-2 hover:cursor-pointer">
                        <LuUser className="text-lg" />
                        <p className="text-sm">View Profile</p>
                      </div>
                    </Link>
                  </div>
                  <div>
                    <Link href="/dashboard/profile">
                      <div className="flex items-center gap-2 hover:cursor-pointer">
                        <IoSettingsOutline className="text-lg" />
                        <p className="text-sm">Settings</p>
                      </div>
                    </Link>
                  </div>
                </div>
                <hr className="text-black/15" />
                <div className="px-4 text-gray-700 space-y-4">
                  <div>
                    <Link href="/dashboard/profile">
                      <div className="flex items-center gap-2 hover:cursor-pointer">
                        <IoHomeOutline className="text-lg" />
                        <p className="text-sm">Company Profile</p>
                      </div>
                    </Link>
                  </div>
                  <div>
                    <Link href="/dashboard/profile">
                      <div className="flex items-center gap-2 hover:cursor-pointer">
                        <FiUsers className="text-lg" />
                        <p className="text-sm">Team</p>
                      </div>
                    </Link>
                  </div>

                  <div>
                    <Link href="/dashboard/profile">
                      <div className="flex items-center gap-2 hover:cursor-pointer">
                        <LuDollarSign className="text-lg" />
                        <p className="text-sm">Billing</p>
                      </div>
                    </Link>
                  </div>
                </div>
                <hr className="text-black/15" />
                <div className="px-4 text-gray-700 space-y-4">
                  <div>
                    <Link href="/dashboard/profile">
                      <div className="flex items-center gap-2 hover:cursor-pointer">
                        <FaRegQuestionCircle className="text-lg" />
                        <p className="text-sm">Support</p>
                      </div>
                    </Link>
                  </div>
                  <div>
                    <Link href="/dashboard/profile">
                      <div className="flex items-center gap-2 hover:cursor-pointer">
                        <IoCodeSharp className="text-lg" />
                        <p className="text-sm">API</p>
                      </div>
                    </Link>
                  </div>
                </div>
                <hr className="text-black/15" />
                <div className="px-4 text-gray-700 space-y-4">
                  <div>
                    <div onClick={handleLogout} className="flex items-center gap-2 hover:cursor-pointer">
                      <IoLogOutOutline className="text-lg" />
                      <p className="text-sm">Log Out</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}