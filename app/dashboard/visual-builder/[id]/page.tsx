"use client";

export const dynamic = "force-dynamic";

import { useState, useEffect, useRef, useMemo } from "react";
import "grapesjs/dist/css/grapes.min.css";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import "./styles.css";
import { IoDocumentTextOutline, IoLinkOutline } from "react-icons/io5";
import { GoPlus, GoDatabase } from "react-icons/go";
import { MdSend, MdOutlineAddCard } from "react-icons/md";
import {
    IoHomeOutline,
    IoLayersOutline,
    IoCopyOutline,
    IoImageOutline,
    IoEyeOutline,
    IoCodeSlashOutline,
} from "react-icons/io5";
import { IoMdAdd } from "react-icons/io";
import { AiOutlineApi } from "react-icons/ai";
import { BsFiletypeCss, BsLayoutSidebarInset } from "react-icons/bs";
import { MdMenuOpen } from "react-icons/md";
import {
    RiArrowGoBackFill,
    RiArrowGoForwardFill,
    RiFunctions,
} from "react-icons/ri";
import Link from "next/link";
import { BiSolidMap } from "react-icons/bi";
import { useGrapesJSEditor } from "./hook/useGrapesJSEditor";
import { TbSection } from "react-icons/tb";
import RightPanel from "./components/rightPanel/rightPanel";
import LayersTab from "./components/layers";
import { formatAllCode } from "./utils/codeFormatter";
import { prepareHtmlForGrapesJS } from "./utils/htmlSimpleParser";
import { LuVariable } from "react-icons/lu";

// Components
import BlocksTab from "./components/blocks";
import PagesTab from "./components/pages";
import BreakpointManager from "./components/BreakpointManager";

