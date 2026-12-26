**Summary**: Points at infinity in homogeneous coordinates (last coordinate w = 0) and the line at infinity — where parallel lines meet.

**Last updated**: 2026-12-25

---

Normally, parallel lines never meet. But when a camera 
captures the world (see [[Geometric Projection Model]]), parallel lines appear to converge toward a single 
point on the horizon. Two terms to keep apart:
- **Ideal point**: the point at infinity where the parallel lines meet
- **Vanishing point**: the *image* of that ideal point, usually an ordinary finite pixel

**How do we represent and handle this mathematically?**
# Mathematical Definition
In homogeneous coordinates, an ideal point is any point where the 
last coordinate w = 0:

$$(x, y, 0)^T$$

When you try to convert back to regular coordinates, you divide by w:

$$\left(\frac{x}{0},\ \frac{y}{0}\right) = \infty$$

Division by zero — the point is at infinity. It exists in projective 
space but not in regular Cartesian space.
# How to Find It
Given two parallel lines in homogeneous coordinates:

$$\mathbf{l} = (a, b, c)^T \quad \mathbf{l}' = (a, b, c')^T$$

Their intersection is given by the cross product:

$$\mathbf{x}_\infty = \mathbf{l} \times \mathbf{l}' = (c - c')(-b, a, 0)^T \sim (-b, a, 0)^T$$

The last coordinate is always 0 — confirming this is an ideal point 
whenever $c \neq c'$ (if $c = c'$ they are the same line).
### The Line at Infinity
All ideal points have the form $(x, y, 0)^T$. There is one special 
line that contains ALL ideal points — the line at infinity:

$$\mathbf{l}_\infty = (0, 0, 1)^T$$

**Proof** — a point lies on a line if $\mathbf{l}^T\mathbf{x} = 0$:

$$(0, 0, 1) \cdot (x, y, 0) = 0 + 0 + 0 = 0$$

Works for every ideal point regardless of x and y.
# Use Case
**Vanishing points reveal camera rotation.** All 3D lines with direction $\mathbf{d}$ share the ideal point $(\mathbf{d}, 0)^T$. Push it through the [[Camera Projection Pipeline|projection matrix]]:

$$K[R \mid -R\mathbf{c}] \begin{bmatrix} \mathbf{d} \\ 0 \end{bmatrix} = KR\mathbf{d}$$

The camera position $\mathbf{c}$ drops out: walking down a railway track does not move the point where the rails meet. So with known $K$, a vanishing point in the image tells you about $R$ alone.

## Related pages
- [[Geometric Projection Model]]
- [[Camera Projection Pipeline]]
