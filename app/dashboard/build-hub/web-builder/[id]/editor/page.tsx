"use client";

export const dynamic = 'force-dynamic';

import { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";
import { createRoot } from "react-dom/client";
import grapesjs from "grapesjs";
import "grapesjs/dist/css/grapes.min.css";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import "./styles.css";
import { IoDocumentTextOutline } from "react-icons/io5";
import { GoPlus, GoDatabase, GoDownload } from "react-icons/go";
import { IoHomeOutline, IoLayersOutline, IoCopyOutline, IoImageOutline, IoChevronDownSharp, IoEyeOutline, IoCodeSlashOutline } from "react-icons/io5";
import { AiOutlineApi } from "react-icons/ai";
import { BsFiletypeCss, BsLayoutSidebarInset } from "react-icons/bs";
import { MdMenuOpen, MdGridOn, MdViewColumn, MdTitle } from "react-icons/md";
import { RiArrowGoBackFill, RiArrowGoForwardFill, RiFunctions, RiLink } from "react-icons/ri";
import { BiSolidMap } from "react-icons/bi";
import { MdOutlineVideoLibrary } from "react-icons/md";
import Link from "next/link";
import { templates, loadTemplates } from "./elements/templates";
import { registerAllBlocks, BLOCKS_CONFIG } from "./elements/blocks.config";

// Components
import BlocksTab from "./components/blocks";
import PagesTab from "./components/pages";

export default function WebsiteEditPage() {
    const editorRef = useRef<any>(null);
    const [activeTab, setActiveTab] = useState("blocks");

    useEffect(() => {
        if (!editorRef.current) {
            loadTemplates().then(() => {
                console.log('Templates loaded, initializing editor...');
                const editor = grapesjs.init({
                    container: "#gjs",
                    height: "100%",
                    width: "100%",
                    fromElement: false,
                    storageManager: false,
                    blockManager: {
                        appendTo: "#gjs-block-manager",
                    },
                    styleManager: {
                        appendTo: "#styles-container",
                    },
                    traitManager: {
                        appendTo: "#traits-container",
                    },
                    layerManager: {
                        appendTo: "#layers-container",
                    },
                    panels: { defaults: [] },
                });

            // ── Register all blocks with GrapesJS BlockManager ──────────────────
            registerAllBlocks(editor);

            // ── Inject React Icons into rendered blocks ───────────────────────────
            const blockIconMap: Record<string, React.ReactNode> = {
                col1: <MdGridOn />,
                col2: <MdViewColumn />,
                col3: <IoLayersOutline />,
                col23: <MdViewColumn />,
                text: <MdTitle />,
                paragraph: <IoDocumentTextOutline />,
                link: <RiLink />,
                linkbox: <RiLink />,
                image: <IoImageOutline />,
                imagebox: <IoImageOutline />,
                video: <MdOutlineVideoLibrary />,
                map: <BiSolidMap />,
            };

            // Wait for blocks to be rendered, then inject React Icons
            setTimeout(() => {
                const blockContainer = document.getElementById("gjs-block-manager");
                if (blockContainer) {
                    const blockElements = blockContainer.querySelectorAll(".gjs-block");
                    blockElements.forEach((blockEl: any) => {
                        const label = blockEl.querySelector(".gjs-block-label");
                        if (label && !blockEl.querySelector("svg")) {
                            const labelText = label.textContent?.toLowerCase() || "";
                            let iconElement: React.ReactNode = null;

                            // Match block by label text
                            if (labelText.includes("1 column")) iconElement = blockIconMap.col1;
                            else if (labelText.includes("2 columns")) iconElement = blockIconMap.col2;
                            else if (labelText.includes("3 columns")) iconElement = blockIconMap.col3;
                            else if (labelText.includes("2 col")) iconElement = blockIconMap.col23;
                            else if (labelText.includes("heading")) iconElement = blockIconMap.text;
                            else if (labelText === "text" || labelText.includes("text")) iconElement = blockIconMap.paragraph;
                            else if (labelText === "link") iconElement = blockIconMap.link;
                            else if (labelText.includes("link box")) iconElement = blockIconMap.linkbox;
                            else if (labelText === "image") iconElement = blockIconMap.image;
                            else if (labelText.includes("image box")) iconElement = blockIconMap.imagebox;
                            else if (labelText === "video") iconElement = blockIconMap.video;
                            else if (labelText === "map") iconElement = blockIconMap.map;

                            if (iconElement) {
                                const iconContainer = document.createElement("div");
                                iconContainer.style.width = "28px";
                                iconContainer.style.height = "28px";
                                iconContainer.style.marginBottom = "4px";
                                iconContainer.style.display = "flex";
                                iconContainer.style.alignItems = "center";
                                iconContainer.style.justifyContent = "center";
                                iconContainer.style.color = "currentColor";
                                iconContainer.style.fontSize = "24px";

                                blockEl.insertBefore(iconContainer, label);
                                const root = createRoot(iconContainer);
                                root.render(iconElement);
                            }
                        }
                    });
                }
            }, 500);

            // ── Undo / Redo keyboard shortcuts ───────────────────────────────────
            document.addEventListener("keydown", (e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "z") editor.UndoManager.undo();
                if ((e.ctrlKey || e.metaKey) && e.key === "y") editor.UndoManager.redo();
            });

            editorRef.current = editor;
            });
        }
    }, []);

    return (
        <DashboardLayout menuHidden={true}>
            <div className="flex min-h-screen">
                {/* Icon sidebar */}
                <div className="p-2 bg-black/90 border-r border-white/15">
                    <div className="space-y-3">
                        <Link href="/dashboard/build-hub/web-builder">
                            <div title="Go Back" className="duration-300 hover:bg-white/10 hover:cursor-pointer p-1 mb-3 rounded text-white/60">
                                <IoHomeOutline className="text-lg" />
                            </div>
                        </Link>
                        <div onClick={() => setActiveTab("blocks")} title="Blocks" className={`p-1 rounded cursor-pointer ${activeTab === "blocks" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}><GoPlus className="text-lg" /></div>
                        <div onClick={() => setActiveTab("pages")} title="Pages" className={`p-1 rounded cursor-pointer ${activeTab === "pages" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}><IoDocumentTextOutline className="text-lg" /></div>
                        <div onClick={() => setActiveTab("layers")} title="Layers" className={`p-1 rounded cursor-pointer ${activeTab === "layers" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}><IoLayersOutline className="text-lg" /></div>
                        <div onClick={() => setActiveTab("global-styles")} title="Global Styles" className={`p-1 rounded cursor-pointer ${activeTab === "global-styles" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}><BsFiletypeCss className="text-lg" /></div>
                        <div onClick={() => setActiveTab("api")} title="API" className={`p-1 rounded cursor-pointer ${activeTab === "api" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}><AiOutlineApi className="text-lg" /></div>
                        <div onClick={() => setActiveTab("components")} title="Components" className={`p-1 rounded cursor-pointer ${activeTab === "components" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}><IoCopyOutline className="text-lg" /></div>
                        <div onClick={() => setActiveTab("layouts")} title="Layouts" className={`p-1 rounded cursor-pointer ${activeTab === "layouts" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}><BsLayoutSidebarInset className="text-lg" /></div>
                        <div onClick={() => setActiveTab("databases")} title="Databases" className={`p-1 rounded cursor-pointer ${activeTab === "databases" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}><GoDatabase className="text-lg" /></div>
                        <div onClick={() => setActiveTab("assets")} title="Assets" className={`p-1 rounded cursor-pointer ${activeTab === "assets" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}><IoImageOutline className="text-lg" /></div>
                        <div onClick={() => setActiveTab("functions")} title="Functions" className={`p-1 rounded cursor-pointer ${activeTab === "functions" ? "bg-purple-400 text-white" : "hover:bg-white/10 text-white/60"}`}><RiFunctions className="text-lg" /></div>
                    </div>
                </div>

                {/* Left panel */}
                {activeTab && (
                    <div className="bg-black/90 min-w-[220px] text-white/60 p-1 px-0 py-2">
                        {activeTab === "blocks" && <BlocksTab editor={editorRef.current} />}
                        {activeTab === "pages" && <PagesTab />}
                        {activeTab === "layers" && (
                            <div>
                                <div className="flex items-center justify-between border-b border-white/15 pb-2 px-2 mb-2">
                                    <p className="text-xs font-semibold text-white">Layers</p>
                                </div>
                                <div id="layers-container" />
                            </div>
                        )}
                        {activeTab === "global-styles" && (
                            <div>
                                <div className="flex items-center justify-between border-b border-white/15 pb-2 px-2 mb-2">
                                    <p className="text-xs font-semibold text-white">Styles</p>
                                </div>
                                <div id="styles-container" />
                            </div>
                        )}
                    </div>
                )}

                {/* Canvas */}
                <div className="h-screen w-full flex flex-col">
                    {/* Toolbar */}
                    <div className="h-[33px] w-full bg-black/90 flex justify-between items-center px-3 text-white/60 shrink-0">
                        <MdMenuOpen className="cursor-pointer hover:text-white" onClick={() => setActiveTab(activeTab ? "" : "blocks")} />
                        <div className="text-xs border border-white/15 p-0.5 rounded px-2 flex items-center gap-2 cursor-pointer hover:bg-white/10">
                            <p>Desktop</p><IoChevronDownSharp />
                        </div>
                        <div className="flex items-center gap-3">
                            <IoEyeOutline className="cursor-pointer hover:text-white" title="Preview" />
                            <IoCodeSlashOutline className="cursor-pointer hover:text-white" title="Code" />
                            <GoDownload className="cursor-pointer hover:text-white" title="Download" />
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
                        </div>
                    </div>

                    {/* GrapesJS canvas */}
                    <div id="gjs" className="flex-1 w-full" />
                </div>

                {/* Right panel — traits */}
                <div className="bg-black/90 min-w-[220px]">
                    <div className="border-b border-white/15 pb-2 px-2 py-2">
                        <p className="text-xs font-semibold text-white">Properties</p>
                    </div>
                    <div id="traits-container" className="p-2" />
                </div>
            </div>
        </DashboardLayout>
    );
}