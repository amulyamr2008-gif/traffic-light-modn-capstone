# Digital Logic Capstone: Traffic-Light Controller (Moore FSM) & Mod-6 Synchronous Counter

End-to-end digital logic design capstone featuring two synchronous sequential circuits, complete Karnaugh-map minimization, gate/flip-flop schematics, algebraic wrap-around proof, and architectural reflection.

## Deliverable

- **[Traffic_Light_and_ModN_Counter_Design.pdf](./Traffic_Light_and_ModN_Counter_Design.pdf)** — Complete 7-page engineering design document containing:
  1. **Two-Road Traffic-Light Controller (Moore FSM)**
     - 4-state Moore specification (`S0`–`S3`), vehicle presence inputs (`T_A`, `T_B`), and 6 lamp outputs (`G_A, Y_A, R_A, G_B, Y_B, R_B`)
     - Binary state assignment (`Q1, Q0`), complete 16-row state transition & output table
     - 4-variable K-maps for next-state logic (`D1 = Q1 ⊕ Q0`, `D0 = Q0'(Q1'T_A' + Q1T_B')`) and 2-variable K-maps for Moore outputs
     - Mutual-exclusion safety proof (`R_A + R_B = 1`) and full gate/flip-flop schematic
  2. **Mod-6 Synchronous Counter (`N = 6`, `5 ≤ N ≤ 10`)**
     - 3-bit synchronous counter (`000`–`101`) with Terminal Count (`TC = Q2·Q1'·Q0`) and single-cycle self-recovery from unused states (`110`, `111`)
     - 3-variable K-maps for `D2, D1, D0, TC`, algebraic & inductive wrap-around proof, 8-cycle timing diagram, and gate/flip-flop schematic
  3. **Design Reflection**
     - Why a Moore FSM is preferred over a Mealy FSM for safety-critical traffic-light control

## Verification

Run the exhaustive truth-table, K-map equation, safety invariant, and 14-cycle counter simulation check with Node.js:

```bash
node verify_circuits.js
```

## Regenerating the Design Document

```bash
node build_doc.js
```

Print `design_doc.html` to PDF using Chrome/Edge headless or any browser (`Letter` size, `0.52in` margins).
