import { build } from 'esbuild';
import { cp } from 'node:fs/promises';

const outdir = 'dist/app';
await Promise.all([
  build({ entryPoints: ['src/main.mjs', 'src/preload.cjs', 'src/workbook.mjs', 'src/store.mjs'], outdir, bundle: true, platform: 'node', format: 'cjs', outExtension: { '.js': '.cjs' }, external: ['electron', 'exceljs'], target: 'node22' }),
  build({ entryPoints: ['src/renderer.jsx'], outdir, bundle: true, platform: 'browser', minify: true, define: { 'process.env.NODE_ENV': '"production"' } }),
  cp('src/assets', outdir, { recursive: true }),
]);
