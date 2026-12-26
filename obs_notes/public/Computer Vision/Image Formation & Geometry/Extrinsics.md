**Summary**: The world-to-camera transformation: translate the world origin to the camera, then rotate axes to align, giving the extrinsic matrix.

**Last updated**: 2026-12-25

---

A process of standardization ^7b2cf4
# Problem
There are **two** coordinate systems when we talk about pictures -- the camera coordinate system and the world coordinate system. We must convert between them when a problem involves both.
# Converting Process
Reference to the projection formula:
![[Geometric Projection Model#^1b2ea1]]
![[Geometric Projection Model#^0d2ac1]]

We need to standardize them before doing projection
## Step 1. Finding positions
- **Camera position** — where is the camera in the world?
- **Camera orientation** — which direction is the camera facing?
## Step 2. Translate
Move the origin of the world to where the camera is sitting.
$$T = \begin{bmatrix} I_{3\times3} & -\mathbf{c} \\ 0 & 0 & 0 & 1 \end{bmatrix}$$
where:
- $c$ is the world position vector of camera
## Step 3. Rotate
Rotate everything so the camera axes align with the world axes. 
$$R = \begin{bmatrix} \mathbf{u}^T \\ \mathbf{v}^T \\ \mathbf{w}^T \end{bmatrix} \qquad R_{4\times4} = \begin{bmatrix} R & \mathbf{0} \\ \mathbf{0}^T & 1 \end{bmatrix}$$
where $u$, $v$, $w$ are the camera's axis directions. The $4\times4$ form pads $R$ so it can multiply $T$.
## Step 4. Combine everything

Now the camera sits at the origin looking down the correct axis — 
exactly what the projection formula expects.

$$\text{Extrinsics} = R_{4\times4}\, T = \begin{bmatrix} R & -R\mathbf{c} \\ \mathbf{0}^T & 1 \end{bmatrix}$$
where:
- $T$ is translation matrix (camera position)
- $R_{4\times4}$ is the padded rotation matrix (camera orientation)

At the end, we have
$$(x, y, z) \rightarrow (x_{cam}, y_{cam}, z_{cam})$$
> [!question] Are translation and rotation interchangeable? 
> No. Rotation spins points around the origin, so rotating first would spin them around the **world** origin instead of the camera.

## Related pages
- [[Camera Projection Pipeline]]
- [[Geometric Projection Model]]
- [[From Image Plane to Pixel Coordinates]]
- [[Two-View Reconstruction]]
