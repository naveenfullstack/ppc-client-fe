import { templates } from './templates';

export const BLOCKS_CONFIG = [
  {
    id: 'col1',
    label: '1 Column',
    category: 'BASIC',
    content: () => templates.col1,
  },
  {
    id: 'col2',
    label: '2 Columns',
    category: 'BASIC',
    content: () => templates.col2,
  },
  {
    id: 'col3',
    label: '3 Columns',
    category: 'BASIC',
    content: () => templates.col3,
  },
  {
    id: 'col23',
    label: '2 Col 3/7',
    category: 'BASIC',
    content: () => templates.col23,
  },
  {
    id: 'section',
    label: 'Section',
    category: 'BASIC',
    content: () => templates.section,
  },
  {
    id: 'divider',
    label: 'Divider',
    category: 'BASIC',
    content: () => templates.divider,
  },
  {
    id: 'text',
    label: 'Text',
    category: 'BASIC',
    content: () => templates.text,
  },
  {
    id: 'link',
    label: 'Link',
    category: 'BASIC',
    content: () => templates.link,
  },
  {
    id: 'button',
    label: 'Button',
    category: 'BASIC',
    content: () => templates.button,
  },
  {
    id: 'image',
    label: 'Image',
    category: 'BASIC',
    content: () => templates.image,
  },
  {
    id: 'video',
    label: 'Video',
    category: 'BASIC',
    content: () => templates.video,
  },
  {
    id: 'icon',
    label: 'Icon',
    category: 'BASIC',
    content: () => templates.icon,
  },
  {
    id: 'map',
    label: 'Map',
    category: 'BASIC',
    content: () => templates.map,
  },
];

export function registerAllBlocks(editor: any) {
  BLOCKS_CONFIG.forEach((block) => {
    editor.BlockManager.add(block.id, {
      label: block.label,
      category: block.category,
      content: block.content(),
    } as any);
  });
}
