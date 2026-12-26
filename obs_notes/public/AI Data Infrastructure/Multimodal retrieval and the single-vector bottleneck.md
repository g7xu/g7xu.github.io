**Summary**: The self-driving long-tail example turns "vector search" from an abstract database feature into a concrete ML workflow — and the reason long-video search is still hard is the *same* single-vector information-loss problem the [[Dense retrieval]] page already names, now pushed along the time axis.

**Sources**: `LanceDB CEO 佘昶：什么是AI Native的数据格式，以及数据对AI有多重要？.md`

**Last updated**: 2026-12-25

---

## Why retrieval is the real workflow, not a feature

Chang She's canonical example: a rainy day, daytime San Francisco, an intersection; a child in a **green raincoat** that the model classifies as **tree canopy**. The fix is *not* editing one label. The job is **data mining + data creation** — find every similar scene (same weather, city, time, intersection, object, misclassification type) so you can retrain on the long tail.

That's the concrete version of what the [[Retrieval-Augmented Generation (RAG)]] and [[Dense retrieval]] pages describe abstractly. Here the "query" isn't a text string — it's *text + image + video + metadata + embeddings working together*, and the corpus is billions of training rows. Retrieval is the mechanism by which a model's mistakes turn into its next training data. This is the flywheel from [[AI Data Infrastructure Overview#The thesis: data is becoming the bottleneck]].

## The vector-DB-as-a-RAG-step critique

Chang She pushes back on treating a **vector database as merely the retrieval step of RAG**. The vector itself is not the problem: it is only an **index key**. Search compares vectors, then returns the original text or image, so nothing is decoded back from the lossy form. The problem is *where the index lives*. For a research org, a *separate* vector DB adds complexity (you load embeddings into another system, then stitch results back into your real data and pipeline). Search should live *next to* the data it searches, not in a bolt-on store. This is the practical case for searching in place when the data is already multimodal and sitting in your lakehouse. It is also what LanceDB sells, and it is weaker when the corpus is small or a separate search service already works. For text, [[Dense retrieval#Hybrid search and rank fusion|combining vectors with BM25]] is a separate improvement, whichever store you use.

## The single-vector bottleneck, extended to video

This is the tight connection to [[Dense retrieval]]. That page already states the bi-encoder limitation: meaning is lost when all the tokens are compressed into a single vector. ColBERT's answer is **multi-vector** (token-level) representation.

Chang She reports the exact same tradeoff in the multimodal setting:

- **Images** — embedding is mature; **multi-vector** image models (the visual analog of ColBERT) make image search more accurate. Same idea as [[Dense retrieval#ColBERT]], different modality.
- **Video** — a video is a **time series**. Two failure modes, both information-loss:
  - *Frame-sampling + image search* loses the temporal signal (what happens *between* frames).
  - *A single video embedding* over a long clip compresses too hard — the long-video version of "everything squeezed into one vector." Short clips can work (e.g. TwelveLabs); long video is still open research.

So the bottleneck for "search inside a video with one sentence" (Jason's wished-for product: find the exact clip in a lecture/film/podcast) is **how to vectorize video without destroying its structure** — the *same* expressiveness-vs-efficiency tension on [[Dense retrieval]]'s spectrum, now with time as the axis that gets crushed. Finding the moment in a video that matches a sentence has been a research task since at least 2017 ([TALL](https://arxiv.org/abs/1705.02101), [Localizing Moments in Video](https://arxiv.org/abs/1708.01641)); doing it well over hours of footage is the part that remains open.

## Related pages

- [[Dense retrieval]]
- [[Retrieval-Augmented Generation (RAG)]]
- [[AI Data Infrastructure Overview]]
- [[Lance vs Parquet — AI-native storage]]
