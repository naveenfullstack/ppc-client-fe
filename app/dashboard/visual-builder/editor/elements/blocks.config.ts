import { templates } from './templates';

export const BLOCKS_CONFIG = [
  {
    id: 'col1',
    label: '1 Column',
    category: 'BASIC',
    content: () => templates.col1,
    icon: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><path fill="currentColor" d="M4 4h16v14H4z" opacity="0.1"/></svg>`,
  },
  {
    id: 'col2',
    label: '2 Columns',
    category: 'BASIC',
    content: () => templates.col2,
    icon: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="9" height="18" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="12" y="3" width="9" height="18" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><line x1="12" y1="3" x2="12" y2="21" stroke="currentColor" stroke-width="1.5"/></svg>`,
  },
  {
    id: 'col3',
    label: '3 Columns',
    category: 'BASIC',
    content: () => templates.col3,
    icon: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="5.5" height="18" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="9.25" y="3" width="5.5" height="18" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="15.5" y="3" width="5.5" height="18" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`,
  },
  {
    id: 'col23',
    label: '2 Col 3/7',
    category: 'BASIC',
    content: () => templates.col23,
    icon: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="7" height="18" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="10" y="3" width="12" height="18" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><line x1="10" y1="3" x2="10" y2="21" stroke="currentColor" stroke-width="1.5"/></svg>`,
  },
  {
    id: 'section',
    label: 'Section',
    category: 'BASIC',
    content: () => templates.section,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/></svg>`,
  },
  {
    id: 'divider',
    label: 'Divider',
    category: 'BASIC',
    content: () => templates.divider,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="3" y1="12" x2="21" y2="12"/></svg>`,
  },
  {
    id: 'text',
    label: 'Text',
    category: 'BASIC',
    content: () => templates.text,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="15" y2="18"/></svg>`,
  },
  {
    id: 'link',
    label: 'Link',
    category: 'BASIC',
    content: () => templates.link,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10 13.5a5 5 0 0 0 7.07-7.07l-3.5-3.5a5 5 0 0 0-7.07 7.07"/><path d="M14 10.5a5 5 0 0 0-7.07-7.07l-3.5 3.5a5 5 0 0 0 7.07 7.07"/></svg>`,
  },
  {
    id: 'image',
    label: 'Image',
    category: 'BASIC',
    content: () => templates.image,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/><path d="M21 15l-6-6-8 8" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'video',
    label: 'Video',
    category: 'BASIC',
    content: () => templates.video,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="20" height="20" rx="2"/><path d="M8 12l6-4v8z" fill="currentColor" stroke="none"/></svg>`,
  },
  {
    id: 'icon',
    label: 'Icon',
    category: 'BASIC',
    content: () => templates.icon,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'icon',
    label: 'Icon',
    category: 'BASIC',
    content: () => templates.icon,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'map',
    label: 'Map',
    category: 'BASIC',
    content: () => templates.map,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="20" height="20" rx="2"/><path d="M5 8l3-2 4 2 5-3 4 2v8l-3 2-4-2-5 3-4-2z" fill="none"/><circle cx="9" cy="10" r="1.5" fill="currentColor"/></svg>`,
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
