**Summary**: A language is regular if some DFA recognizes it. It is a definition, not a theorem; the theorems say the same class comes out of NFAs too, and that it is closed under the six standard operations.

**Last updated**: 2026-12-25

---

## Definition

$L$ is **regular** $\iff$ $L = L(M)$ for some [[Deterministic finite automaton (DFA)|DFA]] $M$.

- "If $L$ is regular then a DFA recognizes it" is true **by definition**; there is nothing to prove.
- To show a language **is** regular: build a DFA (or an NFA, or use closure).
- To show it is **not**: failing to find a DFA proves nothing; you must prove that **every** DFA fails (pumping lemma, Myhill-Nerode; see [[Showing a language is outside a class]]).

## Same class, three descriptions

| Model | Why it gives the same class |
|---|---|
| DFA | the definition |
| NFA | [[Subset construction]]: every NFA has an equivalent DFA; every DFA is already an NFA |
| Regular expression | [[Kleene's theorem]]: every regex becomes an NFA, and every DFA becomes a regex |

So "regular" may be shown with whichever model is easiest.

## Facts worth knowing

- **Every finite language is regular**: a tree-shaped DFA with one state per prefix of a member, plus a dead state. So $\{0^n1^n : n \le 1000\}$ is regular, however irregular it looks.
- **Closed** under union, intersection, complement, reverse, concatenation, star: see [[Closure properties of regular languages]].

## Traps

- A **subset** of a regular language need not be regular: $\{0^n1^n\} \subseteq \Sigma^*$.
- $A \cup B$ regular does not make $A$ regular: $A = \{0^n1^n\}$, $B = \overline{A}$, $A \cup B = \Sigma^*$.
- Closure is for **finitely many** operations: an infinite union of regular languages can be anything (every language is the union of its singletons).

## Related pages

- [[Formal language]]
- [[Deterministic finite automaton (DFA)]]
- [[Nondeterministic finite automaton (NFA)]]
- [[Subset construction]]
- [[Closure properties of regular languages]]
- [[Automata Overview]]
