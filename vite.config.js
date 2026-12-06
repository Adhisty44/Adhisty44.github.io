import { defineConfig } from 'vite';

// GitHub Pages deployment: a relative base makes the production bundle resolve
// correctly on project sites (https://<user>.github.io/<repo>/) as well as on
// custom domains / subdomains, with no hardcoded repository name required.
export default defineConfig({
  base: './',
});
