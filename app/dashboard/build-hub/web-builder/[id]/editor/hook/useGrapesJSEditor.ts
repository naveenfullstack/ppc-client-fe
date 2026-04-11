import { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import grapesjs from 'grapesjs';
import { loadTemplates } from '../elements/templates';
import { registerAllBlocks } from '../elements/blocks.config';
import React from 'react';

export type IconType = React.ReactNode | string; // React component or SVG string

interface UseGrapesJSEditorOptions {
  blockIconMap?: Record<string, IconType>;
}

/**
 * Custom hook for initializing and managing GrapesJS editor
 * Handles:
 * - Template loading
 * - Editor initialization
 * - Block registration
 * - Icon injection (supports both React icons and SVG strings)
 * - Keyboard shortcuts (undo/redo)
 *
 * @param options - Configuration options
 * @param options.blockIconMap - Map of block IDs to icons (React components or SVG strings)
 *
 * Example:
 * const blockIconMap = {
 *   col1: <MdGridOn />,  // React icon
 *   col2: '<svg>...</svg>', // SVG string
 * };
 *
 * const editorRef = useGrapesJSEditor({ blockIconMap });
 */
export function useGrapesJSEditor(options: UseGrapesJSEditorOptions = {}) {
  const editorRef = useRef<any>(null);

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
        });

        // Register all blocks
        registerAllBlocks(editor);

        // Inject icons if provided
        if (options.blockIconMap) {
          injectBlockIcons(editor, options.blockIconMap);
        }

        // Setup keyboard shortcuts
        setupKeyboardShortcuts(editor);

        editorRef.current = editor;
      });
    }
  }, [options.blockIconMap]);

  return editorRef;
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

