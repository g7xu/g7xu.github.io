**Summary**: Neural retrieval with bi-encoders, cross-encoders, and ColBERT: how each scores a query against a document, how they are trained, how approximate-nearest-neighbor indexes make them fast, and how they combine with BM25 in a real search pipeline.

**Last updated**: 2026-12-25

---

Every design here answers the same question, *how relevant is document $d$ to query $q$?*, and trades **expressiveness** (how much the query and document interact) against **efficiency** (how much can be computed before the query arrives).
![[expressiveness_efficiency_spectrum.svg|697]]
# Encoder Overview

| | What it compares | Precompute documents? | Typical role |
|---|---|---|---|
| **Bi-encoder** | one vector per query, one per document | yes | search the whole corpus |
| **ColBERT** | one vector per token, on both sides | yes, but a much larger index | rerank, or search with a token index |
| **Cross-encoder** | query and document read together | no | rerank a short candidate list |

# Bi-encoder
**Fast** retrieval, **scales** to millions of documents, works well with **contrastive learning**
## Design
- encode query $q$ and document $d$ independently
- map each to a single vector in $\mathbb{R}^k$
- score with a dot product or cosine similarity

Documents never see the query, so all their vectors can be computed and indexed ahead of time. At query time only the query is encoded.
## Training
Contrastive loss over
- **One positive passage** that answers the query
- **Hard negatives**: top BM25 results that share the query's words but do not contain the answer
- **In-batch negatives**: the positive passages of the other queries in the batch, reused as negatives at almost no extra cost

Minimize the loss $\mathcal{L}$ (equivalently, maximize the log-probability of the positive passage):
$$\mathcal{L} = -\log \frac{\exp(\textbf{sim}(q, d^+))}{\exp(\textbf{sim}(q, d^+)) + \sum_{j=1}^{n} \exp(\textbf{sim}(q, d_j^-))}$$

- Raising $\textbf{sim}(q, d^+)$ pulls the query toward its positive passage.
- Lowering each $\textbf{sim}(q, d_j^-)$ pushes the query away from the negatives.
- The loss only cares about **relative ranking**: the raw scores are not calibrated probabilities of relevance.
## Limitation
- No query-document interaction during encoding
- Meaning is lost when all the tokens are compressed into a single vector
- **Weak outside the training domain**: on the BEIR benchmark (zero-shot, many domains), BM25 is a robust baseline that dense retrievers often fail to beat

