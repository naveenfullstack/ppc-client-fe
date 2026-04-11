"use client";

export const dynamic = "force-dynamic";

import { useState } from "react";
import "grapesjs/dist/css/grapes.min.css";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import "./styles.css";
import { IoDocumentTextOutline, IoLinkOutline } from "react-icons/io5";
import { GoPlus, GoDatabase, GoDownload } from "react-icons/go";
import {
    IoHomeOutline,
    IoLayersOutline,
    IoCopyOutline,
    IoImageOutline,
    IoChevronDownSharp,
    IoEyeOutline,
    IoCodeSlashOutline,
} from "react-icons/io5";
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
import RightPanel from "./components/rightPanel";
import LayersTab from "./components/layers";
import CodeImport from "./components/codeImport";
import CodeExport from "./components/codeExport";
import { formatAllCode } from "./utils/codeFormatter";

// Components
import BlocksTab from "./components/blocks";
import PagesTab from "./components/pages";

export default function WebsiteEditPage() {
    const [activeTab, setActiveTab] = useState("blocks");
    const [codeImportActive, setCodeImportActive] = useState(false);
    const [codeViewerActive, setCodeViewerActive] = useState(false);
    const [exportedCode, setExportedCode] = useState({
        html: "",
        css: "",
        js: "",
    });
    const [importedJS, setImportedJS] = useState("");

    // Block icons mapping - supports both React icons and SVG strings
    const blockIconMap = {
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
    };

    // Initialize GrapesJS editor using custom hook
    const editorRef = useGrapesJSEditor({ blockIconMap });

    // Handle code import
    const handleCodeImport = (code: string) => {
        if (editorRef.current) {
            try {
                const editor = editorRef.current;

                // Extract styles from <style> tag
                const styleMatch = code.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
                const styles = styleMatch ? styleMatch[1] : "";

                // Extract body content
                const bodyMatch = code.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
                const bodyContent = bodyMatch ? bodyMatch[1] : code;

                // Extract scripts from <script> tags
                const scriptRegex = /<script[^>]*>([\s\S]*?)<\/script>/gi;
                let scriptMatch;
                const scripts: string[] = [];
                while ((scriptMatch = scriptRegex.exec(code)) !== null) {
                    scripts.push(scriptMatch[1]);
                }

                // Store the combined JavaScript for re-export
                const combinedJS = scripts.join("\n\n");
                setImportedJS(combinedJS);

                // Add CSS to the editor
                if (styles.trim()) {
                    editor.setStyle(styles);
                }

                // Add HTML components to the editor
                editor.addComponents(bodyContent);

                // Execute scripts in the window context
                if (scripts.length > 0) {
                    scripts.forEach((script) => {
                        try {
                            // Execute script in global scope
                            const func = new Function(script);
                            func();
                            console.log("Script executed successfully");
                        } catch (err) {
                            console.error("Error executing script:", err);
                        }
                    });
                }
            } catch (error) {
                console.error("Error importing code:", error);
            }
        }
    };

    const handleCloseCodeImport = () => {
        setCodeImportActive(false);
    };

    const handleShowCode = async () => {
        if (editorRef.current) {
            try {
                // Get HTML from editor
                const html = editorRef.current.getHtml();
                // Get CSS from editor
                const css = editorRef.current.getCss();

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

                setExportedCode(formattedCode);
                setCodeViewerActive(true);
            } catch (error) {
                console.error("Error exporting code:", error);
            }
        }
    };

    return (
        <DashboardLayout menuHidden={true}>
            <div className="flex min-h-screen">
                {/* Icon sidebar */}
                <div className="p-2 bg-black/90 border-r border-white/15">
                    <div className="space-y-3">
                        <Link href="/dashboard/build-hub/web-builder">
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
                        <div className="text-xs border border-white/15 p-0.5 rounded px-2 flex items-center gap-2 cursor-pointer hover:bg-white/10">
                            <p>Desktop</p>
                            <IoChevronDownSharp />
                        </div>
                        <div className="flex items-center text-sm gap-4">
                            <IoEyeOutline
                                className="cursor-pointer hover:text-white"
                                title="Preview"
                            />
                            <IoCodeSlashOutline
                                onClick={handleShowCode}
                                className="cursor-pointer hover:text-white"
                                title="Code"
                            />
                            <GoDownload
                                onClick={() => setCodeImportActive(true)}
                                className="cursor-pointer hover:text-white"
                                title="Download"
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

                {/* Right panel — traits */}
                <RightPanel />

                {codeImportActive && (
                    <CodeImport
                        onClose={handleCloseCodeImport}
                        onImport={handleCodeImport}
                    />
                )}

                {codeViewerActive && (
                    <CodeExport
                        code={exportedCode}
                        onClose={() => setCodeViewerActive(false)}
                    />
                )}
            </div>
        </DashboardLayout>
    );
}
