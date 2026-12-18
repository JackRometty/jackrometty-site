// Bundles main.js into one file for the site: studio/studio.js. Run from this folder: npm install, then node build.mjs
import { build } from 'esbuild';
const out = process.argv[2] || '../studio.js';
const dev = process.argv.includes('--dev');
await build({
  entryPoints: ['main.js'], bundle: true, format: 'iife', outfile: out,
  minify: !dev, sourcemap: false, target: ['es2020'], legalComments: 'none',
  banner: { js: "/* Jack's studio, live: the home page hero. three.js r170 (MIT), N8AO (CC0). Apollo's model: Quaternius, CC0. */" },
  define: { 'process.env.NODE_ENV': '"production"' },
});
console.log('built', out);
