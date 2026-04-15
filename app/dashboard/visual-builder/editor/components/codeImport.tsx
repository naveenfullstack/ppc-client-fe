import React from "react";
import Editor from "@monaco-editor/react";
import { IoMdClose } from "react-icons/io";

interface CodeImportProps {
    onClose: () => void;
    onImport: (code: string) => void;
}

export default function CodeImport({ onClose, onImport }: CodeImportProps) {
    const [code, setCode] = React.useState("");

    const handleImport = () => {
        if (code.trim()) {
            onImport(code);
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="flex flex-col w-full max-w-4xl h-[700px] p-4 bg-black/80 rounded">
                {/* Header */}
                <div className="flex justify-between items-center mb-1">
                    <h3 className="text-md font-semibold text-white">Import Code</h3>
                    <IoMdClose
                        onClick={onClose}
                        className="text-lg text-white cursor-pointer hover:text-gray-400"
                    />
                </div>

                {/* Description */}
                <p className="mb-4 text-xs text-gray-300">
                    Paste your HTML/CSS/JavaScript code below and click Import
                </p>

                {/* Code Editor */}
                <div className="flex-1 min-h-0 border border-gray-600 rounded overflow-hidden">
                    <Editor
                        height="100%"
                        defaultLanguage="html"
                        value={code}
                        onChange={(value) => setCode(value || "")}
                        theme="vs-dark"
                        options={{
                            autoIndent: "full",
                            automaticLayout: true,
                            fontSize: 12,
                            lineNumbers: "on",
                            minimap: { enabled: false },
                            scrollBeyondLastLine: false,
                            wordWrap: "on",
                        }}
                    />
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-2 mt-4">
                    <button
                        onClick={handleImport}
                        className="px-4 py-1 text-xs font-medium text-white bg-purple-500 rounded transition-all hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={!code.trim()}
                    >
                        Import
                    </button>
                </div>
            </div>
        </div>
    );
}
