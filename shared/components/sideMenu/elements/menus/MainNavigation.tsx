"use client";

import { GoHome } from "react-icons/go";
import { FiImage } from "react-icons/fi";
import MenuItem from "../MenuItem";
import { FiDatabase } from "react-icons/fi";
import { MdLockOutline } from "react-icons/md";
import { TbWorldWww } from "react-icons/tb";
import { FaRegClock } from "react-icons/fa";
import { IoBookOutline } from "react-icons/io5";

interface MainNavigationProps {
  iconSize?: string;
}

export default function MainNavigation({ iconSize = "text-lg" }: MainNavigationProps) {
  return (
    <div className="text-gray-700 space-y-0.5">

      <div className="border-t border-gray-200 pt-4 mt-2">
          <p className="uppercase text-xs text-gray-400 px-2 mb-2">Apps</p>
          <div className="text-gray-700 space-y-0.5">
            <MenuItem
              icon={<MdLockOutline className={iconSize} />}
              label="Password Manager"
              href="/dashboard/password-manager"
            />

            <MenuItem
              icon={<TbWorldWww className={iconSize} />}
              label="Domain"
              href="/dashboard/domain"
            />

            {/* CMS App */}
            <MenuItem
              icon={<FiDatabase className={iconSize} />}
              label="CMS"
              href="/dashboard/apps/cms"
            />

            <MenuItem
              icon={<IoBookOutline className={iconSize} />}
              label="Book Keeping"
              href="/dashboard/book-keeping"
            />

            <MenuItem
              icon={<FaRegClock className={iconSize} />}
              label="World Clock"
              href="/dashboard/apps/world-clock"
            />
          </div>
        </div>
    </div>
  );
}
