/**
 * Convert HTML string to a JSON component structure
 * Supports unlimited nested components with props and children
 * 
 * Example:
 * Input: <div class="container"><p>Hello</p></div>
 * Output: {
 *   type: "div",
 *   props: { class: "container" },
 *   children: [
 *     { type: "p", props: {}, children: ["Hello"] }
 *   ]
 * }
 */

interface ComponentNode {
    type: string;
    props: Record<string, string>;
    children?: (ComponentNode | string)[];
}

/**
 * Convert an HTML element to a component JSON object
 */
function elementToComponent(element: Element): ComponentNode {
    // Get element type (tagName)
    const type = element.tagName.toLowerCase();

    // Extract all attributes as props
    const props: Record<string, string> = {};
    if (element.attributes && element.attributes.length > 0) {
        for (let i = 0; i < element.attributes.length; i++) {
            const attr = element.attributes[i];
            // Include all attributes: class, id, style, data-*, etc.
            props[attr.name] = attr.value;
        }
    }

    // Process children - handle both element and text nodes
    const children: (ComponentNode | string)[] = [];

    if (element.childNodes.length > 0) {
        for (let i = 0; i < element.childNodes.length; i++) {
            const node = element.childNodes[i];

            // Handle text nodes
            if (node.nodeType === Node.TEXT_NODE) {
                const text = node.textContent?.trim();
                // Preserve text content even if it contains whitespace
                if (text && text.length > 0) {
                    children.push(text);
                }
            }
            // Handle element nodes (including self-closing tags like img, input, br, etc.)
            else if (node.nodeType === Node.ELEMENT_NODE) {
                const childElement = node as Element;
                // Skip script and style tags
                if (childElement.tagName.toLowerCase() !== 'script' &&
                    childElement.tagName.toLowerCase() !== 'style') {
                    children.push(elementToComponent(childElement));
                }
            }
            // Other node types (comments, doctype, etc.) are skipped
        }
    }

    const component: ComponentNode = {
        type,
        props,
    };

    // Only add children array if there are any children
    if (children.length > 0) {
        component.children = children;
    }

    return component;
}

/**
 * Convert HTML string to component JSON structure
 * Extracts only body content, ignoring DOCTYPE, scripts, and styles
 * Used for rendering Next.js pages
 */
export function htmlToComponentJson(htmlString: string): ComponentNode[] {
    try {
        // Create a temporary container to parse the HTML
        const parser = new DOMParser();

        // Parse the HTML document
        const doc = parser.parseFromString(htmlString, 'text/html');

        // Check for parsing errors
        if (doc.body.querySelector('parsererror')) {
            console.error('❌ HTML parsing error');
            return [];
        }

        // Determine what to extract:
        // If the HTML contains body tags, extract from body (ignore scripts/styles)
        // Otherwise, wrap in a root div to handle multiple top-level elements
        let sourceElement: Element | null = null;

        if (htmlString.toLowerCase().includes('<body')) {
            // Full HTML document - extract body contents
            sourceElement = doc.body;
        } else {
            // HTML fragment - parse with wrapper
            const wrappedHtml = `<div class="__root">${htmlString}</div>`;
            const fragmentDoc = parser.parseFromString(wrappedHtml, 'text/html');
            sourceElement = fragmentDoc.body.querySelector('div.__root');
        }

        if (!sourceElement) {
            console.error('❌ Could not find source element after parsing');
            return [];
        }

        // Convert all direct children, excluding script and style tags
        const components: ComponentNode[] = [];

        if (sourceElement.childNodes.length > 0) {
            for (let i = 0; i < sourceElement.childNodes.length; i++) {
                const node = sourceElement.childNodes[i];

                // Handle text nodes at root level
                if (node.nodeType === Node.TEXT_NODE) {
                    const text = node.textContent?.trim();
                    if (text) {
                        // For text nodes at root, create a text wrapper or just store the text
                        components.push({
                            type: 'text',
                            props: {},
                            children: [text]
                        });
                    }
                }
                // Handle element nodes at root level
                else if (node.nodeType === Node.ELEMENT_NODE) {
                    const element = node as Element;
                    // Skip script and style tags
                    if (element.tagName.toLowerCase() !== 'script' &&
                        element.tagName.toLowerCase() !== 'style') {
                        components.push(elementToComponent(element));
                    }
                }
            }
        }

        console.log('✅ HTML converted to component JSON:', { elementCount: components.length });
        return components;
    } catch (error) {
        console.error('❌ Error converting HTML to component JSON:', error);
        return [];
    }
}

/**
 * Convert a single HTML element string to component JSON
 * Useful for converting a single root element
 * Filters out script and style tags
 */
export function singleElementToComponentJson(htmlString: string): ComponentNode | null {
    try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlString, 'text/html');

        // Check for parsing errors
        if (doc.body.querySelector('parsererror')) {
            console.error('❌ HTML parsing error in singleElementToComponentJson');
            return null;
        }

        // Get first element
        let firstElement = doc.body.firstElementChild;
        if (!firstElement) {
            console.error('❌ No element found to convert');
            return null;
        }

        // Skip script and style tags
        while (firstElement &&
            (firstElement.tagName.toLowerCase() === 'script' ||
                firstElement.tagName.toLowerCase() === 'style')) {
            firstElement = firstElement.nextElementSibling;
        }

        if (!firstElement) {
            console.error('❌ No valid element found (only scripts/styles)');
            return null;
        }

        return elementToComponent(firstElement);
    } catch (error) {
        console.error('❌ Error converting single element:', error);
        return null;
    }
}

/**
 * Get component statistics (for debugging)
 */
export function getComponentStats(components: ComponentNode[]): {
    totalElements: number;
    maxDepth: number;
    elementTypes: Record<string, number>;
} {
    let totalElements = 0;
    let maxDepth = 0;
    const elementTypes: Record<string, number> = {};

    function traverse(node: ComponentNode | string, depth: number = 0) {
        if (typeof node === 'string') return;

        totalElements++;
        maxDepth = Math.max(maxDepth, depth);
        elementTypes[node.type] = (elementTypes[node.type] || 0) + 1;

        if (node.children) {
            for (const child of node.children) {
                traverse(child, depth + 1);
            }
        }
    }

    for (const component of components) {
        traverse(component);
    }

    return { totalElements, maxDepth, elementTypes };
}