export default function WebsiteEditPage() {
    const [activeTab, setActiveTab] = useState("blocks");
    const [importedJS, setImportedJS] = useState("");
    const popupWindowRef = useRef<Window | null>(null);
    const fullCSSRef = useRef<string>(""); // Store CSS with breakpoints

    // Block icons mapping - supports both React icons and SVG strings
    // Memoized to prevent re-initialization of GrapesJS on every component render
    const blockIconMap = useMemo(() => ({
        col1: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="1"/></svg>',
        col2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="9" height="18" rx="1"/><rect x="12" y="3" width="9" height="18" rx="1"/><line x1="12" y1="3" x2="12" y2="21"/></svg>',
        col3: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="5.5" height="18" rx="1"/><rect x="9.25" y="3" width="5.5" height="18" rx="1"/><rect x="15.5" y="3" width="5.5" height="18" rx="1"/></svg>',
        col23:
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="7" height="18" rx="1"/><rect x="10" y="3" width="12" height="18" rx="1"/><line x1="10" y1="3" x2="10" y2="21"/></svg>',
        section: <TbSection />,
        divider:
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="3" y1="12" x2="21" y2="12"/></svg>',
        text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="15" y2="18"/></svg>',
        link: <IoLinkOutline />,
        image:
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/><path d="M21 15l-6-6-8 8" stroke-linejoin="round"/></svg>',
        video:
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="20" height="20" rx="2"/><path d="M8 12l6-4v8z" fill="currentColor" stroke="none"/></svg>',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2" stroke-linejoin="round"/></svg>',
        map: <BiSolidMap />,
    }), []);

    // Initialize GrapesJS editor using unified custom hook
    // Now returns both editor reference and selected component data
    const { editorRef, selectedData } = useGrapesJSEditor({ blockIconMap });

    // Listen for messages from popup code editor window
    useEffect(() => {
        const handlePopupMessage = (event: MessageEvent) => {
            // Verify origin for security
            if (event.origin !== window.location.origin) return;

            if (event.data.type === "CODE_CHANGED") {
                // Code changed from popup window - update canvas in real-time
                const { codeType, value } = event.data;
                handleCodeChange(codeType, value);
            } else if (event.data.type === "REQUEST_LATEST_CODE") {
                // Code editor is requesting the latest code - send current state
                if (editorRef.current && popupWindowRef.current && !popupWindowRef.current.closed) {
                    const html = editorRef.current.getHtml();
                    const css = fullCSSRef.current || editorRef.current.getCss();
                    const js = importedJS || `// Your JavaScript code here
// Initialize event listeners and interactive features

document.addEventListener('DOMContentLoaded', function() {
    // Add your custom JavaScript code below
    console.log('Page loaded');
});`;

                    formatAllCode(html, css, js).then((formattedCode) => {
                        popupWindowRef.current?.postMessage(
                            {
                                type: "CODE_UPDATED",
                                code: formattedCode,
                            },
                            window.location.origin
                        );
                    });
                }
            }
        };

        window.addEventListener("message", handlePopupMessage);
        return () => window.removeEventListener("message", handlePopupMessage);
    }, []);

    // Handle code import


    // Handle real-time code updates from the code editor
    const handleCodeChange = (type: "html" | "css" | "js", value: string) => {
        if (!editorRef.current) return;

        const editor = editorRef.current;

        try {
            if (type === "html") {
                // Parse and add the HTML as-is
                const { html, css } = prepareHtmlForGrapesJS(value);

                editor.setComponents("");
                if (css.trim()) {
                    editor.setStyle(css);
                }
                if (html.trim()) {
                    editor.addComponents(html);
                }
            } else if (type === "css") {
                // Direct CSS update
                editor.setStyle(value);
            } else if (type === "js") {
                // Store and execute JS
                setImportedJS(value);
                try {
                    const func = new Function(value);
                    func();
                } catch (err) {
                    console.error("Error executing JavaScript:", err);
                }
            }
        } catch (error) {
            console.error("Error updating canvas:", error);
        }
    };

    const handleShowCode = async () => {
        if (editorRef.current) {
            try {
                // Get HTML from editor
                const html = editorRef.current.getHtml();
                // Use stored CSS with breakpoints, or fall back to editor CSS
                const css = fullCSSRef.current || editorRef.current.getCss();

                // Use imported JS if available, otherwise use a template
                const js =
                    importedJS ||
                    `// Your JavaScript code here
// Initialize event listeners and interactive features

document.addEventListener('DOMContentLoaded', function() {
    // Add your custom JavaScript code below
    console.log('Page loaded');
});`;

                // Format all code automatically
                const formattedCode = await formatAllCode(html, css, js);

                // Store code in sessionStorage
                sessionStorage.setItem("editorCode", JSON.stringify(formattedCode));

                // Open popup window directly
                const popup = window.open(
                    "/dashboard/visual-builder/code-editor",
                    "codeEditor",
                    "width=1200,height=800,menubar=no,toolbar=no,location=no,status=no"
                );

                if (popup) {
                    // Store popup reference for later updates
                    popupWindowRef.current = popup;
                    // Send initial code to popup after it loads
                    setTimeout(() => {
                        popup.postMessage(
                            {
                                type: "INIT_CODE",
                                code: formattedCode,
                            },
                            window.location.origin
                        );
                    }, 500);
                }
            } catch (error) {
                console.error("Error exporting code:", error);
            }
        }
    };

    const handleAddBreakpoint = async (css: string) => {
        if (!editorRef.current) return;

        const editor = editorRef.current;

        // Get current CSS - use stored CSS first (has all breakpoints), fallback to editor CSS
        const currentCSS = fullCSSRef.current || editor.getCss() || "";

        console.log("📝 Current CSS (with breakpoints):", currentCSS);
        console.log("➕ New breakpoint CSS:", css);

        // Append new breakpoint CSS - this preserves all existing breakpoints
        const updatedCSS = currentCSS.trim() ? `${currentCSS}\n\n${css}` : css;

        console.log("🔄 Updated CSS with breakpoint:", updatedCSS);

        // Save full CSS to ref so it persists
        fullCSSRef.current = updatedCSS;

        try {
            // Get HTML from editor
            const html = editor.getHtml();

            // Use imported JS if available, otherwise use a template
            const js =
                importedJS ||
                `// Your JavaScript code here
// Initialize event listeners and interactive features

document.addEventListener('DOMContentLoaded', function() {
    // Add your custom JavaScript code below
    console.log('Page loaded');
});`;

            // Format all code automatically (same as handleShowCode)
            const formattedCode = await formatAllCode(html, updatedCSS, js);

            console.log("📦 Formatted code saved to sessionStorage - CSS includes breakpoint");

            // Store code in sessionStorage - this is what the code editor uses
            sessionStorage.setItem("editorCode", JSON.stringify(formattedCode));

            // Send updated code to popup if it's open
            if (popupWindowRef.current && !popupWindowRef.current.closed) {
                console.log("📤 Sending CODE_UPDATED to popup");
                popupWindowRef.current.postMessage(
                    {
                        type: "CODE_UPDATED",
                        code: formattedCode,
                    },
                    window.location.origin
                );
            } else {
                console.log("✅ Breakpoint saved to sessionStorage (code editor will show it when opened)");
            }
        } catch (error) {
            console.error("❌ Error adding breakpoint:", error);
        }
    };

    return (
        <DashboardLayout menuHidden={true}>
            <div className={`flex min-h-screen`}>
                {/* Icon sidebar */}
                <div className="p-2 bg-black/90 border-r border-white/15">
                    <div className="space-y-3">
                        <Link href="/dashboard/visual-builder">
                            <div
                                title="Go Back"
                                className="duration-300 hover:bg-white/10 hover:cursor-pointer p-1 mb-3 rounded text-white/60"
                            >
                                <IoHomeOutline className="text-lg" />
                            </div>
                        </Link>
                        <div
                            onClick={() => setActiveTab("blocks")}
                            title="Blocks"
                            className={`p-1 rounded cursor-pointer ${activeTab === "blocks" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}
                        >
                            <GoPlus className="text-lg" />
                        </div>
                        <div
                            onClick={() => setActiveTab("pages")}
                            title="Pages"
                            className={`p-1 rounded cursor-pointer ${activeTab === "pages" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}
                        >
                            <IoDocumentTextOutline className="text-lg" />
                        </div>
                        <div
                            onClick={() => setActiveTab("layers")}
                            title="Layers"
                            className={`p-1 rounded cursor-pointer ${activeTab === "layers" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}
                        >
                            <IoLayersOutline className="text-lg" />
                        </div>
                        <div
                            onClick={() => setActiveTab("global-styles")}
                            title="Global Styles"
                            className={`p-1 rounded cursor-pointer ${activeTab === "global-styles" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}
                        >
                            <BsFiletypeCss className="text-lg" />
                        </div>
                        <div
                            onClick={() => setActiveTab("api")}
                            title="API"
                            className={`p-1 rounded cursor-pointer ${activeTab === "api" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}
                        >
                            <AiOutlineApi className="text-lg" />
                        </div>
                        <div
                            onClick={() => setActiveTab("components")}
                            title="Components"
                            className={`p-1 rounded cursor-pointer ${activeTab === "components" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}
                        >
                            <IoCopyOutline className="text-lg" />
                        </div>
                        <div
                            onClick={() => setActiveTab("layouts")}
                            title="Layouts"
                            className={`p-1 rounded cursor-pointer ${activeTab === "layouts" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}
                        >
                            <BsLayoutSidebarInset className="text-lg" />
                        </div>
                        <div
                            onClick={() => setActiveTab("databases")}
                            title="Databases"
                            className={`p-1 rounded cursor-pointer ${activeTab === "databases" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}
                        >
                            <GoDatabase className="text-lg" />
                        </div>
                        <div
                            onClick={() => setActiveTab("assets")}
                            title="Assets"
                            className={`p-1 rounded cursor-pointer ${activeTab === "assets" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}
                        >
                            <IoImageOutline className="text-lg" />
                        </div>
                        <div
                            onClick={() => setActiveTab("functions")}
                            title="Functions"
                            className={`p-1 rounded cursor-pointer ${activeTab === "functions" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}
                        >
                            <RiFunctions className="text-lg" />
                        </div>
                        <div
                            onClick={() => setActiveTab("variables")}
                            title="Variables"
                            className={`p-1 rounded cursor-pointer ${activeTab === "variables" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}
                        >
                            <LuVariable className="text-lg" />
                        </div>
                    </div>
                </div>

                {/* Left panel */}
                {activeTab && (
                    <div className="bg-black/90 min-w-[220px] text-white/60 p-1 px-0 py-2 relative">
                        {activeTab && (
                            <div className={`${activeTab === "blocks" ? "" : "hidden"}`}>
                                <BlocksTab editor={editorRef.current} />
                            </div>
                        )}
                        {activeTab === "pages" && <PagesTab />}
                        {activeTab && (
                            <div className={`${activeTab === "layers" ? "" : "hidden"}`}>
                                <LayersTab />
                            </div>
                        )}
                        {activeTab && (
                            <div
                                className={`${activeTab === "global-styles" ? "" : "hidden"}`}
                            >
                                <div className="flex items-center justify-between border-b border-white/15 pb-2 px-2 mb-2">
                                    <p className="text-xs font-semibold text-white">Styles</p>
                                </div>
                                <div id="styles-container" className="max-w-[220px] text-xs" />
                            </div>
                        )}
                    </div>
                )}

                {/* Canvas */}
                <div className="h-screen w-full flex flex-col">
                    {/* Toolbar */}
                    <div className="h-[33px] w-full bg-black/90 flex justify-between items-center px-3 pr-0 text-white/60 shrink-0">
                        <MdMenuOpen
                            className="cursor-pointer hover:text-white"
                            onClick={() => setActiveTab(activeTab ? "" : "blocks")}
                        />
                        <BreakpointManager onAddBreakpoint={handleAddBreakpoint} />

                        <div className="flex items-center text-sm gap-4">
                            <Link href={`/dashboard/visual-builder/editor/preview`} target="_blank">
                                <IoEyeOutline
                                    className="cursor-pointer hover:text-white"
                                    title="Preview"
                                />
                            </Link>
                            <IoCodeSlashOutline
                                onClick={handleShowCode}
                                className="cursor-pointer hover:text-white"
                                title="Code"
                            />
                            <RiArrowGoBackFill
                                className="cursor-pointer hover:text-white"
                                title="Undo"
                                onClick={() => editorRef.current?.UndoManager.undo()}
                            />
                            <RiArrowGoForwardFill
                                className="cursor-pointer hover:text-white"
                                title="Redo"
                                onClick={() => editorRef.current?.UndoManager.redo()}
                            />
                            <button className="bg-purple-400 text-white px-3 py-0.5 rounded text-xs hover:bg-purple-500 duration-300 hover:cursor-pointer">
                                Publish
                            </button>
                        </div>
                    </div>

                    {/* GrapesJS canvas */}
                    <div id="gjs" className="flex-1 w-full" />
                </div>

                <div className="absolute bottom-4 w-full flex justify-center items-end z-50 gap-2">

                    <div className="bg-black/80 px-3 py-2 rounded-2xl text-white/80 flex items-end gap-2 text-xs max-w-[500px] w-full">

                        <IoMdAdd className="text-[18px] mb-[2px] hover:cursor-pointer shrink-0" />

                        <textarea
                            placeholder="Create your Website"
                            rows={1}
                            className="text-sm max-h-[150px] overflow-y-auto text-white/80 outline-none w-full bg-transparent resize-none overflow-hidden leading-5 max-h-[150px]"
                            onInput={(e) => {
                                const target = e.target as HTMLTextAreaElement;
                                target.style.height = "auto";
                                target.style.height = target.scrollHeight + "px";
                            }}
                        />

                        <MdSend className="text-[18px] mb-[2px] hover:cursor-pointer shrink-0" />

                    </div>

                    <button className="bg-black/80 h-fit px-3 py-2 rounded-full text-white/80 text-sm duration-300 hover:cursor-pointer flex items-center gap-2">
                        <MdOutlineAddCard className="text-[18px]" />
                        Components
                    </button>

                </div>

                {/* Right panel — traits */}
                <RightPanel selectedData={selectedData} editorRef={editorRef} />
            </div>
        </DashboardLayout>
    );
}
