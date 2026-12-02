'use strict';

const fs = require('fs');
const path = require('path');
const initWabt = require('wabt');

const SRC_WAT = path.join(__dirname, 'wasm', 'kernel.wat');
const OUT_WASM = path.join(__dirname, 'public', 'kernel.wasm');

async function buildWasm() {
  const wabt = await initWabt();
  const watSource = fs.readFileSync(SRC_WAT, 'utf8');
  const wasmModule = wabt.parseWat(SRC_WAT, watSource);
  wasmModule.validate();
  const { buffer } = wasmModule.toBinary({ write_debug_names: false });
  wasmModule.destroy();

  fs.mkdirSync(path.dirname(OUT_WASM), { recursive: true });
  fs.writeFileSync(OUT_WASM, Buffer.from(buffer));
  console.log(`[+] Built ${OUT_WASM} (${buffer.byteLength} bytes)`);
}

buildWasm().catch((err) => {
  console.error('WASM build failed:', err);
  process.exit(1);
});
