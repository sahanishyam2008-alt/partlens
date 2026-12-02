const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const vendor = path.join(root, 'dist/vendor');
fs.mkdirSync(vendor, { recursive: true });
for (const [source, target] of [
  ['build/three.module.js', 'three.module.js'],
  ['build/three.core.js', 'three.core.js'],
  ['examples/jsm/controls/OrbitControls.js', 'OrbitControls.js'],
  ['LICENSE', 'THREE-LICENSE.txt'],
]) fs.copyFileSync(path.join(root, 'node_modules/three', source), path.join(vendor, target));
console.log('Prepared pinned Three.js viewer assets and license.');
