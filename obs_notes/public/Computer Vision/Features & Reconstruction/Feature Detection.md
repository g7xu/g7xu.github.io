**Summary**: Finding distinctive points (corners) via the sliding-window second-moment matrix, with smoothing and gradient/edge computation.

**Last updated**: 2026-12-25

---

Extracting **unique/meaningful/unusual parts from the image**, serving as the foundation of tasks such as panorama stitching and depth estimation
# Downstream applications of feature detection
- Panorama stitching
- Stereo depth estimation
- Autonomous driving
- Image matching
- Object recognition
# Detecting the unusual -- sliding window technique
Slide a small window over the image and monitor how its contents change. The question: if I move this window slightly, how much do the pixels inside it change?
## Three Scenario
![[feature_detection_cases.svg|697]]
- Flat feature: window movement doesn't matter
- Edge feature: only movement across the edge causes change; movement along it does not
- Corner feature: movement in any direction causes change
# Smoothing
A common first step that reduces noise in the image. It matters here because derivatives amplify noise.

2D Gaussian kernel: 
$$G(x,y) = \frac{1}{2\pi\sigma^2} e^{-\frac{x^2 + y^2}{2\sigma^2}}$$
--- start-multi-column
ID: gaussian-smoothing
number of columns: 2
column size: [50, 50]
---

**Gaussian Smoothing**

A discrete approximation to a Gaussian kernel with variance 1

--- column-break ---

<div style="display:flex; align-items:center; justify-content:center; gap:1rem;">

<div>

$$\frac{1}{273}$$

</div>

<table style="text-align:center; font-size:0.95rem; border-collapse:collapse;">
  <tr>
    <td style="padding:0.5rem; border:1px solid gray;">1</td>
    <td style="padding:0.5rem; border:1px solid gray;">4</td>
    <td style="padding:0.5rem; border:1px solid gray;">7</td>
    <td style="padding:0.5rem; border:1px solid gray;">4</td>
    <td style="padding:0.5rem; border:1px solid gray;">1</td>
  </tr>
  <tr>
    <td style="padding:0.5rem; border:1px solid gray;">4</td>
    <td style="padding:0.5rem; border:1px solid gray;">16</td>
    <td style="padding:0.5rem; border:1px solid gray;">26</td>
    <td style="padding:0.5rem; border:1px solid gray;">16</td>
    <td style="padding:0.5rem; border:1px solid gray;">4</td>
  </tr>
  <tr>
    <td style="padding:0.5rem; border:1px solid gray;">7</td>
    <td style="padding:0.5rem; border:1px solid gray;">26</td>
    <td style="padding:0.5rem; border:1px solid gray;"><b>41</b></td>
    <td style="padding:0.5rem; border:1px solid gray;">26</td>
    <td style="padding:0.5rem; border:1px solid gray;">7</td>
  </tr>
  <tr>
    <td style="padding:0.5rem; border:1px solid gray;">4</td>
    <td style="padding:0.5rem; border:1px solid gray;">16</td>
    <td style="padding:0.5rem; border:1px solid gray;">26</td>
    <td style="padding:0.5rem; border:1px solid gray;">16</td>
    <td style="padding:0.5rem; border:1px solid gray;">4</td>
  </tr>
  <tr>
    <td style="padding:0.5rem; border:1px solid gray;">1</td>
    <td style="padding:0.5rem; border:1px solid gray;">4</td>
    <td style="padding:0.5rem; border:1px solid gray;">7</td>
    <td style="padding:0.5rem; border:1px solid gray;">4</td>
    <td style="padding:0.5rem; border:1px solid gray;">1</td>
  </tr>
</table>

</div>

--- end-multi-column
# Edge detection
finding edge of the image via measuring the change of values in all the direction. Assuming h = 1 (h is how far away fix pixel you are going to look at the image)
--- start-multi-column
ID: derivatives
number of columns: 2
column size: [55, 45]
---
x-derivative at $(x_0, y_0)$:
$$dx = \frac{I(x_0+1, y_0) - I(x_0-1, y_0)}{2}$$
y-derivative at $(x_0, y_0)$:
$$dy = \frac{I(x_0, y_0+1) - I(x_0, y_0-1)}{2}$$

--- column-break ---

