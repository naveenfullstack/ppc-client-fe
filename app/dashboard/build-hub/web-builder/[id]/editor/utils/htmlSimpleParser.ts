/**
 * Universal HTML Parser for GrapesJS
 * Supports: Simple to Advanced HTML without framework dependencies
 * Pure HTML parsing - handles all variations and complexity levels
 */

interface ParsedContent {
    html: string;
    css: string;
    js: string;
}

interface HtmlAnalysis {
    type: "inline" | "fragment" | "document";
    hasDoctype: boolean;
    hasHead: boolean;
    hasBody: boolean;
    hasMainTag: boolean;
}

/**
 * Analyze HTML structure to determine parsing strategy
 */
function analyzeHtmlStructure(htmlCode: string): HtmlAnalysis {
    const hasDoctype = /<!DOCTYPE/i.test(htmlCode);
    const hasHead = /<head/i.test(htmlCode);
    const hasBody = /<body/i.test(htmlCode);
    const hasMainTag = /<main/i.test(htmlCode);

    let type: "inline" | "fragment" | "document" = "inline";
    if (hasDoctype && (hasHead || hasBody)) type = "document";
    else if (hasHead || hasBody) type = "fragment";

    return { type, hasDoctype, hasHead, hasBody, hasMainTag };
}

/**
 * Extract all CSS from document
 * Handles: <style> tags, <link> tags, @import rules, media queries
 */
function extractAllStyles(htmlCode: string): { internal: string; external: string[] } {
    const internal: string[] = [];
    const external: string[] = [];

    // Extract internal <style> tags
    const styleRegex = /<style[^>]*>([\s\S]*?)<\/style>/gi;
    let match;

    while ((match = styleRegex.exec(htmlCode)) !== null) {
        const styleContent = match[1].trim();
        if (styleContent) {
            internal.push(styleContent);
        }
    }

    // Extract external <link> tags
    const linkRegex = /<link[^>]*href\s*=\s*["']([^"']*\.css)["'][^>]*>/gi;
    while ((match = linkRegex.exec(htmlCode)) !== null) {
        external.push(match[1]);
    }

    // Extract @import statements from style content
    const importRegex = /@import\s+(?:url\()?["']([^"']*\.css)["']\)?;?/gi;
    while ((match = importRegex.exec(htmlCode)) !== null) {
        external.push(match[1]);
    }

    return {
        internal: internal.join("\n\n"),
        external,
    };
}

/**
 * Extract all JavaScript from document
 * Handles: inline <script>, external scripts, module scripts, type variations
 */
function extractAllScripts(htmlCode: string): { inline: string; external: string[] } {
    const inline: string[] = [];
    const external: string[] = [];

    // Extract inline scripts only (no src attribute)
    const inlineRegex = /<script[^>]*(?<!src\s*=\s*["'][^"']*["'])(?<!src\s*=\s*["'][^"']*["']\s)>([\s\S]*?)<\/script>/gi;
    let match;

    // Better approach: get all scripts then filter
    const allScriptsRegex = /<script[^>]*>([\s\S]*?)<\/script>/gi;
    while ((match = allScriptsRegex.exec(htmlCode)) !== null) {
        const scriptTag = match[0];
        const scriptContent = match[1];

        // Check if it has src attribute
        const hasSrc = /src\s*=\s*["'][^"']*["']/i.test(scriptTag);

        if (!hasSrc && scriptContent.trim()) {
            inline.push(scriptContent.trim());
        }
    }

    // Extract external script references
    const externalScriptRegex = /<script[^>]*src\s*=\s*["']([^"']*)["'][^>]*>/gi;
    while ((match = externalScriptRegex.exec(htmlCode)) !== null) {
        external.push(match[1]);
    }

    return {
        inline: inline.join("\n\n"),
        external,
    };
}

/**
 * Extract HTML body content intelligently
 * Handles all document structures and inline/fragment HTML
 */
