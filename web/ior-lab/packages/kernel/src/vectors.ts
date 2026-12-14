/** A point in R⁴: (x, y, z, w). w is the hidden fourth coordinate. */
export type Vec4 = [number, number, number, number];
/** A point in R³. */
export type Vec3 = [number, number, number];
/** A point in R². */
export type Vec2 = [number, number];
/** A 4×4 matrix, row-major. */
export type Mat4 = [Vec4, Vec4, Vec4, Vec4];

export const deg2rad = (deg: number): number => (deg * Math.PI) / 180;

export const norm4 = (p: Vec4): number => Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2] + p[3] * p[3]);
