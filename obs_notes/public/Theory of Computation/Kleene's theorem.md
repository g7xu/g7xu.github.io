**Summary**: A language is [[Regular language|regular]] if and only if some [[Regular expression|regular expression]] describes it. One direction builds an NFA from the regex piece by piece. The other turns a DFA into a regex by removing states one at a time.

**Last updated**: 2026-12-25

---

**Theorem.** $L$ is regular $\iff$ $L = L(R)$ for some regular expression $R$.

The full loop of conversions: regex → NFA (this page) → DFA ([[Subset construction]]) → regex (this page). All three models describe the same class.

## Regex → NFA (induction on the length of the regex)

Every regex is a base case (length 1) or one operation applied to shorter regexes. So build an NFA for each base case, and for each operation combine the smaller NFAs that induction already gives you.

| Case | NFA |
|---|---|
| $\sigma$ | two states, one $\sigma$-arrow from the start to the accept state |
| $\varepsilon$ | one state, which is both start and accept |
| $\emptyset$ | one state, not accepting |
| $R_1 + R_2$ | a new start state with $\varepsilon$-arrows into both NFAs |
| $R_1 R_2$ | $\varepsilon$-arrows from $R_1$'s accept states into $R_2$'s start; only $R_2$'s accept states accept |
| $R_1^*$ | a new accepting start state with an $\varepsilon$-arrow into $R_1$'s start, plus $\varepsilon$-arrows from $R_1$'s accept states back to that start |

The three operation rows are the NFA gluing proofs from [[Closure properties of regular languages]]. The star case needs the **new** accepting start state: making the old start accepting can accept strings outside $L(R_1)^*$ when arrows return to it.

**Example**, $(1(0+1))^*$: build NFAs for $1$, $0$ and $1$; union the last two into $(0+1)$; concatenate $1$ in front; then star the result. The NFA has about two states per symbol in the regex, so this direction stays small.

## DFA → regex (removing states)

A **GNFA** (generalized NFA) is an NFA whose arrows are labelled by regexes; following an arrow reads any string in its label's language. Require:
- one start state with no arrows in, and one accept state with no arrows out (different from the start);
- an arrow between every other pair of states, labelled $\emptyset$ where there was none.

**Turn the DFA into a GNFA.** Add a new start with $\varepsilon$ to the old start, and a new accept state with $\varepsilon$ from every old accept state. Merge parallel arrows into one union label.

**Remove a state.** Pick any state that is not the start or the accept state and call it $q_{\text{rip}}$: the state being ripped out in this round. Deleting it would break every path through it, so first repair the arrows. For every pair $q_i \to q_j$ (including $i = j$, a self-loop), replace the label with

$$R_1 R_2^* R_3 \;+\; R_4$$

where $R_1$ labels $q_i \to q_{\text{rip}}$, $R_2$ is $q_{\text{rip}}$'s self-loop, $R_3$ labels $q_{\text{rip}} \to q_j$ and $R_4$ is the old $q_i \to q_j$ label. In words: go through $q_{\text{rip}}$ (in, loop any number of times, out) or go directly.

```text
            R2 (self-loop)
              ↺
   R1       q_rip       R3
q_i ───────►     ───────► q_j
 └──────────────────────────►
             R4 (direct)
```

**Repeat** until only the start and accept states are left. The label on the one remaining arrow is the regex.

**Why it is correct** (induction on the number of states): removing $q_{\text{rip}}$ keeps the language the same. An accepting path that passed through $q_{\text{rip}}$ entered from some $q_i$, looped, and left to some $q_j$, and the new $q_i \to q_j$ label covers exactly that.

### Example: "ends in 1"

The DFA has states $A$ (start) and $B$ (accept), with $A \xrightarrow{0} A$, $A \xrightarrow{1} B$, $B \xrightarrow{1} B$ and $B \xrightarrow{0} A$. Add $s \xrightarrow{\varepsilon} A$ and $B \xrightarrow{\varepsilon} a$.

| Step | Arrows left |
|---|---|
| remove $A$ | $s \to B$: $\varepsilon\,0^*\,1 = 0^*1$; self-loop on $B$: $00^*1 + 1$; $B \to a$: $\varepsilon$ |
| remove $B$ | $s \to a$: $0^*1\,(00^*1 + 1)^*$ |

The resulting regex is longer than $(0+1)^*1$ but describes the same language. Removing states can blow up exponentially, and the order you remove them in changes how large the result is.

## Related pages

- [[Regular expression]]
- [[Nondeterministic finite automaton (NFA)]]
- [[Subset construction]]
- [[Closure properties of regular languages]]
- [[Regular language]]
