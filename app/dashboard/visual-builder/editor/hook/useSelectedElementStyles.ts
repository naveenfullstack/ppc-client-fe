import { useEffect, useState, useCallback } from 'react';

/**
 * Centralized hook for reading styles of the selected element
 * Automatically loads and caches styles - components just use them
 * 
 * Usage in any component:
 * const styles = useSelectedElementStyles(editorRef, selectedData?.elementId, selectedData?.elementClasses);
 * 
 * // Then access any style property
 * const paddingTop = styles["padding-top"];
 * const backgroundColor = styles["background-color"];
 * 
 * Available properties depend on what CSS rules exist for the element
 */
export function useSelectedElementStyles(
  editorRef: any,
  elementId: string | undefined,
  elementClasses: string | undefined
) {
  const [styles, setStyles] = useState<Record<string, string>>({});

  /**
   * Load all available styles for the selected element from CSS
   */
  const loadElementStyles = useCallback(() => {
    if (!editorRef?.current || !elementId) {
      setStyles({});
      return;
    }

    const editor = editorRef.current;
    const currentCSS = editor.getCss() || "";
    const loadedStyles: Record<string, string> = {};

    // Parse classes from string or array
    const classes = elementClasses
      ? typeof elementClasses === 'string'
        ? elementClasses.split(" ").filter(Boolean)
        : Array.isArray(elementClasses)
          ? elementClasses
          : []
      : [];

    // Build selectors to search for
    const selectors = [
      `#${elementId}`,
      ...classes.map((cls) => `.${cls}`),
      ...classes.map((cls) => `#${elementId}.${cls}`),
    ];

    // Search and extract properties from CSS for each selector
    selectors.forEach((selector) => {
      const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const selectorPattern = new RegExp(`${escapedSelector}\\s*\\{([^}]*)\\}`, "g");
      let match;

      while ((match = selectorPattern.exec(currentCSS)) !== null) {
        const declarations = match[1];
        const propPattern = /([^:;]+)\s*:\s*([^;]+);?/g;
        let propMatch;

        while ((propMatch = propPattern.exec(declarations)) !== null) {
          const propName = propMatch[1].trim().toLowerCase();
          const propValue = propMatch[2].trim();
          // Last declaration wins (CSS cascade)
          loadedStyles[propName] = propValue;
        }
      }
    });

    setStyles(loadedStyles);
  }, [editorRef, elementId, elementClasses]);

  /**
   * Auto-load styles when selected element changes
   */
  useEffect(() => {
    loadElementStyles();
  }, [loadElementStyles]);

  return styles;
}
