**Summary**: Sub-index for the theory of computation. Every part asks the same question, what a machine can decide about a language, under a different limit on the machine: finite memory, no limit, or limited time and space.

**Last updated**: 2026-12-25

---

![[theory_of_computation_map.svg|680]]

Read the map top to bottom: a **limit on the machine** → the **machine model** → the **class** it defines → the **tool that proves a language is outside** that class. Reductions are the one proof tool shared by computability and complexity.

## Parts

| Part | Limit | Machine | Class | Outside the class |
|---|---|---|---|---|
| [[Automata Overview]] | finite memory | DFA = NFA = regex | regular | pumping lemma, Myhill-Nerode |
| [[Computability Overview]] | no limit | Turing machine | decidable | halting problem, reductions, Rice |
| Complexity | limited time / space | TM with a budget | P, NP, PSPACE | NP-complete (probably not in P) |

## How the classes nest

**Computability:** regular ⊂ decidable ⊂ recognizable

| Class        | Means                                              | Limits shown by                                | A language just outside |
| ------------ | -------------------------------------------------- | ---------------------------------------------- | ----------------------- |
| Regular      | some DFA recognizes it                             | pumping, Myhill-Nerode, streaming lower bounds | $\{0^n1^n\}$            |
| Decidable    | some TM halts on every input with the right answer | diagonalization, reductions, Rice              | $A_{TM}$                |
| Recognizable | some TM accepts exactly $L$ (may loop on the rest) | decidable = recognizable + co-recognizable     | $\overline{A_{TM}}$     |

**Complexity (all inside decidable):** P ⊆ NP ⊆ PSPACE ⊆ EXPTIME, and P ≠ EXPTIME by the time hierarchy theorem

| Class | Means | Complete problems |
|---|---|---|
| P | solvable in polynomial time | — |
| NP | "yes" has a short proof that checks quickly | SAT, 3SAT, CLIQUE, VC, IS, HAMPATH, SUBSET-SUM, 3COLOR |
| coNP | "no" has a short proof that checks quickly (the complement is in NP) | TAUT |
| Polynomial hierarchy | alternating $\exists$/$\forall$: $\Sigma_2$, $\Pi_2$, … ; sits inside PSPACE | — |
| PSPACE | solvable in polynomial space | TQBF |
| EXPTIME | solvable in exponential time; strictly bigger than P | "does $M$ accept $w$ within $t$ steps?", $t$ written in binary |

## Techniques across parts

- [[Mapping reductions|Reductions]] — mapping, oracle and poly-time; reduce **from** the known-hard problem **to** the new one
- [[Universal TM, diagonalization and undecidability|Diagonalization]] — a machine that does the opposite of every machine on the list: $A_{TM}$ undecidable, hierarchy theorems
- [[Closure properties of regular languages|Closure constructions]] — product and subset constructions; closure as a route to non-regularity
- [[Showing a language is outside a class]] — the tools for regular, decidable and recognizable, and how to choose

## Related pages

- [[Automata Overview]]
- [[Computability Overview]]
