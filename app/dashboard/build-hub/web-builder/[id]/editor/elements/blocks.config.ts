import { templates } from './templates';

export const BLOCKS_CONFIG = [
  {
    id: 'col1',
    label: '1 Column',
    category: 'BASIC',
    content: () => templates.col1,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>`,
  },
  {
    id: 'col2',
    label: '2 Columns',
    category: 'BASIC',
    content: () => templates.col2,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><line x1="12" y1="4" x2="12" y2="20"/><rect x="4" y="4" width="16" height="16" rx="2"/></svg>`,
  },
  {
    id: 'col3',
    label: '3 Columns',
    category: 'BASIC',
    content: () => templates.col3,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><line x1="8" y1="4" x2="8" y2="20"/><line x1="16" y1="4" x2="16" y2="20"/><rect x="4" y="4" width="16" height="16" rx="2"/></svg>`,
  },
  {
    id: 'col23',
    label: '2 Col 3/7',
    category: 'BASIC',
    content: () => templates.col23,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><line x1="10" y1="4" x2="10" y2="20"/><rect x="4" y="4" width="16" height="16" rx="2"/></svg>`,
  },
  {
    id: 'text',
    label: 'Heading',
    category: 'BASIC',
    content: () => templates.text,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4zm-6 6h12"/></svg>`,
  },
  {
    id: 'paragraph',
    label: 'Text',
    category: 'BASIC',
    content: () => templates.paragraph,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 6h16M4 12h16M4 18h16"/></svg>`,
  },
  {
    id: 'link',
    label: 'Link',
    category: 'BASIC',
    content: () => templates.link,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  },
  {
    id: 'linkbox',
    label: 'Link Box',
    category: 'BASIC',
    content: () => templates.linkbox,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/></svg>`,
  },
  {
    id: 'image',
    label: 'Image',
    category: 'BASIC',
    content: () => templates.image,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>`,
  },
  {
    id: 'imagebox',
    label: 'Image Box',
    category: 'BASIC',
    content: () => templates.imagebox,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="2" y="2" width="20" height="20" rx="2"/><rect x="5" y="5" width="14" height="12" rx="1"/><circle cx="8" cy="8" r="1.5"/><path d="M18 15l-5-5-8 8"/></svg>`,
  },
  {
    id: 'video',
    label: 'Video',
    category: 'BASIC',
    content: () => templates.video,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="2" y="2" width="20" height="20" rx="2"/><path d="M7 15v-4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4"/><path d="M9 13l3 2 3-2"/></svg>`,
  },
  {
    id: 'map',
    label: 'Map',
    category: 'BASIC',
    content: () => templates.map,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="2" y="2" width="20" height="20" rx="2"/><path d="M7 15v-4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4"/><path d="M9 13l3 2 3-2"/></svg>`,
  },
];

export function registerAllBlocks(editor: any) {
  BLOCKS_CONFIG.forEach((block) => {
    editor.BlockManager.add(block.id, {
      label: block.label,
      category: block.category,
      content: block.content(),
      icon: block.icon,
    } as any);
  });
}
