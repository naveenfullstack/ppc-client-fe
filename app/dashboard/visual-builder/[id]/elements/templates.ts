import { BLOCKS_CONFIG } from './blocks.config';

export const templates: Record<string, string> = {};

export async function loadTemplates() {
  console.log('Loading templates from blocks config...');

  for (const block of BLOCKS_CONFIG) {
    try {
      // Determine the path: use block.path if defined, otherwise default to '/'
      const folderPath = block.path || '/';
      // Remove leading slash if present to avoid double slashes
      const cleanPath = folderPath === '/' ? '' : folderPath;
      const templateUrl = `/templates${cleanPath}/${block.id}.html`;

      const response = await fetch(templateUrl);
      if (response.ok) {
        const html = await response.text();
        templates[block.id] = html;
        console.log(`✓ Loaded template: ${templateUrl}`);
      } else {
        console.error(`Failed to load template: ${templateUrl} (${response.status})`);
      }
    } catch (error) {
      console.error(`Error loading template for block '${block.id}':`, error);
    }
  }
  console.log('Templates loaded:', templates);
}
