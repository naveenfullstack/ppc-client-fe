"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Editor from "@monaco-editor/react";
import { MdContentCopy } from "react-icons/md";
import { MdSave } from "react-icons/md";

interface CodeState {
    html: string;
    css: string;
    js: string;
}

const CodeEditorPopup: React.FC = () => {
    const [activeTab, setActiveTab] = useState<"html" | "css" | "js">("html");
    const [currentCode, setCurrentCode] = useState<CodeState>({
        html: "",
        css: "",
        js: "",
    });
    const [pendingCode, setPendingCode] = useState<CodeState>({
        html: "",
        css: "",
        js: "",
    });
    const [copied, setCopied] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const editorRef = useRef<any>(null);
    const decorationsRef = useRef<string[]>([]);

    // Calculate line diff and apply decorations
    const updateDecorations = useCallback(() => {
        if (!editorRef.current) return;

        const editor = editorRef.current;
        const currentText = currentCode[activeTab];
        const pendingText = pendingCode[activeTab];

        if (currentText === pendingText) {
            // No changes - clear decorations
            decorationsRef.current = editor.deltaDecorations(decorationsRef.current, []);
            return;
        }

        const currentLines = currentText.split("\n");
        const pendingLines = pendingText.split("\n");
        const newDecorations: any[] = [];

        // Compare only lines that exist in both versions
        const minLines = Math.min(currentLines.length, pendingLines.length);

        // Check modified lines
        for (let i = 0; i < minLines; i++) {
            if (currentLines[i] !== pendingLines[i]) {
                newDecorations.push({
                    range: { startLineNumber: i + 1, startColumn: 1, endLineNumber: i + 1, endColumn: 1 },
                    options: {
                        isWholeLine: true,
                        marginClassName: "decoration-margin-modified",
                    },
                });
            }
        }

        // Check added lines
        if (pendingLines.length > currentLines.length) {
            for (let i = minLines; i < pendingLines.length; i++) {
                newDecorations.push({
                    range: { startLineNumber: i + 1, startColumn: 1, endLineNumber: i + 1, endColumn: 1 },
                    options: {
                        isWholeLine: true,
                        marginClassName: "decoration-margin-added",
                    },
                });
            }
        }

        // Check removed lines
        if (currentLines.length > pendingLines.length) {
            for (let i = minLines; i < currentLines.length; i++) {
                newDecorations.push({
                    range: { startLineNumber: i + 1, startColumn: 1, endLineNumber: i + 1, endColumn: 1 },
                    options: {
                        isWholeLine: true,
                        marginClassName: "decoration-margin-removed",
                    },
                });
            }
        }

        // Apply decorations
        decorationsRef.current = editor.deltaDecorations(decorationsRef.current, newDecorations);
    }, [currentCode, pendingCode, activeTab]);

    // Load code and listen for messages from parent window
    useEffect(() => {
        // Try to load from sessionStorage first
        const storedCode = sessionStorage.getItem("editorCode");
        if (storedCode) {
            try {
                const code = JSON.parse(storedCode);
                setCurrentCode(code);
                setPendingCode(code);
            } catch (error) {
                console.error("Failed to load code from sessionStorage:", error);
            }
        }

        // Listen for messages from parent window
        const handleMessage = (event: MessageEvent) => {
            // Verify origin
            if (event.origin !== window.location.origin) return;

            if (event.data.type === "INIT_CODE") {
                setCurrentCode(event.data.code);
                setPendingCode(event.data.code);
                sessionStorage.setItem("editorCode", JSON.stringify(event.data.code));
            } else if (event.data.type === "CODE_UPDATED") {
                // Update code when breakpoint or other changes are made in main editor
                setCurrentCode(event.data.code);
                setPendingCode(event.data.code);
                sessionStorage.setItem("editorCode", JSON.stringify(event.data.code));
            }
        };

        window.addEventListener("message", handleMessage);
        return () => window.removeEventListener("message", handleMessage);
    }, []);

    // Handle code changes - local state only, no parent updates
    const handleEditorChange = useCallback((value: string | undefined) => {
        if (!value) return;

        const updatedPendingCode = {
            ...pendingCode,
            [activeTab]: value,
        };

        setPendingCode(updatedPendingCode);
    }, [pendingCode, activeTab]);

    // Update decorations when code changes
    useEffect(() => {
        updateDecorations();
    }, [pendingCode, activeTab, updateDecorations]);

    // Handle save - send updates to parent window
    const handleSave = useCallback(() => {
        setIsSaving(true);

        // Update current code
        setCurrentCode(pendingCode);

        // Save to sessionStorage
        sessionStorage.setItem("editorCode", JSON.stringify(pendingCode));

        // Send all changes to parent window
        Object.entries(pendingCode).forEach(([type, value]) => {
            if (type !== activeTab || value !== currentCode[type as keyof CodeState]) {
                if (window.opener && !window.opener.closed) {
                    window.opener.postMessage(
                        {
                            type: "CODE_CHANGED",
                            codeType: type,
                            value: value,
                        },
                        window.location.origin
                    );
                }
            }
        });

        // Clear decorations after save
        if (editorRef.current) {
            decorationsRef.current = editorRef.current.deltaDecorations(decorationsRef.current, []);
        }

        // Visual feedback
        setTimeout(() => setIsSaving(false), 500);
    }, [pendingCode, currentCode, activeTab]);

    // Handle keyboard shortcut Ctrl+S or Cmd+S
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "s") {
                e.preventDefault();
                handleSave();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [handleSave]);

    const handleCopy = () => {
        navigator.clipboard.writeText(pendingCode[activeTab]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleEditorMount = (editor: any) => {
        editorRef.current = editor;
        updateDecorations();
    };

    const tabs = [
        { id: "html" as const, label: "HTML" },
        { id: "css" as const, label: "CSS" },
        { id: "js" as const, label: "JavaScript" },
    ];

    return (
        <div className="h-screen w-full bg-black/95 flex flex-col pt-1">

            {/* Tabs and Controls */}
            <div className="flex justify-between items-center border-b border-gray-600 px-4 ">
                <div className="h-[40px] flex gap-2 items-center">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`text-xs font-medium transition-all px-6 pb-2 border-b-2 ${activeTab === tab.id
                                ? "text-white border-purple-500"
                                : "text-gray-400 border-transparent hover:text-gray-300"
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="flex gap-2 items-center">
                    <button
                        onClick={handleCopy}
                        className={`flex items-center gap-2 text-xs px-3 py-1 rounded transition-all ${copied
                            ? "bg-green-500 text-white"
                            : "bg-blue-500 text-white hover:bg-blue-600"
                            }`}
                        title="Copy code"
                    >
                        <MdContentCopy className="text-sm" />
                        {copied ? "Copied!" : "Copy"}
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className={`flex items-center gap-2 text-xs px-3 py-1 rounded transition-all ${isSaving
                            ? "bg-green-500 text-white"
                            : "bg-purple-500 text-white hover:bg-purple-600"
                            } font-medium`}
                        title="Save (Ctrl+S)"
                    >
                        <MdSave className="text-sm" />
                        {isSaving ? "Saved!" : "Save"}
                    </button>
                </div>
            </div>

            {/* Code Editor */}
            <div className="flex-1 overflow-hidden">
                <style>{`
                    .decoration-line-added {
                        background-color: rgba(88, 166, 255, 0.1);
                        border-left: 3px solid #58a6ff;
                    }
                    .decoration-line-modified {
                        background-color: rgba(79, 161, 79, 0.1);
                        border-left: 3px solid #4fa14f;
                    }
                    .decoration-line-removed {
                        background-color: rgba(248, 81, 73, 0.1);
                        border-left: 3px solid #f85149;
                    }
                    .decoration-margin-added {
                        background-color: #58a6ff;
                        width: 3px !important;
                    }
                    .decoration-margin-modified {
                        background-color: #4fa14f;
                        width: 3px !important;
                    }
                    .decoration-margin-removed {
                        background-color: #f85149;
                        width: 3px !important;
                    }
                `}</style>
                <Editor
                    height="100%"
                    language={
                        activeTab === "html"
                            ? "html"
                            : activeTab === "css"
                                ? "css"
                                : "javascript"
                    }
                    value={pendingCode[activeTab]}
                    onChange={(value) => handleEditorChange(value)}
                    onMount={handleEditorMount}
                    theme="vs-dark"
                    options={{
                        minimap: { enabled: true, size: "proportional", maxColumn: 120 },
                        fontSize: 13,
                        lineNumbers: "on",
                        scrollBeyondLastLine: false,
                        wordWrap: "on",
                        automaticLayout: true,
                        readOnly: false,
                        formatOnPaste: true,
                        formatOnType: true,
                        autoClosingBrackets: "always",
                        autoClosingQuotes: "always",
                    }}
                />
            </div>
        </div>
    );
};

export default CodeEditorPopup;
