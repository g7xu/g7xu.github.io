**Summary**: The full pipeline converting a 3D world point to a 2D pixel — extrinsics, projection, and intrinsics composed into one matrix Π = K[R | −Rc].

**Last updated**: 2026-12-25

---

The conversion pipeline from a 3D world point to a 2D pixel.

The pipeline covers 3 major steps:
- [[Extrinsics#|standardization Process]]
- [[Geometric Projection Model|Camera Projection]]
- [[From Image Plane to Pixel Coordinates|internal translation]]

the Projection function:
$$\begin{aligned} \Pi &= K \underbrace{\begin{bmatrix} 1&0&0&0\\0&1&0&0\\0&0&1&0 \end{bmatrix}}_{\text{projection}} \underbrace{\begin{bmatrix} R & \mathbf{0}\\0&0&0&1 \end{bmatrix}}_{\text{rotation}} \underbrace{\begin{bmatrix} I_{3\times3} & -\mathbf{c}\\0&0&0&1 \end{bmatrix}}_{\text{translation}} \\ &= K[R \mid -Rc] \end{aligned}$$

Let $q=(x, y, z, 1)^\top$ be a point in world coordinates:
- Compute $\Pi q$
- Divide by the last coordinate to get the final 2D pixel coordinates 
$$\left(\frac{(\Pi q)_1}{(\Pi q)_3},\ \frac{(\Pi q)_2}{(\Pi q)_3}\right)$$

**Example.** Camera at the world origin with no rotation ($R=I$, $\mathbf c=\mathbf 0$), focal length 500 px, principal point (320, 240), so the diagonal of $K$ is $(-500, -500, 1)$. For the point $(1, 0.5, 5)$:
$$\Pi q = (-500 + 1600,\ -250 + 1200,\ 5) = (1100, 950, 5) \rightarrow (220, 190)$$

## Related pages
- [[Geometric Projection Model]]
- [[Extrinsics]]
- [[From Image Plane to Pixel Coordinates]]
- [[Computer Vision Overview]]
