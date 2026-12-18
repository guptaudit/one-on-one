import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import * as esbuild from 'esbuild';
import { build as viteBuild } from 'vite';

const require = createRequire(import.meta.url);
const rootDir = process.cwd();
const distDir = path.resolve(rootDir, 'dist');
const releaseDir = path.resolve(rootDir, 'release');
const bundlePath = path.resolve(releaseDir, 'server.cjs');
const seaConfigPath = path.resolve(releaseDir, 'sea-config.json');
const blobPath = path.resolve(releaseDir, 'sea-prep.blob');

const exeName = process.platform === 'win32' ? '1on1-ledger.exe' : '1on1-ledger';
const outputExePath = path.resolve(releaseDir, exeName);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

async function collectDistAssets(dir, baseDir = dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const assets = {};

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      Object.assign(assets, await collectDistAssets(fullPath, baseDir));
    } else if (entry.isFile()) {
      const rel = '/' + path.relative(baseDir, fullPath).split(path.sep).join('/');
      const ext = path.extname(entry.name).toLowerCase();
      const mime = MIME_TYPES[ext] || 'application/octet-stream';
      const content = await fs.readFile(fullPath);
      assets[rel] = {
        mime,
        data: content.toString('base64'),
      };
    }
  }

  return assets;
}

async function main() {
  console.log('1/5 Building frontend with Vite...');
  await viteBuild({ root: rootDir });

  console.log('2/5 Embedding built frontend assets...');
  const assets = await collectDistAssets(distDir);
  await fs.mkdir(releaseDir, { recursive: true });
  const assetsBanner = `globalThis.__EMBEDDED_DIST__ = ${JSON.stringify(assets)};`;

  console.log('3/5 Bundling standalone server...');
  await esbuild.build({
    entryPoints: [path.resolve(rootDir, 'server.ts')],
    bundle: true,
    platform: 'node',
    target: 'node22',
    format: 'cjs',
    outfile: bundlePath,
    banner: { js: assetsBanner },
    define: { 'process.env.NODE_ENV': '"production"' },
    external: ['vite'],
    minify: true,
  });

  console.log('4/5 Generating Node SEA blob...');
  const seaConfig = {
    main: path.relative(rootDir, bundlePath),
    output: path.relative(rootDir, blobPath),
    disableExperimentalSEAWarning: true,
    useCodeCache: false,
  };
  await fs.writeFile(seaConfigPath, JSON.stringify(seaConfig, null, 2), 'utf-8');
  execFileSync(process.execPath, ['--experimental-sea-config', seaConfigPath], {
    stdio: 'inherit',
    cwd: rootDir,
  });

  console.log(`5/5 Creating executable (${exeName})...`);
  await fs.copyFile(process.execPath, outputExePath);
  if (process.platform !== 'win32') {
    await fs.chmod(outputExePath, 0o755);
  }

  if (process.platform === 'darwin') {
    try {
      execFileSync('codesign', ['--remove-signature', outputExePath], { stdio: 'inherit' });
    } catch {
      // Ignore if unsigned
    }
  } else if (process.platform === 'win32') {
    try {
      execFileSync('signtool', ['remove', '/s', outputExePath], { stdio: 'ignore' });
    } catch {
      // signtool is optional on Windows
    }
  }

  const postjectCli = require.resolve('postject/dist/cli.js');
  const postjectArgs = [
    postjectCli,
    outputExePath,
    'NODE_SEA_BLOB',
    blobPath,
    '--sentinel-fuse',
    'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2',
  ];
  if (process.platform === 'darwin') {
    postjectArgs.push('--macho-segment-name', 'NODE_SEA');
  }

  execFileSync(process.execPath, postjectArgs, { stdio: 'inherit', cwd: rootDir });

  if (process.platform === 'darwin') {
    execFileSync('codesign', ['--sign', '-', outputExePath], { stdio: 'inherit' });
  }

  await fs.rm(bundlePath, { force: true });
  await fs.rm(seaConfigPath, { force: true });
  await fs.rm(blobPath, { force: true });

  console.log('');
  console.log(`Executable ready: ${outputExePath}`);
  console.log('Run it directly — it opens http://localhost:3000 and saves data/ledger-db.json beside the executable.');
}

main().catch((err) => {
  console.error('Executable build failed:', err);
  process.exit(1);
});
