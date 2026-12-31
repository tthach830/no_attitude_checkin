import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist-squarespace');
const outDir = path.join(rootDir, 'squarespace');
const outFile = path.join(outDir, 'checkin-squarespace-code-block.html');

// 1. Build the Squarespace bundle using Vite
console.log('[Squarespace] Building standalone bundle...');
execFileSync('npx', ['vite', 'build', '--config', 'vite.squarespace.config.ts'], {
  cwd: rootDir,
  stdio: 'inherit',
});

// 2. Read generated JS and CSS
const jsPath = path.join(distDir, 'mount.js');
if (!fs.existsSync(jsPath)) {
  throw new Error(`Missing built JS bundle: ${jsPath}`);
}
const cssFiles = fs.readdirSync(distDir).filter((f) => f.endsWith('.css'));
if (cssFiles.length === 0) {
  throw new Error(`No CSS file generated in ${distDir}`);
}
const rawJs = fs.readFileSync(jsPath, 'utf8');
const rawCss = cssFiles.map((f) => fs.readFileSync(path.join(distDir, f), 'utf8')).join('\n');

// 3. Verify no unmapped bare module imports remain
const staticImportRegex = /\b(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g;
const unmappedImports = [];
for (const match of rawJs.matchAll(staticImportRegex)) {
  const specifier = match[1];
  if (!specifier.startsWith('https://')) {
    unmappedImports.push(specifier);
  }
}
if (unmappedImports.length > 0) {
  throw new Error(
    `Found unmapped non-HTTPS static imports in mount.js: ${unmappedImports.join(', ')}`
  );
}

// 4. Extract @property rules so CSS Houdini properties work inside Shadow DOM
const propertyRules = [];
const propertyRegex = /@property\s+[^{]+\{[^}]*\}/g;
const shadowCssRaw = rawCss.replace(propertyRegex, (rule) => {
  propertyRules.push(rule);
  return '';
});
const propertyCss = propertyRules.join('');

// 5. Convert rem units to px (1rem = 16px) so Squarespace custom html font-size cannot distort layout
function formatPx(num) {
  const rounded = Math.round(num * 1000) / 1000;
  return `${rounded}px`;
}
const shadowCssConverted = shadowCssRaw.replace(/(\d*\.?\d+)rem\b/g, (_match, numStr) => {
  return formatPx(parseFloat(numStr) * 16);
});

const shadowOverrides = `
:host{display:block;width:100%;font-family:"Work Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;text-align:left;color:#0f172a;-webkit-tap-highlight-color:transparent;}
.min-h-screen{min-height:620px!important;border-radius:16px;overflow:hidden;border:1px solid rgba(138,44,226,0.22);box-shadow:0 4px 20px rgba(138,44,226,0.08);}
header.sticky.top-0{position:relative!important;top:auto!important;z-index:10!important;}
.fixed.inset-0{z-index:99999!important;}
`.trim();

// 6. Escape closing tags for safe inline embedding
const safePropertyCss = propertyCss
  .replace(/<\/style/gi, '<\\/style')
  .replace(/<\/template/gi, '<\\/template');

const safeShadowCss = (shadowCssConverted + shadowOverrides)
  .replace(/<\/style/gi, '<\\/style')
  .replace(/<\/template/gi, '<\\/template');

const safeJs = rawJs.replace(/<\/script/gi, '<\\/script');

// 7. Assemble single copy-paste HTML block
const html = `<!--
  No Attitude Check-In — Standalone Squarespace Code Block
  How to install:
  1. Edit your Squarespace page and add a Code block.
  2. Set Mode to HTML and leave "Display Source Code" unchecked.
  3. Paste the entire contents of this file into the Code block and click Save.
  Regenerate after app updates with: npm run build:squarespace
-->
<style>${safePropertyCss}#no-attitude-checkin-sqsp{width:100%;display:block;}</style>
<div id="no-attitude-checkin-sqsp"><div style="padding:32px;text-align:center;font-family:'Work Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#8A2CE2;">Loading No Attitude Check-In...</div></div>
<template id="naci-sqsp-css"><style>${safeShadowCss}</style></template>
<script type="module">
${safeJs}
</script>
`;

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outFile, html, 'utf8');

const byteSize = Buffer.byteLength(html, 'utf8');
const kbSize = (byteSize / 1024).toFixed(2);
console.log(`[Squarespace] Wrote ${path.relative(rootDir, outFile)}`);
console.log(`[Squarespace] Components: JS=${(Buffer.byteLength(safeJs, 'utf8') / 1024).toFixed(2)} KB, Shadow CSS=${(Buffer.byteLength(safeShadowCss, 'utf8') / 1024).toFixed(2)} KB, @property CSS=${(Buffer.byteLength(safePropertyCss, 'utf8') / 1024).toFixed(2)} KB (${propertyRules.length} rules)`);
console.log(`[Squarespace] Total size: ${byteSize} bytes (${kbSize} KB)`);
