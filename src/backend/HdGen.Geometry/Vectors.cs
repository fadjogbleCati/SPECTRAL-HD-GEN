namespace HdGen.Geometry;

/// <summary>A point in R⁴. Coordinate order is (x, y, z, w); w is the hidden fourth coordinate.</summary>
public readonly record struct Vec4(double X, double Y, double Z, double W)
{
    public double this[int i] => i switch
    {
        0 => X,
        1 => Y,
        2 => Z,
        3 => W,
        _ => throw new ArgumentOutOfRangeException(nameof(i)),
    };

    public double Norm => Math.Sqrt(X * X + Y * Y + Z * Z + W * W);

    public static Vec4 FromArray(IReadOnlyList<double> a) =>
        a.Count == 4 ? new Vec4(a[0], a[1], a[2], a[3]) : throw new ArgumentException("A Vec4 needs 4 components.", nameof(a));

    public double[] ToArray() => [X, Y, Z, W];
}

/// <summary>A point in R³.</summary>
public readonly record struct Vec3(double X, double Y, double Z)
{
    public double[] ToArray() => [X, Y, Z];
}

/// <summary>A point in R².</summary>
public readonly record struct Vec2(double X, double Y)
{
    public double[] ToArray() => [X, Y];
}
