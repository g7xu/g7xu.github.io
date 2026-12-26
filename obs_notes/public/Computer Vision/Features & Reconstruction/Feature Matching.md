**Summary**: Comparing detected features across images using descriptors and distances (SSD, NCC) plus the ratio test.

**Last updated**: 2026-12-25

---


**Interest Point**:
- localized position
- Informative about image content
- Repeatable under variation
	- Geometric transformation invariant
		- location shift
		- rotation
		- scale
	- Photometric transformation invariant
		- the impact of Brightness
		- the impact of Exposure
		- the impact of Color shift
- Distinctive: different interest points should have different descriptors
- example: [[Feature Detection#Corner Detection|Corner]]

**Descriptor**: a vector summarizing the patch around an interest point, so points can be compared
- naive approach: use the raw patch and compare with
	- Sum of Squared Differences (SSD) $\sum_{x,y} |W_1(x,y) - W_2(x,y)|^2$
	- Normalized Cross Correlation (NCC) $\frac{1}{n}\sum_{x,y} \frac{(W_1(x,y) - \overline{W_1})(W_2(x,y) - \overline{W_2})}{\sigma_{W_1} \sigma_{W_2}}$, with $n$ pixels per patch. Ranges from −1 to 1; ignores brightness and contrast changes, which SSD does not
- raw patches break under rotation and scale: the same corner, rotated, has different pixels in each position. SIFT fixes this by first aligning the patch to its dominant gradient direction and scale, then storing histograms of gradient directions (128 numbers)

**Ratio test**: a feature $f_1$ in image 1 may look like many features in image 2 (e.g. repeated windows). Measure how ambiguous the match is with $SSD(f_1, f_2) / SSD(f_1, f_2')$
- $f_2$ is the best match in image 2, $f_2'$ the second best
- near 0: the best match is clearly better, keep it
- near 1: two candidates are equally good, reject it

## Related pages
- [[Feature Detection]]
- [[Two-View Reconstruction]]
- [[RANSAC]]