function extractHtmlContent(htmlCode: string, analysis: HtmlAnalysis): string {
    // Priority 1: Extract from <body> if present
    if (analysis.hasBody) {
        const bodyMatch = htmlCode.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        if (bodyMatch) {
            return bodyMatch[1];
        }
    }

    // Priority 2: Extract from <main> tag
    if (analysis.hasMainTag) {
        const mainMatch = htmlCode.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
        if (mainMatch) {
            return mainMatch[1];
        }
    }

    // Priority 3: For fragments with <head>, get everything after </head>
    if (analysis.hasHead) {
        const afterHeadMatch = htmlCode.match(/<\/head>([\s\S]*?)(?:<\/body>|$)/i);
        if (afterHeadMatch) {
            return afterHeadMatch[1];
        }
    }

    // Priority 4: Remove document wrapper if present
    if (analysis.hasDoctype) {
        // Remove DOCTYPE, html, head tags
        let content = htmlCode
            .replace(/<!DOCTYPE[^>]*>/gi, "")
            .replace(/<html[^>]*>/gi, "")
            .replace(/<\/html>/gi, "")
            .replace(/<head[^>]*>[\s\S]*?<\/head>/gi, "")
            .replace(/<body[^>]*>/gi, "")
            .replace(/<\/body>/gi, "");
        return content;
    }

    // Priority 5: Return as-is if already inline/fragment
    return htmlCode;
}

/**
 * Remove duplicate tags that were extracted
 */
function removeDuplicateTags(html: string): string {
    let cleaned = html;

    // Remove <style> tags (already extracted)
    cleaned = cleaned.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "");

    // Remove <script> tags (already extracted)
    cleaned = cleaned.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "");

    // Remove <link> tags (already documented)
    cleaned = cleaned.replace(/<link[^>]*>/gi, "");

    // Remove <meta> tags (metadata, not needed in canvas)
    cleaned = cleaned.replace(/<meta[^>]*>/gi, "");

    // Remove <title> tag
    cleaned = cleaned.replace(/<title[^>]*>[\s\S]*?<\/title>/gi, "");

    // Only remove doctype/html/head if standalone
    if (cleaned.match(/<!DOCTYPE/i)) {
        cleaned = cleaned
            .replace(/<!DOCTYPE[^>]*>/gi, "")
            .replace(/<html[^>]*>/gi, "")
            .replace(/<\/html>/gi, "")
            .replace(/<head[^>]*>[\s\S]*?<\/head>/gi, "");
    }

    return cleaned;
}

/**
 * Clean up React/Framework-specific attributes
 * Keep all standard HTML attributes
 */
function cleanupFrameworkAttributes(html: string): string {
    let cleaned = html;

    // Remove React event handlers
    cleaned = cleaned.replace(/\s+on\w+\s*=\s*\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g, "");
    cleaned = cleaned.replace(/\s+on\w+\s*=\s*["'][^"']*["']/g, "");

    // Convert className to class
    cleaned = cleaned.replace(/\s+className\s*=\s*["']([^"]*)["']/g, ' class="$1"');
    cleaned = cleaned.replace(/\s+className\s*=\s*'([^']*)'/g, " class='$1'");

    // Remove React-specific attributes
    cleaned = cleaned.replace(/\s+ref\s*=\s*\{[^}]*\}/g, "");
    cleaned = cleaned.replace(/\s+ref\s*=\s*["'][^"']*["']/g, "");
    cleaned = cleaned.replace(/\s+key\s*=\s*["'][^"']*["']/g, "");
    cleaned = cleaned.replace(/\s+key\s*=\s*\{[^}]*\}/g, "");
    cleaned = cleaned.replace(/\s+dangerouslySetInnerHTML\s*=\s*\{[^}]*\}/g, "");

    // Remove Vue-specific attributes
    cleaned = cleaned.replace(/\s+v-\w+\s*=\s*["'][^"']*["']/g, "");
    cleaned = cleaned.replace(/\s+v-\w+\s*=\s*\{[^}]*\}/g, "");
    cleaned = cleaned.replace(/\s+@\w+\s*=\s*["'][^"']*["']/g, "");

    // Remove Angular-specific attributes
    cleaned = cleaned.replace(/\s+\(\w+\)\s*=\s*["'][^"']*["']/g, "");
    cleaned = cleaned.replace(/\s+\[\w+\]\s*=\s*["'][^"']*["']/g, "");
    cleaned = cleaned.replace(/\s+\*ngIf\s*=\s*["'][^"']*["']/g, "");

    // Fix multiple spaces in tags
    cleaned = cleaned.replace(/>\s+</g, "><");
    cleaned = cleaned.replace(/\s{2,}(?=[^<]*>)/g, " ");

    return cleaned.trim();
}

