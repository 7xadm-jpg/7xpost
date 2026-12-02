import { build } from 'esbuild';
import { copyFile, mkdir } from 'node:fs/promises';

const url = process.env.SUPABASE_URL || '';
const key = process.env.SUPABASE_PUBLISHABLE_KEY || '';
if (key && !key.startsWith('sb_publishable_')) {
  throw new Error('SUPABASE_PUBLISHABLE_KEY precisa ser uma chave publicável.');
}

await mkdir('dist', { recursive: true });
await Promise.all([
  copyFile('index.html', 'dist/index.html'),
  copyFile('logo.png', 'dist/logo.png'),
  build({
    entryPoints: ['app.js'],
    outfile: 'dist/app.js',
    bundle: true,
    format: 'iife',
    define: {
      SUPABASE_URL: JSON.stringify(url),
      SUPABASE_PUBLISHABLE_KEY: JSON.stringify(key)
    }
  })
]);
