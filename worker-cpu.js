((global) => {
  'use strict';

  const DURATION_MS = 40000; // Hard 40-second performance ceiling
  const SLICE_MS = 16;       // Yield briefly between slices so onmessage ('stop') stays responsive
  const BUFFER_LEN = 8192;   // 64 KB reusable Float64Array (fits in L1/L2 cache)
  const INNER_LOOP = 5000;
  const INV_UINT32 = 1 / 4294967296;

  const now = (typeof performance !== 'undefined' && typeof performance.now === 'function')
    ? () => performance.now()
    : () => Date.now();

  const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency > 0)
    ? navigator.hardwareConcurrency
    : 2;

  const { sqrt, sin, cos, tan, PI } = Math;

  // Allocate once at worker scope to eliminate GC churn across restarts
  let sharedBuf;
  try {
    sharedBuf = new Float64Array(BUFFER_LEN);
  } catch (err) {
    sharedBuf = new Float64Array(1024);
  }

  let runId = 0;
  let nextTickCallback = null;

  // Yield via setTimeout(0) so worker onmessage ('stop') and timers are never starved
  function scheduleSlice(fn) {
    nextTickCallback = fn;
    setTimeout(() => {
      const cb = nextTickCallback;
      nextTickCallback = null;
      if (cb) cb();
    }, 0);
  }

  function shouldStop(data) {
    return data === 'stop' ||
      data === false ||
      data === null ||
      data === 0 ||
      (data && typeof data === 'object' && (data.stop || data.action === 'stop'));
  }

  global.onmessage = (e) => {
    runId = (runId + 1) | 0;
    const myRunId = runId;
    nextTickCallback = null;

    if (e && shouldStop(e.data)) return;

    const deadline = now() + DURATION_MS;
    const buf = sharedBuf;
    const bufLen = buf.length;
    const batchSize = cores <= 1 ? 1 : 2;
    let acc = 0;
    let seed = ((now() | 0) ^ 0x9e3779b9) | 0 || 1;

    function cpuSlice() {
      const start = now();
      if (myRunId !== runId || start >= deadline) {
        if (myRunId === runId) nextTickCallback = null;
        return;
      }

      const sliceEnd = start + SLICE_MS;
      const limit = sliceEnd < deadline ? sliceEnd : deadline;

      // Keep hot state in local variables so JIT can allocate them to CPU/FPU registers
      let a = acc;
      let s = seed | 0;

      while (myRunId === runId && now() < limit) {
        for (let b = 0; b < batchSize; b++) {
          s ^= s << 13;
          s ^= s >>> 17;
          s ^= s << 5;
          a += sqrt((s >>> 0) * INV_UINT32 * 1e15) * PI;
          a += sin(a) * cos(a * 0.7) * tan(a * 0.3 + 0.001);

          for (let i = 0; i < INNER_LOOP; i++) {
            s ^= s << 13;
            s ^= s >>> 17;
            s ^= s << 5;
            a += i * ((s >>> 0) * INV_UINT32) * sin(i);
          }

          for (let j = 0; j < bufLen; j++) {
            s ^= s << 13;
            s ^= s >>> 17;
            s ^= s << 5;
            buf[j] = a * ((s >>> 0) * INV_UINT32);
          }

          if (!(a > -1e18 && a < 1e18)) {
            a = 0;
          }
        }
      }

      acc = a;
      seed = s || 1;

      if (myRunId !== runId || now() >= deadline) {
        if (myRunId === runId) nextTickCallback = null;
        return;
      }

      scheduleSlice(cpuSlice);
    }

    cpuSlice();
  };
})(self);
