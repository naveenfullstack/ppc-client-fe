"use client";

import { ReactNode } from "react";
import Link from "next/link";

interface MenuItemProps {
    icon?: ReactNode;
    label: string;
    href?: string;
    badge?: string | number;
    onClick?: () => void;
}

export default function MenuItem({
    icon,
    label,
    href,
    badge,
    onClick,
}: MenuItemProps) {

    // Determine styling
    const baseClasses = `flex justify-between items-center py-2 px-2 hover:cursor-pointer rounded transition-colors`;

    // Content for the menu item
    const renderContent = () => (
        <>
            <div className="flex items-center gap-2">
                {icon && <span className="text-lg flex-shrink-0">{icon}</span>}
                <p className="text-sm">{label}</p>
            </div>

            {badge && (
                <p className="text-xs bg-gray-500 text-white p-[3px] px-[6px] rounded-full flex-shrink-0">
                    {badge}
                </p>
            )}
        </>
    );

    // If href exists, navigate
    if (href) {
        return (
            <Link href={href} className={baseClasses}>
                <div className="flex justify-between items-center w-full">
                    {renderContent()}
                </div>
            </Link>
        );
    }

    // Otherwise, render as div with onClick handler
    return (
        <div className={baseClasses} onClick={onClick}>
            {renderContent()}
        </div>
    );
}
