import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import grapesjs from 'grapesjs';
import { loadTemplates } from '../elements/templates';
import { registerAllBlocks } from '../elements/blocks.config';
import React from 'react';

export type IconType = React.ReactNode | string; // React component or SVG string

interface SelectedComponentData {
  component: any;
  id: string;
  classes: string[];
  element: HTMLElement | null;
  elementId: string;
  elementClasses: string;
  tagName: string;
}

interface UseGrapesJSEditorOptions {
  blockIconMap?: Record<string, IconType>;
}

interface UseGrapesJSEditorReturn {
  editorRef: React.MutableRefObject<any>;
  selectedData: SelectedComponentData | null;
}

/**
 * Unified hook for GrapesJS editor initialization and selected component tracking
 * Combines editor setup and selected element state management into a single hook
 * 
 * @param options - Configuration options
 * @param options.blockIconMap - Map of block IDs to icons (React components or SVG strings)
 * 
 * @returns Object with editorRef and selectedData
 * 
 * Example:
 * const { editorRef, selectedData } = useGrapesJSEditor({ blockIconMap });
 * console.log("Selected element:", selectedData?.elementId);
 */
export function useGrapesJSEditor(options: UseGrapesJSEditorOptions = {}): UseGrapesJSEditorReturn {
  const editorRef = useRef<any>(null);
  const [selectedData, setSelectedData] = useState<SelectedComponentData | null>(null);

  useEffect(() => {
    if (!editorRef.current) {
      loadTemplates().then(() => {
        console.log('Templates loaded, initializing editor...');

        const editor = grapesjs.init({
          container: '#gjs',
          height: '100%',
          width: '100%',
          fromElement: false,
          storageManager: false,
          blockManager: {
            appendTo: '#gjs-block-manager',
          },
          styleManager: {
            appendTo: '#styles-container',
          },
          traitManager: {
            appendTo: '#traits-container',
          },
          layerManager: {
            appendTo: '#layers-container',
          },
          panels: { defaults: [] },
          canvas: {
            styles: [],
          },
        });

        // Prevent double click on images from triggering default behavior (e.g. opening in new tab)
        editor.on('load', () => {
          const frame = editor.Canvas.getFrameEl();
          const doc = frame?.contentDocument;

          if (!doc) return;

          // Inject dark scrollbar CSS into iframe
          const style = doc.createElement('style');
          style.textContent = `
            html, body {
              scrollbar-color: #333 #1e1e1e !important;
              scrollbar-width: thin !important;
            }
            ::-webkit-scrollbar {
              width: 8px !important;
              height: 8px !important;
            }
            ::-webkit-scrollbar-track {
              background: #1e1e1e !important;
            }
            ::-webkit-scrollbar-thumb {
              background: #333 !important;
              border-radius: 4px !important;
              border: 2px solid #1e1e1e !important;
            }
            ::-webkit-scrollbar-thumb:hover {
              background: #444 !important;
            }
          `;
          doc.head.appendChild(style);

          doc.addEventListener(
            'dblclick',
            (e) => {
              const target = e.target as HTMLElement;

              if (target.tagName === 'IMG') {
                e.preventDefault();
                e.stopPropagation();
              }
            },
            true
          );
        });

        // Register all blocks
        registerAllBlocks(editor);

        // ✅ Define Button Component Type
        editor.DomComponents.addType('button', {
          isComponent: (el: any) => {
            return el?.tagName === 'BUTTON';
          },
          model: {
            defaults: {
              tagName: () => 'button',
              droppable: true,
              draggable: true,
              traits: [
                { type: 'text', name: 'type', label: 'Type', value: 'button' },
              ],
            },
          },
          view: {
            tagName: () => 'button',
          },
        });

        // ✅ Auto-detect button tags when loading content
        editor.on('load', () => {
          const canvas = editor.Canvas.getFrameEl();
          if (canvas?.contentDocument) {
            const buttons = canvas.contentDocument.querySelectorAll('button');
            buttons.forEach((btn: any) => {
              const components = editor.getComponents();
              const buttonComponent = components?.find((comp: any) => comp.getEl() === btn);
              if (buttonComponent) {
                buttonComponent.set('type', 'button');
              }
            });
          }
        });

        // Inject Tailwind CSS into the canvas iframe
        const injectTailwind = () => {
          const iframe = document.querySelector('iframe[class*="gjs"]') as HTMLIFrameElement;
          if (!iframe) return;

          try {
            const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
            if (!iframeDoc) return;

            // Check if Tailwind is already loaded
            if (iframeDoc.querySelector('script[src*="tailwindcss"]')) return;

            // Create and inject Tailwind script
            const script = iframeDoc.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4';
            script.async = true;
            iframeDoc.head.appendChild(script);

            console.log('✓ Tailwind CSS injected into canvas');
          } catch (error) {
            console.error('Error injecting Tailwind into iframe:', error);
          }
        };

        // Inject Tailwind after a brief delay to ensure iframe is ready
        setTimeout(() => injectTailwind(), 500);

        // Inject icons if provided (after Tailwind loads)
        if (options.blockIconMap) {
          setTimeout(() => injectBlockIcons(editor, options.blockIconMap!), 1000);
        }

        // Setup keyboard shortcuts
        setupKeyboardShortcuts(editor);

        // Add global event listeners for component selection
        const handleComponentSelect = (component: any) => {
          try {
            const id = component.getId();
            const classes = component.getClasses();
            const el = component.getEl();

            const data: SelectedComponentData = {
              component,
              id,
              classes: classes || [],
              element: el || null,
              elementId: el?.id || '',
              elementClasses: el?.className || '',
              tagName: el?.tagName || '',
            };

            // Update state directly - no need for global object or events
            setSelectedData(data);

            // Also store in global object for backward compatibility
            (window as any).__selected_component_data = data;

            console.log("╔════════════════════════════════════╗");
            console.log("║  ELEMENT SELECTED IN GRAPESJS      ║");
            console.log("╠════════════════════════════════════╣");
            console.log("│ Component ID:", id);
            console.log("│ Classes:", classes && classes.length > 0 ? classes.join(", ") : "None");
            if (el) {
              console.log("│ HTML ID:", el.id || "None");
              console.log("│ HTML Classes:", el.className || "None");
              console.log("│ Tag Name:", el.tagName);
            }
            console.log("╚════════════════════════════════════╝");
          } catch (error) {
            console.error("Error logging selected element:", error);
          }
        };

        const handleComponentDeselect = () => {
          setSelectedData(null);
          (window as any).__selected_component_data = null;
          console.log("⊘ Element Deselected");
        };

        editor.on("component:selected", handleComponentSelect);
        editor.on("component:deselected", handleComponentDeselect);

        editorRef.current = editor;
      });
    }
  }, [options.blockIconMap]);

  return { editorRef, selectedData };
}

