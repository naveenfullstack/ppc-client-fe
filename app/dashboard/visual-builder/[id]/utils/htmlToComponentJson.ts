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
    if (element.attributes) {
        for (let i = 0; i < element.attributes.length; i++) {
            const attr = element.attributes[i];
            props[attr.name] = attr.value;
        }
    }

    // Process children
    const children: (ComponentNode | string)[] = [];

    if (element.childNodes.length > 0) {
        for (let i = 0; i < element.childNodes.length; i++) {
            const node = element.childNodes[i];

            // Handle text nodes
            if (node.nodeType === Node.TEXT_NODE) {
                const text = node.textContent?.trim();
                if (text) {
                    children.push(text);
                }
            }
            // Handle element nodes
            else if (node.nodeType === Node.ELEMENT_NODE) {
                children.push(elementToComponent(node as Element));
            }
            // Handle other node types (comments, etc.) - skip them
        }
    }

    const component: ComponentNode = {
        type,
        props,
    };

    // Only add children if there are any
    if (children.length > 0) {
        component.children = children;
    }

    return component;
}

/**
 * Convert HTML string to component JSON structure
 * Handles self-closing tags, text nodes, and nested elements
 */
export function htmlToComponentJson(htmlString: string): ComponentNode[] {
    try {
        // Create a temporary container to parse the HTML
        const parser = new DOMParser();

        // Wrap in a root div to handle multiple top-level elements
        const wrappedHtml = `<div class="__root">${htmlString}</div>`;
        const doc = parser.parseFromString(wrappedHtml, 'text/html');

        // Check for parsing errors
        if (doc.body.querySelector('parsererror')) {
            console.error('❌ HTML parsing error');
            return [];
        }

        // Get the root wrapper
        const rootElement = doc.body.querySelector('div.__root') as Element;
        if (!rootElement) {
            console.error('❌ Could not find root element after parsing');
            return [];
        }

        // Convert all direct children (excluding the wrapper)
        const components: ComponentNode[] = [];

        if (rootElement.childNodes.length > 0) {
            for (let i = 0; i < rootElement.childNodes.length; i++) {
                const node = rootElement.childNodes[i];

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
                    components.push(elementToComponent(node as Element));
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
        const firstElement = doc.body.firstElementChild;
        if (!firstElement) {
            console.error('❌ No element found to convert');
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
