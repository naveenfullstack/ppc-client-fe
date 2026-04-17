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
    const [currentCode, setCurrentCode] = useState<CodeState>({
        html: "",
        css: "",
        js: "",
    });
    const [pendingCode, setPendingCode] = useState("");
    const [copied, setCopied] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const editorRef = useRef<any>(null);

    // Helper function to clean HTML body content
    // Only removes nested body/script tags from BODY content, NOT head/style tags
    const cleanHTML = (html: string): string => {
        // Only remove nested body tags and script tags from body content
        // DO NOT remove <style> tags as they might be legitimate content
        html = html.replace(/<script[\s\S]*?<\/script>/g, "").trim();
        html = html.replace(/<\/?body\s*>/gi, "").trim();
        return html;
    };

    // Generate combined code view
    const getCombinedCode = (): string => {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Exported Page</title>
    <!-- Tailwind CSS -->
    <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"><\/script>
    <style>
${currentCode.css ? currentCode.css.split('\n').map(line => `        ${line}`).join('\n') : '        /* Add your custom CSS here */'}
    </style>
</head>
<body>
${currentCode.html ? currentCode.html.split('\n').map(line => `    ${line}`).join('\n') : '    <!-- Add your HTML here -->'}

    <script>
${currentCode.js ? currentCode.js.split('\n').map(line => `        ${line}`).join('\n') : '        // Add your JavaScript here'}
    <\/script>
</body>
</html>`;
    };

    // Parse combined code back into HTML, CSS, JS
    const parseCombinedCode = (code: string): CodeState => {
        // Extract styles from <head><style>
        const styleMatch = code.match(/<head\s*>[\s\S]*?<style\s*>([\s\S]*?)<\/style>/i);
        // Extract body content
        const bodyMatch = code.match(/<body\s*>([\s\S]*?)<\/body>/i);
        // Extract scripts (prefer ones NOT inside body, then fall back to any)
        const scriptMatch = code.match(/<\/body>\s*<script\s*>([\s\S]*?)<\/script>/i) || 
                            code.match(/<script\s*>([\s\S]*?)<\/script>/i);

        let html = bodyMatch ? bodyMatch[1].trim() : "";
        const css = styleMatch ? styleMatch[1].trim() : "";
        const js = scriptMatch ? scriptMatch[1].trim() : "";

        // Clean up HTML - only remove nested body tags and script tags
        // Preserve any inline <style> tags or style attributes in the HTML
        html = cleanHTML(html);

        console.log('📝 Parsed code:', { 
            htmlLength: html.length, 
            cssLength: css.length, 
            jsLength: js.length 
        });

        return { html, css, js };
    };

    // Load code and listen for messages from parent window
    useEffect(() => {
        // Try to load from sessionStorage first
        const storedCode = sessionStorage.getItem("editorCode");
        if (storedCode) {
            try {
                const code = JSON.parse(storedCode);
                // DO NOT clean the stored HTML - it should already be clean body content
                // Only sanitize if it contains the full document structure
                if (code.html.includes('<html') || code.html.includes('<!DOCTYPE')) {
                    code.html = cleanHTML(code.html);
                }
                console.log('✅ Loaded code from sessionStorage:', { 
                    htmlLength: code.html.length, 
                    cssLength: code.css?.length || 0 
                });
                setCurrentCode(code);
            } catch (error) {
                console.error("Failed to load code from sessionStorage:", error);
            }
        }

        // Listen for messages from parent window
        const handleMessage = (event: MessageEvent) => {
            // Verify origin
            if (event.origin !== window.location.origin) return;

            if (event.data.type === "INIT_CODE") {
                const code = event.data.code;
                // Only clean if full document structure is detected
                if (code.html.includes('<html') || code.html.includes('<!DOCTYPE')) {
                    code.html = cleanHTML(code.html);
                }
                console.log('📥 Received INIT_CODE message:', { 
                    htmlLength: code.html.length, 
                    cssLength: code.css?.length || 0 
                });
                setCurrentCode(code);
                sessionStorage.setItem("editorCode", JSON.stringify(code));
            } else if (event.data.type === "CODE_UPDATED") {
                // Update code when breakpoint or other changes are made in main editor
                const code = event.data.code;
                if (code.html.includes('<html') || code.html.includes('<!DOCTYPE')) {
                    code.html = cleanHTML(code.html);
                }
                console.log('🔄 Received CODE_UPDATED message:', { 
                    htmlLength: code.html.length, 
                    cssLength: code.css?.length || 0 
                });
                setCurrentCode(code);
                sessionStorage.setItem("editorCode", JSON.stringify(code));
            }
        };

        window.addEventListener("message", handleMessage);
        return () => window.removeEventListener("message", handleMessage);
    }, []);

    // Handle code changes - update pending combined code
    const handleEditorChange = useCallback((value: string | undefined) => {
        if (!value) return;
        setPendingCode(value);
    }, []);

    // Handle save - parse combined code and send updates to parent window
    const handleSave = useCallback(() => {
        setIsSaving(true);

        // Parse the combined code
        const parsed = parseCombinedCode(pendingCode);

        // Ensure CSS is preserved - if not in parsed, use current CSS
        if (!parsed.css && currentCode.css) {
            parsed.css = currentCode.css;
            console.log('✅ Preserved CSS from previous state:', parsed.css.length, 'characters');
        }

        console.log('💾 Saving code:', { 
            htmlLength: parsed.html.length, 
            cssLength: parsed.css.length, 
            jsLength: parsed.js.length 
        });

        // Update current code
        setCurrentCode(parsed);

        // Save to sessionStorage
        sessionStorage.setItem("editorCode", JSON.stringify(parsed));

        // Send all changes to parent window
        Object.entries(parsed).forEach(([type, value]) => {
            if (value !== currentCode[type as keyof CodeState]) {
                if (window.opener && !window.opener.closed) {
                    console.log(`📤 Sending ${type} to parent window (${(value as string).length} characters)`);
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

        // Visual feedback
        setTimeout(() => setIsSaving(false), 500);
    }, [pendingCode, currentCode]);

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

    // Initialize pending code when current code changes
    useEffect(() => {
        setPendingCode(getCombinedCode());
    }, [currentCode]);

    const handleCopy = () => {
        navigator.clipboard.writeText(pendingCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleEditorMount = (editor: any) => {
        editorRef.current = editor;
    };

    const tabs = [
        { id: "html" as const, label: "HTML" },
        { id: "css" as const, label: "CSS" },
        { id: "js" as const, label: "JavaScript" },
    ];

    return (
        <div className="h-screen w-full bg-black/95 flex flex-col pt-1">

            {/* Header and Controls */}
            <div className="flex justify-between items-center border-b border-gray-600 px-4 py-2">
                <div>
                    <span className="text-xs font-medium text-gray-300">Complete Code</span>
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
                <Editor
                    height="100%"
                    language="html"
                    value={pendingCode}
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
