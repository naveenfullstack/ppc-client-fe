"use client";

import React, { useState, FC } from "react";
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
}

const CodeExport: FC<CodeExportProps> = ({ code, onClose }) => {
    const [activeTab, setActiveTab] = useState<"html" | "css" | "js">("html");
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        const codeToCopy = code[activeTab];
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
${code.html}
    <script src="script.js"><\/script>
</body>
</html>`;

        // Create blob files
        const htmlBlob = new Blob([fullHtml], { type: "text/html" });
        const cssBlob = new Blob([code.css], { type: "text/css" });
        const jsBlob = new Blob([code.js], { type: "text/javascript" });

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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-black/80 rounded p-4 w-full max-w-5xl h-[700px] flex flex-col">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-md text-white font-semibold">Code</h3>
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

                {/* Tabs */}
                <div className="flex gap-2 mb-4 border-b border-gray-600">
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
                        value={code[activeTab]}
                        theme="vs-dark"
                        options={{
                            minimap: { enabled: false },
                            fontSize: 12,
                            lineNumbers: "on",
                            scrollBeyondLastLine: false,
                            wordWrap: "on",
                            automaticLayout: true,
                            readOnly: true,
                        }}
                    />
                </div>

                <div className="flex justify-end gap-2 mt-4">
                    <button
                        onClick={onClose}
                        className="bg-gray-600 text-white text-xs px-4 py-1 rounded hover:bg-gray-700"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CodeExport;