/**
 * Handle HTML comments (preserve or remove)
 */
function processHtmlComments(html: string, preserve: boolean = false): string {
    if (preserve) {
        return html; // Keep comments as-is
    }
    // Remove HTML comments
    return html.replace(/<!--[\s\S]*?-->/g, "");
}

/**
 * Validate and fix common HTML issues
 */
function validateAndFixHtml(html: string): string {
    let fixed = html;

    // Fix unclosed void elements
    const voidTags = ["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"];
    voidTags.forEach((tag) => {
        const regex = new RegExp(`<${tag}([^>]*)>`, "gi");
        fixed = fixed.replace(regex, `<${tag}$1/>`);
    });

    // Ensure proper nesting (basic check)
    const tagStack: string[] = [];
    const openRegex = /<([a-z][a-z0-9]*)[^>]*>/gi;
    const closeRegex = /<\/([a-z][a-z0-9]*)>/gi;

    let match;
    let lastIndex = 0;

    // Count basic nesting issues
    const openCount = (fixed.match(openRegex) || []).length;
    const closeCount = (fixed.match(closeRegex) || []).length;

    // If significant mismatch, add closing tags
    if (openCount > closeCount) {
        for (let i = 0; i < openCount - closeCount; i++) {
            fixed += "</div>";
        }
    }

    return fixed;
}

/**
 * Main parsing function - handles simple to advanced HTML
 */
function parseHtmlDocument(htmlCode: string): ParsedContent {
    const document = htmlCode.trim();

    // Analyze structure
    const analysis = analyzeHtmlStructure(document);

    // Extract CSS (internal + external references)
    const { internal: cssInternal } = extractAllStyles(document);

    // Extract JS (inline only, store external refs for later)
    const { inline: jsInline } = extractAllScripts(document);

    // Extract HTML content based on structure
    let html = extractHtmlContent(document, analysis);

    // Remove duplicate tags (already extracted)
    html = removeDuplicateTags(html);

    // Clean up framework-specific attributes
    html = cleanupFrameworkAttributes(html);

    // Process comments (remove by default)
    html = processHtmlComments(html, false);

    // Validate and fix HTML issues
    html = validateAndFixHtml(html);

    // Final cleanup
    html = html.trim();

    return {
        html,
        css: cssInternal.trim(),
        js: jsInline.trim(),
    };
}

/**
 * Main export - simple entry point
 */
export function parseHtmlForGrapesJS(htmlCode: string): ParsedContent {
    return parseHtmlDocument(htmlCode);
}

/**
 * Main export - alias for clarity
 */
export function prepareHtmlForGrapesJS(htmlCode: string): ParsedContent {
    return parseHtmlForGrapesJS(htmlCode);
}

/**
 * Extract external CSS links
 */
export function getExternalStylesheets(htmlCode: string): string[] {
    const { external } = extractAllStyles(htmlCode);
    return external;
}

/**
 * Extract external script references
 */
export function getExternalScripts(htmlCode: string): string[] {
    const { external } = extractAllScripts(htmlCode);
    return external;
}

/**
 * Analyze HTML and return metadata
 */
export function analyzeHtml(htmlCode: string): HtmlAnalysis & { cssCount: number; jsCount: number } {
    const analysis = analyzeHtmlStructure(htmlCode);
    const styles = extractAllStyles(htmlCode);
    const scripts = extractAllScripts(htmlCode);

    return {
        ...analysis,
        cssCount: styles.internal.split("\n").filter((l) => l.trim()).length,
        jsCount: scripts.inline.split("\n").filter((l) => l.trim()).length,
    };
}
