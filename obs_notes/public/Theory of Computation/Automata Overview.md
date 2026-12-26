**Summary**: Sub-index for the automata part of [[Theory of Computation Overview]]: what a machine with **finite memory** can recognize. DFAs, NFAs and regular expressions describe exactly the regular languages; the rest of the part maps the limits of that memory and then lets memory grow slowly.

**Last updated**: 2026-12-25

---

**The question:** which languages can a machine recognize if it reads the input once, left to right, and remembers only which of a fixed set of states it is in?

**The limit:** finite memory. $s$ bits of memory = $2^s$ states.

## How the ideas connect

![[automata_concept_map.svg|680]]

The diagram, arrow by arrow (top to bottom):

| Arrow                             | Label                | What it means                                                                                                                                  |
| --------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| DFA → [[Formal language]]         | recognizes           | a [[Deterministic finite automaton (DFA)\|DFA]] reads a string once and says yes or no; the yes-strings form its language                      |
| NFA → Formal language             | recognizes           | an [[Nondeterministic finite automaton (NFA)\|NFA]] does the same, but says yes if **some** path accepts                                       |
| Regex → Formal language           | describes            | a [[Regular expression\|regular expression]] builds a language from symbols with + (union), concatenation and *                                        |
| Regex ⇄ NFA                       | Kleene's theorem     | build an NFA piece by piece from a regex; remove states from a DFA to get a regex: [[Kleene's theorem]]                                        |
| NFA → DFA                         | subset construction  | any NFA can be turned into a DFA: [[Subset construction]]                                                                                      |
| DFA → NFA                         | every DFA is an NFA  | a DFA is an NFA that never branches                                                                                                            |
| DFA → Regular language            | defines              | [[Regular language\|regular]] = some DFA recognizes it                                                                                         |
| NFA → Regular language            | same class           | because of the two arrows above, NFAs recognize exactly the same languages                                                                     |
| DFA → Product construction        | pairs of states      | run two DFAs at once: [[Product construction]]                                                                                                 |
| Product construction → Closure    | ∪, ∩                 | union and intersection of regular languages stay regular                                                                                       |
| NFA → NFA gluing                  | ε-moves              | free moves let an NFA jump from one machine into another                                                                                       |
| NFA gluing → Closure              | reverse, ·, *        | reverse, concatenation and star stay regular                                                                                                   |
| (inside Closure)                  | complement           | swap a DFA's accept states                                                                                                                     |
| Closure → Regular language        | results stay regular | [[Closure properties of regular languages]]: all six operations keep you inside the class                                                      |
| Closure → Limits of finite memory | run backwards        | if combining $L$ with regular languages gives a known non-regular one, $L$ is not regular; pumping lemma and Myhill-Nerode are the other tools |

### Limits of finite memory

The dashed box at the bottom of the diagram.

- [[Pumping lemma and nonregularity]] — at least $P$ symbols on $P$ states ⇒ a repeated state ⇒ a loop that can be pumped; proves "not regular"
- [[DFA minimization]] — merge states no string can tell apart; every regular language has one smallest DFA
- [[Myhill-Nerode theorem]] — the number of suffix-distinguishable classes = the minimum number of states; infinitely many ⇒ not regular
- [[Streaming algorithms]] — a DFA whose memory may grow slowly with the input
- **Communication complexity** — cut a stream in the middle ⇒ a two-party protocol; any deterministic protocol for EQUALS (are two $n$-bit strings the same?) needs at least $n$ bits

## Techniques used here

- [[Closure properties of regular languages|Closure constructions]] — product, subset, NFA gluing
- [[Showing a language is outside a class]] — pumping, Myhill-Nerode, closure

## Related pages

- [[Theory of Computation Overview]]
- [[Computability Overview]]
