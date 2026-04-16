import { useCallback } from 'react';

interface StyleUpdateOptions {
  elementId: string;
  classes?: string[];
  styles: Record<string, string>;
  important?: boolean;
}

/**
 * Centralized style update hook for GrapesJS editor
 * Provides functions to update element styles and read existing styles with automatic deduplication
 * 
 * Usage:
 * const { styleUpdate, getElementStyles } = useStyleUpdate(editorRef);
 * styleUpdate({
 *   elementId: 'gjs-elem-1',
 *   classes: ['gjs-cls-2', 'gjs-cls-3'],
 *   styles: { padding: '10px', color: 'red' },
 *   important: true
 * });
 * 
 * const currentStyles = getElementStyles('gjs-elem-1');
 * console.log(currentStyles); // { padding: '10px', color: 'red' }
 */
export function useStyleUpdate(editorRef: any) {
  /**
   * Deduplicate CSS by merging duplicate selectors
   */
  const deduplicateCSS = useCallback((css: string): string => {
    if (!css.trim()) return "";

    const selectorMap = new Map<string, Map<string, string>>();
    const ruleRegex = /([^{]+)\s*\{\s*([^}]+)\s*\}/g;
    let match;

    while ((match = ruleRegex.exec(css)) !== null) {
      const selector = match[1].trim();
      const declarations = match[2].trim();

      if (!selectorMap.has(selector)) {
        selectorMap.set(selector, new Map());
      }

      const declMap = selectorMap.get(selector)!;
      const propRegex = /([^:]+)\s*:\s*([^;]+);?/g;
      let propMatch;

      while ((propMatch = propRegex.exec(declarations)) !== null) {
        const propName = propMatch[1].trim().toLowerCase();
        const propValue = propMatch[2].trim();
        declMap.set(propName, propValue);
      }
    }

    let dedupedCss = "";
    selectorMap.forEach((declMap, selector) => {
      dedupedCss += `${selector} {\n`;
      declMap.forEach((value, prop) => {
        dedupedCss += `  ${prop}: ${value};\n`;
      });
      dedupedCss += "}\n\n";
    });

    return dedupedCss.trim();
  }, []);

  /**
   * Main style update function
   * Accepts element ID, classes, and styles - updates all matching selectors
   */
  const styleUpdate = useCallback(
    (options: StyleUpdateOptions) => {
      if (!editorRef?.current) return;

      const { elementId, classes = [], styles, important = false } = options;
      const editor = editorRef.current;
      let currentCSS = editor.getCss() || "";

      // Build all selectors to target
      const selectors: string[] = [];

      // Add ID selector
      if (elementId) {
        selectors.push(`#${elementId}`);
      }

      // Add class selectors
      classes.forEach((cls) => {
        selectors.push(`.${cls}`);
      });

      // Add combined selectors (ID + class)
      if (elementId && classes.length > 0) {
        classes.forEach((cls) => {
          selectors.push(`#${elementId}.${cls}`);
        });
      }

      // Process each selector
      let updatedCSS = currentCSS;
      const processedSelectors = new Set<string>();

      selectors.forEach((selector) => {
        if (processedSelectors.has(selector)) return;
        processedSelectors.add(selector);

        const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const selectorPattern = new RegExp(`${escapedSelector}\\s*\\{[^}]*\\}`, "g");
        const matches = updatedCSS.match(selectorPattern);

        if (matches && matches.length > 0) {
          // Selector exists - merge all properties
          const propertyMap = new Map<string, string>();

          // Parse existing properties
          matches.forEach((match: string) => {
            const contentStart = match.indexOf("{") + 1;
            const contentEnd = match.lastIndexOf("}");
            const content = match.substring(contentStart, contentEnd);

            const propPattern = /([^:{}]+):\s*([^;]+);/g;
            let propMatch;
            while ((propMatch = propPattern.exec(content)) !== null) {
              const propName = propMatch[1].trim().toLowerCase();
              const propValue = propMatch[2].trim();
              propertyMap.set(propName, propValue);
            }
          });

          // Add/update new styles
          Object.entries(styles).forEach(([key, value]) => {
            const propValue = important && !value.includes("!important") ? `${value} !important` : value;
            propertyMap.set(key.toLowerCase(), propValue);
          });

          // Build merged selector
          let mergedRule = `${selector} {\n`;
          propertyMap.forEach((val, key) => {
            mergedRule += `  ${key}: ${val};\n`;
          });
          mergedRule += `}`;

          // Remove all instances and add merged version
          updatedCSS = updatedCSS.replace(selectorPattern, "").trim();
          if (updatedCSS) {
            updatedCSS += `\n${mergedRule}\n`;
          } else {
            updatedCSS = `${mergedRule}\n`;
          }
        } else {
          // Selector doesn't exist - create it
          let newRule = `${selector} {\n`;
          Object.entries(styles).forEach(([key, value]) => {
            const propValue = important && !value.includes("!important") ? `${value} !important` : value;
            newRule += `  ${key.toLowerCase()}: ${propValue};\n`;
          });
          newRule += `}`;

          if (updatedCSS.trim()) {
            updatedCSS += `\n${newRule}\n`;
          } else {
            updatedCSS = `${newRule}\n`;
          }
        }
      });

      // Deduplicate entire CSS
      const finalCSS = deduplicateCSS(updatedCSS);
      editor.setStyle(finalCSS);
    },
    [editorRef, deduplicateCSS]
  );

  /**
   * Get current styles for an element from CSS
   * Returns object with property names as keys and values
   */
  const getElementStyles = useCallback(
    (elementId: string, classes: string[] = []): Record<string, string> => {
      if (!editorRef?.current) return {};

      const editor = editorRef.current;
      const currentCSS = editor.getCss() || "";
      const styles: Record<string, string> = {};

      // Build selectors to search for
      const selectors = [
        `#${elementId}`,
        ...classes.map((cls) => `.${cls}`),
        ...classes.map((cls) => `#${elementId}.${cls}`),
      ];

      // Search for each selector in CSS
      selectors.forEach((selector) => {
        const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const selectorPattern = new RegExp(`${escapedSelector}\\s*\\{([^}]*)\\}`, "g");
        let match;

        while ((match = selectorPattern.exec(currentCSS)) !== null) {
          const declarations = match[1];

          // Parse properties from this selector
          const propPattern = /([^:;]+):\s*([^;]+);/g;
          let propMatch;
          while ((propMatch = propPattern.exec(declarations)) !== null) {
            const propName = propMatch[1].trim().toLowerCase();
            const propValue = propMatch[2].trim();
            // Last found value wins (in order of selectors checked)
            styles[propName] = propValue;
          }
        }
      });

      return styles;
    },
    [editorRef]
  );

  return {
    styleUpdate,
    getElementStyles,
  };
}

