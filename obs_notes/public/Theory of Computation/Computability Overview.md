**Summary**: Sub-index for the computability part of [[Theory of Computation Overview]]: what can be computed with **no limit** on memory or time. A Turing machine may run forever, so the questions become which languages are decidable, which are only recognizable, and which are neither.

**Last updated**: 2026-12-25

---

**The question:** which languages does some machine **decide** (always halts with the right answer), and which can it only **recognize** (accepts members, may loop on non-members)?

**The limit:** none. The machine may use any amount of tape and run forever.

## Topics

| Topic                                                | Core idea                                                                           |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [[Turing machines and the Church-Turing thesis]]     | TM = DFA + infinite tape; recognize ≠ decide; every reasonable model is equivalent  |
| [[Universal TM, diagonalization and undecidability]] | $U$ runs any TM ⇒ $A_{TM}$ recognizable; diagonalization ⇒ $A_{TM}$ undecidable     |
| [[Mapping reductions]]                               | $A \le_m B$: hardness flows $A \to B$; classify languages by reducing from $A_{TM}$ |
| Rice's theorem                                       | every nontrivial property of $L(M)$ is undecidable                                  |
| Oracle reductions and the recursion theorem          | $\le_T$ transfers undecidability, not recognizability; a TM can get its own code    |
| Logic and incompleteness                             | "provable" is recognizable, "true" is not ⇒ some true statements are unprovable     |
| Kolmogorov complexity                                | $K(x)$ = shortest description; most strings incompressible; $K$ not computable      |

## Techniques used here

- [[Universal TM, diagonalization and undecidability|Diagonalization]] — $A_{TM}$ undecidable
- [[Mapping reductions]] — moving hardness from a known language to a new one
- [[Showing a language is outside a class]] — diagonalization, reductions from $A_{TM}$, decidable = recognizable + co-recognizable

## Related pages

- [[Theory of Computation Overview]]
- [[Automata Overview]]
