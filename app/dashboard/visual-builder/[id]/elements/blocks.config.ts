import { templates } from './templates';

export const BLOCKS_CONFIG = [
  {
    id: 'container',
    label: 'Container',
    category: 'BASIC',
    content: () => templates.col1,
  },
  {
    id: 'button',
    label: 'Button',
    category: 'BASIC',
    content: () => templates.button,
  },
  {
    id: 'video',
    label: 'Video',
    category: 'BASIC',
    content: () => templates.video,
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
