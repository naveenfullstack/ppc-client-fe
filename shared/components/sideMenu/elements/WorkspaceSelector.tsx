"use client";

import { FaAngleDown } from "react-icons/fa6";
import { IoMdAdd } from "react-icons/io";
import { useState } from "react";

interface WorkspaceItem {
    id: string;
    name: string;
    image?: string;
    logoUrl?: string;
}

interface WorkspaceSelectorProps {
    currentWorkspace: WorkspaceItem;
    workspaces?: WorkspaceItem[];
    onWorkspaceChange?: (workspace: WorkspaceItem) => void;
    onAddNew?: () => void;
}

export default function WorkspaceSelector({ 
    currentWorkspace, 
    workspaces = [],
    onWorkspaceChange,
    onAddNew 
}: WorkspaceSelectorProps) {
    const [isOpen, setIsOpen] = useState(false);

    const toggleDropdown = () => {
        setIsOpen(!isOpen);
    };

    const handleWorkspaceClick = (workspace: WorkspaceItem) => {
        onWorkspaceChange?.(workspace);
        setIsOpen(false);
    };

    return (
        <div className="relative">
            <div
                className="flex gap-3 w-full border p-2 rounded border-black/15 hover:cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={toggleDropdown}
            >
                {currentWorkspace.logoUrl ? (
                    <div className="relative w-9 h-9 rounded flex-shrink-0 bg-gray-300/50">
                        <img src={currentWorkspace.logoUrl} alt={currentWorkspace.name} className="w-full h-full rounded object-cover" />
                    </div>
                ) : (
                    <div className="bg-gray-300 w-9 h-9 rounded flex-shrink-0"></div>
                )}
                <div className="flex items-center justify-between w-full">
                    <div>
                        <p className="text-xs text-gray-700">Workspace</p>
                        <p className="text-sm text-black font-bold">{currentWorkspace.name}</p>
                    </div>
                    <FaAngleDown className={`transition-transform duration-200 text-gray-700 ${isOpen ? 'rotate-180' : 'rotate-0'}`} />
                </div>
            </div>

            {/* Drop Down */}
            {isOpen && (
                <div className="border p-2 rounded border-black/15 bg-white absolute top-16 w-full space-y-1 text-gray-700 shadow-lg z-10">
                    {workspaces.map((workspace) => (
                        <div 
                            key={workspace.id}
                            className="flex gap-3 w-full items-center hover:cursor-pointer hover:bg-gray-50 p-1 rounded transition-colors"
                            onClick={() => handleWorkspaceClick(workspace)}
                        >
                            {workspace.logoUrl ? (
                                <div className="relative w-6 h-6 rounded flex-shrink-0 bg-gray-300/50">
                                    <img src={workspace.logoUrl} alt={workspace.name} className="w-full h-full rounded object-cover" />
                                </div>
                            ) : (
                                <div className="bg-gray-300 w-6 h-6 rounded flex-shrink-0"></div>
                            )}
                            <p className="text-sm">{workspace.name}</p>
                        </div>
                    ))}

                    <div 
                        className="flex gap-3 w-full items-center py-1 hover:cursor-pointer hover:bg-gray-50 p-1 rounded transition-colors"
                        onClick={onAddNew}
                    >
                        <IoMdAdd className="text-lg" />
                        <p className="text-sm">Add new workspace</p>
                    </div>
                </div>
            )}
        </div>
    );
}
