**Summary**: A DFA is a machine with a fixed, finite memory (its states) that reads the input once, left to right, with exactly one move per symbol, and accepts if it ends in an accept state.

**Last updated**: 2026-12-25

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
- **Whole-string version of $\delta$**: $\delta^*(q, w)$ = the state reached from $q$ after reading all of $w$. Formally $\delta^*(q, \varepsilon) = q$ and $\delta^*(q, wa) = \delta(\delta^*(q, w), a)$. So $M$ accepts $w$ iff $\delta^*(q_0, w) \in F$.

## Examples

| Language over $\{0,1\}$ | States remember                          | DFA                                                          |
| ----------------------- | ---------------------------------------- | ------------------------------------------------------------ |
| odd number of 1s        | parity of 1s so far                      | 2 states $p$ (start), $q$ (accept); 0 stays, 1 swaps         |
| contains $001$          | longest suffix that is a prefix of $001$ | $s_\varepsilon$ (start), $s_0, s_{00}, s_{001}$; table below     |

The DFA for "contains $001$"; each name says which prefix has been matched, and $s_{001}$ is the only accept state:

| | on 0 | on 1 |
|---|---|---|
| $s_\varepsilon$ (start) | $s_0$ | $s_\varepsilon$ |
| $s_0$ | $s_{00}$ | $s_\varepsilon$ |
| $s_{00}$ | $s_{00}$ | $s_{001}$ |
| $s_{001}$ (accept) | $s_{001}$ | $s_{001}$ |

In $s_{00}$ a further 0 stays put, because the last two symbols are still $00$.

## Related pages

- [[Formal language]]
- [[Regular language]]
- [[Product construction]]
- [[Nondeterministic finite automaton (NFA)]]
- [[Automata Overview]]
