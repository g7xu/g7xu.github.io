**Summary**: Run two DFAs in parallel inside one DFA whose states are pairs of states. Choosing which pairs accept gives union, intersection, or any other Boolean combination of the two languages.

**Last updated**: 2026-12-25

---

## Construction

Given DFAs $M_i = (Q_i, \Sigma, \delta_i, q_0^i, F_i)$ for $L_1, L_2$, build

$$M = (Q_1 \times Q_2,\ \Sigma,\ \delta,\ (q_0^1, q_0^2),\ F), \qquad \delta((p,q), a) = (\delta_1(p,a),\ \delta_2(q,a))$$

| Want | Accept pairs $F$ |
|---|---|
| $L_1 \cup L_2$ | $p \in F_1$ **or** $q \in F_2$ |
| $L_1 \cap L_2$ | $p \in F_1$ **and** $q \in F_2$ |
| $L_1 \setminus L_2$ | $p \in F_1$ and $q \notin F_2$ |
| symmetric difference | exactly one of $p \in F_1$, $q \in F_2$ |

- Cost: $\lvert Q_1\rvert \cdot \lvert Q_2\rvert$ states, the **same** state set for every row; only $F$ changes. Not $\lvert Q_1\rvert + \lvert Q_2\rvert$.
- Needs **total** DFAs: make missing arrows into an explicit dead state first.

## Example

$M_1$: parity of 1s ($q_0, q_1$). $M_2$: parity of 0s ($p_0, p_1$). Product has 4 states $(q_i, p_j)$. With $F = \{(q_1, p_0)\}$ it recognizes "odd number of 1s **and** even number of 0s".

## Proof

$\delta^*(q, w)$ is the state reached from $q$ after reading all of $w$ ([[Deterministic finite automaton (DFA)#When a DFA accepts]]).

**Lemma.** For all $w$: $\delta^*((p,q), w) = (\delta_1^*(p, w),\ \delta_2^*(q, w))$. Induction on $\lvert w\rvert$:
- Base $w = \varepsilon$: both sides are $(p, q)$.
- Step $w \to wa$: $\delta^*((p,q), wa) = \delta(\delta^*((p,q), w), a) = \delta((\delta_1^*(p,w), \delta_2^*(q,w)), a) = (\delta_1^*(p, wa), \delta_2^*(q, wa))$, by the induction hypothesis, then the definition of $\delta$.

**Conclusion.** On input $w$, $M$ ends in $(\delta_1^*(q_0^1, w), \delta_2^*(q_0^2, w))$: the pair of states $M_1$ and $M_2$ end in. The chosen $F$ turns "or" / "and" of the two acceptances into acceptance by $M$. $\blacksquare$

## Related pages

- [[Deterministic finite automaton (DFA)]]
- [[Closure properties of regular languages]]
- [[Subset construction]]
- [[Regular language]]
