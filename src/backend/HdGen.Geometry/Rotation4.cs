namespace HdGen.Geometry;

/// <summary>The six coordinate planes of R⁴ in which a simple rotation acts.</summary>
public enum Plane4
{
    XY,
    XZ,
    XW,
    YZ,
    YW,
    ZW,
}

/// <summary>
/// Simple rotations in R⁴. The convention matches the framework figure code (v2.0/build/figures.py, rot()):
/// R[i,i] = R[j,j] = cos θ, R[i,j] = −sin θ, R[j,i] = sin θ, and a point p is mapped to R·p.
/// The TypeScript kernel (@ior/hdgen-kernel) uses the same convention; golden vectors in contracts/golden check both.
/// </summary>
public static class Rotation4
{
    public static (int I, int J) Axes(Plane4 plane) => plane switch
    {
        Plane4.XY => (0, 1),
        Plane4.XZ => (0, 2),
        Plane4.XW => (0, 3),
        Plane4.YZ => (1, 2),
        Plane4.YW => (1, 3),
        Plane4.ZW => (2, 3),
        _ => throw new ArgumentOutOfRangeException(nameof(plane)),
    };

    /// <summary>The 4×4 rotation matrix for angle <paramref name="theta"/> (radians) in <paramref name="plane"/>, row-major.</summary>
    public static double[,] Matrix(Plane4 plane, double theta)
    {
        var (i, j) = Axes(plane);
        var m = new double[4, 4];
        for (var k = 0; k < 4; k++)
        {
            m[k, k] = 1.0;
        }

        var c = Math.Cos(theta);
        var s = Math.Sin(theta);
        m[i, i] = c;
        m[j, j] = c;
        m[i, j] = -s;
        m[j, i] = s;
        return m;
    }

    public static Vec4 Apply(double[,] m, Vec4 p)
    {
        var r = new double[4];
        for (var row = 0; row < 4; row++)
        {
            r[row] = m[row, 0] * p.X + m[row, 1] * p.Y + m[row, 2] * p.Z + m[row, 3] * p.W;
        }

        return new Vec4(r[0], r[1], r[2], r[3]);
    }

    /// <summary>Rotate one point by <paramref name="theta"/> radians in <paramref name="plane"/>.</summary>
    public static Vec4 Rotate(Vec4 p, Plane4 plane, double theta) => Apply(Matrix(plane, theta), p);

    /// <summary>Largest entry of |RᵀR − I|: zero for an exact rotation, about 1e-16 in floating point.</summary>
    public static double OrthogonalityError(double[,] m)
    {
        var worst = 0.0;
        for (var a = 0; a < 4; a++)
        {
            for (var b = 0; b < 4; b++)
            {
                var dot = 0.0;
                for (var k = 0; k < 4; k++)
                {
                    dot += m[k, a] * m[k, b];
                }

                worst = Math.Max(worst, Math.Abs(dot - (a == b ? 1.0 : 0.0)));
            }
        }

        return worst;
    }

    public static double DegToRad(double degrees) => degrees * Math.PI / 180.0;
}
