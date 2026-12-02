(module
  (memory (export "memory") 1)

  ;; Fast xorshift32 PRNG
  (func $xorshift32 (export "xorshift32") (param $s i32) (result i32)
    (local.set $s (i32.xor (local.get $s) (i32.shl (local.get $s) (i32.const 13))))
    (local.set $s (i32.xor (local.get $s) (i32.shr_u (local.get $s) (i32.const 17))))
    (local.set $s (i32.xor (local.get $s) (i32.shl (local.get $s) (i32.const 5))))
    (local.get $s)
  )

  ;; Compute-intensive f64 kernel for AudioWorklet
  (func (export "run_worklet_kernel") (param $iters i32) (param $v f64) (result f64)
    (local $k i32)
    (local.set $k (i32.const 0))
    (block $break
      (loop $top
        (br_if $break (i32.ge_s (local.get $k) (local.get $iters)))
        (local.set $v
          (f64.add
            (f64.mul (local.get $v) (f64.const 0.70001))
            (f64.mul
              (f64.sqrt (f64.add (f64.abs (local.get $v)) (f64.const 0.001)))
              (f64.const 0.001)
            )
          )
        )
        (if (f64.gt (local.get $v) (f64.const 1.0))
          (then (local.set $v (f64.sub (local.get $v) (f64.const 2.0))))
        )
        (local.set $k (i32.add (local.get $k) (i32.const 1)))
        (br $top)
      )
    )
    (local.get $v)
  )

  ;; CPU/buffer kernel writing f64 values into linear memory (up to 8192 f64s)
  (func (export "run_cpu_kernel") (param $iters i32) (param $buf_len i32) (param $seed i32) (param $acc f64) (result f64)
    (local $i i32)
    (local $j i32)
    (local $r f64)

    (local.set $i (i32.const 0))
    (block $break_i
      (loop $loop_i
        (br_if $break_i (i32.ge_s (local.get $i) (local.get $iters)))
        (local.set $seed (call $xorshift32 (local.get $seed)))
        (local.set $r (f64.convert_i32_u (local.get $seed)))
        (local.set $acc
          (f64.add
            (local.get $acc)
            (f64.sqrt (f64.mul (local.get $r) (f64.const 0.000001)))
          )
        )
        (local.set $i (i32.add (local.get $i) (i32.const 1)))
        (br $loop_i)
      )
    )

    (if (i32.gt_s (local.get $buf_len) (i32.const 8192))
      (then (local.set $buf_len (i32.const 8192)))
    )

    (local.set $j (i32.const 0))
    (block $break_j
      (loop $loop_j
        (br_if $break_j (i32.ge_s (local.get $j) (local.get $buf_len)))
        (local.set $seed (call $xorshift32 (local.get $seed)))
        (f64.store
          (i32.shl (local.get $j) (i32.const 3))
          (f64.mul (local.get $acc) (f64.convert_i32_u (local.get $seed)))
        )
        (local.set $j (i32.add (local.get $j) (i32.const 1)))
        (br $loop_j)
      )
    )

    (if (f64.gt (local.get $acc) (f64.const 1e18))
      (then (local.set $acc (f64.const 0.0)))
    )
    (local.get $acc)
  )
)
