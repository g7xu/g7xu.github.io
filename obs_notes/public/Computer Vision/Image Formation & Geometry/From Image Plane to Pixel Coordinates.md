**Summary**: The intrinsic matrix K that maps a point in the camera frame to pixels (focal length, skew, principal point).

**Last updated**: 2026-12-25

---

The projection formula gives us a position in physical units — not pixels yet. K (the intrinsic matrix) bridges this gap: it folds the focal length and the change of units into one matrix.

# General Pipeline 
$$\text{pixel} = K \times \text{Projection} \times \begin{bmatrix} x \\ y \\ z \\ 1 \end{bmatrix}$$
where:
- $\begin{bmatrix} x \\ y \\ z \\ 1 \end{bmatrix}$ is the physical point, **already expressed in the camera's coordinate frame**
- $\text{Projection} = [I_{3\times3} \mid \mathbf{0}]$ drops the homogeneous 1. The focal length is **not** in it: the $-d$ of the [[Geometric Projection Model#Projection Formula|projection formula]] sits inside $K$, in pixel units. Using both would apply it twice.
- $K$ is the [[#K transformation|transformation]]

> [!note] Where are rotation and translation?
> Not skipped — assumed already done. This formula starts from **camera-frame** coordinates, so the [[Extrinsics|extrinsics]] (translate by $-c$, then rotate by $R$) are the identity. For a point in **world** coordinates, prepend them to get the full chain $\Pi = K[R \mid -Rc]$ — see [[Camera Projection Pipeline]]. This page covers only the final leg: image plane → pixels.
# K transformation
In general:
$$K = \begin{bmatrix} -d_x' & s & c_x' \\ 0 & -d_y' & c_y' \\ 0 & 0 & 1 \end{bmatrix}$$
Where:
- $d_x'$, $d_y'$ — **focal length in pixel units** along the x and y axes. Their ratio $\alpha = d_x'/d_y'$ is the **aspect ratio**: are the pixels square? 
  (equal unless pixels are not square)
- $s$ — **skew**: are the pixels rectangular? 
  (0 unless pixels are shaped like rhombuses)
- $(c_x', c_y')$ — **principal point**: the pixel where the optical axis hits the image. 
  (with the origin at the top-left corner, about $(W/2, H/2)$ for a $W \times H$ image)
---
K is called **intrinsic** because these are fixed properties of the 
camera hardware -- they do not depend on where the camera 
is or where it points. (Zooming or refocusing does change them.)

## Related pages
- [[Geometric Projection Model]]
- [[Extrinsics]]
- [[Camera Projection Pipeline]]
