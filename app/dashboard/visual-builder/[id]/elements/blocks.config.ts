import { templates } from './templates';

export interface BlockConfig {
  id: string;
  label: string;
  category: string;
  content: () => string;
  path?: string; // Folder path for template: "/" for root, "/basic" for basic folder, etc.
  component?: {
    tagName?: string | (() => string);
    droppable?: boolean;
    draggable?: boolean;
    isComponent?: (el: any) => boolean;
    traits?: any[];
  };
}

export const BLOCKS_CONFIG: BlockConfig[] = [
  {
    id: 'container',
    label: 'Div Box',
    category: 'Structure',
    content: () => templates.container,
    path: '/structure',
    component: {
      tagName: 'div',
      droppable: true,
      draggable: true,
    },
  },
  {
    id: 'section',
    label: 'Section',
    category: 'Structure',
    content: () => templates.section,
    path: '/structure',
    component: {
      tagName: 'section',
      droppable: true,
      draggable: true,
    },
  },
  {
    id: 'col2',
    label: 'Column 2',
    category: 'Structure',
    content: () => templates.col2,
    path: '/structure',
    component: {
      tagName: 'div',
      droppable: true,
      draggable: true,
    },
  },
  {
    id: 'mergecol2',
    label: 'Column 2 Right',
    category: 'Structure',
    content: () => templates.mergecol2,
    path: '/structure',
    component: {
      tagName: 'div',
      droppable: true,
      draggable: true,
    },
  },
  {
    id: 'mergecol2left',
    label: 'Column 2 Left',
    category: 'Structure',
    content: () => templates.mergecol2left,
    path: '/structure',
    component: {
      tagName: 'div',
      droppable: true,
      draggable: true,
    },
  },
  {
    id: 'col3',
    label: 'Column 3',
    category: 'Structure',
    content: () => templates.col3,
    path: '/structure',
    component: {
      tagName: 'div',
      droppable: true,
      draggable: true,
    },
  },
  {
    id: 'col4',
    label: 'Column 4',
    category: 'Structure',
    content: () => templates.col4,
    path: '/structure',
    component: {
      tagName: 'div',
      droppable: true,
      draggable: true,
    },
  },
  {
    id: 'divider',
    label: 'Divider',
    category: 'Structure',
    content: () => templates.divider,
    path: '/structure',
  },
  {
    id: 'heading',
    label: 'Heading',
    category: 'TYPOGRAPHY',
    content: () => templates.heading,
    path: '/typography',
  },
  {
    id: 'paragraph',
    label: 'Paragraph',
    category: 'TYPOGRAPHY',
    content: () => templates.paragraph,
    path: '/typography',
  },
  {
    id: 'list',
    label: 'List',
    category: 'TYPOGRAPHY',
    content: () => templates.list,
    path: '/typography',
  },
  {
    id: 'form',
    label: 'Form',
    category: 'BASIC',
    content: () => templates.form,
    path: '/basic',
  },
  {
    id: 'input',
    label: 'Input',
    category: 'BASIC',
    content: () => templates.input,
    path: '/basic',
  },
  {
    id: 'textarea',
    label: 'Textarea',
    category: 'BASIC',
    content: () => templates.textarea,
    path: '/basic',
  },
  {
    id: 'radio',
    label: 'Radio',
    category: 'BASIC',
    content: () => templates.radio,
    path: '/basic',
  },
  {
    id: 'checkbox',
    label: 'Checkbox',
    category: 'BASIC',
    content: () => templates.checkbox,
    path: '/basic',
  },
  {
    id: 'button',
    label: 'Button',
    category: 'BASIC',
    content: () => templates.button,
    path: '/basic',
    component: {
      tagName: 'button',
      droppable: false,
      draggable: true,
    },
  },
  {
    id: 'table',
    label: 'Table',
    category: 'BASIC',
    content: () => templates.table,
    component: {
      tagName: 'table',
    },
    path: '/basic',
  },
  {
    id: 'image',
    label: 'Image',
    category: 'MEDIA',
    content: () => templates.image,
    path: '/media',
    component: {
      tagName: 'img',
    },
  },
  {
    id: 'youtube',
    label: 'YouTube',
    category: 'MEDIA',
    content: () => templates.youtube,
    path: '/media',
  },
  {
    id: 'video',
    label: 'Video',
    category: 'MEDIA',
    content: () => templates.video,
    path: '/media',
    component: {
      tagName: 'video',
    },
  },
  {
    id: 'map',
    label: 'Map',
    category: 'ADVANCED',
    path: '/advanced',
    content: () => templates.map,
  },
  {
    id: 'iframe',
    label: 'iFrame',
    category: 'ADVANCED',
    content: () => templates.iframe,
    path: '/advanced',
  },
];

/**
 * Register all blocks from BLOCKS_CONFIG to the editor
 */
export function registerAllBlocks(editor: any) {
  BLOCKS_CONFIG.forEach((block) => {
    editor.BlockManager.add(block.id, {
      label: block.label,
      category: block.category,
      content: block.content(),
    } as any);
  });
}

/**
 * Register all component types dynamically from BLOCKS_CONFIG
 * This eliminates the need for hardcoded editor.DomComponents.addType() calls
 * New blocks added to BLOCKS_CONFIG automatically get component type support
 * 
 * IMPORTANT: Specific component types (with isComponent functions) are registered FIRST
 * to ensure they have priority in detection (e.g., video before generic div)
 */
export function registerAllComponentTypes(editor: any) {
  // First pass: Register specific component types (with isComponent functions)
  BLOCKS_CONFIG.forEach((block) => {
    if (block.component && block.component.isComponent) {
      registerComponentType(editor, block);
    }
  });

  // Second pass: Register generic component types (without isComponent functions)
  BLOCKS_CONFIG.forEach((block) => {
    if (block.component && !block.component.isComponent) {
      registerComponentType(editor, block);
    }
  });
}

/**
 * Helper function to register a single component type
 */
function registerComponentType(editor: any, block: BlockConfig) {
  const componentConfig: any = {
    isComponent: block.component?.isComponent || (() => false),
    model: {
      defaults: {
        tagName: block.component?.tagName || 'div',
        droppable: block.component?.droppable ?? true,
        draggable: block.component?.draggable ?? true,
      },
    },
  };

  // Add traits if defined
  if (block.component?.traits) {
    componentConfig.model.defaults.traits = block.component.traits;
  }

  // Add view if tagName is a function
  if (typeof block.component?.tagName === 'function') {
    componentConfig.view = {
      tagName: block.component.tagName,
    };
  }

  editor.DomComponents.addType(block.id, componentConfig);
}

/**
 * Create a lookup map from label to block id for dynamic icon matching
 * @returns Object mapping block labels (lowercase) to their IDs
 */
export function getLabelToIdMap(): Record<string, string> {
  const map: Record<string, string> = {};
  BLOCKS_CONFIG.forEach((block) => {
    map[block.label.toLowerCase()] = block.id;
  });
  return map;
}
