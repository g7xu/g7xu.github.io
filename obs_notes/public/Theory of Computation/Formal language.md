**Summary**: A language is a set of strings over a finite alphabet, equivalently a yes/no question about strings. Every machine in the theory of computation is judged by which language it recognizes.

**Last updated**: 2026-12-02

---

## Building blocks

| Term | Meaning | Notation |
|---|---|---|
| **Alphabet** | a finite, nonempty set of symbols | $\Sigma$, e.g. $\Sigma = \{0,1\}$ |
| **String** | a finite sequence of symbols from $\Sigma$ | $w = w_1 \cdots w_n$, length $\lvert w\rvert = n$ |
| **Empty string** | the string of length 0 | $\varepsilon$ |
| **All strings** | every string over $\Sigma$, including $\varepsilon$ | $\Sigma^*$ |
| **Language** | any set of strings | $L \subseteq \Sigma^*$ |

- **Language = decision problem.** $L$ is the same thing as the function $f_L: \Sigma^* \to \{0,1\}$ with $f_L(x) = 1 \iff x \in L$. "Recognize $L$" means "answer yes exactly on the strings in $L$".
- $\emptyset$ (no strings) and $\{\varepsilon\}$ (one string, the empty one) are different languages.

## Operations on languages

| Operation | Definition | Note |
|---|---|---|
| Union | $A \cup B = \{w : w \in A \text{ or } w \in B\}$ | |
| Intersection | $A \cap B = \{w : w \in A \text{ and } w \in B\}$ | |
| Complement | $\overline{A} = \{w \in \Sigma^* : w \notin A\}$ | relative to $\Sigma^*$ |
| Reverse | $A^R = \{w_k \cdots w_1 : w_1 \cdots w_k \in A\}$ | |
| Concatenation | $A \cdot B = \{vw : v \in A,\ w \in B\}$ | every way of gluing a string of $A$ to one of $B$ |
| Star | $A^* = \{s_1 \cdots s_k : k \ge 0,\ s_i \in A\}$ | $\varepsilon \in A^*$ always ($k = 0$) |

Example, $A = \{0, 11\}$: $A \cdot A = \{00, 011, 110, 1111\}$; $A^*$ = every string that can be cut into blocks $0$ and $11$.

Which of these operations keep a language inside a class is the subject of [[Closure properties of regular languages]].

## Related pages

- [[Deterministic finite automaton (DFA)]]
- [[Regular language]]
- [[Closure properties of regular languages]]
- [[Theory of Computation Overview]]
