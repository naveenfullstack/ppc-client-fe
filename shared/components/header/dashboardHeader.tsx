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
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";

export default function DefaultHeader() {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const { data } = useWorkspaces();

  useEffect(() => {
    const userData = getUser();
    setUser(userData);
  }, []);

  // Check if user has workspaces
  const hasWorkspaces = user?.workspaces && user.workspaces.length > 0;

  // Get profile image URL with priority: s3Url > profileImage > fallback
  const getProfileImageUrl = () => {
    if (user?.s3Url) return user.s3Url;
    if (user?.profileImage) return user.profileImage;
    return null; // Return null when no image available
  };

  // Get first letter of user's first name
  const getFirstLetter = () => {
    return user?.firstName?.charAt(0).toUpperCase() || 'U';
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
    };

    if (isMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isMenuOpen]);

  return (
    <div className="p-4 py-3 border-b border-black/15 flex items-center max-[769px]:justify-between min-[769px]:justify-end bg-white relative z-50">

      <div className="flex items-center gap-4 min-[769px]:hidden">
        <img className="h-8" src="/images/logo/Logo.svg" alt="dashboard-logo" />
      </div>

      <div className="flex items-center gap-6 text-gray-700 relative">

        {hasWorkspaces && (
          <div className="flex gap-6">
            <IoNotificationsOutline className="text-xl hover:cursor-pointer z-10 relative" />
            <IoSettingsOutline className="text-xl hover:cursor-pointer z-10 relative" />
          </div>
        )}

        <div
          ref={menuRef}
          className="relative z-10"
        >
          {getProfileImageUrl() ? (
            <img
              className="rounded-full w-8 h-8 object-cover hover:cursor-pointer relative z-10"
              src={getProfileImageUrl()!}
              alt="profile-img"
              onClick={handleClick}
            />
          ) : (
            <div
              className="rounded-full w-8 h-8 flex items-center justify-center bg-[#182E91] text-white font-semibold text-sm hover:cursor-pointer relative z-10"
              onClick={handleClick}
            >
              {getFirstLetter()}
            </div>
          )}

          {/* Top Menu Expand */}
          {isMenuOpen && (
            <div className="absolute min-w-[250px] top-14 right-0 z-50">
              <div className="w-full py-4 border rounded-lg border-black/15 bg-white shadow-lg space-y-3">
                <div className="flex gap-2 px-4">
                  {getProfileImageUrl() ? (
                    <img className="rounded-full w-10 h-10 object-cover hover:cursor-pointer" src={getProfileImageUrl()!} alt="profile-img" />
                  ) : (
                    <div className="rounded-full w-10 h-10 flex items-center justify-center bg-[#182E91] text-white font-semibold text-lg hover:cursor-pointer">
                      {getFirstLetter()}
                    </div>
                  )}
                  <div className="w-full">
                    <p className="break-normal">{user?.firstName} {user?.lastName}</p>
                    <p className="text-sm text-black/60 break-all">{user?.email}</p>
                  </div>
                </div>
                <hr className="text-black/15" />
                {hasWorkspaces && (
                  <>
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
                        <Link href="/dashboard/workspace-settings">
                          <div className="flex items-center gap-2 hover:cursor-pointer">
                            <IoSettingsOutline className="text-lg" />
                            <p className="text-sm">Workspace Settings</p>
                          </div>
                        </Link>
                      </div>
                      <div>
                        <Link href="/dashboard/my-team">
                          <div className="flex items-center gap-2 hover:cursor-pointer">
                            <FiUsers className="text-lg" />
                            <p className="text-sm">Team</p>
                          </div>
                        </Link>
                      </div>

                      <div>
                        <Link href="/dashboard/billing">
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
                        <Link href="/dashboard/support">
                          <div className="flex items-center gap-2 hover:cursor-pointer">
                            <FaRegQuestionCircle className="text-lg" />
                            <p className="text-sm">Support</p>
                          </div>
                        </Link>
                      </div>
                      <div>
                        <Link href="/dashboard/api">
                          <div className="flex items-center gap-2 hover:cursor-pointer">
                            <IoCodeSharp className="text-lg" />
                            <p className="text-sm">API</p>
                          </div>
                        </Link>
                      </div>
                    </div>
                    <hr className="text-black/15" />
                  </>
                )}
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