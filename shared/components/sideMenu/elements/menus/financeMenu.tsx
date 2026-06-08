"use client";

import MenuItem from "../MenuItem";
import { MdLockOutline } from "react-icons/md";

interface BookKeepingMenuProps {
  iconSize?: string;
}

export default function BookKeepingMenu({
  iconSize = "text-lg",
}: BookKeepingMenuProps) {
  return (
    <div className="border-t border-gray-200 pt-2 space-y-2">
      <div className="text-gray-700 space-y-0.5">
        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Overview"
          href="/dashboard/finance"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Budgets"
          href="/dashboard/password-manager"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Categories"
          href="/dashboard/finance/categories"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Tags"
          href="/dashboard/password-manager"
        />
      </div>

      <p className="uppercase text-xs text-gray-400 px-2 mb-2 mt-6">
        Financing
      </p>

      <div className="text-gray-700 space-y-0.5">

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Loans"
          href="/dashboard/password-manager"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Liabilities"
          href="/dashboard/password-manager"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Credit Cards"
          href="/dashboard/password-manager"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Investors"
          href="/dashboard/password-manager"
        />

      </div>

      <p className="uppercase text-xs text-gray-400 px-2 mb-2 mt-6">
        Transactions
      </p>

      <div className="text-gray-700 space-y-0.5">
        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Income"
          href="/dashboard/password-manager"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Expenses"
          href="/dashboard/password-manager"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Investments"
          href="/dashboard/password-manager"
        />
      </div>

      <p className="uppercase text-xs text-gray-400 px-2 mb-2 mt-6">Payments</p>

      <div className="text-gray-700 space-y-0.5">
        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Purchases & Payments"
          href="/dashboard/password-manager"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Bills"
          href="/dashboard/password-manager"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Vendors"
          href="/dashboard/password-manager"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Payment Methords"
          href="/dashboard/password-manager"
        />
      </div>

      <p className="uppercase text-xs text-gray-400 px-2 mb-2 mt-6">Invoicing</p>

      <div className="text-gray-700 space-y-0.5">
        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Invoices"
          href="/dashboard/password-manager"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Refunds"
          href="/dashboard/password-manager"
        />
      </div>

      <p className="uppercase text-xs text-gray-400 px-2 mb-2 mt-6">Reports</p>

      <div className="text-gray-700 space-y-0.5">
        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="TAX Reports"
          href="/dashboard/password-manager"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Profit & Loss"
          href="/dashboard/password-manager"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Balance Sheet"
          href="/dashboard/password-manager"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Cashflow Statement"
          href="/dashboard/password-manager"
        />

        <MenuItem
          icon={<MdLockOutline className={iconSize} />}
          label="Sales Report"
          href="/dashboard/password-manager"
        />
      </div>
    </div>
  );
}
