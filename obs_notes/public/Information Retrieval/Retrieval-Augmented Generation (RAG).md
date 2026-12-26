**Summary**: Grounding a language model in retrieved external documents: the pipeline, chunking, when to retrieve, what to do when the model ignores its sources, and how to evaluate each part.

**Last updated**: 2026-12-25

---

A technique that lets a language model ground its answers in external documents rather than relying only on what it memorized in training. This helps when the facts are private, change often, or need a source to point to.

In effect it is automatic prompt engineering: the system selects the context for each question.
![[rag_pipeline.svg|631]]

Mathematically, the retrieved document $d$ is a hidden variable that we sum over:
$$p(y \mid x) = \sum_{d} p(y \mid x, d) \, p(d \mid x)$$
- $p(d \mid x)$ is the **retriever**: how relevant is $d$ to the input $x$?
- $p(y \mid x, d)$ is the **generator**: how likely is the answer $y$ given that document?
- Summing over a whole corpus is impossible, so the original RAG model sums over the top-$k$ documents. Most systems today simply put the top-$k$ texts into one prompt.

A good answer needs **both** factors: the right document must be found, and the model must use it.

# Chunking
Documents are split into chunks, and the chunk is the unit that gets embedded, retrieved, and shown to the model.

| Chunks | Gain | Risk |
|---|---|---|
| **Small** | the embedding is about one thing, so matching is precise | the chunk loses the context needed to understand it |
| **Large** | the context stays intact | many topics share one vector, and irrelevant text fills the prompt |

- **Split on structure** (headings, paragraphs, functions) before falling back to a fixed length.
- **Overlap** neighboring chunks so a sentence at a border is not cut off from its context.
- **Put lost context back**: "Revenue grew 3%" is useless without the company and the quarter. Prepending the title, or a short description of where the chunk comes from, fixes this for both embeddings and BM25.
- There is no best size in general. Treat it as a hyperparameter and tune it on retrieval recall.

# Scoring document relevance
Different approaches measure $p(d \mid x)$ with a different function $f(\text{input}, \text{document}) \to \text{score}$.

- **Sparse retrieval** ([[Dense retrieval#Sparse retrieval: BM25|BM25]]): weighted exact word matches. Strong on names, codes, and rare terms.
- **[[Dense retrieval]]**: embed the query and the documents into the same vector space, then measure similarity. Strong on paraphrases.
- **[[Dense retrieval#Hybrid search and rank fusion|Hybrid]]**: run both and fuse the rankings, since they fail on different queries.
- **[[Dense retrieval#Retrieve, then rerank|Reranking]]**: rescore the candidates with a slower, more accurate model before they enter the prompt.

**How many chunks to pass?** More chunks raise the chance that the answer is present, but also add distraction and cost. Position matters too: language models have been shown to use information at the start or end of a long context better than information in the middle.

# Retrieval timing

| When | How | Fits |
|---|---|---|
| **Once**, at the start | retrieve with the user's question | short answers; the most common approach |
| **Periodically** | retrieve again every $k$ tokens | long text whose topic drifts |
| **Adaptively** | the model decides when it needs to look something up | long-form and multi-step questions |

Two ways to retrieve adaptively:
- **FLARE**: draft the next sentence. If it contains low-confidence tokens, use the draft as a query, retrieve, and regenerate the sentence.
- **Toolformer**: teach the model to make external calls while generating.
	1. Use few-shot prompts to generate candidate calls inside existing text.
	2. Execute them, and keep only the calls whose results make the following tokens easier to predict (lower loss).
	3. Fine-tune the model on the text with those calls included.

# When the model ignores its sources
Retrieving is the easy half. A model may still answer from what it memorized during training, even when the retrieved text says something different (a **knowledge conflict**).

**Solution 1: train on counterfactual documents.** Edit a passage so that its answer contradicts the memorized fact, for example by swapping one name for another, and train the model to give the passage's answer. Memory now gives the wrong output, so reading the document is the only way to lower the loss.

**Solution 2: train with retrieval from the start.** RETRO retrieves text chunks while it is being trained as a language model and reads them through cross-attention. With a database of 2 trillion tokens, it performed comparably to GPT-3 on the Pile benchmark with 25× fewer parameters, because some of the knowledge sits in the database instead of the weights.

# Evaluation
Evaluate the two halves separately. A single end-to-end score cannot tell you which one to fix. The retrieval metrics are defined in [[Dense retrieval#Evaluation]].

| Part | Question | Metric |
|---|---|---|
| **Retriever** | is the needed evidence in the top $k$? | recall@k, nDCG |
| **Generator** | is every claim supported by the retrieved text? | faithfulness |
| **Whole system** | does the answer address the question, and is it right? | answer relevance, correctness |

Reading a failure:
- **Evidence not retrieved** → fix chunking, the retriever, or the number of chunks.
- **Evidence retrieved but the answer is wrong** → fix the prompt, the ordering, or the model.
- **Correct answer that the sources do not support** → the model answered from memory, and will be wrong when memory is outdated.

## Related pages
- [[Dense retrieval]]
- [[Multimodal retrieval and the single-vector bottleneck]]
