**Summary**: Sub-index for the complexity part of [[Theory of Computation Overview]]: what can be computed with **limited time or space**. Inside the decidable languages, problems are grouped by how their cost grows with input length; NP-completeness marks the problems that are probably not in P.

**Last updated**: 2026-12-02

---

**The question:** among decidable problems, which can be solved **efficiently**, meaning in a number of steps (or tape cells) polynomial in the input length?

**The limit:** a time or space budget as a function of $n$.

## Pages

| Page | Core idea |
|---|---|
| [[Time complexity and P]] | count steps as a function of $n$; P = polynomial time; time hierarchy ⇒ P ≠ EXP |
| [[NP and polynomial-time reductions]] | NP = "yes" has a short, quickly checkable proof; $\le_P$ moves hardness up |
| [[Cook-Levin theorem]] | an accepting run is a grid of local checks = a CNF formula ⇒ SAT is NP-complete |
| [[NP-complete problems and reductions]] | new problem in NP + reduction from a known NP-complete one ⇒ NP-complete |
| [[coNP and the polynomial hierarchy]] | coNP = "no short counterexample"; alternating quantifiers give $\Sigma_k$, $\Pi_k$ |
| [[Space complexity]] | space is reusable; Savitch ⇒ PSPACE = NPSPACE; TQBF is PSPACE-complete |

## Techniques used here

- [[Reductions]] — poly-time reductions and NP-completeness
- [[Diagonalization]] — time and space hierarchy theorems
- [[Showing a language is outside a class]] — NP-, coNP- and PSPACE-completeness

## Related pages

- [[Theory of Computation Overview]]
- [[Automata Overview]]
- [[Computability Overview]]
