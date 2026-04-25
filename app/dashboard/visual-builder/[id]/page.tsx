"use client";

export const dynamic = "force-dynamic";

import { useState, useEffect, useRef, useMemo } from "react";
import { useParams, useSearchParams } from "next/navigation";
import "grapesjs/dist/css/grapes.min.css";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import "./styles.css";
import Cookies from 'js-cookie';

// Icons
import { GoPlus, GoDatabase } from "react-icons/go";
import { IoHomeOutline, IoLayersOutline, IoCopyOutline, IoImageOutline, IoEyeOutline, IoCodeSlashOutline, IoDocumentTextOutline, IoLinkOutline } from "react-icons/io5";
import { AiOutlineApi } from "react-icons/ai";
import { BsFiletypeCss, BsLayoutSidebarInset } from "react-icons/bs";
import { MdMenuOpen, MdSend, MdOutlineAddCard } from "react-icons/md";
import { RiArrowGoBackFill, RiArrowGoForwardFill, RiFunctions } from "react-icons/ri";
import Link from "next/link";
import { BiSolidMap } from "react-icons/bi";
import { useGrapesJSEditor } from "./hook/useGrapesJSEditor";
import { TbSection } from "react-icons/tb";
import { LuVariable } from "react-icons/lu";
import { IoMdAdd } from "react-icons/io";


// Type definition for code state
interface CodeState {
    html: string;
    css: string;
    js: string;
}

// Hook
import { usePageDetails, DEFAULT_HTML, DEFAULT_CSS, DEFAULT_JS } from "./hook/usePageDetails";
import { apiClient, API_ENDPOINTS, API_HEADERS } from "@/shared/config/api";

// Utils
import { formatAllCode } from "./utils/codeFormatter";
import { prepareHtmlForGrapesJS } from "./utils/htmlSimpleParser";
import { htmlToComponentJson, getComponentStats } from "./utils/htmlToComponentJson";

// Components
import { useToast, ToastProvider } from "@/shared/components/alerts";
import BlocksTab from "./components/blocks";
import PagesTab from "./components/pages";
import BreakpointManager from "./components/BreakpointManager";
import RightPanel from "./components/rightPanel/rightPanel";
import LayersTab from "./components/layers";
import AssetSelection from "./components/assetSelection";

