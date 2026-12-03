**Summary**: Shrinks a DFA to the fewest states possible by deleting unreachable states and merging states no input can tell apart. Every regular language has exactly one smallest DFA, up to renaming its states.

**Last updated**: 2026-12-02

---

Throughout, $M = (Q, \Sigma, \delta, q_0, F)$ is a [[Deterministic finite automaton (DFA)|DFA]] and $\delta^*(q, w)$ is the state reached from $q$ after reading $w$.

## Definitions

| Term                                      | Meaning                                                                                                            |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **inaccessible** state                    | no string reaches it from $q_0$; it can never affect the answer                                                    |
| $p, q$ **distinguishable**                | some string $w$ makes exactly one of $\delta^*(p, w)$, $\delta^*(q, w)$ accept; $w$ is a **distinguishing string** |
| $p, q$ **indistinguishable** ($p \sim q$) | every $w$ gets the same answer from both; they can be merged                                                       |
| **irreducible** DFA                       | every two distinct states are distinguishable                                                                      |

- $\varepsilon$ distinguishes every accept state from every non-accept state.
- **Propagation:** if $\sigma w$ distinguishes $p, q$, then $w$ distinguishes $\delta(p, \sigma), \delta(q, \sigma)$. Read backwards: if the $\sigma$-successors are distinguishable, so are $p$ and $q$. The algorithm runs on this.
- $\sim$ is an equivalence relation, and it respects moves: $p \sim q \Rightarrow \delta(p, \sigma) \sim \delta(q, \sigma)$.

## MINIMIZE-DFA

1. **Remove inaccessible states**: search from $q_0$ and keep only what it reaches.
2. **Mark the obvious pairs**: in a table of all pairs $\{p, q\}$, mark each pair with one accept state and one non-accept state.
3. **Propagate**: repeat until a full pass marks nothing new. Mark $\{p, q\}$ if, for some $\sigma$, the pair $\{\delta(p, \sigma), \delta(q, \sigma)\}$ is already marked.
4. **Merge**: the unmarked pairs are exactly the indistinguishable ones. Make one state per class $[p]$, with $\delta([p], \sigma) = [\delta(p, \sigma)]$, start $[q_0]$ and accept states $\{[p] : p \in F\}$. This is well defined because $\sim$ respects moves.

Marked $\iff$ distinguishable, by induction on the length of the shortest distinguishing string. Each pass marks at least one new pair or stops, so there are at most $\lvert Q\rvert^2$ passes: polynomial time.

## The theorem

**Claim.** The output recognizes the same language, has no inaccessible states and is irreducible. Any DFA with those two properties is the **unique minimal DFA** for its language, up to renaming states.

**Why no DFA can be smaller.** Say the output has $k$ states. Each is reached by some string, $s_1, \dots, s_k$. Any two of these strings lead to distinguishable states, so for each pair there is a $w$ with exactly one of $s_iw, s_jw$ in $L$. Take any DFA for $L$ with fewer than $k$ states. By pigeonhole two strings $s_i, s_j$ end in the same state. From there, $w$ leads both to the same state and the same answer, which is a contradiction.

**Why it is unique.** If $M'$ is also minimal for $L$, map the state $s_i$ reaches in the output to the state $s_i$ reaches in $M'$. The same pigeonhole argument shows this is a one-to-one map that preserves moves, start and accept states.

## Examples

**Merging.** States $A$ (start), $B$, $C$, $D$, $E$; accept $C$ and $D$. $L$ = "ends in 1".

| | on 0 | on 1 |
|---|---|---|
| $A$ | $B$ | $C$ |
| $B$ | $B$ | $D$ |
| $C$ | $B$ | $D$ |
| $D$ | $B$ | $C$ |
| $E$ | $E$ | $A$ |

1. Nothing reaches $E$, so remove it.
2. Mark $\{A,C\}, \{A,D\}, \{B,C\}, \{B,D\}$.
3. $\{A,B\}$ goes to $\{B,B\}$ on 0 and to $\{C,D\}$ on 1, neither marked. $\{C,D\}$ goes to $\{B,B\}$ on 0 and $\{D,C\}$ on 1, neither marked. Nothing new is marked, so stop.
4. Merge into $[AB]$ and $[CD]$: a 2-state DFA.

**Propagation does the work.** Take the "ends in 01" DFA from [[Subset construction]], with states $\{A\}, \{A,B\}, \{A,C\}$, where only $\{A,C\}$ accepts. Step 2 marks the two pairs containing $\{A,C\}$. Step 3 then marks $\{\{A\}, \{A,B\}\}$, because on 1 they go to $\{A\}$ and $\{A,C\}$, a marked pair. The distinguishing string is $1$. Every pair is marked, so this DFA was already minimal.

## Related pages

- [[Deterministic finite automaton (DFA)]]
- [[Subset construction]]
- [[Myhill-Nerode theorem]]
- [[Pumping lemma and nonregularity]]
- [[Regular language]]
