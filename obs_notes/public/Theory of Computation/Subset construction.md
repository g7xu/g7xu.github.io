**Summary**: Converts any NFA into a DFA recognizing the same language by letting each DFA state be the **set** of NFA states the NFA could currently be in. So NFAs are no more powerful than DFAs; they can only be smaller.

**Last updated**: 2026-12-25

---

## Construction

Given an [[Nondeterministic finite automaton (NFA)|NFA]] $N = (Q, \Sigma, \delta, Q_0, F)$, let $E(S)$ = the **$\varepsilon$-closure** of $S$: every state reachable from $S$ by zero or more $\varepsilon$-moves. Build the DFA $M = (Q', \Sigma, \delta', q_0', F')$:

| DFA part | Definition | In words |
|---|---|---|
| $Q' = 2^Q$ | all subsets of $Q$ | "the set of places the NFA might be" |
| $q_0' = E(Q_0)$ | closure of the start states | where the NFA might be before reading anything |
| $\delta'(R, \sigma) = E\big(\bigcup_{r \in R} \delta(r, \sigma)\big)$ | take every $\sigma$-move, then every $\varepsilon$-move | where it might be after one more symbol |
| $F' = \{R : R \cap F \ne \emptyset\}$ | sets containing an accept state | some path could be accepting |

- At most $2^{\lvert Q\rvert}$ states; in practice draw only the subsets **reachable** from $q_0'$.
- $\emptyset$ is a legal DFA state: the dead state (every path has died).

## Intuition: fingers on states

Instead of guessing which branch to take, put a finger on **every** state the NFA could be in. On each symbol, move every finger along every matching arrow; a finger with nowhere to go is lifted. The set of states under your fingers is the DFA state.

## Example: strings ending in 01

The NFA guesses where the final `01` starts: $A \xrightarrow{0,1} A$, $A \xrightarrow{0} B$, $B \xrightarrow{1} C$; start $A$, accept $C$. Build the DFA row by row from $\{A\}$, adding only sets that are reached:

| DFA state | on 0 | on 1 | Accept? |
|---|---|---|---|
| $\{A\}$ (start) | $\{A,B\}$ | $\{A\}$ | no |
| $\{A,B\}$ | $\{A,B\}$ ($B$ has no 0-arrow) | $\{A,C\}$ | no |
| $\{A,C\}$ | $\{A,B\}$ | $\{A\}$ | yes: contains $C$ |

Three of the $2^3 = 8$ subsets are reachable. Each has a meaning: $\{A\}$ = "the input so far ends in neither 0 nor 01", $\{A,B\}$ = "just read a 0", $\{A,C\}$ = "just read 01". Trace on `1101`: $\{A\} \to \{A\} \to \{A\} \to \{A,B\} \to \{A,C\}$, which accepts.

**With $\varepsilon$-moves.** States $1, 2$, start $\{1\}$, with $1 \xrightarrow{\varepsilon} 2$. The DFA's start state is $E(\{1\}) = \{1, 2\}$, **not** $\{1\}$. Forgetting the closure at the start, or after a move, is the classic mistake.

## Proof

**Claim.** For every $w$, $\delta'^*(q_0', w)$ = the set of NFA states reachable from $Q_0$ by a path that reads exactly $w$ (with $\varepsilon$-moves anywhere). Induction on $\lvert w\rvert$:
- Base $w = \varepsilon$: $q_0' = E(Q_0)$ is exactly what is reachable while reading nothing.
- Step $w \to w\sigma$: a path reading $w\sigma$ is a path reading $w$, then one $\sigma$-move, then $\varepsilon$-moves. That is what $\delta'$ computes from the set reachable on $w$.

**Conclusion.** $N$ accepts $w$ $\iff$ some path reading $w$ ends in $F$ $\iff$ $\delta'^*(q_0', w) \cap F \ne \emptyset$ $\iff$ $M$ accepts $w$. $\blacksquare$

## Consequences

- $L$ is [[Regular language|regular]] $\iff$ some NFA recognizes it. So regularity can be proved with an NFA.
- This is what makes the NFA proofs of reverse, concatenation and star in [[Closure properties of regular languages]] count.
- **The blow-up can be necessary**: "$k$-th symbol from the end is 1" has a $(k+1)$-state NFA, but every DFA needs $2^k$ states, since all $2^k$ strings of length $k$ must reach different states.

## Related pages

- [[Nondeterministic finite automaton (NFA)]]
- [[Deterministic finite automaton (DFA)]]
- [[Regular language]]
- [[Product construction]]
- [[Closure properties of regular languages]]
- [[DFA minimization]]
- [[Kleene's theorem]]
