import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://g7xu.dev',
  output: 'static',
  integrations: [sitemap()],
});
