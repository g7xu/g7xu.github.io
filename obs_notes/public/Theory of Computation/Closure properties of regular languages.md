**Summary**: If $A$ and $B$ are regular, so are $A \cup B$, $A \cap B$, $\overline{A}$, $A^R$, $A \cdot B$ and $A^*$. Union, intersection and complement are easy with DFAs; reverse, concatenation and star are easy with NFAs, which are enough because of the subset construction.

**Last updated**: 2026-12-25

---

**Closed under an operation** = applying it to regular languages always gives a regular language. Operations are defined in [[Formal language#Operations on languages]].

| Operation | Machine | Construction | Section |
|---|---|---|---|
| Complement $\overline{A}$ | DFA | swap accept and non-accept states | [[#Complement]] |
| Union $A \cup B$ | DFA | [[Product construction]], accept if **either** accepts | [[#Union and intersection]] |
| Intersection $A \cap B$ | DFA | [[Product construction]], accept if **both** accept | [[#Union and intersection]] |
| Reverse $A^R$ | NFA | reverse every arrow, swap start and accept | [[#Reverse]] |
| Concatenation $A \cdot B$ | NFA | $\varepsilon$ from $A$'s accept states to $B$'s start | [[#Concatenation]] |
| Star $A^*$ | NFA | new accepting start; $\varepsilon$ from accepts back to the old start | [[#Star]] |

For the three NFA rows, the result is an NFA; the [[Subset construction]] turns it into a DFA, so the language is regular.

## Complement

**Construction.** DFA $M = (Q, \Sigma, \delta, q_0, F)$ for $A$; let $M' = (Q, \Sigma, \delta, q_0, Q \setminus F)$.

**Proof.** $M$ and $M'$ have the same $\delta$, so the same run on every $w$. The run ends in $Q \setminus F$ iff it does not end in $F$. So $w \in L(M') \iff w \notin A$. $\blacksquare$

- Example: DFA for "contains $001$" ([[Deterministic finite automaton (DFA)#Examples]]) with accept state $s_{001}$; accepting $\{s_\varepsilon, s_0, s_{00}\}$ instead gives "avoids $001$".
- Needs a **total** DFA: a hidden dead state must become accepting in the complement.
- **Fails for NFAs**: a string with one accepting and one rejecting path stays accepted after the swap.

## Union and intersection

Run both DFAs in parallel on pairs of states; choose which pairs accept. Construction and proof: [[Product construction]].

Union also has an NFA proof: put the two NFAs side by side and take $Q_0^A \cup Q_0^B$ as start states. A string is accepted iff it has an accepting path in one of the two halves.

## Reverse

**Construction.** From a DFA $M$ for $A$, build NFA $N$: reverse every arrow; start states = the old accept states $F$; the only accept state = the old start $q_0$.

**Proof.** $M$ has a path $q_0 \xrightarrow{w_1} \cdots \xrightarrow{w_k} f$ with $f \in F$ $\iff$ $N$ has the reversed path $f \xrightarrow{w_k} \cdots \xrightarrow{w_1} q_0$. So $w \in A \iff w^R \in L(N)$. $\blacksquare$

- Why an NFA: reversing a DFA's arrows can give several start states and states with zero or two arrows on one symbol.

## Concatenation

**Construction.** NFAs $N_A$, $N_B$. Keep both; add an $\varepsilon$-move from every accept state of $N_A$ to the start state(s) of $N_B$. Start in $N_A$'s start states; accept only in $N_B$'s accept states.

**Proof.**
- ($\supseteq$) $w = vu$ with $v \in A$, $u \in B$: run $N_A$ on $v$ to an accept state, take the $\varepsilon$-move, run $N_B$ on $u$ to an accept state.
- ($\subseteq$) Every accepting path starts in $N_A$ and ends in $N_B$, so it crosses one $\varepsilon$-bridge. Cut $w$ there: the part before took $N_A$ from start to accept ($\in A$), the part after took $N_B$ from start to accept ($\in B$). $\blacksquare$

- The NFA **guesses** where $v$ ends and $u$ begins.
- Example: $A = \{w : w \text{ ends in } 1\}$, $B = \{0\}$ gives $A \cdot B$ = strings ending in $10$.

## Star

**Construction.** NFA $N$ for $A$ with start $q_1$. Add a **new** start state $q_0$ that is accepting, an $\varepsilon$-move $q_0 \to q_1$, and an $\varepsilon$-move from every accept state of $N$ back to $q_1$.

**Proof.**
- ($\supseteq$) $w = s_1 \cdots s_k$, each $s_i \in A$; induct on $k$. $k = 0$: $q_0$ accepts $\varepsilon$. Step: after accepting $s_1 \cdots s_k$, take $\varepsilon$ to $q_1$ and run $N$ on $s_{k+1}$ to an accept state.
- ($\subseteq$) Induct on the number of $\varepsilon$-returns to $q_1$ in an accepting path. Cut $w = uv$ at the last return: $v$ takes $N$ from $q_1$ to an accept state, so $v \in A$; $u$ is accepted with fewer returns, so $u \in A^*$. $\blacksquare$

- **Why a new start state**: making the old start accepting can accept too much if arrows lead back into it. $A = b^*a$ with DFA $q_1 \xrightarrow{b} q_1$, $q_1 \xrightarrow{a} q_2$ (accept): an accepting $q_1$ would accept $b$, but $b \notin A^*$.

## Using closure

- **To prove regular**: write the language as known regular languages combined by these operations.
- **To prove not regular**: if $L$ were regular, then $L \cap R$, $\overline{L}$, $L^R$ (with $R$ regular) would be too; if one of them is a known non-regular language, $L$ is not regular. Example: $\{w : \#0(w) \ne \#1(w)\}$ has complement $\{w : \#0(w) = \#1(w)\}$, which is not regular.
- Closure covers **finitely many** operations only; see the traps in [[Regular language#Traps]].

## Related pages

- [[Regular language]]
- [[Formal language]]
- [[Product construction]]
- [[Subset construction]]
- [[Deterministic finite automaton (DFA)]]
- [[Nondeterministic finite automaton (NFA)]]
- [[Showing a language is outside a class]]
