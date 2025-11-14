"use client";

import { FaAngleDown } from "react-icons/fa6";
import { ReactNode, useState } from "react";
import Link from "next/link";

interface SubMenuItem {
    id: string;
    label: string;
    href?: string;
    badge?: string | number;
    onClick?: () => void;
}

interface MenuItemProps {
    icon: ReactNode;
    label: string;
    href?: string;
    badge?: string | number;
    subItems?: SubMenuItem[];
    onClick?: () => void;
}

export default function MenuItem({ icon, label, href, badge, subItems, onClick }: MenuItemProps) {
    const [isOpen, setIsOpen] = useState(false);

    const toggleMenu = () => {
        if (subItems && subItems.length > 0) {
            setIsOpen(!isOpen);
        } else if (onClick) {
            onClick();
        }
    };

    const hasSubItems = subItems && subItems.length > 0;

    const ContentWrapper = ({ children }: { children: ReactNode }) => {
        if (href && !hasSubItems) {
            return (
                <Link href={href} className="flex gap-2 w-full justify-between items-center py-2 px-2 hover:cursor-pointer hover:bg-gray-50 rounded transition-colors">
                    {children}
                </Link>
            );
        }
        return (
            <div
                className="flex gap-2 w-full justify-between items-center py-2 px-2 hover:cursor-pointer hover:bg-gray-50 rounded transition-colors"
                onClick={toggleMenu}
            >
                {children}
            </div>
        );
    };

    return (
        <div>
            <ContentWrapper>
                <div className="flex items-center gap-2">
                    {icon}
                    <p className="text-sm">{label}</p>
                </div>

                {(badge || hasSubItems) && (
                    <div className="flex items-center gap-2">
                        {badge && (
                            <p className="text-xs bg-gray-500 text-white p-[3px] px-[6px] rounded-full">
                                {badge}
                            </p>
                        )}
                        {hasSubItems && (
                            <FaAngleDown 
                                className={`text-sm transition-transform duration-200 ${isOpen ? 'rotate-180' : 'rotate-0'}`} 
                            />
                        )}
                    </div>
                )}
            </ContentWrapper>

            {/* Sub Items */}
            {hasSubItems && (
                <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-100 opacity-100' : 'max-h-0 opacity-0'}`}>
                    <div className="pl-7 space-y-1 mt-1">
                        {subItems.map((subItem) => {
                            const SubItemContent = (
                                <div className="flex items-center justify-between gap-2 py-1.5 px-2 hover:cursor-pointer hover:bg-gray-50 rounded transition-colors">
                                    <p className="text-sm text-gray-600">{subItem.label}</p>
                                    {subItem.badge && (
                                        <p className="text-xs bg-gray-500 text-white p-[3px] px-[6px] rounded-full">
                                            {subItem.badge}
                                        </p>
                                    )}
                                </div>
                            );

                            if (subItem.href) {
                                return (
                                    <Link 
                                        key={subItem.id}
                                        href={subItem.href}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            subItem.onClick?.();
                                        }}
                                    >
                                        {SubItemContent}
                                    </Link>
                                );
                            }

                            return (
                                <div 
                                    key={subItem.id}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        subItem.onClick?.();
                                    }}
                                >
                                    {SubItemContent}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
