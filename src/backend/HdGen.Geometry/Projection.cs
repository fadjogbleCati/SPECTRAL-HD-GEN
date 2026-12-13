using System.Text.Json.Serialization;

namespace HdGen.Geometry;

/// <summary>R⁴ → R³ projection. Serialized as "orthographic" or "perspective", as in the TypeScript kernel.</summary>
public enum ProjectionMode
{
    [JsonStringEnumMemberName("orthographic")]
    Orthographic,

    [JsonStringEnumMemberName("perspective")]
    Perspective,
}

/// <summary>Projections R⁴ → R³ → R². Orthographic projection drops the last coordinate; perspective divides by (d − last).</summary>
public static class Projection
{
    /// <summary>Perspective scale factor d / (d − h) for a viewer at distance d along the dropped axis.</summary>
    public static double PerspectiveFactor(double hidden, double distance)
    {
        var denom = distance - hidden;
        if (denom <= 1e-12)
        {
            throw new ArgumentOutOfRangeException(nameof(distance), "The point lies at or behind the projection centre.");
        }

        return distance / denom;
    }

    public static Vec3 Project4To3(Vec4 p, ProjectionMode mode = ProjectionMode.Orthographic, double distance = 3.0)
    {
        if (mode == ProjectionMode.Orthographic)
        {
            return new Vec3(p.X, p.Y, p.Z);
        }

        var f = PerspectiveFactor(p.W, distance);
        return new Vec3(p.X * f, p.Y * f, p.Z * f);
    }

    public static Vec2 Project3To2(Vec3 p, ProjectionMode mode = ProjectionMode.Orthographic, double distance = 3.0)
    {
        if (mode == ProjectionMode.Orthographic)
        {
            return new Vec2(p.X, p.Y);
        }

        var f = PerspectiveFactor(p.Z, distance);
        return new Vec2(p.X * f, p.Y * f);
    }
}
