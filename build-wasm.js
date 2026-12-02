'use strict';

const fs = require('fs');
const path = require('path');
const initWabt = require('wabt');

const SRC_WAT = path.join(__dirname, 'wasm', 'kernel.wat');
const OUT_WASM = path.join(__dirname, 'public', 'kernel.wasm');

async function isUpToDate(srcPath, outPath) {
  try {
    const [srcStat, outStat] = await Promise.all([
      fs.promises.stat(srcPath),
      fs.promises.stat(outPath),
    ]);
    return outStat.size > 0 && outStat.mtimeMs >= srcStat.mtimeMs;
  } catch {
    return false;
  }
}

async function buildWasm() {
  const startMs = performance.now();
  const force = process.argv.includes('--force') || process.argv.includes('-f');

  if (!force && await isUpToDate(SRC_WAT, OUT_WASM)) {
    console.log(`[=] Up-to-date: ${OUT_WASM}`);
    return;
  }

  // Initialize WABT and read the WAT source concurrently
  const [wabt, watSource] = await Promise.all([
    initWabt(),
    fs.promises.readFile(SRC_WAT, 'utf8'),
  ]);

  const wasmModule = wabt.parseWat(SRC_WAT, watSource);
  let buffer;
  try {
    wasmModule.validate();
    ({ buffer } = wasmModule.toBinary({
      write_debug_names: false,
      canonicalize_lebs: true,
    }));
  } finally {
    wasmModule.destroy();
  }

  // Zero-copy Buffer view + atomic write via temp file
  const view = Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const outDir = path.dirname(OUT_WASM);
  const tmpPath = `${OUT_WASM}.tmp`;
  await fs.promises.mkdir(outDir, { recursive: true });
  await fs.promises.writeFile(tmpPath, view);
  await fs.promises.rename(tmpPath, OUT_WASM);

  const elapsedMs = (performance.now() - startMs).toFixed(1);
  console.log(`[+] Built ${OUT_WASM} (${view.byteLength} bytes in ${elapsedMs}ms)`);
}

buildWasm().catch((err) => {
  console.error('WASM build failed:', err);
  process.exit(1);
});
