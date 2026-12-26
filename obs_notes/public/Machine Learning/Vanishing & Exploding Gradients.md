**Summary**: When networks get deep, [[Neural Network#Backpropagation|backpropagation]] multiplies many per-layer derivatives together (the chain rule), so the gradient signal **shrinks toward zero** (vanishing) or **blows up** (exploding) the further it travels from the loss layer. Good initialization, ReLU, and normalization mostly fix this. A second problem, **degradation**, remains in very deep plain nets, and that is what [[CNN Architectures#ResNet — residual learning makes depth trainable|residual learning]] was designed to solve.

**Last updated**: 2026-12-25

---

## Why deep plain networks fail — it's not overfitting
Stacking more layers raises model capacity, so when a deeper net does **worse**, the instinct is to blame **overfitting**. But the diagnostic doesn't fit: overfitting means **low training error, high test error** (the net memorizes the small dataset). What's actually observed with "overly deep" *plain* nets is that **both training and test error are high** — a 56-layer plain net trains *worse* than a 20-layer one. High *training* error rules out overfitting; the real culprit is an **optimization difficulty**. There are two, and they are easy to confuse:

| | Vanishing / exploding gradients | Degradation |
|---|---|---|
| **Symptom** | early layers barely move, or training diverges | the net trains, but a deeper plain net ends with *higher* training error |
| **Cause** | a long product of per-layer factors | the solver struggles to find even the identity mapping through many layers; not fully understood |
| **Main fix** | ReLU, initialization, normalization, clipping | residual connections |

The 56-layer result is **degradation**: the ResNet authors trained their plain nets with batch normalization, checked that the gradients had healthy magnitudes, and concluded that vanishing gradients were unlikely to be the cause.

## The mechanism: chain rule multiplies derivatives
[[Neural Network#Backpropagation|Backpropagation]] computes gradients via the **chain rule** — the gradient at an early layer is the **product** of the local derivatives of all the layers between it and the loss. If each layer contributes a factor with magnitude around $0.5$ (a sigmoid's derivative, for example, is never larger than $0.25$):

$$0.5 \times 0.5 = 0.25 \to 0.125 \to \dots \to 0.5^{10} \approx \tfrac{1}{1000}$$

So **10 layers down** the gradient is already ~1000× smaller. Since the [[Neural Network#Gradient descent|gradient-descent]] update is **proportional to the gradient**, the early layers receive a vanishingly small update — they stay **essentially unoptimized**. The learning signal is strong near the loss layer and dies out as you move toward the input.

**Visualizing it.** Plot a **histogram of gradient magnitudes** per layer during training. Near the loss layer the histogram is **fat** (many gradients far from zero); a few layers back it **collapses to a spike at zero** — no learning signal left.

## Exploding gradients — the mirror image
If the per-layer factors are **larger than 1** instead (say magnitude $10$), the product **explodes**: $10 \to 100 \to \dots$ a magnitude of $10$ becomes a **million** a few layers down. This destabilizes training.

**Asymmetry — exploding is easier to handle than vanishing.** You can **clip** a large gradient (cap its magnitude at some threshold), so exploding gradients are manageable. But you **can't artificially boost** a gradient that has decayed to ~0 without inventing signal — so **vanishing gradients are the harder problem**, and have to be prevented instead.

## Preventing it: keep each factor near 1
- **ReLU** — its derivative is exactly 1 for positive inputs, where a sigmoid's is at most 0.25.
- **Scaled initialization** (Xavier, He) — choose the size of the random starting weights from the layer width, so the signal neither shrinks nor grows from layer to layer.
- **Batch normalization** — rescale each layer's activations during training, so they stay in a range where gradients flow.

## Residual / skip connections
[[CNN Architectures#ResNet — residual learning makes depth trainable|Residual learning]] (ResNet) addresses degradation with a **skip connection** that adds the block's input $x$ to its output: $H(x) = F(x) + x$. Two complementary readings:

- **Easier learning problem.** The two weight layers only need to learn the **residual / fluctuation** $F(x)$ on top of the identity, rather than an arbitrary mapping $H(x)$. If the optimal map is close to identity, learning a small $F(x)$ is much easier.
- **A second gradient pathway.** Without the skip, gradients must flow back *through* the two weight layers, picking up the shrinking chain-rule product. The skip connection provides an **alternate route** that carries the gradient straight past those layers, so part of it reaches earlier layers **without being attenuated**: since $H = F + x$, the local derivative is $F'(x) + 1$, and the $+1$ survives even when $F'(x)$ is tiny.

With residual blocks, ImageNet error keeps going **down** from 34 to 152 layers, where plain nets get worse. Depth is still not free: on CIFAR-10, a 1202-layer ResNet trained fine but tested worse than a 110-layer one.

## Related pages
- [[CNN Architectures]]
- [[Neural Network]]
- [[Convolutional Neural Network (CNN)]]
- [[Regularization]]
