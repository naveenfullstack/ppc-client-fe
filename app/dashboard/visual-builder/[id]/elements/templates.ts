export const templates: Record<string, string> = {};

const templateFiles = [
  'col1', 'col2', 'col3', 'col23',
  'section', 'divider',
  'text', 'link', 'button',
  'image', 'video', 'icon', 'map'
];

export async function loadTemplates() {
  console.log('Loading templates...');
  for (const file of templateFiles) {
    try {
      const response = await fetch(`/templates/${file}.html`);
      if (response.ok) {
        const html = await response.text();
        templates[file] = html;
        console.log(`✓ Loaded template: ${file}`);
      } else {
        console.error(`Failed to load template: ${file} (${response.status})`);
      }
    } catch (error) {
      console.error(`Error loading template: ${file}`, error);
    }
  }
  console.log('Templates loaded:', templates);
}
