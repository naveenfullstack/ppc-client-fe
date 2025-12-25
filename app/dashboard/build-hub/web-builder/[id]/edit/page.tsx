"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import grapesjs from "grapesjs";
import "grapesjs/dist/css/grapes.min.css";
import gjsBlocksBasic from "grapesjs-blocks-basic";
import { FaDesktop, FaTablet, FaMobile, FaUndo, FaRedo, FaTrash, FaCode, FaEye, FaArrowLeft, FaSave, FaRocket, FaCog } from "react-icons/fa";
import { renderToStaticMarkup } from "react-dom/server";
import {
    TbColumns1,
    TbColumns2,
    TbColumns3,
    TbLayoutSidebar,
    TbTypography,
    TbLink,
    TbPhoto,
    TbVideo,
    TbMap
} from "react-icons/tb";

export default function WebsiteEditPage() {
    const router = useRouter();
    const params = useParams();
    const editorRef = useRef<any>(null);
    const [activeTab, setActiveTab] = useState<"styles" | "traits" | "layers">("styles");

    useEffect(() => {
        if (!editorRef.current) {
            const editor = grapesjs.init({
                container: "#gjs",
                height: "100%",
                width: "100%",
                fromElement: true,
                storageManager: false,
                selectorManager: { componentFirst: true },
                blockManager: {
                    appendTo: "#blocks",
                },
                styleManager: {
                    appendTo: "#styles-container",
                    sectors: [
                        {
                            name: 'Layout',
                            open: false,
                            buildProps: ['display', 'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'align-content', 'order', 'flex-basis', 'flex-grow', 'flex-shrink', 'align-self', 'position', 'top', 'right', 'bottom', 'left', 'z-index', 'float', 'clear'],
                        },
                        {
                            name: 'Size',
                            open: false,
                            buildProps: ['width', 'height', 'min-width', 'min-height', 'max-width', 'max-height', 'margin', 'padding', 'box-sizing'],
                        },
                        {
                            name: 'Typography',
                            open: false,
                            buildProps: ['font-family', 'font-size', 'font-weight', 'letter-spacing', 'color', 'line-height', 'text-align', 'text-decoration', 'text-shadow'],
                        },
                        {
                            name: 'Background',
                            open: false,
                            buildProps: ['background-color', 'background-image', 'background-repeat', 'background-position', 'background-attachment', 'background-size'],
                        },
                        {
                            name: 'Borders',
                            open: false,
                            buildProps: ['border', 'border-radius', 'box-shadow'],
                        },
                        {
                            name: 'Effects',
                            open: false,
                            buildProps: ['opacity', 'cursor', 'overflow', 'transition', 'transform'],
                        },
                    ],
                },
                traitManager: {
                    appendTo: "#traits-container",
                },
                layerManager: {
                    appendTo: "#layers-container",
                },
                deviceManager: {
                    devices: [
                        { name: 'Desktop', width: '' },
                        { name: 'Tablet', width: '768px', widthMedia: '992px' },
                        { name: 'Mobile', width: '320px', widthMedia: '480px' },
                    ]
                },
                panels: { defaults: [] }, // Disable default panels
                plugins: [gjsBlocksBasic],
                pluginsOpts: {
                    gjsBlocksBasic: {
                        flexGrid: true,
                        stylePrefix: 'gjs-',
                    },
                },
            });

            // Add icons to blocks
            const bm = editor.BlockManager;
            const icons: Record<string, React.ReactElement> = {
                'column1': <TbColumns1 size={24} strokeWidth={1.5} className="linear-block-icon" />,
                'column2': <TbColumns2 size={24} strokeWidth={1.5} className="linear-block-icon" />,
                'column3': <TbColumns3 size={24} strokeWidth={1.5} className="linear-block-icon" />,
                'column3-7': <TbLayoutSidebar size={24} strokeWidth={1.5} className="linear-block-icon" />,
                'text': <TbTypography size={24} strokeWidth={1.5} className="linear-block-icon" />,
                'link': <TbLink size={24} strokeWidth={1.5} className="linear-block-icon" />,
                'image': <TbPhoto size={24} strokeWidth={1.5} className="linear-block-icon" />,
                'video': <TbVideo size={24} strokeWidth={1.5} className="linear-block-icon" />,
                'map': <TbMap size={24} strokeWidth={1.5} className="linear-block-icon" />,
            };

            const updateBlockIcon = (id: string) => {
                const block = bm.get(id);
                if (block && icons[id]) {
                    block.set({ media: renderToStaticMarkup(icons[id]) });
                }
            };

            // Listen for new blocks
            editor.on('block:add', (block: any) => {
                updateBlockIcon(block.get('id'));
            });

            // Custom styling for the editor inside the canvas
            editor.on('load', () => {
                const iframe = editor.Canvas.getFrameEl();
                if (iframe && iframe.contentWindow) {
                    const style = iframe.contentWindow.document.createElement('style');
                    style.innerHTML = `
                        body { background-color: #121212; color: #fff; }
                        * ::-webkit-scrollbar { width: 8px; }
                        * ::-webkit-scrollbar-track { background: #1e1e1e; }
                        * ::-webkit-scrollbar-thumb { background: #444; border-radius: 4px; }
                    `;
                    iframe.contentWindow.document.head.appendChild(style);
                }

                // Update existing blocks after load to ensure they override defaults
                setTimeout(() => {
                    Object.keys(icons).forEach(updateBlockIcon);
                }, 0);
            });

            // Handle device switching
            const deviceManager = editor.DeviceManager;
            const updateDevice = (device: string) => deviceManager.select(device);
            (window as any).updateDevice = updateDevice; // Expose for React buttons

            // Handle actions
            const undo = () => editor.UndoManager.undo();
            const redo = () => editor.UndoManager.redo();
            const clear = () => editor.runCommand('core:canvas-clear');
            const viewCode = () => editor.runCommand('core:open-code');
            const preview = () => editor.runCommand('core:preview');

            (window as any).editorActions = { undo, redo, clear, viewCode, preview };

            editorRef.current = editor;
        }
    }, []);

    return (
        <div className="flex flex-col h-screen bg-[#121212] text-white overflow-hidden font-sans text-xs">
            <style jsx global>{`
                /* Custom Scrollbar */
                ::-webkit-scrollbar {
                    width: 6px;
                    height: 6px;
                }
                ::-webkit-scrollbar-track {
                    background: #1e1e1e;
                }
                ::-webkit-scrollbar-thumb {
                    background: #333;
                    border-radius: 3px;
                }
                ::-webkit-scrollbar-thumb:hover {
                    background: #444;
                }

                /* GrapesJS Overrides for Dark Minimal Theme */
                .gjs-one-bg {
                    background-color: #1e1e1e;
                }
                .gjs-two-color {
                    color: #ddd;
                }
                .gjs-three-bg {
                    background-color: #2a2a2a;
                    color: #fff;
                }
                .gjs-four-color, .gjs-four-color-h:hover {
                    color: #3b82f6; /* Accent color */
                }
                
                /* Block Manager */
                .gjs-block {
                    width: calc(50% - 6px);
                    min-height: 60px;
                    padding: 8px;
                    margin: 3px;
                    border: 1px solid #333;
                    border-radius: 4px;
                    background-color: #252525;
                    color: #ccc;
                    box-shadow: none;
                    transition: all 0.2s;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                }
                .gjs-block:hover {
                    border-color: #3b82f6;
                    color: #fff;
                    background-color: #2a2a2a;
                }
                .gjs-block svg {
                    width: 24px;
                    height: 24px;
                    margin-bottom: 4px;
                }
                .linear-block-icon {
                    fill: none !important;
                    stroke: currentColor !important;
                    stroke-width: 1.5px !important;
                }
                .gjs-block-label {
                    font-size: 9px;
                    margin-top: 6px;
                    text-align: center;
                    width: 100%;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }
                .gjs-blocks-c {
                    padding: 10px;
                }
                .gjs-title {
                    background-color: #1e1e1e;
                    border-bottom: 1px solid #333;
                    font-size: 11px;
                    font-weight: 600;
                    letter-spacing: 0.5px;
                    padding: 8px 12px;
                    color: #aaa;
                }

                /* Style Manager */
                .gjs-sm-sector .gjs-sm-title {
                    background-color: #1e1e1e;
                    border-bottom: 1px solid #333;
                    font-size: 11px;
                    font-weight: 600;
                    padding: 8px 12px;
                    color: #aaa;
                }
                .gjs-sm-sector .gjs-sm-field {
                    background-color: transparent;
                }
                .gjs-field {
                    background-color: #2a2a2a;
                    border: 1px solid #333;
                    border-radius: 3px;
                    color: #fff;
                }
                .gjs-field input, .gjs-field select {
                    color: #fff;
                    font-size: 11px;
                }
                .gjs-field-color-picker {
                    background-color: #2a2a2a;
                }
                .gjs-input-holder {
                    color: #ccc;
                }
                
                /* Inputs & Selects */
                .gjs-field-select {
                    background-image: none; /* Remove default arrow if needed or style it */
                }
                
                /* Radio buttons in style manager */
                .gjs-radio-item-label {
                    border: 1px solid #333;
                    background-color: #252525;
                }
                .gjs-radio-item input:checked + .gjs-radio-item-label {
                    background-color: #3b82f6;
                    color: #fff;
                    border-color: #3b82f6;
                }

                /* Canvas */
                .gjs-cv-canvas {
                    background-color: #121212;
                    width: 100%;
                    height: 100%;
                    top: 0;
                }
            `}</style>

            {/* Header */}
            <div className="h-14 border-b border-[#333] bg-[#1e1e1e] flex items-center justify-between px-4 shrink-0 z-20">
                <div className="flex items-center gap-4">
                    <button onClick={() => router.push(`/dashboard/build-hub/web-builder/${params.id}`)} className="p-2 hover:bg-[#333] rounded-md text-gray-400 hover:text-white transition-colors">
                        <FaArrowLeft size={14} />
                    </button>
                    <div className="flex flex-col">
                        <span className="font-medium text-sm text-gray-200">My Website Project</span>
                        <span className="text-[10px] text-gray-500">Last saved: Just now</span>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <button className="flex items-center gap-2 px-3 py-1.5 bg-[#2a2a2a] hover:bg-[#333] border border-[#333] rounded text-gray-300 hover:text-white transition-colors">
                        <FaSave size={12} />
                        <span>Save Draft</span>
                    </button>
                    <button className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded font-medium transition-colors">
                        <FaRocket size={12} />
                        <span>Publish</span>
                    </button>
                    <div className="w-px h-6 bg-[#333] mx-1"></div>
                    <button className="p-2 hover:bg-[#333] rounded text-gray-400 hover:text-white transition-colors">
                        <FaCog size={14} />
                    </button>
                </div>
            </div>

            {/* Editor Workspace */}
            <div className="flex-1 flex overflow-hidden">
                {/* Left Sidebar - Blocks */}
                <div className="w-[240px] flex flex-col border-r border-[#333] bg-[#1e1e1e] shrink-0 z-10">
                    <div className="h-10 flex items-center px-4 border-b border-[#333] font-medium text-gray-300 uppercase tracking-wider text-[10px]">
                        Blocks
                    </div>
                    <div className="p-2">
                        <input
                            type="text"
                            placeholder="Search..."
                            className="w-full bg-[#2a2a2a] border border-[#333] rounded px-2 py-1.5 text-gray-300 focus:outline-none focus:border-[#3b82f6] text-xs"
                        />
                    </div>
                    <div id="blocks" className="flex-1 overflow-y-auto"></div>
                </div>

                {/* Main Content */}
                <div className="flex-1 flex flex-col relative min-w-0">
                    {/* Top Toolbar */}
                    <div className="h-12 border-b border-[#333] bg-[#1e1e1e] flex items-center justify-between px-4 shrink-0 z-10">
                        <div className="flex items-center space-x-4">
                            <div className="flex bg-[#2a2a2a] rounded p-0.5 border border-[#333]">
                                <button onClick={() => (window as any).updateDevice('Desktop')} className="p-1.5 hover:bg-[#333] rounded text-gray-400 hover:text-white transition-colors" title="Desktop">
                                    <FaDesktop size={12} />
                                </button>
                                <button onClick={() => (window as any).updateDevice('Tablet')} className="p-1.5 hover:bg-[#333] rounded text-gray-400 hover:text-white transition-colors" title="Tablet">
                                    <FaTablet size={12} />
                                </button>
                                <button onClick={() => (window as any).updateDevice('Mobile')} className="p-1.5 hover:bg-[#333] rounded text-gray-400 hover:text-white transition-colors" title="Mobile">
                                    <FaMobile size={12} />
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center space-x-3">
                            <button onClick={() => (window as any).editorActions.undo()} className="p-1.5 hover:bg-[#333] rounded text-gray-400 hover:text-white transition-colors" title="Undo">
                                <FaUndo size={12} />
                            </button>
                            <button onClick={() => (window as any).editorActions.redo()} className="p-1.5 hover:bg-[#333] rounded text-gray-400 hover:text-white transition-colors" title="Redo">
                                <FaRedo size={12} />
                            </button>
                            <div className="w-px h-4 bg-[#333] mx-2"></div>
                            <button onClick={() => (window as any).editorActions.clear()} className="p-1.5 hover:bg-[#333] rounded text-gray-400 hover:text-red-400 transition-colors" title="Clear Canvas">
                                <FaTrash size={12} />
                            </button>
                            <button onClick={() => (window as any).editorActions.viewCode()} className="p-1.5 hover:bg-[#333] rounded text-gray-400 hover:text-white transition-colors" title="View Code">
                                <FaCode size={12} />
                            </button>
                            <button onClick={() => (window as any).editorActions.preview()} className="p-1.5 hover:bg-[#333] rounded text-gray-400 hover:text-white transition-colors" title="Preview">
                                <FaEye size={12} />
                            </button>
                        </div>
                    </div>

                    {/* Canvas Area */}
                    <div className="flex-1 relative bg-[#121212] overflow-hidden">
                        <div id="gjs" className="h-full w-full"></div>
                    </div>
                </div>

                {/* Right Sidebar - Styles & Properties */}
                <div className="w-[280px] flex flex-col border-l border-[#333] bg-[#1e1e1e] shrink-0 z-10">
                    <div className="flex border-b border-[#333]">
                        <button
                            onClick={() => setActiveTab("styles")}
                            className={`flex-1 py-2.5 text-[10px] font-medium uppercase tracking-wider transition-colors ${activeTab === "styles" ? "text-[#3b82f6] border-b-2 border-[#3b82f6] bg-[#252525]" : "text-gray-400 hover:bg-[#252525] hover:text-gray-200"}`}
                        >
                            Styles
                        </button>
                        <button
                            onClick={() => setActiveTab("traits")}
                            className={`flex-1 py-2.5 text-[10px] font-medium uppercase tracking-wider transition-colors ${activeTab === "traits" ? "text-[#3b82f6] border-b-2 border-[#3b82f6] bg-[#252525]" : "text-gray-400 hover:bg-[#252525] hover:text-gray-200"}`}
                        >
                            Properties
                        </button>
                        <button
                            onClick={() => setActiveTab("layers")}
                            className={`flex-1 py-2.5 text-[10px] font-medium uppercase tracking-wider transition-colors ${activeTab === "layers" ? "text-[#3b82f6] border-b-2 border-[#3b82f6] bg-[#252525]" : "text-gray-400 hover:bg-[#252525] hover:text-gray-200"}`}
                        >
                            Layers
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        <div id="styles-container" className={activeTab === "styles" ? "block" : "hidden"}></div>
                        <div id="traits-container" className={activeTab === "traits" ? "block" : "hidden"}>
                            <div className="p-4 text-gray-400 text-center italic text-xs">Select an element to view properties</div>
                        </div>
                        <div id="layers-container" className={activeTab === "layers" ? "block" : "hidden"}></div>
                    </div>
                </div>
            </div>
        </div>
    );
}