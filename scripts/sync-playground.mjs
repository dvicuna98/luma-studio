// Copies the launcher's playground module into resources/js/vendor/luma-playground: the launcher's
// scene engine and island rules, compiled to JavaScript, which the pack page's playground runs.
// Usage: node scripts/sync-playground.mjs <launcher>/web/playground/build/playground
// The launcher builds that folder with: ./gradlew :web:playground:playgroundBundle
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const source = process.argv[2];
if (!source || !existsSync(join(source, 'luma-playground.mjs'))) {
    console.error('Usage: node scripts/sync-playground.mjs <launcher>/web/playground/build/playground');
    process.exit(1);
}

const target = 'resources/js/vendor/luma-playground';
rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });

// The modules, their types and the launcher's pictures a landscape is shown with; source maps stay with the launcher.
const files = readdirSync(source).filter((name) => /\.(mjs|d\.mts|png)$/.test(name));
for (const name of files) copyFileSync(join(source, name), join(target, name));

console.log(`Copied ${files.length} files to ${target}`);
