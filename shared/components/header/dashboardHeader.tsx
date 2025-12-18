"use client";

import { IoSettingsOutline, IoNotificationsOutline, IoCodeSharp, IoLogOutOutline } from "react-icons/io5";
import { LuUser, LuDollarSign } from "react-icons/lu";
import { FiUsers } from "react-icons/fi";
import { FaRegQuestionCircle } from "react-icons/fa";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { logout, getUser } from "@/shared/utils/auth";
import { User } from "@/api";
import { RiMenu2Fill, RiMenuUnfold4Line } from "react-icons/ri";
import { IoMdAdd } from "react-icons/io";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";

export default function DefaultHeader() {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const { data } = useWorkspaces();

  useEffect(() => {
    const userData = getUser();
    setUser(userData);
  }, []);

  // Get profile image URL with priority: assetUrl > profileImage > fallback
  const getProfileImageUrl = () => {
    if (user?.assetUrl) return user.assetUrl;
    if (user?.profileImage) return user.profileImage;
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(`${user?.firstName || ''} ${user?.lastName || ''}`)}&background=182E91&color=fff&size=128`;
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
    <div className="p-4 py-3 border-b border-black/15 flex items-center max-[769px]:justify-between min-[769px]:justify-end bg-white">

      <div
        ref={mobileMenuRef}
        className={`z-50 text-gray-700 px-2 space-y-4 min-[769px]:hidden absolute top-0 bg-white border-r border-black/15 h-screen w-full max-w-[80px] py-4 transition-all duration-300 ease-in-out ${isMobileMenuOpen ? 'left-0' : 'left-[-150px]'
          }`}
      >
        <div className="w-full flex justify-center">
          <RiMenuUnfold4Line
            className="text-2xl hover:cursor-pointer"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        </div>

        {data?.workspaces?.map((workspace) => (
          <div
            key={workspace.workspaceId}
            className="relative w-full h-[60px] rounded bg-gray-300/50 hover:cursor-pointer hover:opacity-80 transition-opacity"
            onClick={() => {
              // Handle workspace selection if needed
              setIsMobileMenuOpen(false);
            }}
          >
            <img
              src={workspace.assetUrl}
              alt={workspace.companyName}
              className="w-full h-full rounded object-cover"
            />
          </div>
        ))}

        <div
          className="flex w-full justify-center items-center h-[60px] hover:cursor-pointer hover:bg-gray-100 rounded transition-colors"
          onClick={() => {
            router.push("/dashboard/create-a-workspace");
            setIsMobileMenuOpen(false);
          }}
        >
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
            src={getProfileImageUrl()}
            alt="profile-img"
            // onMouseEnter={handleMouseEnter}
            onClick={handleClick}
          />

          {/* Top Menu Expand */}
          {isMenuOpen && (
            <div onMouseLeave={handleMouseLeave} className="absolute min-w-[250px] top-14 right-0 z-[5]">
              <div className="w-full py-4 border rounded-lg border-black/15 bg-white shadow-lg space-y-3">
                <div className="flex gap-2 px-4">
                  <img className="rounded-full w-10 h-10 object-cover hover:cursor-pointer" src={getProfileImageUrl()} alt="profile-img" />
                  <div className="w-full">
                    <p className="break-normal">{user?.firstName} {user?.lastName}</p>
                    <p className="text-sm text-black/60 break-all">{user?.email}</p>
                  </div>
                </div>
                <hr className="text-black/15" />
                <div className="px-4 text-gray-700 space-y-4">
                  <div>
                    <Link href="/dashboard/account">
                      <div className="flex items-center gap-2 hover:cursor-pointer">
                        <LuUser className="text-lg" />
                        <p className="text-sm">Account</p>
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
                        <IoSettingsOutline className="text-lg" />
                        <p className="text-sm">Workspace Settings</p>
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