/**
 * Inject icons into rendered blocks
 * Supports both React components and SVG strings
 */
function injectBlockIcons(
  editor: any,
  blockIconMap: Record<string, IconType>
) {
  setTimeout(() => {
    const blockContainer = document.getElementById('gjs-block-manager');
    if (blockContainer) {
      const blockElements = blockContainer.querySelectorAll('.gjs-block');
      blockElements.forEach((blockEl: any) => {
        const label = blockEl.querySelector('.gjs-block-label');
        if (label && !blockEl.querySelector('svg')) {
          const labelText = label.textContent?.toLowerCase() || '';
          let icon: IconType | null = null;

          // Match block by label text
          if (labelText.includes('1 column')) icon = blockIconMap.col1;
          else if (labelText.includes('2 columns')) icon = blockIconMap.col2;
          else if (labelText.includes('3 columns')) icon = blockIconMap.col3;
          else if (labelText.includes('2 col')) icon = blockIconMap.col23;
          else if (labelText === 'section') icon = blockIconMap.section;
          else if (labelText === 'divider') icon = blockIconMap.divider;
          else if (labelText === 'text') icon = blockIconMap.text;
          else if (labelText === 'link') icon = blockIconMap.link;
          else if (labelText === 'button') icon = blockIconMap.button;
          else if (labelText === 'image') icon = blockIconMap.image;
          else if (labelText === 'video') icon = blockIconMap.video;
          else if (labelText === 'icon') icon = blockIconMap.icon;
          else if (labelText === 'map') icon = blockIconMap.map;

          if (icon) {
            renderIcon(blockEl, label, icon);
          }
        }
      });
    }
  }, 500);
}

/**
 * Render an icon (React component or SVG string)
 */
function renderIcon(blockEl: HTMLElement, label: HTMLElement, icon: IconType) {
  const iconContainer = document.createElement('div');
  iconContainer.style.width = '28px';
  iconContainer.style.height = '28px';
  iconContainer.style.marginBottom = '4px';
  iconContainer.style.display = 'flex';
  iconContainer.style.alignItems = 'center';
  iconContainer.style.justifyContent = 'center';
  iconContainer.style.color = 'currentColor';
  iconContainer.style.fontSize = '24px';

  blockEl.insertBefore(iconContainer, label);

  // Check if icon is SVG string or React component
  if (typeof icon === 'string') {
    // SVG string - insert directly
    iconContainer.innerHTML = icon;
  } else {
    // React component - render with createRoot
    const root = createRoot(iconContainer);
    root.render(icon as React.ReactElement);
  }
}

/**
 * Setup keyboard shortcuts for undo/redo
 */
function setupKeyboardShortcuts(editor: any) {
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'z')
      editor.UndoManager.undo();
    if ((e.ctrlKey || e.metaKey) && e.key === 'y')
      editor.UndoManager.redo();
  });
}

