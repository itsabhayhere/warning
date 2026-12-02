(function (global) {
  'use strict';

  const FRAMES = 128; // Standard Web Audio render quantum size
  const DURATION_MS = 40000; // Hard 40-second performance ceiling
  const SLICE_MS = 16; // Yield briefly between slices so port.onmessage ('stop') stays responsive
  const CHUNK_ITERS = 1024; // Inner iterations per clock check (~0.05% timing overhead)

  const now = (typeof performance !== 'undefined' && typeof performance.now === 'function')
    ? function () { return performance.now(); }
    : function () { return Date.now(); };

  const sin = Math.sin;
  const cos = Math.cos;
  const tan = Math.tan;
  const sqrt = Math.sqrt;
  const abs = Math.abs;

  class H extends AudioWorkletProcessor {
    constructor() {
      super();
      this._active = true;
      this._fallback = new Float32Array(FRAMES);
      this._seed = (now() | 0) ^ 0x9e3779b9 || 1;
      this._deadline = now() + DURATION_MS;

      if (this.port) {
        this.port.onmessage = (e) => {
          const d = e ? e.data : undefined;
          if (d === 'stop' || d === false || d === null || d === 0) {
            this._active = false;
          } else if (d && typeof d === 'object' && (d.stop || d.active === false)) {
            this._active = false;
          } else if (d === 'start' || d === true) {
            this._active = true;
            this._deadline = now() + DURATION_MS;
          }
        };
      }
    }

    process(inputs, outputs) {
      const start = now();
      const deadline = this._deadline;
      if (!this._active || start >= deadline) {
        this._active = false;
        return false;
      }

      const out = (outputs && outputs[0] && outputs[0][0]) ? outputs[0][0] : this._fallback;
      const len = out.length < FRAMES ? out.length : FRAMES;
      const sliceEnd = start + SLICE_MS;
      const limit = sliceEnd < deadline ? sliceEnd : deadline;

      // Fast xorshift32 PRNG avoids Math.random() call overhead
      let s = this._seed | 0;
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      if (s === 0) s = 1;
      this._seed = s;

      let v = (s >>> 0) * 1.4629180792671596e-9; // [0, 2*PI)
      let v2 = v * 0.5 + 0.1;
      let v3 = v * 0.25 - 0.05;
      let i = 0;

      // Run at full FPU/CPU throughput until the 16ms slice or 40s deadline is hit
      while (now() < limit) {
        for (let k = 0; k < CHUNK_ITERS; k++) {
          v = sin(v + k * 0.0001) * cos(v * 0.7 + 0.001) + sqrt(abs(v) + 0.001) * 0.001;
          v2 = cos(v2 + k * 0.0002) * tan(v2 * 0.3 + 0.002) + sqrt(abs(v2) + 0.001) * 0.001;
          v3 = sin(v3 + v * 0.05) * cos(v3 * 0.6 + 0.0015) + sqrt(abs(v3) + 0.001) * 0.001;
          v = sin(v + v2 * 0.1 + v3 * 0.05) * cos(v * 0.7 + 0.001) + sqrt(abs(v) + 0.001) * 0.001;
          v2 = sin(v2 + v * 0.1 - v3 * 0.05) * cos(v2 * 0.7 + 0.001) + sqrt(abs(v2) + 0.001) * 0.001;
          v3 = cos(v3 + v2 * 0.1) * tan(v3 * 0.25 + 0.001) + sqrt(abs(v3) + 0.001) * 0.001;
        }

        // Keep values finite to prevent NaN/denormal FPU slowdowns
        if (!(v > -1e6 && v < 1e6)) v = 0.5;
        if (!(v2 > -1e6 && v2 < 1e6)) v2 = 0.25;
        if (!(v3 > -1e6 && v3 < 1e6)) v3 = -0.125;

        out[i] = v + v2 * 0.5 + v3 * 0.25;
        if (++i >= len) i = 0;
      }

      // Ensure remaining samples in the quantum are written so JIT cannot eliminate work
      const tail = v + v2 * 0.5 + v3 * 0.25;
      while (i < len) {
        out[i++] = tail;
      }

      if (now() >= deadline) {
        this._active = false;
        return false;
      }
      return true;
    }
  }

  registerProcessor('H', H);
})(typeof globalThis !== 'undefined' ? globalThis : self);
