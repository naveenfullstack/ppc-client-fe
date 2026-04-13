"use client";

import React, { useState, FC, useCallback, useRef } from "react";
import Editor from "@monaco-editor/react";
import { IoMdClose } from "react-icons/io";
import { MdContentCopy, MdDownload } from "react-icons/md";

interface CodeExportProps {
    code: {
        html: string;
        css: string;
        js: string;
    };
    onClose: () => void;
    editorRef?: any;
    onCodeChange?: (type: "html" | "css" | "js", value: string) => void;
}

const CodeExport: FC<CodeExportProps> = ({ code, onClose, editorRef, onCodeChange }) => {
    const [activeTab, setActiveTab] = useState<"html" | "css" | "js">("html");
    const [copied, setCopied] = useState(false);
    const [currentCode, setCurrentCode] = useState(code);
    const debounceTimerRef = useRef<NodeJS.Timeout | undefined>(undefined);

    // Handle code changes with debouncing
    const handleEditorChange = useCallback(
        (value: string | undefined, type: "html" | "css" | "js") => {
            if (!value) return;

            // Update local state
            setCurrentCode((prev) => ({
                ...prev,
                [type]: value,
            }));

            // Clear previous timer
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }

            // Debounce the update to canvas (300ms)
            debounceTimerRef.current = setTimeout(() => {
                if (onCodeChange) {
                    onCodeChange(type, value);
                }
            }, 300);
        },
        [onCodeChange]
    );

    const handleCopy = () => {
        const codeToCopy = currentCode[activeTab];
        navigator.clipboard.writeText(codeToCopy);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleDownloadZip = async () => {
        // Create HTML file content
        const fullHtml = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Exported Page</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
${currentCode.html}
    <script src="script.js"><\/script>
</body>
</html>`;

        // Create blob files
        const htmlBlob = new Blob([fullHtml], { type: "text/html" });
        const cssBlob = new Blob([currentCode.css], { type: "text/css" });
        const jsBlob = new Blob([currentCode.js], { type: "text/javascript" });

        // Create download links
        const downloadFile = (blob: Blob, filename: string) => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        };

        // Download files
        downloadFile(htmlBlob, "index.html");
        downloadFile(cssBlob, "styles.css");
        downloadFile(jsBlob, "script.js");
    };

    const tabs = [
        { id: "html" as const, label: "HTML" },
        { id: "css" as const, label: "CSS" },
        { id: "js" as const, label: "JavaScript" },
    ];

    return (
        <div className="fixed z-50 bottom-0 w-full bg-black/80 rounded w-full h-[400px] flex flex-col">
            <div className="flex justify-between items-center p-4 pt-1 pl-0 py-0">
                {/* Tabs */}
                <div className="flex gap-2 mb-4 px-4 pl-1">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-4 py-2 text-xs font-medium transition-all flex items-center gap-2 ${activeTab === tab.id
                                ? "text-white border-b-2 border-purple-500"
                                : "text-gray-400 hover:text-gray-300"
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                <div className="flex gap-2 items-center">
                    <button
                        onClick={handleDownloadZip}
                        className={`flex items-center gap-2 text-xs px-3 py-1 rounded transition-all bg-purple-500 text-white hover:bg-purple-600`}
                    >
                        <MdDownload className="text-sm" />
                        Export to ZIP
                    </button>
                    <button
                        onClick={handleCopy}
                        className={`flex items-center gap-2 text-xs px-3 py-1 rounded transition-all ${copied
                            ? "bg-green-500 text-white"
                            : "bg-blue-500 text-white hover:bg-blue-600"
                            }`}
                    >
                        <MdContentCopy className="text-sm" />
                        {copied ? "Copied!" : "Copy"}
                    </button>
                    <IoMdClose
                        onClick={onClose}
                        className="text-white hover:text-gray-400 cursor-pointer text-lg ml-2"
                    />
                </div>
            </div>

            {/* Code Editor */}
            <div className="flex-1 border border-gray-600 rounded overflow-hidden min-h-0">
                <Editor
                    height="100%"
                    language={
                        activeTab === "html"
                            ? "html"
                            : activeTab === "css"
                                ? "css"
                                : "javascript"
                    }
                    value={currentCode[activeTab]}
                    onChange={(value) => handleEditorChange(value, activeTab)}
                    theme="vs-dark"
                    options={{
                        minimap: { enabled: false },
                        fontSize: 12,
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

export default CodeExport;
