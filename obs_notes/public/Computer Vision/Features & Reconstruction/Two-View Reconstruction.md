**Summary**: Recovering 3D structure and camera motion from two views via epipolar geometry, the essential/fundamental matrix, and triangulation.

**Last updated**: 2026-12-25

---

# Motivation 
Given two photographs of the same scene from different angles, can we recover a 3D geometry of the scene, and the relative position and orientation of the cameras

> [!question] Why are we doing this?
> Photograph is 2D projection where the depth information is lost and it is more useful if we can use geometric relationship between the two viewpoints to recover them

# Fundamental Concept
## Depth from disparity
$$Z_0 = \frac{b \cdot f}{x_L - x_R}$$
Where,
* $Z_0$ is depth: distance from the cameras to the 3D point. What you compute. Real-world units.
* $b$ is baseline: horizontal distance between the two camera centers. Known. Real-world units.
* $f$ is focal length: distance from each camera's optical center to its image plane. Known. Pixels.
* $x_L$ is the pixel column where the point appears in the left image. Measured. Pixels.
* $x_R$ is the pixel column where the point appears in the right image. Measured. Pixels.
* $x_L - x_R$ is the disparity: how much the point shifts between the two images. Pixels.

The **Depth is inversely proportional to disparity**
## Cross-product as linear operator
$\mathbf{t} \times \mathbf{p}$ is a vector perpendicular to both $\mathbf{t}$ and $\mathbf{p}$, with length $\|\mathbf{t}\| \|\mathbf{p}\| \sin\theta$. It is linear in $\mathbf{p}$, so it can be written as a matrix product:
$$[\mathbf{t}]_\times = \begin{bmatrix} 0 & -t_z & t_y \\ t_z & 0 & -t_x \\ -t_y & t_x & 0 \end{bmatrix}$$ $$\mathbf{t} \times \tilde{\mathbf{p}} = [\mathbf{t}]_\times \tilde{\mathbf{p}}$$
Why? -- matrix multiplication lets us combine them with other linear operations cleanly
## The Epipolar Geometry
- Epipolar plane: the plane containing the 3D point X and both camera centers
- Epipolar line: the intersection of the epipolar plane with the image planes. the matching point must lie somewhere along this line
- Epipoles ($e_1$, $e_2$): the image of each camera's center in the other view. Every epipolar line in an image passes through its epipole
### Define
- In camera 1 coordinates, 3D point X is given by $\mathbf{X}_1 = \lambda_1 \mathbf{p}$
- In camera 2 coordinates, 3D point X is given by $\mathbf{X}_2 = \lambda_2 \mathbf{q}$
- camera 2 related to camera 1 by $[R, t]$
- we define the following property:
$$
\begin{aligned} \mathbf{X}_2 &= R\mathbf{X}_1 + t \\ \lambda_2 q &= \lambda_1 R p + t \\ \lambda_2 [\mathbf{t}]_\times \mathbf{q} &= \lambda_1 [\mathbf{t}]_\times \mathbf{R} \mathbf{p} \\ 0 &= \lambda_1 \mathbf{q}^\top [\mathbf{t}]_\times \mathbf{R} \mathbf{p} \\ 0 &= \mathbf{q}^\top E p \end{aligned}
$$
Where $E = [\mathbf{t}]_\times \mathbf{R}$. Multiplying by $[\mathbf{t}]_\times$ removes $t$ because $\mathbf{t} \times \mathbf{t} = 0$; multiplying by $\mathbf{q}^\top$ removes the left side because $\mathbf{t} \times \mathbf{q}$ is perpendicular to $\mathbf{q}$.
# System overview
Every two-view reconstruction system follows the same pattern:
- Step 1: [[Feature Detection|Detect features]] in each view
- Step 2: [[Feature Matching|Match features]] across two views
- Step 3: Estimate camera rotation and translation across views, finding $[R | t]$
- Step 4: Backproject rays from camera centers to triangulate 3D point
# Finding $[R|t]$
From the [[#The Epipolar Geometry]], we know that for any pair of matching point $p, q$ across two images, the equation $0 = \mathbf{q}^\top E p$ must hold. Solving this equation gives $E$, which contains the transformation
## About E
### DOF and rank of E
the Essential matrix E has 5 DOF because $3 + 3 -1$
- 3 Rotation: the camera orientation
- 3 Translation: the direction of the placement of the camera
- -1 scale ambiguity: we can't recover the unit

E has **rank 2**, because $[\mathbf{t}]_\times$ has rank 2 ($\mathbf{t} \times \mathbf{t} = 0$).
### From E to $[R|t]$
With the SVD $E = U \Sigma V^\top$ (signs chosen so $\det U = \det V = 1$) and $W = \begin{bmatrix} 0 & -1 & 0 \\ 1 & 0 & 0 \\ 0 & 0 & 1 \end{bmatrix}$:
- $R = U W V^\top$ or $U W^\top V^\top$
- $\mathbf{t} = \pm$ the last column of $U$ (direction only, unit length)

That is **four** candidate pairs. Triangulate the matches with each and keep the one that puts the points **in front of both cameras**.
# Find $[R|t]$ under uncalibrated cameras
We need to account for camera's intrinsic parameters, so
- $p' = K_1p$ 
- $q' = K_2q$

And we are solving for:
$$\mathbf{q}'^\top \mathbf{F} \mathbf{p}' = 0$$
Where $F$ is called the fundamental matrix and $\mathbf{F} = \mathbf{K}_2^{-\top} \mathbf{E} \mathbf{K}_1^{-1}$

F alone does not give $[R|t]$. Once the intrinsics are known, recover $\mathbf{E} = \mathbf{K}_2^\top \mathbf{F} \mathbf{K}_1$ and decompose that.
## About F
### Solve for F
- We can solve the problem with 7 matching points according to its DOF of 7
- We can estimate it linearly with 8 or more points by solving $\mathbf{A} \mathbf{f} \approx \mathbf{0}$, where $A$ is a stack of matching point rows:
$$
row_i = [x_2x_1, x_2y_1, x_2, y_2x_1, y_2y_1, y_2, x_1, y_1, 1]
$$
  with $(x_1, y_1)$ the pixel in image 1 and $(x_2, y_2)$ its match in image 2
- **Normalize first**: shift each image's points to mean 0 and scale them to average distance $\sqrt2$, then undo it on the resulting F. Raw pixel coordinates mix entries near $10^6$ with entries of 1, which makes the solve badly conditioned
- In practice we don't solve $\mathbf{A}\mathbf{f} = \mathbf{0}$ exactly; we seek the $\mathbf{f}$ that **minimizes** $\|\mathbf{A}\mathbf{f}\|$ via SVD (the singular vector for the smallest singular value)
- The raw solution is generally full rank, so we **impose** $\text{rank}(\mathbf{F}) = 2$ by taking its SVD and **zeroing the smallest singular value**
- With $n \ge 8$ the problem stays **linear**: dropping the rank constraint during the solve costs one extra correspondence but avoids the cubic $\det\mathbf F = 0$. The 7-point version needs fewer draws inside RANSAC (see [[RANSAC#Why degrees of freedom matter (8-point vs. 7-point)|the comparison]])

Because real correspondences contain outliers, this estimation is run inside [[RANSAC]] — repeatedly fitting F from small random samples and keeping the one with the most inliers.

### DOF and rank of F
the Fundamental matrix F has 7 DOF because $9 - 1 - 1$
- -1 scale ambiguity: we can't recover the unit
- -1 rank constraint: every epipolar line passes through the epipole, so $\mathbf{F}\mathbf{e}_1 = 0$. F has a null vector, hence $\det \mathbf{F} = 0$ and rank 2
### F as a function
F maps a point in one image to the line its match must lie on in the other:
- $\mathbf{p}'$ in image 1 → line $\mathbf{l}_2 = \mathbf{F}\mathbf{p}'$ in image 2
- $\mathbf{q}'$ in image 2 → line $\mathbf{l}_1 = \mathbf{F}^\top\mathbf{q}'$ in image 1

So matching becomes a search along a line instead of the whole image.
# Triangulation
With $[R|t]$ known, each match gives two rays that should meet at the 3D point. From $\lambda_2 \mathbf{q} = \lambda_1 R\mathbf{p} + \mathbf{t}$ we get 3 equations in 2 unknowns, the depths $\lambda_1, \lambda_2$. Noise means the rays rarely meet exactly, so solve by least squares; the point is $\mathbf{X}_1 = \lambda_1 \mathbf{p}$. Since $\mathbf{t}$ has unknown length, the whole reconstruction is known only **up to scale**.

## Related pages
- [[Feature Detection]]
- [[Feature Matching]]
- [[RANSAC]]
- [[Extrinsics]]
- [[Camera Projection Pipeline]]