function WebsiteEditPageContent() {
    const [activeTab, setActiveTab] = useState("loading");
    const [importedJS, setImportedJS] = useState("");
    const [pageLoaded, setPageLoaded] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [loadingProgress, setLoadingProgress] = useState(0);
    const [activeBreakpoint, setActiveBreakpoint] = useState<any>({ id: "desktop", name: "Desktop" });
    const popupWindowRef = useRef<Window | null>(null);
    const fullCSSRef = useRef<string>(""); // Store CSS with breakpoints
    const [assetsOpen, setAssetsOpen] = useState<boolean>(false);

    // Get URL parameters
    const params = useParams();
    const searchParams = useSearchParams();

    const projectId = Array.isArray(params.id) ? params.id[0] : params.id;
    const stageId = searchParams.get('stage');
    const pageId = searchParams.get('page');

    // Toast notifications
    const { success, error } = useToast();

    // Fetch page details from API
    const { pageData, loading: pageLoading, error: pageError } = usePageDetails();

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
        button: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M22 9c0-.6-.5-1-1.3-1H3.4C2.5 8 2 8.4 2 9v6c0 .6.5 1 1.3 1h17.4c.8 0 1.3-.4 1.3-1V9zm-1 6H3V9h18v6z"></path><path d="M4 11.5h16v1H4z"></path></svg>`
    }), []);

    // Initialize GrapesJS editor using unified custom hook
    // Now returns both editor reference and selected component data
    const { editorRef, selectedData } = useGrapesJSEditor({ blockIconMap });

    function sideMenuClose() {
        setActiveTab((prev) => (prev === "closed" ? "blocks" : "closed"));
    }

    // Listen for messages from popup code editor window
    useEffect(() => {
        const handlePopupMessage = (event: MessageEvent) => {
            // Verify origin for security
            if (event.origin !== window.location.origin) return;

            if (event.data.type === "CODE_CHANGED") {
                // Code changed from popup window - update canvas in real-time
                const { codeType, value } = event.data;
                handleCodeChange(codeType, value);

                // Also update sessionStorage to ensure CSS is persisted
                const currentStoredCode = sessionStorage.getItem("editorCode");
                if (currentStoredCode) {
                    try {
                        const code = JSON.parse(currentStoredCode);
                        code[codeType as keyof CodeState] = value;
                        sessionStorage.setItem("editorCode", JSON.stringify(code));
                        console.log(`💾 Updated sessionStorage ${codeType}, total size:`, JSON.stringify(code).length);
                    } catch (error) {
                        console.warn("Failed to update sessionStorage:", error);
                    }
                }
            } else if (event.data.type === "REQUEST_LATEST_CODE") {
                // Code editor is requesting the latest code - send current state
                if (editorRef.current && popupWindowRef.current && !popupWindowRef.current.closed) {
                    const html = editorRef.current.getHtml();
                    const css = fullCSSRef.current || editorRef.current.getCss();
                    const js = importedJS || DEFAULT_JS;

                    formatAllCode(html, css, js).then((formattedCode) => {
                        // Ensure we send the CSS field
                        const codeToSend = {
                            html: formattedCode.html || html,
                            css: formattedCode.css || css,
                            js: formattedCode.js || js
                        };
                        popupWindowRef.current?.postMessage(
                            {
                                type: "CODE_UPDATED",
                                code: codeToSend,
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

    // Load page details from API on mount
    useEffect(() => {
        console.log('🔄 Page loading effect triggered:', { pageLoading, pageLoaded, hasEditor: !!editorRef.current, pageData: !!pageData, pageError });

        if (pageLoading || pageLoaded || !editorRef.current) return;

        if (pageError) {
            console.error("❌ Error loading page details:", pageError);
            // Still initialize with default content on error
            initializeWithDefaultContent();
            return;
        }

        if (pageData) {
            console.log("✅ Page data received from API:", pageData);
            // Determine which HTML and CSS to use
            let htmlContent = pageData.html && pageData.html.trim() ? pageData.html : null;
            const cssContent = pageData.css && pageData.css.trim() ? pageData.css : null;
            const jsContent = DEFAULT_JS;

            console.log("📋 Content sources:", { hasHtml: !!htmlContent, hasCss: !!cssContent, hasJs: !!jsContent });

            // If we have HTML from API, use it
            if (!htmlContent) {
                console.log("📄 Using default HTML template");
                const defaultBodyHtml = DEFAULT_HTML.match(/<body\s*>([\s\S]*?)<\/body>/i)?.[1] || '';
                htmlContent = DEFAULT_HTML.replace(/<body[^>]*>[\s\S]*?<\/body>/i, `<body>${defaultBodyHtml.trim()}</body>`);
            } else {
                console.log("📄 Loading HTML from API");
            }

            // Inject CSS from API into the HTML's <head><style> tag
            // This reconstructs the full HTML with CSS in the proper location
            if (cssContent) {
                console.log("🎨 Injecting CSS from API into <head><style>");
                htmlContent = injectStylesIntoHead(htmlContent, cssContent);
                fullCSSRef.current = cssContent;
            } else {
                console.log("🎨 No CSS from API, using default CSS");
                htmlContent = injectStylesIntoHead(htmlContent, DEFAULT_CSS);
                fullCSSRef.current = DEFAULT_CSS;
            }

            // Load the reconstructed HTML (with CSS injected in <head>) into editor
            handleCodeChange("html", htmlContent);

            // IMPORTANT: Explicitly apply CSS to the canvas
            // This ensures styles from <head><style> are visible immediately
            if (editorRef.current && fullCSSRef.current) {
                console.log('🎨 Applying CSS to canvas initially:', fullCSSRef.current.length, 'characters');
                editorRef.current.setStyle(fullCSSRef.current);
            }

            // Initialize code editor with current state
            initializeCodeEditor();
            setPageLoaded(true);
        } else if (!pageLoading) {
            // No data received, use defaults
            console.log("⚠️ No page data received, initializing with defaults");
            initializeWithDefaultContent();
        }
    }, [pageData, pageLoading, pageError, editorRef.current]);

    // Auto-hide loader after 10 seconds
    useEffect(() => {
        if (activeTab === "loading") {
            setLoadingProgress(0);

            const interval = setInterval(() => {
                setLoadingProgress(prev => {
                    if (prev >= 100) {
                        clearInterval(interval);
                        return 100;
                    }
                    return prev + (100 / 100); // Increment by 1% every 100ms to reach 100% in 10 seconds
                });
            }, 100);

            const loaderTimeout = setTimeout(() => {
                setActiveTab("blocks");
                setLoadingProgress(0);
            }, 10000); // 10 seconds

            return () => {
                clearInterval(interval);
                clearTimeout(loaderTimeout);
            };
        }
    }, [activeTab]);

    // Generate canvas width style based on selected breakpoint
    const getCanvasWidthStyle = (): any => {
        // Desktop breakpoint or no constraints - use full width
        if (!activeBreakpoint || activeBreakpoint.id === "desktop") {
            return {};
        }

        // Has maxWidth - apply it as max-width minus 1px to see styles at breakpoint
        if (activeBreakpoint.maxWidth) {
            return { maxWidth: `${activeBreakpoint.maxWidth - 1}px` };
        }

        // Has only minWidth - treat as the viewport width to display, minus 1px
        if (activeBreakpoint.minWidth) {
            return { maxWidth: `${activeBreakpoint.minWidth - 1}px` };
        }

        // Fallback to no constraints
        return {};
    };

    // Initialize with default content
    const initializeWithDefaultContent = () => {
        if (!editorRef.current || pageLoaded) return;

        const defaultBodyHtml = DEFAULT_HTML.match(/<body\s*>([\s\S]*?)<\/body>/i)?.[1] || '';
        handleCodeChange("html", defaultBodyHtml.trim());
        fullCSSRef.current = DEFAULT_CSS;
        editorRef.current.setStyle(DEFAULT_CSS);
        initializeCodeEditor();
        setPageLoaded(true);
    };

    // Initialize code editor with current values
    const initializeCodeEditor = async () => {
        if (!editorRef.current) return;

        try {
            const html = editorRef.current.getHtml();
            const css = fullCSSRef.current || editorRef.current.getCss() || DEFAULT_CSS;
            const js = importedJS || DEFAULT_JS;

            console.log('📝 Initializing code editor:', {
                htmlLength: html.length,
                cssLength: css.length,
                jsLength: js.length
            });

            // Ensure we explicitly preserve the CSS field
            let codeToSave: any = { html, css, js };

            try {
                const formattedCode = await formatAllCode(html, css, js);
                // If formatAllCode returns something, merge it with our structure to ensure CSS is preserved
                codeToSave = {
                    html: formattedCode.html || html,
                    css: formattedCode.css || css,  // <-- ENSURE CSS IS PRESERVED
                    js: formattedCode.js || js
                };
            } catch (error) {
                console.warn("formatAllCode failed, using raw code structure:", error);
                // Fall back to raw code structure - CSS is still preserved
            }

            sessionStorage.setItem("editorCode", JSON.stringify(codeToSave));
            console.log("✅ Code editor initialized - saved to sessionStorage:", {
                cssSaved: codeToSave.css?.length || 0
            });
        } catch (error) {
            console.error("Error initializing code editor:", error);
        }
    };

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
                // Direct CSS update - IMPORTANT: Save to fullCSSRef so it persists
                editor.setStyle(value);
                fullCSSRef.current = value;  // <-- PERSIST CSS SO IT'S NOT LOST
                console.log('✅ CSS updated and saved to fullCSSRef:', value.length, 'characters');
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

                // Use imported JS if available, otherwise use default
                const js = importedJS || DEFAULT_JS;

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

            // Use imported JS if available, otherwise use default
            const js = importedJS || DEFAULT_JS;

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



    // Utility function to extract styles from <head><style> tags ONLY
    // Keeps inline styles (style="...") in the HTML intact
    const extractStylesFromHead = (htmlContent: string): { html: string; extractedStyles: string } => {
        // Match <head>...</head> section
        const headMatch = htmlContent.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
        if (!headMatch) {
            console.log('📝 No <head> section found');
            return { html: htmlContent, extractedStyles: '' };
        }

        const headContent = headMatch[1];
        const styleRegex = /<style[^>]*>([\s\S]*?)<\/style>/gi;
        let extractedStyles = '';

        // Extract all <style> tags from <head>
        const matches = headContent.matchAll(styleRegex);
        for (const match of matches) {
            if (match[1]) {
                extractedStyles += (extractedStyles ? '\n\n' : '') + match[1].trim();
            }
        }

        console.log('📝 Extracted styles from <head><style>:', extractedStyles ? `${extractedStyles.length} characters` : 'none');
        console.log('✅ Inline styles (style="...") preserved in HTML');

        return { html: htmlContent, extractedStyles };
    };

    // Utility function to inject CSS into <head><style> tag
    const injectStylesIntoHead = (htmlContent: string, styles: string): string => {
        if (!styles || !styles.trim()) {
            console.log('⚠️ No styles to inject');
            return htmlContent;
        }

        // Check if there's already a <head> section
        const headRegex = /<head[^>]*>([\s\S]*?)<\/head>/i;
        const headMatch = htmlContent.match(headRegex);

        if (headMatch) {
            // <head> exists, check if there's already a <style> tag
            const headContent = headMatch[1];
            const styleTagRegex = /<style[^>]*>[\s\S]*?<\/style>/i;

            if (styleTagRegex.test(headContent)) {
                // Replace existing <style> tag with new one
                const updatedHead = headContent.replace(styleTagRegex, `<style>\n${styles}\n</style>`);
                const result = htmlContent.replace(headRegex, `<head>${updatedHead}</head>`);
                console.log('🔄 Updated existing <style> tag in <head>');
                return result;
            } else {
                // No <style> tag, add one before </head>
                const updatedHead = headContent.replace(/<\/head>/i, `    <style>\n${styles}\n    </style>\n</head>`);
                const result = htmlContent.replace(headRegex, `<head>${updatedHead}`);
                console.log('➕ Injected new <style> tag into <head>');
                return result;
            }
        } else {
            // No <head> section at all, just return as is
            console.log('⚠️ No <head> section found to inject styles');
            return htmlContent;
        }
    };

    // Save page HTML to database using PUT request
    const handleSaveCurrentPage = async () => {
        if (!editorRef.current || isSaving) return;

        try {
            setIsSaving(true);

            // Get URL parameters
            const projectId = Array.isArray(params.id) ? params.id[0] : params.id;
            const stageId = searchParams.get('stage');
            const pageId = searchParams.get('page');

            if (!projectId || !stageId || !pageId) {
                error('Missing required parameters');
                setIsSaving(false);
                return;
            }

            // Get current HTML from editor
            const html = editorRef.current.getHtml();

            if (!html || html.trim() === '') {
                error('No HTML content to save');
                setIsSaving(false);
                return;
            }

            // Extract styles from <head><style> tags only
            // Inline styles like style="..." stay in the HTML
            const { extractedStyles } = extractStylesFromHead(html);

            // Combine extracted <head> styles with current CSS (fullCSSRef has all breakpoints and editor CSS)
            let cssToSave = fullCSSRef.current || DEFAULT_CSS;
            if (extractedStyles) {
                // Extracted styles come first, then editor CSS
                cssToSave = extractedStyles + (cssToSave && cssToSave !== DEFAULT_CSS ? '\n\n' + cssToSave : '');
            }

            console.log('💾 CSS components:', {
                extractedFromHead: extractedStyles.length,
                editorCSS: fullCSSRef.current?.length || 0,
                totalCSS: cssToSave.length
            });

            // ✅ Convert HTML to component JSON structure for database storage
            console.log('🔄 Converting HTML to component JSON...');
            const componentsJson = htmlToComponentJson(html);
            const stats = getComponentStats(componentsJson);
            console.log('✅ Component JSON created:', {
                totalElements: stats.totalElements,
                maxDepth: stats.maxDepth,
                elementTypes: stats.elementTypes
            });

            // Get bearer token
            const token = Cookies.get('pepcut_auth_token');
            if (!token) {
                error('Authentication token not found');
                setIsSaving(false);
                return;
            }

            // Build the API endpoint
            const endpoint = API_ENDPOINTS.GET_PAGE_DETAILS(projectId, pageId, stageId);

            console.log('💾 Saving page to:', endpoint);

            // Make PUT request with HTML, CSS, and component JSON
            // HTML: contains inline styles (style="...") preserved
            // CSS: contains all <head><style> content + editor breakpoint CSS
            // components: JSON structure with unlimited nested support
            const response = await apiClient.put(endpoint, {
                html: html,
                css: cssToSave,
                components: componentsJson,
            }, {
                headers: {
                    ...API_HEADERS,
                    'Authorization': `Bearer ${token}`,
                },
            });

            console.log('✅ Page saved successfully:', response.data);
            success('Page saved successfully');
        } catch (err: any) {
            console.error('❌ Error saving page:', err);
            const errorMessage = err.response?.data?.message || err.message || 'Failed to save page';
            error(errorMessage);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <DashboardLayout menuHidden={true}>
            <>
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
                                onClick={() => setAssetsOpen(true)}
                                title="Assets"
                                className={`p-1 rounded cursor-pointer ${assetsOpen ? "" : "hover:bg-white/10 text-white/60"}`}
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
                        <div className={`bg-black/90 text-white/60 p-1 px-0 py-2 flex-shrink-0 relative ${activeTab === "closed" ? "min-w-[0.1px]" : "min-w-[230px] max-w-[240px]"}"}`}>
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

                    {activeTab === "loading" && (
                        <div className="p-2 absolute bg-[#181919] w-screen h-screen z-99 flex justify-center items-center">
                            <div className="space-y-6">
                                <div className="flex justify-center items-center gap-4">
                                    <img src="/images/logo/fav-fav.png" className="w-[70px]" />
                                </div>
                                <div className="flex justify-center items-center gap-2">
                                    <div className="bg-white/10 w-[300px] h-1 rounded-full relative">
                                        <div
                                            className="bg-blue-500 h-full rounded-full absolute left-0 top-0 duration-300"
                                            style={{
                                                width: `${loadingProgress}%`,
                                                boxShadow: '0 0 8px 2px rgba(71, 131, 226, 0.8), 0 0 20px 4px rgba(59, 130, 246, 0.5)',
                                            }}
                                        />
                                    </div>
                                    <p className="text-white/80 text-xs">{Math.round(loadingProgress)}%</p>
                                </div>
                                <div className="flex justify-center items-center">
                                    <p className="text-white/80 text-sm animate-pulse">Loading Editor</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Canvas */}
                    <div className="h-screen w-full flex flex-col">
                        {/* Toolbar */}
                        <div className="h-[33px] w-full bg-black/90 flex justify-between items-center px-3 pr-0 text-white/60 shrink-0">
                            <MdMenuOpen
                                className="cursor-pointer hover:text-white"
                                onClick={sideMenuClose}
                            />
                            <BreakpointManager
                                onAddBreakpoint={handleAddBreakpoint}
                                onBreakpointChange={(prefix, breakpoint) => {
                                    if (breakpoint) setActiveBreakpoint(breakpoint);
                                }}
                            />

                            <div className="flex items-center text-sm gap-4">
                                <Link href={`/dashboard/visual-builder/preview?projectId=${projectId}&stage=${stageId}&page=${pageId}`} target="_blank">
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
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={handleSaveCurrentPage}
                                        disabled={isSaving}
                                        className="bg-gray-600 text-white px-3 py-0.5 rounded text-xs hover:bg-gray-500 duration-300 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isSaving ? 'Saving...' : 'Save Current'}
                                    </button>
                                    <button className="bg-purple-400 text-white px-3 py-0.5 rounded text-xs hover:bg-purple-500 duration-300 hover:cursor-pointer">
                                        Publish
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* GrapesJS canvas */}
                        <div id="gjs" className="flex-1 w-full mx-auto" style={getCanvasWidthStyle()} />
                    </div>

                    <div className="absolute bottom-4 w-full flex justify-center items-end z-50 gap-2">

                        <div className="border border-white/15 bg-black/80 px-3 py-2 rounded-2xl text-white/80 flex items-end gap-2 text-xs max-w-[500px] w-full">

                            <IoMdAdd className="text-[18px] mb-[2px] hover:cursor-pointer shrink-0" />

                            <textarea
                                placeholder="Ask from Pepcut AI..."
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

                        <button className="border border-white/15 bg-black/80 h-fit px-3 py-2 rounded-full text-white/80 text-sm duration-300 hover:cursor-pointer flex items-center gap-2">
                            <MdOutlineAddCard className="text-[18px]" />
                            Components
                        </button>

                    </div>

                    {/* Right panel — traits */}
                    <RightPanel selectedData={selectedData} editorRef={editorRef} activeBreakpoint={activeBreakpoint} />
                </div>

                {assetsOpen && <AssetSelection onClose={() => setAssetsOpen(false)} />}
            </>
        </DashboardLayout>
    );
}

// Wrap with ToastProvider for toast functionality
export default function WebsiteEditPage() {
    return (
        <ToastProvider>
            <WebsiteEditPageContent />
        </ToastProvider>
    );
}
