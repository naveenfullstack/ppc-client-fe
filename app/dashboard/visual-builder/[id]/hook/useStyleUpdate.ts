import { useCallback } from 'react';

interface StyleUpdateOptions {
  elementId: string;
  styles: Record<string, string>;
  important?: boolean;
}

export function useStyleUpdate(editorRef: any) {

  const styleUpdate = useCallback(
    (options: StyleUpdateOptions) => {
      if (!editorRef?.current) return;

      const { styles, important = false } = options;
      const editor = editorRef.current;

      const component = editor.getSelected();
      if (!component) {
        console.warn('⚠️ No component selected');
        return;
      }

      try {
        // Step 1: Get existing inline style string from component attributes
        const existingStyleAttr = component.getAttributes()['style'] || '';

        // Step 2: Parse existing inline styles into a map
        const styleMap = new Map<string, string>();
        if (existingStyleAttr.trim()) {
          existingStyleAttr.split(';').forEach((decl: string) => {
            const colonIndex = decl.indexOf(':');
            if (colonIndex > 0) {
              const prop = decl.substring(0, colonIndex).trim();
              const val = decl.substring(colonIndex + 1).trim();
              if (prop && val) styleMap.set(prop, val);
            }
          });
        }

        // Step 3: Merge new styles into the map
        Object.entries(styles).forEach(([key, value]) => {
          const propValue = important && !value.includes('!important')
            ? `${value} !important`
            : value;
          styleMap.set(key, propValue);
        });

        // Step 4: Build new style string
        const newStyleString = Array.from(styleMap.entries())
          .map(([prop, val]) => `${prop}: ${val}`)
          .join('; ') + ';';

        // Step 5: ✅ Set as component attribute - this makes it appear in getHtml() output
        component.set('style', newStyleString);

        // Also sync DOM element directly for immediate visual feedback
        const el = component.getEl();
        if (el) el.setAttribute('style', newStyleString);

        // Step 6: ✅ Send updated html+css to code editor popup
        setTimeout(() => {
          const updatedCSS = editor.getCss() || "";
          const html = editor.getHtml() || "";
          if (window.opener && !window.opener.closed) {
            window.opener.postMessage({
              type: 'CODE_UPDATED',
              code: { html, css: updatedCSS, js: '' }
            }, window.location.origin);
            console.log('📤 Sent CODE_UPDATED with inline style');
          }
        }, 100);

        console.log(`✅ Inline style set on component:`, newStyleString);
      } catch (error) {
        console.error('❌ Error applying inline styles:', error);
      }
    },
    [editorRef]
  );

  const getElementStyles = useCallback(
    (elementId: string): Record<string, string> => {
      if (!editorRef?.current) return {};

      const editor = editorRef.current;
      const component = editor.getSelected();
      if (!component) return {};

      try {
        // ✅ Read from component attributes (same place we write to)
        const styleAttr = component.getAttributes()['style'] || '';
        const styles: Record<string, string> = {};

        if (styleAttr.trim()) {
          styleAttr.split(';').forEach((decl: string) => {
            const colonIndex = decl.indexOf(':');
            if (colonIndex > 0) {
              const prop = decl.substring(0, colonIndex).trim();
              const val = decl.substring(colonIndex + 1).trim();
              if (prop && val) styles[prop] = val;
            }
          });
        }

        return styles;
      } catch (error) {
        console.error('❌ Error reading styles:', error);
        return {};
      }
    },
    [editorRef]
  );

  return { styleUpdate, getElementStyles };
}