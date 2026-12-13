// Exhaustive verification of Circuit 1 (Moore Traffic Light FSM)
// and Circuit 2 (Mod-6 Synchronous Counter with TC & Wrap-Around Proof)

function assert(cond, msg) {
  if (!cond) throw new Error("ASSERTION FAILED: " + msg);
}

console.log("=== CIRCUIT 1: TWO-ROAD TRAFFIC LIGHT CONTROLLER (MOORE FSM) ===");
const stateNames = ["S0 (A=G, B=R)", "S1 (A=Y, B=R)", "S2 (A=R, B=G)", "S3 (A=R, B=Y)"];
const fsmRows = [];
for (let q1 = 0; q1 <= 1; q1++) {
  for (let q0 = 0; q0 <= 1; q0++) {
    for (let ta = 0; ta <= 1; ta++) {
      for (let tb = 0; tb <= 1; tb++) {
        const s = (q1 << 1) | q0;
        // Spec next state
        let ns;
        if (s === 0) ns = ta ? 0 : 1;
        else if (s === 1) ns = 2;
        else if (s === 2) ns = tb ? 2 : 3;
        else ns = 0;

        // Minimized Boolean equations
        const d1 = q1 ^ q0;
        const d0 = (~q0 & 1) & (((~q1 & 1) & (~ta & 1)) | (q1 & (~tb & 1)));
        const nsCalc = (d1 << 1) | d0;
        assert(ns === nsCalc, `FSM mismatch at Q1Q0=${q1}${q0}, TATB=${ta}${tb}: spec=${ns}, calc=${nsCalc}`);

        // Moore outputs
        const GA = (~q1 & 1) & (~q0 & 1);
        const YA = (~q1 & 1) & q0;
        const RA = q1;
        const GB = q1 & (~q0 & 1);
        const YB = q1 & q0;
        const RB = ~q1 & 1;

        // Safety invariants
        assert(GA + YA + RA === 1, "Road A one-hot violated");
        assert(GB + YB + RB === 1, "Road B one-hot violated");
        assert((RA | RB) === 1, "At least one road must be RED");
        assert(((GA | YA) & (GB | YB)) === 0, "Conflicting green/yellow lights!");

        fsmRows.push({ q1, q0, ta, tb, d1, d0, GA, YA, RA, GB, YB, RB });
      }
    }
  }
}
console.log(`Verified all ${fsmRows.length} rows of FSM truth table + safety invariants.`);

console.log("\n=== CIRCUIT 2: MOD-6 SYNCHRONOUS COUNTER ===");
for (let q2 = 0; q2 <= 1; q2++) {
  for (let q1 = 0; q1 <= 1; q1++) {
    for (let q0 = 0; q0 <= 1; q0++) {
      const q = (q2 << 2) | (q1 << 1) | q0;
      const specNext = q < 5 ? q + 1 : 0; // 0..4 -> q+1; 5 -> 0; 6,7 -> 0 (1-cycle recovery)

      // Direct minimized K-map equations (with 110,111 -> 000)
      const d0 = (~q0 & 1) & (~(q2 & q1) & 1);
      const d1 = (~q2 & 1) & (q1 ^ q0);
      const d2 = ((~q2 & 1) & q1 & q0) | (q2 & (~q1 & 1) & (~q0 & 1));
      const calcNext = (d2 << 2) | (d1 << 1) | d0;
      assert(specNext === calcNext, `Counter K-map mismatch at ${q}: spec=${specNext}, calc=${calcNext}`);

      // TC-gated synchronous incrementer equivalence
      const inc0 = ~q0 & 1;
      const inc1 = q1 ^ q0;
      const inc2 = q2 ^ (q1 & q0);
      const tc = q2 & (~q1 & 1) & (~q0 & 1 ? 0 : 1); // wait: Q2 & !Q1 & Q0
      const TC = q2 & (~q1 & 1) & q0;
      const WRAP = q2 & (q1 | q0); // TC | (Q2 & Q1)
      assert(WRAP === (TC | (q2 & q1)), "WRAP != TC | (Q2 & Q1)");

      const d0_wrap = inc0 & (~WRAP & 1);
      const d1_wrap = inc1 & (~WRAP & 1);
      const d2_wrap = inc2 & (~WRAP & 1);
      assert(d0 === d0_wrap && d1 === d1_wrap && d2 === d2_wrap, `WRAP mismatch at ${q}`);
      assert(TC === (q === 5 ? 1 : 0), `TC wrong at ${q}`);

      console.log(`State ${q} (${q2}${q1}${q0}) -> Next ${calcNext} (${d2}${d1}${d0}) | TC=${TC}, WRAP=${WRAP}`);
    }
  }
}

// Simulate 14 clock cycles starting from 000
let cur = 0;
const seq = [];
for (let i = 0; i < 14; i++) {
  seq.push(cur);
  const q2 = (cur >> 2) & 1, q1 = (cur >> 1) & 1, q0 = cur & 1;
  const d0 = (~q0 & 1) & (~(q2 & q1) & 1);
  const d1 = (~q2 & 1) & (q1 ^ q0);
  const d2 = ((~q2 & 1) & q1 & q0) | (q2 & (~q1 & 1) & (~q0 & 1));
  cur = (d2 << 2) | (d1 << 1) | d0;
}
console.log("14-cycle simulation from 0:", seq.join(" -> "));
assert(seq.slice(0, 12).join(",") === "0,1,2,3,4,5,0,1,2,3,4,5", "Periodic sequence failed!");
console.log("ALL VERIFICATIONS PASSED!");
