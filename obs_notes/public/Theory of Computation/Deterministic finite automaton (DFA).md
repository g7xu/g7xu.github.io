**Summary**: A DFA is a machine with a fixed, finite memory (its states) that reads the input once, left to right, with exactly one move per symbol, and accepts if it ends in an accept state.

**Last updated**: 2026-12-02

---

## Definition

A DFA is a 5-tuple $M = (Q, \Sigma, \delta, q_0, F)$:

| Part | Meaning |
|---|---|
| $Q$ | finite set of states |
| $\Sigma$ | alphabet (see [[Formal language]]) |
| $\delta: Q \times \Sigma \to Q$ | transition function: **exactly one** next state for each (state, symbol) |
| $q_0 \in Q$ | start state |
| $F \subseteq Q$ | a **set** of accept states: zero, one or many |

- **Deterministic** = $\delta$ is a total function; no choices, no missing arrows. A drawing with missing arrows means an implicit **dead state** (non-accepting, loops to itself).
- **Finite** = $\lvert Q\rvert$ is fixed in advance, independent of the input length.

## When a DFA accepts

- **Run** on $w = w_1 \cdots w_n$: $r_0 = q_0$, $r_{i+1} = \delta(r_i, w_{i+1})$.
- $M$ **accepts** $w$ iff the run ends in an accept state: $r_n \in F$.
- Every string has **exactly one** run, so every string is either accepted or rejected.
- $L(M)$ = all strings $M$ accepts; $M$ **recognizes** $L(M)$.
## Examples

| Language over $\{0,1\}$ | States remember                          | DFA                                                          |
| ----------------------- | ---------------------------------------- | ------------------------------------------------------------ |
| odd number of 1s        | parity of 1s so far                      | 2 states $p$ (start), $q$ (accept); 0 stays, 1 swaps         |
| contains $001$          | longest suffix that is a prefix of $001$ | $q, q_0, q_{00}, q_{001}$; $q_{001}$ accepting and absorbing |

## Related pages

- [[Formal language]]
- [[Regular language]]
- [[Product construction]]
- [[Nondeterministic finite automaton (NFA)]]
- [[Automata Overview]]
