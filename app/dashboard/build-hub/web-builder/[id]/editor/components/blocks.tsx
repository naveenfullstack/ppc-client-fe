"use client";

import { useState, useEffect } from "react";
import { GoPlus } from "react-icons/go";

export default function BlocksTab({ editor }: { editor?: any }) {
    const [searchTerm, setSearchTerm] = useState("");
    const [blocksContainer, setBlocksContainer] = useState<HTMLElement | null>(null);

    useEffect(() => {
        // Get the GrapesJS blocks container
        const container = document.getElementById("gjs-block-manager");
        if (container) {
            setBlocksContainer(container);
        }
    }, [editor]);

    useEffect(() => {
        if (!blocksContainer) return;

        // Filter blocks based on search term
        const blocks = blocksContainer.querySelectorAll(".gjs-block");
        blocks.forEach((block: Element) => {
            const text = (block.textContent || "").toLowerCase();
            const matches = text.includes(searchTerm.toLowerCase());
            (block as HTMLElement).style.display = matches ? "flex" : "none";
        });
    }, [searchTerm, blocksContainer]);

    return (
        <>
            <div className="flex items-center justify-between border-b border-white/15 pb-2 px-2">
                <div><p className="text-xs font-semibold text-white">Blocks Library</p></div>
                <div className="flex items-center gap-1 text-white/60 hover:text-white cursor-pointer">
                    <GoPlus />
                </div>
            </div>

            <div className="p-2 border-b border-white/15">
                <input
                    placeholder="Search blocks..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="border outline-none rounded text-xs w-full p-2 py-1 bg-white/5 border-white/15 text-white placeholder-white/40 focus:border-purple-400/50"
                />
            </div>

            {/* GrapesJS BlockManager container */}
            <div
                id="gjs-block-manager"
                className="overflow-y-auto max-w-[220px] h-[calc(100vh-220px)] p-2"
                style={{
                    scrollbarWidth: "thin",
                    scrollbarColor: "rgba(255,255,255,0.2) transparent",
                }}
            />

        </>
    );
}