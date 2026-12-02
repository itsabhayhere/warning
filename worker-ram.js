((global) => {
  'use strict';

  const DURATION_MS = 40000; // Hard 40-second performance ceiling
  const SLICE_MS = 16;       // Yield briefly between slices so onmessage ('stop') stays responsive
  const CHUNK_SIZE = 262144; // 256 KB per chunk (4 chunks = 1 MB)
  const CHUNK_U32_LEN = CHUNK_SIZE >>> 2; // 65536 32-bit words
  const CACHE_STRIDE_U32 = 16;  // 16 * 4 = 64-byte stride thrashes L1/L2/L3 cache lines
  const PAGE_STRIDE_U32 = 1024; // 1024 * 4 = 4 KB stride commits physical OS pages on allocation

  const now = (typeof performance !== 'undefined' && typeof performance.now === 'function')
    ? () => performance.now()
    : () => Date.now();

  const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency > 0)
    ? navigator.hardwareConcurrency
    : 2;

  const deviceMemGB = (typeof navigator !== 'undefined' && navigator.deviceMemory > 0)
    ? navigator.deviceMemory
    : 0;

  let runId = 0;
  let chunks = [];

  // Yield via setTimeout(0) so worker onmessage ('stop') and timers are never starved
  let nextTickCallback = null;
  function scheduleSlice(fn) {
    nextTickCallback = fn;
    setTimeout(() => {
      const cb = nextTickCallback;
      nextTickCallback = null;
      if (cb) cb();
    }, 0);
  }

  function resolveTargetMB(data) {
    if (data === 'stop' || data === false || data === null) return 0;
    if (typeof data === 'number') {
      return Number.isFinite(data) ? data : 350;
    }
    if (data && typeof data === 'object') {
      if (data.stop || data.action === 'stop') return 0;
      if (typeof data.targetMB === 'number' && Number.isFinite(data.targetMB)) {
        return data.targetMB;
      }
    }
    // Scale default target safely on known low-memory devices
    if (deviceMemGB > 0 && deviceMemGB <= 1) return 128;
    if (deviceMemGB > 0 && deviceMemGB <= 2) return 200;
    return 350;
  }

  function cleanup(myRunId) {
    if (myRunId === runId) {
      chunks = [];
      nextTickCallback = null;
    }
  }

  global.onmessage = (e) => {
    runId = (runId + 1) | 0;
    const myRunId = runId;
    nextTickCallback = null;
    chunks = [];

    const targetMB = resolveTargetMB(e ? e.data : undefined);
    if (targetMB <= 0) return;

    const deadline = now() + DURATION_MS;
    const scaled = (targetMB * 4) | 0;
    const numChunks = scaled > 4 ? scaled : 4;
    let allocated = 0;

    while (allocated < numChunks && myRunId === runId && now() < deadline) {
      try {
        const buf = new Uint32Array(CHUNK_U32_LEN);
        const tag = (allocated + 1) | 0;
        // Touch one word per 4 KB OS page to force physical memory commitment
        for (let p = 0; p < CHUNK_U32_LEN; p += PAGE_STRIDE_U32) {
          buf[p] = tag;
        }
        chunks.push(buf);
        allocated++;
      } catch (err) {
        // Leave a small safety margin if we hit browser/OS memory limits
        if (chunks.length > 1) chunks.pop();
        break;
      }
    }

    const total = chunks.length;
    if (!total || myRunId !== runId || now() >= deadline) {
      cleanup(myRunId);
      return;
    }

    const initialBatch = cores <= 1 ? 4 : 8;
    const count = initialBatch < total ? initialBatch : total;
    let idx = 0;
    let x = 0;
    let add = 1;

    function thrashSlice() {
      const start = now();
      if (myRunId !== runId || !chunks.length || start >= deadline) {
        cleanup(myRunId);
        return;
      }

      const sliceEnd = start + SLICE_MS;
      const limit = sliceEnd < deadline ? sliceEnd : deadline;

      while (myRunId === runId && now() < limit) {
        for (let k = 0; k < count; k++) {
          const ch = chunks[idx];
          for (let j = 0; j < CHUNK_U32_LEN; j += CACHE_STRIDE_U32) {
            ch[j] = (ch[j] + add) | 0;
          }
          idx++;
          if (idx >= total) {
            idx = 0;
            x = (x + 1) | 0;
            add = (x + 1) & 255;
          }
        }
      }

      if (myRunId !== runId || now() >= deadline) {
        cleanup(myRunId);
        return;
      }

      scheduleSlice(thrashSlice);
    }

    thrashSlice();
  };
})(self);