<table style="width:100%; text-align:center; font-size:1rem; border-collapse:collapse;">
  <tr>
    <td style="padding:1rem;"></td>
    <td style="padding:1rem; border:1px solid gray;"><b>(x₀, y₀-1)</b></td>
    <td style="padding:1rem;"></td>
  </tr>
  <tr>
    <td style="padding:1rem; border:1px solid gray;">(x₀-1, y₀)</td>
    <td style="padding:1rem; border:1px solid gray;"><b>(x₀, y₀)</b></td>
    <td style="padding:1rem; border:1px solid gray;">(x₀+1, y₀)</td>
  </tr>
  <tr>
    <td style="padding:1rem;"></td>
    <td style="padding:1rem; border:1px solid gray;"><b>(x₀, y₀+1)</b></td>
    <td style="padding:1rem;"></td>
  </tr>
</table>

--- end-multi-column
We can actually compute the derivative in dot product form across the entire image：
$$I(x,y) * h = \sum_{i=-a}^{a} \sum_{j=-b}^{b} I(x-i, y-j) \cdot h(i,j)$$

In practice, a separable kernel such as the Gaussian is applied as two 1-D passes (rows, then columns): $2k$ multiplications per pixel instead of $k^2$ for a $k \times k$ kernel.
## Common Expression
The gradient of a single point can be defined as:
$$\nabla f = \left[\frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}\right]$$
The gradient direction is:
$$\theta = \tan^{-1}\left(\frac{\partial f}{\partial y}\bigg/\frac{\partial f}{\partial x}\right)$$
The edge strength is:
$$||\nabla f|| = \sqrt{\left(\frac{\partial f}{\partial x}\right)^2 + \left(\frac{\partial f}{\partial y}\right)^2}$$
# Corner Detection
Look at the gradients inside a small patch, not at a single pixel. In a flat patch there are no strong gradients; along an edge they all point one way; near a corner they point in **two clearly different directions**.
## Implementation
How much does the window $W$ change when shifted by $(u, v)$? Using a first-order approximation of the image:
$$E(u,v) = \sum_{(x,y)\in W} [I(x+u,y+v) - I(x,y)]^2 \approx \begin{bmatrix} u & v \end{bmatrix} M \begin{bmatrix} u \\ v \end{bmatrix}$$
So the sliding-window question is answered by one matrix, the **second-moment matrix**:
$$
M = \sum_{(x,y) \in W} \begin{bmatrix} I_x^2 & I_x I_y \\ I_x I_y & I_y^2 \end{bmatrix}
$$
where:
- $I_x$: the partial derivative of $I$ in $x$
- $I_y$: the partial derivative of $I$ in $y$

**Top-left:** $\sum_W I_x^2$ 
- How much horizontal intensity change is happening in the window
- Bigger number means pixel change sharply from left-to-right

**Bottom-right:** $\sum I_y^2$
- How much vertical intensity change is happening in the window
- Bigger number means pixel change sharply from top-to-bottom

**Off-diagonals:** $\sum I_x I_y$
- How much diagonal-edge stuff is in this window, and which way does it tilt

> [!question] What about the tilted corner?
> $M$ is symmetric, so it always factors into a rotation $Q$ and a diagonal matrix. The eigenvalues are the amount of change along the two rotated axes, so the test does not depend on how the corner is oriented.
$$M = Q^{-1} \begin{bmatrix} \lambda_1 & 0 \\ 0 & \lambda_2 \end{bmatrix} Q$$
## Step by step corner detection
**Step 1.** Run a small window over every pixel and compute the second-moment matrix $M$; from its two eigenvalues compute the **cornerness response $R$** — large only when *both* eigenvalues are large (either λ ≈ 0 → not a corner). The Harris detector uses $R = \lambda_1\lambda_2 - k(\lambda_1+\lambda_2)^2 = \det M - k\,(\operatorname{tr} M)^2$ with $k \approx 0.04$–$0.06$, which avoids computing the eigenvalues. $R$ is now a heat map of the image.
**Step 2.** Apply **non-maximal suppression** to $R$: a real corner lights up a *blob* of neighboring pixels (the window sees it from many nearby positions), so keep only pixels that are the **local maximum** of their neighborhood — one detection per corner, at its precise location.
**Step 3.** **Threshold**: keep only surviving peaks with $R > \tau$, discarding weak local maxima from noise and faint texture. (Low τ → many features incl. junk; high τ → fewer, stronger corners.)

> NMS asks *"best in its neighborhood?"* (kills duplicates); the threshold asks *"good enough in absolute terms?"* (kills noise). What survives both = the detected corners.

## Related pages
- [[Feature Matching]]
- [[Two-View Reconstruction]]
- [[Convolutional Neural Network (CNN)]]
- [[Computer Vision Overview]]
