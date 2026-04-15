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
    subItems?: SubMenuItem[];
    isActive?: boolean;
    shouldOpenSubItems?: boolean;
}

interface MenuItemProps {
    icon?: ReactNode;
    label: string;
    href?: string;
    badge?: string | number;
    subItems?: SubMenuItem[];
    onClick?: () => void;
    level?: number;
    isActive?: boolean;
    shouldOpenSubItems?: boolean;
}

export default function MenuItem({
    icon,
    label,
    href,
    badge,
    subItems,
    onClick,
    level = 0,
    isActive = false,
    shouldOpenSubItems = false
}: MenuItemProps) {
    const [isOpen, setIsOpen] = useState(shouldOpenSubItems);

    const toggleMenu = () => {
        if (subItems && subItems.length > 0) {
            setIsOpen(!isOpen);
        } else if (onClick) {
            onClick();
        }
    };

    const hasSubItems = subItems && subItems.length > 0;

    // Determine styling based on level
    const getLevelStyles = () => {
        switch (level) {
            case 0: // Top level
                return {
                    wrapper: "py-2 px-2",
                    text: "text-sm",
                    gap: "gap-2",
                    border: ""
                };
            case 1: // Second level
                return {
                    wrapper: "py-1.5 pl-10 pr-2",
                    text: "text-sm",
                    gap: "gap-2",
                    border: ""
                };
            case 2: // Third level
                return {
                    wrapper: "py-1 pl-12 pr-2",
                    text: "text-xs",
                    gap: "gap-1.5",
                    border: ""
                };
            default:
                return {
                    wrapper: "pl-16 py-1 pr-2",
                    text: "text-xs",
                    gap: "gap-2",
                    border: ""
                };
        }
    };

    const styles = getLevelStyles();

    const ContentWrapper = ({ children }: { children: ReactNode }) => {
        const activeStyles = isActive ? 'text-blue-600' : '';
        if (href && !hasSubItems) {
            return (
                <Link
                    href={href}
                    className={`flex justify-between items-center ${styles.wrapper} hover:cursor-pointer hover:bg-gray-50 rounded transition-colors ${styles.border} ${activeStyles}`}
                >
                    {children}
                </Link>
            );
        }
        return (
            <div
                className={`flex justify-between items-center ${styles.wrapper} hover:cursor-pointer hover:bg-gray-50 rounded transition-colors ${styles.border} ${activeStyles}`}
                onClick={toggleMenu}
            >
                {children}
            </div>
        );
    };

    return (
        <div>
            <ContentWrapper>
                <div className={`flex items-center ${styles.gap}`}>
                    {icon && <span className="text-lg flex-shrink-0">{icon}</span>}
                    <p className={styles.text}>{label}</p>
                </div>

                {(badge || hasSubItems) && (
                    <div className="flex items-center gap-2">
                        {badge && (
                            <p className="text-xs bg-gray-500 text-white p-[3px] px-[6px] rounded-full flex-shrink-0">
                                {badge}
                            </p>
                        )}
                        {hasSubItems && (
                            <FaAngleDown
                                className={`text-xs transition-transform duration-200 flex-shrink-0 ${isOpen ? 'rotate-180' : 'rotate-0'}`}
                            />
                        )}
                    </div>
                )}
            </ContentWrapper>

            {/* Sub Items - Recursive Rendering */}
            {hasSubItems && (
                <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-200 opacity-100' : 'max-h-0 opacity-0'}`}>
                    <div className="space-y-0">
                        {subItems.map((subItem) => (
                            <MenuItem
                                key={subItem.id}
                                icon={undefined}
                                label={subItem.label}
                                href={subItem.href}
                                badge={subItem.badge}
                                subItems={subItem.subItems}
                                onClick={subItem.onClick}
                                level={level + 1}
                                isActive={subItem.isActive}
                                shouldOpenSubItems={subItem.shouldOpenSubItems}
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