# Cross-Encoder
Expressive encoder that models the relationship between query tokens and document tokens
## Design
- feed query and document together through one model, so every query token can attend to every document token
- output a single score $s(q, d) = f([q; d])$
## Training
Commonly a binary classifier: cross-entropy on relevant vs. non-relevant passages, with the non-relevant ones taken from BM25 results.
## Limitation
- **Nothing can be precomputed**: each query-document pair needs its own forward pass, so it only works on a short candidate list
# ColBERT
Takes the advantages of both [[#Bi-encoder]] and [[#Cross-Encoder]]: documents are still precomputed, but matching is fine-grained
## Design
- keep one embedding **per token** for both query $q$ and document $d$
- for each query token, find its maximum similarity over all document tokens, then sum those maximums (**MaxSim**)
$$\text{score}(q, d) = \sum_{i \in q} \max_{j \in d} \langle q_i, d_j \rangle$$

The cost is storage: one vector per token instead of one per document. ColBERTv2 compresses the token vectors and cuts the index by 6–10×.
## Ranking documents
- **Rerank**: a fast model returns the top-$k$ documents, and ColBERT rescores only those.
- **End-to-end**, in two stages:
	1. For each query token, find its nearest document tokens in a vector index. The documents that own those tokens become the candidates.
	2. Score every candidate with the full MaxSim and sort.

# Approximate nearest neighbor (ANN) search
Comparing the query with every vector is exact but costs time linear in the corpus. ANN indexes look at a small part of the corpus and accept missing some true neighbors.

**Recall@k of the index** = the share of the true top-$k$ neighbors it returns. Every index has a knob that trades this recall for latency.

| Index | Idea | Recall ↔ latency knob | Cost |
|---|---|---|---|
| **Flat** | compare with everything | none, always exact | slow on large corpora |
| **HNSW** | walk a layered graph of neighbors, coarse to fine | `efSearch`: candidates kept during the walk | extra memory for the graph links |
| **IVF** | cluster the vectors, search only the closest clusters | `nprobe`: clusters visited | needs training; can miss neighbors across a cluster border |
| **PQ** (often with IVF) | store short codes instead of full vectors | code size | distances become approximate |

Memory often decides. For 768-dimensional float32 vectors in FAISS:
- Flat: $768 \times 4 = 3072$ bytes per vector
- HNSW with $M = 32$ links: $3072 + 32 \times 2 \times 4 = 3328$ bytes
- PQ with 64-byte codes: about 64 bytes, 48× smaller than Flat

Measure index recall against Flat first. Otherwise a bad result could come from the index or from the embedding model, and you cannot tell which.

# Sparse retrieval: BM25
Scores exact word matches. It is the baseline to beat, and it needs no training.
$$\text{BM25}(q, d) = \sum_{t \in q} \text{IDF}(t) \cdot \frac{f(t, d)\,(k_1 + 1)}{f(t, d) + k_1\left(1 - b + b\,\frac{|d|}{\text{avgdl}}\right)}$$
$f(t,d)$ is how often term $t$ occurs in $d$, $|d|$ is the document length, and avgdl is the average length.
- **IDF**: a rare word says more about relevance than a common one.
- **$k_1$ (saturation)**: the tenth occurrence of a word adds much less than the first.
- **$b$ (length normalization)**: long documents contain more words by chance, so they are discounted.
- Lucene defaults: $k_1 = 1.2$, $b = 0.75$.

**It fails where dense retrieval works, and the reverse.** BM25 finds an exact error code or product ID but misses a paraphrase ("car" vs. "automobile"). A dense model finds the paraphrase but can blur the exact ID.

# Hybrid search and rank fusion
Run both and merge the two lists. The raw scores cannot simply be added, because BM25 and cosine similarity live on different scales. **Reciprocal rank fusion (RRF)** uses only the ranks:
$$\text{RRF}(d) = \sum_{r \in \text{rankings}} \frac{1}{k + \text{rank}_r(d)}, \qquad k = 60 \text{ is the usual choice}$$

| Document | BM25 rank | Dense rank | RRF score |
|---|---|---|---|
| A | 1 | 10 | $1/61 + 1/70 = 0.0307$ |
| B | 3 | 3 | $1/63 + 1/63 = 0.0317$ |

B wins: **agreement between retrievers beats one very high rank**. A larger $k$ flattens the gap between top ranks, so a single outlier ranking counts for less.

# Retrieve, then rerank
1. **Retrieve** a few hundred candidates cheaply (BM25, bi-encoder, or both fused). Goal: **recall**.
2. **Rerank** them with a cross-encoder or ColBERT. Goal: **precision at the top**.

The reranker can only reorder what it receives, so a document missed in step 1 is lost. Reranking more candidates raises quality but also latency and cost.

# Evaluation
Needs a set of queries with known relevant documents.

| Metric | Question it answers | Use it for |
|---|---|---|
| **Recall@k** | what share of the relevant documents is in the top $k$? | the first stage |
| **MRR** | how high is the *first* relevant result? (mean of $1/\text{rank}$) | one right answer |
| **nDCG@k** | are the most relevant results near the top? (gains discounted by $\log_2(\text{rank}+1)$, divided by the ideal ordering) | graded relevance, final ranking |

## Related pages
- [[Retrieval-Augmented Generation (RAG)]]
- [[Image Retrieval (Bag of Words)]]
- [[Multimodal retrieval and the single-vector bottleneck]]
