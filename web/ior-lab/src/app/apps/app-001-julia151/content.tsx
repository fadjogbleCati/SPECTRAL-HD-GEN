import type { Caveat, Formula } from "@ior/ui-kit";

/** Mathematics for APP-001, from framework v2.0 Appendix A, Case 01, and the implemented model (figures.py). */
export const FORMULAS: readonly Formula[] = [
  {
    label: "Hyperspatial spiral (framework, Case 01)",
    level: "E1",
    tex: String.raw`x(t)=r(t)\cos t,\quad y(t)=r(t)\sin t,\quad z(t)=a\cos(kt),\quad w(t)=b\sin(kt)`,
  },
  {
    label: "Ground formation C and lifted object H",
    level: "E1",
    tex: String.raw`C=\bigcup_{i=1}^{151}\{(x,y):(x-x_i)^2+(y-y_i)^2\le r_i^2\},\qquad H=\bigcup_{i=1}^{151}B^4_i,\qquad P_{xy}(H)=C`,
    note: "The orthographic shadow of H on the ground is C whatever the hidden coordinates are: shadow mode draws exactly this projection.",
  },
  {
    label: "Implemented model: sequence j = 0…4, element i = 0…29, s = i/29",
    level: "E3",
    tex: String.raw`\begin{aligned}\theta&=0.15\pi+2.2\pi(1-s)^{1.15}+\varphi_j, & R&=0.12+(0.95+\delta_j)(1-s),\\ z&=0.35\,(1-s)\cos(2\theta+j)\,\lambda_z, & w&=0.35\sin(2\theta+0.7j)\,\lambda_w\end{aligned}`,
    note: "δ = (0, 0.16, −0.16, 0.30, −0.30), φ = (0, 0.10, −0.12, 0.22, −0.25); λz = spatial depth, λw = hyperspatial depth. Plus one central ball: 1 + 5 × 30 = 151.",
  },
  {
    label: "Fourth-dimensional rotation in the XW plane",
    level: "E1",
    tex: String.raw`R_{XW}(\alpha)=\begin{pmatrix}\cos\alpha&0&0&-\sin\alpha\\0&1&0&0\\0&0&1&0\\\sin\alpha&0&0&\cos\alpha\end{pmatrix}`,
    note: "It mixes the visible x with the hidden w, so it changes the ground pattern in a way no 3D rotation can.",
  },
  {
    label: "Transform applied to every element",
    level: "E1",
    tex: String.raw`p'=R_{XZ}(\gamma)\,R_{YZ}(\beta)\,R_{XW}(\alpha)\,\Lambda\,p,\qquad \Lambda=\operatorname{diag}(1,1,\lambda_z,\lambda_w)`,
  },
  {
    label: "Projections ℝ⁴ → ℝ³ → ℝ²",
    level: "E1",
    tex: String.raw`P_{4\to3}(x,y,z,w)=(x,y,z)\ \text{or}\ \tfrac{d}{d-w}(x,y,z),\qquad P_{3\to2}:\ \text{camera at viewing angle }\epsilon`,
  },
  {
    label: "Element measures",
    level: "E1",
    tex: String.raw`|B^2|=\pi r^2,\qquad |B^3|=\tfrac{4}{3}\pi r^3,\qquad |B^4|=\tfrac{1}{2}\pi^2 r^4`,
  },
  {
    label: "Research target: a compact generator (H1/H3)",
    level: "E3",
    tex: String.raw`q_{n+1}=q_n^2+c,\qquad q=x+y\,\mathbf{i}+z\,\mathbf{j}+w\,\mathbf{k}`,
    note: "Not implemented here. A generator would have to reproduce all 151 positions and radii without prescribing them one by one.",
  },
];

export const CAVEATS: readonly Caveat[] = [
  { level: "E1", text: "Rotations, projections and element measures are exact Euclidean geometry. The shadow area is measured on a 0.005 raster." },
  {
    level: "E3",
    text: "The 151 positions and radii are a parametric approximation inspired by the 1996 Julia Set formation, not a survey-accurate digitization. A digitized reference (Field Edit archive) must be verified before any fit.",
  },
  {
    level: "E3",
    text: "With prescribed coordinates any 4D object reproduces the ground pattern by construction (P_xy(H) = C), so this reconstruction alone proves nothing. The meaningful test is a compact generator.",
  },
  { level: "E4", text: "A higher-dimensional physical origin of the formation is speculative. This model is not evidence for it." },
];
