**Summary**: A regular expression builds a language from single symbols using three operations: union (written $+$), concatenation and star. They describe exactly the [[Regular language|regular languages]] ([[Kleene's theorem]]).

**Last updated**: 2026-12-02

---

## Definition

Built inductively over an alphabet $\Sigma$. $L(R)$ is the language $R$ represents; a string $w$ **matches** $R$ if $w \in L(R)$.

| Regex $R$ | $L(R)$ | Kind |
| --- | --- | --- |
| $\sigma$ (for $\sigma \in \Sigma$) | $\{\sigma\}$ | base |
| $\varepsilon$ | $\{\varepsilon\}$: only the empty string | base |
| $\emptyset$ | $\{\}$: no strings at all | base |
| $R_1 + R_2$ | $L(R_1) \cup L(R_2)$ | union |
| $R_1 R_2$ | $L(R_1) \cdot L(R_2) = \{xy : x \in L(R_1),\ y \in L(R_2)\}$ | concatenation |
| $R_1^*$ | $L(R_1)^*$: zero or more strings of $L(R_1)$ glued together; always contains $\varepsilon$ | star |

## Order of operations

$*$, then $\cdot$ (concatenation), then $+$, like power, times, plus in arithmetic. Parentheses override.

| Written | Means |
| --- | --- |
| $R_1^*R_2 + R_3$ | $((R_1^*) \cdot R_2) + R_3$ |
| $ab^*$ | $a(b^*)$, not $(ab)^*$ |
| $ab + c$ | $(ab) + c$, not $a(b + c)$ |

## $\emptyset$ versus $\varepsilon$

The two are easy to swap and behave very differently.

| Identity | Why |
| --- | --- |
| $R + \emptyset = R$ | adds no strings |
| $R\varepsilon = R$ | gluing on the empty string changes nothing |
| $R\emptyset = \emptyset$ | there is no string to glue on, so no result |
| $\emptyset^* = \{\varepsilon\}$ | zero pieces glued together is $\varepsilon$ |

## Writing a regex for a language

1. Say in words what every string in $L$ looks like.
2. Split it into parts that follow one another (concatenation), alternatives ($+$) and repeats ($*$).
3. Check both directions: every string the regex makes is in $L$, and every string in $L$ can be made.

Examples over $\Sigma = \{0, 1\}$, where $(0+1)$ means "any one symbol":

| Language | Regex |
| --- | --- |
| ends in 0 | $(0+1)^*0$ |
| exactly one 1 | $0^*10^*$ |
| contains 001 | $(0+1)^*001(0+1)^*$ |
| length $\ge 3$ and the 3rd symbol is 0 | $(0+1)(0+1)0(0+1)^*$ |
| every odd position is a 1 | $(1(0+1))^*(1 + \varepsilon)$ |
| equally many occurrences of 01 and 10 | $1 + 0 + \varepsilon + 0(0+1)^*0 + 1(0+1)^*1$ |

The last row rests on a claim: a string has equally many 01s and 10s $\iff$ it is empty or starts and ends with the same bit. Rewriting the language in an easier form first is often the real work. The common slip is dropping $1 + 0 + \varepsilon$, the strings too short for the two long patterns.

## Related pages

- [[Kleene's theorem]]
- [[Regular language]]
- [[Nondeterministic finite automaton (NFA)]]
- [[Closure properties of regular languages]]
- [[Formal language]]
