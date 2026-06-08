"use client";

import {
  IoSettingsOutline,
  IoCodeSharp,
  IoLogOutOutline,
} from "react-icons/io5";
import { LuUser } from "react-icons/lu";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { logout, getUser } from "@/shared/utils/auth";
import { User } from "@/shared/config/api";
import { loadSignedUrl } from "@/shared/utils/s3Upload";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import { IoMenu } from "react-icons/io5";
import DefaultSideMenu from "../sideMenu/defaultSideMenu";
import { useQueryClient } from "@tanstack/react-query";
import { CgMenuGridO } from "react-icons/cg";

interface DefaultHeaderProps {
  menu?: string;
}

export default function DefaultHeader({ menu }: DefaultHeaderProps) {
  const queryClient = useQueryClient();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSideMenuOpen, setIsSideMenuOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [signedProfileImageUrl, setSignedProfileImageUrl] = useState<
    string | null
  >(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const sideMenuRef = useRef<HTMLDivElement>(null);
  const { data } = useWorkspaces();

  useEffect(() => {
    const userData = getUser();
    setUser(userData);
  }, []);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 900);
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);

    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Load signed URL for profile image with session caching
  useEffect(() => {
    const loadSignedUrlForProfile = async () => {
      if (!user?.s3Url) {
        setSignedProfileImageUrl(null);
        return;
      }

      // Check for cached signed URL in sessionStorage
      const cacheKey = `signedUrl_${user.s3Url}`;
      const cachedData = sessionStorage.getItem(cacheKey);

      if (cachedData) {
        try {
          const { signedUrl, timestamp } = JSON.parse(cachedData);
          const now = Date.now();
          const cacheAge = (now - timestamp) / 1000; // in seconds

          // If cache is less than 1 hour old, use it
          if (cacheAge < 3600) {
            setSignedProfileImageUrl(signedUrl);
            return;
          }
        } catch (e) {
          // Cache is invalid, proceed to fetch
          sessionStorage.removeItem(cacheKey);
        }
      }

      // Fetch new signed URL if not cached
      try {
        const result = await loadSignedUrl({
          s3Url: user.s3Url,
          expireTime: 3600,
          forceDownload: false,
        });
        if (result.success && result.signedUrl) {
          // Cache the signed URL in sessionStorage
          sessionStorage.setItem(
            cacheKey,
            JSON.stringify({
              signedUrl: result.signedUrl,
              timestamp: Date.now(),
            }),
          );
          setSignedProfileImageUrl(result.signedUrl);
        } else {
          setSignedProfileImageUrl(user.s3Url);
        }
      } catch (error) {
        console.error("Failed to generate signed profile image URL:", error);
        setSignedProfileImageUrl(user.s3Url);
      }
    };

    loadSignedUrlForProfile();
  }, [user?.s3Url]);

  // Check if user has workspaces
  const hasWorkspaces = user?.workspaces && user.workspaces.length > 0;

  // Get profile image URL with priority: signedUrl > s3Url > profileImage > fallback
  const getProfileImageUrl = () => {
    if (signedProfileImageUrl) return signedProfileImageUrl;
    if (user?.s3Url) return user.s3Url;
    if (user?.profileImage) return user.profileImage;
    return null; // Return null when no image available
  };

  // Get first letter of user's first name
  const getFirstLetter = () => {
    return user?.firstName?.charAt(0).toUpperCase() || "U";
  };

  const handleMouseLeave = () => {
    setIsMenuOpen(false);
  };

  const handleClick = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleLogout = () => {
    // Clear React Query cache before logout
    queryClient.clear();
    logout();
    // Note: logout() now handles navigation via window.location.href
  };

  const handleCloseSideMenu = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsSideMenuOpen(false);
      setIsClosing(false);
    }, 300); // Match animation duration
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
      if (
        sideMenuRef.current &&
        !sideMenuRef.current.contains(event.target as Node)
      ) {
        handleCloseSideMenu();
      }
    };

    if (isMenuOpen || isSideMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isMenuOpen, isSideMenuOpen]);

  return (
    <div className="p-4 py-3 border-b border-black/15 flex items-center justify-between bg-white relative z-50">
      <div className="flex space-x-4">
        <div
          className="flex items-center gap-4 min-[900px]:hidden"
          onClick={() => setIsSideMenuOpen(!isSideMenuOpen)}
        >
          <IoMenu className="text-2xl cursor-pointer" />
        </div>
        <CgMenuGridO className="text-[24px]" />
      </div>

      {isMobile && isSideMenuOpen && (
        <>
          {/* Backdrop */}
          <div
            className={`fixed inset-0 bg-black/30 z-40 ${isClosing ? "animate-fadeOut" : "animate-fadeIn"}`}
            onClick={handleCloseSideMenu}
          ></div>
          {/* Side Menu */}
          <div
            ref={sideMenuRef}
            className={`fixed top-0 left-0 w-[250px] h-full z-50 ${isClosing ? "animate-slideOutLeft" : "animate-slideInLeft"}`}
          >
            <DefaultSideMenu menu={menu} />
          </div>
        </>
      )}

      <div className="flex items-center gap-6 text-gray-700 relative">
        {/* {hasWorkspaces && (
          <div className="flex gap-6">
            <IoNotificationsOutline className="text-xl hover:cursor-pointer z-10 relative" />
            <IoSettingsOutline className="text-xl hover:cursor-pointer z-10 relative" />
          </div>
        )} */}

        <div ref={menuRef} className="relative z-10">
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
                <div className="flex gap-2 px-4 flex-shrink-0">
                  {getProfileImageUrl() ? (
                    <img
                      className="rounded-full flex-shrink-0 w-10 h-10 object-cover hover:cursor-pointer"
                      src={getProfileImageUrl()!}
                      alt="profile-img"
                    />
                  ) : (
                    <div className="rounded-full flex-shrink-0 w-10 h-10 flex items-center justify-center bg-[#182E91] text-white font-semibold text-lg hover:cursor-pointer">
                      {getFirstLetter()}
                    </div>
                  )}
                  <div className="w-full">
                    <p className="break-normal">
                      {user?.firstName} {user?.lastName}
                    </p>
                    <p className="text-sm text-black/60 break-all">
                      {user?.email}
                    </p>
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

                      {/* <div>
                        <Link href="/dashboard/my-team">
                          <div className="flex items-center gap-2 hover:cursor-pointer">
                            <FiUsers className="text-lg" />
                            <p className="text-sm">Team</p>
                          </div>
                        </Link>
                      </div> */}
                    </div>

                    <hr className="text-black/15" />

                    <div className="px-4 text-gray-700 space-y-4">
                      {/* <div>
                        <Link href="/dashboard/support">
                          <div className="flex items-center gap-2 hover:cursor-pointer">
                            <FaRegQuestionCircle className="text-lg" />
                            <p className="text-sm">Support</p>
                          </div>
                        </Link>
                      </div> */}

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
                    <div
                      onClick={handleLogout}
                      className="flex items-center gap-2 hover:cursor-pointer"
                    >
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
