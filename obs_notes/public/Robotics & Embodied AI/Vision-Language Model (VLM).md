**Summary**: A Vision-Language Model (VLM) bolts vision onto a large language model so it can take **images *and* text** as input and reason over both — typically `image encoder → fusion layer → LLM → text`. (The term is also used more broadly for models like CLIP that only match images with text.) VLMs are the conceptual root of the vault's robotics cluster: a [[RT-2|vision-language-action]] model is just a *generative VLM fine-tuned to emit actions instead of words*.

**Sources**: Ghosh, Acharya, Saha, Jain, Chadha, *"Exploring the Frontier of Vision-Language Models: A Survey of Current Methodologies and Future Directions"*, arXiv:2404.07214 (IIT Patna / Stanford / Amazon AI, 2024; surveys ~70 models).

**Last updated**: 2026-12-25

---

## Why VLMs exist
[[Neural Network|LLMs]] are powerful but **confined to a single modality — text**. Natural intelligence integrates many modalities at once; to close that gap, researchers fused **visual capabilities into LLMs**, producing **Vision-Language Models**. A VLM can do tasks that live at the image–text intersection: visual question answering (VQA), image captioning, multimodal summarization, infographic generation, and multimodal retrieval.

**Not every multimodal model is a VLM.** Text-to-image generators like DALL-E and Midjourney are multimodal, but they turn language into pixels. A VLM works the other way: it understands images *through* language.

## General architecture
A generative VLM has an **image encoder**, an **image-text fusion layer** that brings image features and text embeddings together, and an **LLM** that produces visually-aware text. In many designs (e.g. LLaVA) the "text encoder" is just the LLM's own token embedding:

```
 TEXT ──► text encoder ─┐
                        ├──► image-text fusion ──► LLM decoder ──► text out
IMAGE ──► image encoder ┘        (variable)

   each block is either  ❄️ frozen  or  🔥 trainable
```

The **fusion layer is the key design axis.** Three canonical approaches:
- **Q-Former** — a small trainable Querying Transformer bridging a frozen image encoder and frozen LLM → **BLIP-2**.
- **Perceiver Resampler** — compresses variable visual features into a fixed set of tokens → **Flamingo**.
- **MLP / fully-connected projection** — simplest; project image features into the LLM's token space → **LLaVA**.

Which blocks are frozen vs. trained is itself a major lever — freezing the LLM (e.g. Flamingo, BLIP-2) preserves language ability and slashes training cost; this links directly to [[Transfer Learning]].

## The survey's taxonomy (by input/output)
The survey classifies VLMs into **three** groups by what they can take in and produce:

1. **Vision-Language Understanding (VLU)** — *comprehend* visual info with language; no free-form generation, so no LLM decoder. The contrastive-representation family lives here.
   - **CLIP** (OpenAI) — contrastive image-text pretraining; strong **zero-shot** classification, but weak on abstract/fine-grained tasks and sensitive to wording.
2. **Text Generation with Multimodal Input** — `{image (or more), text} → text`. **By far the largest category.**
   - **Flamingo** (DeepMind) — interleaved cross-attention over a *frozen* LM; few-shot from interleaved image-text web data.
   - **BLIP / BLIP-2** — Q-Former links a frozen image encoder to a frozen LLM; efficient, strong transfer.
   - **PaLI** (Google) — jointly-scaled, multilingual (100+ languages, 10B image-text pairs); shows **scaling vision *and* language together** matters.
   - **PaLM-E** (Google/TU Berlin) — an **embodied** multimodal model (562B) fusing **continuous sensor inputs**; targets **robotic manipulation planning** → a 12B version is one of the two backbones of [[RT-2]].
   - **LLaVA** — visual instruction tuning; CLIP encoder + LLM via an MLP projection.
3. **Multimodal Output with Multimodal Input** — `multimodal → multimodal` (text/image/audio/video out).
   - e.g. **CoDi** (composable diffusion), **NExT-GPT**.

## How this connects to VLA / robotics
A **VLA** (vision-language-action) model is, in its original form, a category-2 VLM that emits **action tokens** — so it starts with the VLM's web knowledge. [[RT-2]] is built on PaLI-X and **PaLM-E**, both surveyed here. This is why VLMs are the *root* of the [[Robotics & Embodied AI Overview|robotics cluster]]: every advance in VLMs flows downstream into robot policies.

## Safety of VLMs
Today's VLMs are **brittle**: they can be **jailbroken by adversarial images** and redirected by **visual prompt-injection** (a real risk in clinical settings), and they suffer persistent **multimodal hallucination**. *(Contrast the physical-safety framing on [[Atlas (Boston Dynamics)]] — different domain, same theme: a capable system whose failure modes need explicit guarding.)*

## Related pages
- [[RT-2]] — VLA = a generative VLM fine-tuned to output actions
- [[Robotics & Embodied AI Overview]] — the cluster this page roots
- [[Discriminative vs Generative Methods]] — CLIP-style contrastive vs. generative VLMs
- [[Transfer Learning]] — freezing/co-fine-tuning the LLM and encoders
- [[Neural Network]] · [[Convolutional Neural Network (CNN)]] — the encoders/LLM are these
