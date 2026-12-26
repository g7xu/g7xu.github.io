**Summary**: In a regular language, every long enough string has a short, nonempty middle part that can be repeated or deleted while the string stays in the language. Showing that a language fails this proves it is **not** regular.

**Last updated**: 2026-12-25

---

## Statement

If $L$ is [[Regular language|regular]], there is a positive integer $P$ (the **pumping length**) such that every $w \in L$ with $\lvert w\rvert \ge P$ can be written $w = xyz$ with:

1. $\lvert y\rvert > 0$ — the pumped part is not empty;
2. $\lvert xy\rvert \le P$ — it sits within the first $P$ symbols;
3. $xy^iz \in L$ for every $i \ge 0$ — repeating it any number of times, or deleting it ($i = 0$), stays in $L$.

**Generalized form.** The pumped window can sit anywhere: for every $awb \in L$ with $\lvert w\rvert \ge P$, $w = xyz$ with rules 1 and 2 and $axy^izb \in L$ for all $i$. Use it when the part that breaks the language is not at the front.

## Proof

Let $M$ be a [[Deterministic finite automaton (DFA)|DFA]] for $L$ and let $P$ = its number of states. Run $M$ on $w$ with $\lvert w\rvert \ge P$ and list the states it visits: $q_0, q_1, \dots, q_{\lvert w\rvert}$.

- The first $P$ symbols visit $P + 1$ states $q_0, \dots, q_P$, but $M$ has only $P$. By pigeonhole, $q_j = q_k$ for some $0 \le j < k \le P$.
- Let $x$ = the first $j$ symbols, $y$ = symbols $j+1$ to $k$, $z$ = the rest. Then $y$ takes $M$ from $q_j$ around a loop back to the same state.
- $\lvert y\rvert = k - j > 0$ and $\lvert xy\rvert = k \le P$.
- Going around the loop $i$ times instead of once ends in the same final state, which accepts. So $xy^iz \in L$. $\blacksquare$

## Using it: a game against an opponent

To prove $L$ is **not** regular, assume it is and win this game:

| Turn | Who chooses | What |
| --- | --- | --- |
| 1 | opponent | $P$ — you must handle **every** $P$ |
| 2 | you | one string $w \in L$ with $\lvert w\rvert \ge P$, usually written in terms of $P$ |
| 3 | opponent | **any** split $xyz$ obeying rules 1 and 2 — you must handle every split |
| 4 | you | one $i$ with $xy^iz \notin L$ — contradiction |

### Example: $EQ = \{w : w \text{ has equally many 0s and 1s}\}$

- Take $w = 0^P1^P \in EQ$.
- Since $\lvert xy\rvert \le P$, $y$ lies inside the leading 0s, so $y$ is all 0s and not empty.
- $xyyz$ has more 0s than 1s, so it is not in $EQ$. Contradiction: $EQ$ is not regular.

The choice of $w$ is what makes this short: putting all the 0s first forces $y$ to be only 0s, so there is one case to check. The same $w$ and the same argument show $\{0^n1^n : n \ge 0\}$ is not regular.

### Example: $SQ = \{0^{n^2} : n \ge 0\}$

- Take $w = 0^{P^2} \in SQ$.
- $xyyz = 0^{P^2 + \lvert y\rvert}$ with $0 < \lvert y\rvert \le P$.
- So $P^2 < \lvert xyyz\rvert \le P^2 + P < (P+1)^2$: strictly between two consecutive squares, so not a square. $xyyz \notin SQ$, so $SQ$ is not regular.

Here every string is all 0s, so the contradiction comes from counting the length, not from the pattern.

### Combining with closure

Once one language is known to be non-regular, [[Closure properties of regular languages|closure]] gives others without pumping again: $EQ \cap L(0^*1^*) = \{0^n1^n\}$, so if $EQ$ were regular, $\{0^n1^n\}$ would be too. Knowing $\{0^n1^n\}$ is not regular is therefore enough to prove $EQ$ is not.

## Common mistakes

- **Choosing $P$** (for example $P = 5$). The opponent chooses it.
- **Choosing the split.** You must beat every split allowed by rules 1 and 2.
- **Picking $w \notin L$, or $\lvert w\rvert < P$.**
- **Using it to prove a language *is* regular.** The lemma only goes one way. Some non-regular languages pass the basic lemma, e.g. $\{a^ib^jc^k : i = 0 \text{ or } j = k\}$: pumping the first symbol never leaves it. The generalized form catches this one, by pumping inside the $b$s of $ab^Pc^P$. When pumping fails, use closure or the [[Myhill-Nerode theorem]].

## Related pages

- [[Regular language]]
- [[Deterministic finite automaton (DFA)]]
- [[Closure properties of regular languages]]
- [[DFA minimization]]
- [[Myhill-Nerode theorem]]
- [[Showing a language is outside a class]]
