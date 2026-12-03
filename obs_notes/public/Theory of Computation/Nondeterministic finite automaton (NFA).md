**Summary**: An NFA is a finite automaton that may have zero, one or several moves per symbol, may move without reading ($\varepsilon$-moves), and may start in several states. It accepts a string if **at least one** way of running ends in an accept state.

**Last updated**: 2026-12-02

---

## Definition

An NFA is a 5-tuple $N = (Q, \Sigma, \delta, Q_0, F)$:

| Part                                          | Meaning                                                                      | Compare with a [[Deterministic finite automaton (DFA)\|DFA]] |
| --------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------ |
| $Q$                                           | finite set of states                                                         | same                                                         |
| $\Sigma$                                      | alphabet                                                                     | same                                                         |
| $\delta: Q \times \Sigma_\varepsilon \to 2^Q$ | a **set** of next states for each state and each symbol **or** $\varepsilon$ | DFA: exactly one state, no $\varepsilon$                     |
| $Q_0 \subseteq Q$                             | a **set** of start states                                                    | DFA: one start state                                         |
| $F \subseteq Q$ | a **set** of accept states: zero, one or many | same: a DFA may also have many accept states |

- $\Sigma_\varepsilon = \Sigma \cup \{\varepsilon\}$; $2^Q$ = all subsets of $Q$.
- $\delta(q, a) = \emptyset$ is allowed: that branch simply dies.
- Several start states can be reduced to one: a new start state with an $\varepsilon$-move to each old one.

## When an NFA accepts

$N$ accepts $w$ if $w$ can be written as $w = y_1 \cdots y_k$ with each $y_i \in \Sigma_\varepsilon$, and there are states $r_0, \dots, r_k$ with
1. $r_0 \in Q_0$,
2. $r_{i+1} \in \delta(r_i, y_{i+1})$ for $i = 0, \dots, k-1$,
3. $r_k \in F$.

- **Exists** one accepting path, not "all paths accept". Other paths may die or end outside $F$.
- Inserting $\varepsilon$'s into the split is how $\varepsilon$-moves are taken.
- $L(N)$ = all strings $N$ accepts.
- Two readings: **guessing** (the machine guesses the right path, the accept state verifies the guess) or **parallel** (follow every path at once; accept if any ends in $F$).

## Examples

| NFA | Language |
|---|---|
| start $\xrightarrow{1}$ accept | $\{1\}$ (a DFA needs a third, dead state) |
| two start states: $s_1 \xrightarrow{1} f$ and $s_2 \xrightarrow{0} m \xrightarrow{0} f$, $f$ accepting | $\{1, 00\}$ |
| start loops on $0,1$; start $\xrightarrow{0,\ \varepsilon} m \xrightarrow{0}$ accept; accept loops on $0,1$ | $\{w : w \text{ contains a } 0\}$ |

Worked trace: $Q_0 = \{q_1, q_2\}$, $F = \{q_4\}$, moves $q_1 \xrightarrow{0} q_3$, $q_3 \xrightarrow{0} q_4$, $q_3 \xrightarrow{\varepsilon} q_2$, $q_2 \xrightarrow{1} q_4$.
- $00$: $q_1 \xrightarrow{0} q_3 \xrightarrow{0} q_4$, accepted.
- $01$: $q_1 \xrightarrow{0} q_3 \xrightarrow{\varepsilon} q_2 \xrightarrow{1} q_4$, accepted (split $01 = 0\,\varepsilon\,1$).

## NFA vs DFA

- **Same power**: every NFA has an equivalent DFA ([[Subset construction]]); every DFA is an NFA. Both recognize exactly the [[Regular language|regular languages]].
- **NFAs can be much smaller**: "$k$-th symbol from the end is 1" has an NFA with $k+1$ states, but every DFA needs at least $2^k$.
- **Complement by swapping accept states fails for NFAs**: a string can have one accepting and one rejecting path, and after the swap it is still accepted. Convert to a DFA first, then swap.
- NFAs make gluing machines easy, which is why reverse, concatenation and star are proved with them: [[Closure properties of regular languages]].

## Related pages

- [[Deterministic finite automaton (DFA)]]
- [[Subset construction]]
- [[Regular language]]
- [[Closure properties of regular languages]]
- [[Automata Overview]]
