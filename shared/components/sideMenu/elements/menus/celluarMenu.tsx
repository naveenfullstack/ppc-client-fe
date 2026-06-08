"use client";

import MenuItem from "../MenuItem";
import { MdLockOutline } from "react-icons/md";

interface CelluarMenuProps {
  iconSize?: string;
}

export default function CelluarMenu({
  iconSize = "text-lg",
}: CelluarMenuProps) {
  return (
    <div className="border-t border-gray-200 pt-2 space-y-2">
      <div className="text-gray-700 space-y-0.5">
        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Overview"
          href="/dashboard/cellular"
        />
      </div>

      <p className="uppercase text-xs text-gray-400 px-2 mb-2 mt-6">
        Phone Number
      </p>

      <div className="text-gray-700 space-y-0.5">

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Active Numbers"
          href="/dashboard/cellular/active-numbers"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Buy A Number"
          href="/dashboard/cellular/buy-a-number"
        />

      </div>
    </div>
  );
}
