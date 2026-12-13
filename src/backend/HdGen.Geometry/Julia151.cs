namespace HdGen.Geometry;

/// <summary>Parameters of the Julia-151 4D model (framework v2.0, Appendix A, Case 01, Step 3; Figures F04 and F31).</summary>
/// <param name="YzDeg">Rotation in the YZ plane, degrees.</param>
/// <param name="XzDeg">Rotation in the XZ plane, degrees.</param>
/// <param name="XwDeg">Fourth-dimensional rotation in the XW plane, degrees.</param>
/// <param name="SpatialDepth">Scale of the vertical coordinate z (1 = 100 %).</param>
/// <param name="HyperspatialDepth">Scale of the hidden coordinate w (1 = 100 %).</param>
/// <param name="Projection">How R⁴ is projected to R³.</param>
/// <param name="ProjectionDistance">Viewer distance along w for a perspective projection.</param>
public sealed record Julia151Parameters(
    double YzDeg = 19.0,
    double XzDeg = 12.0,
    double XwDeg = 0.0,
    double SpatialDepth = 1.0,
    double HyperspatialDepth = 1.0,
    ProjectionMode Projection = ProjectionMode.Orthographic,
    double ProjectionDistance = 3.0);

/// <summary>Real-time numerical results shown by APP-001.</summary>
public sealed record Julia151Metrics(
    int ElementCount,
    double SumDiscArea,
    double SumBallVolume,
    double SumBallHypervolume,
    double ProjectedUnionArea,
    double HiddenShare,
    double XwVisibleShiftRms,
    double ZMin,
    double ZMax,
    double WMin,
    double WMax,
    double OrthogonalityError);

public sealed record Julia151Result(
    Vec4[] Points4,
    Vec3[] Points3,
    double[] Radii3,
    int[] Sequence,
    Julia151Metrics Metrics);

/// <summary>
/// The Julia-151 parametric model: one central ball plus five interconnected spiral sequences of 30 balls, each a 4D ball (x, y, z, w).
/// The construction is a line-for-line port of _julia151_points() in v2.0/build/figures.py.
/// It is a parametric approximation, not a survey-accurate digitization, and resemblance is not evidence of origin.
/// </summary>
public static class Julia151
{
    public const int SequenceLength = 30;
    public const int SequenceCount = 5;
    public const int ElementCount = 1 + SequenceCount * SequenceLength;

    /// <summary>Raster cell size used to measure the union area of the projected discs.</summary>
    public const double CoverageCell = 0.005;

    private static readonly double[] Offsets = [0.16, -0.16, 0.30, -0.30];
    private static readonly double[] PhaseShifts = [0.10, -0.12, 0.22, -0.25];

    /// <summary>The untransformed model: positions, radii and the sequence index (0 = centre or first spiral, see below).</summary>
    /// <remarks>Sequence 0 is the central ball, sequences 1–5 are the spirals; spiral 1 is the main (large-ball) spiral.</remarks>
    public static (Vec4[] Points, double[] Radii, int[] Sequence) Base()
    {
        var pts = new Vec4[ElementCount];
        var rad = new double[ElementCount];
        var seq = new int[ElementCount];
        pts[0] = new Vec4(0, 0, 0, 0);
        rad[0] = 0.05;
        seq[0] = 0;
        var n = 1;
        for (var j = 0; j < SequenceCount; j++)
        {
            for (var i = 0; i < SequenceLength; i++)
            {
                var s = i / (double)(SequenceLength - 1);
                var th = 0.15 * Math.PI + 2.2 * Math.PI * Math.Pow(1 - s, 1.15);
                double r, rr;
                if (j == 0)
                {
                    r = 0.12 + 0.95 * (1 - s);
                    var g = (s - 0.45) / 0.28;
                    rr = 0.035 + 0.11 * Math.Exp(-(g * g));
                }
                else
                {
                    r = 0.12 + (0.95 + Offsets[j - 1]) * (1 - s);
                    th += PhaseShifts[j - 1];
                    rr = 0.016 + 0.006 * (1 - s);
                }

                const double k = 2.0;
                var x = r * Math.Cos(th);
                var y = r * Math.Sin(th);
                var z = 0.35 * (1 - s) * Math.Cos(k * th + j);
                var w = 0.35 * Math.Sin(k * th + 0.7 * j);
                pts[n] = new Vec4(x, y, z, w);
                rad[n] = rr;
                seq[n] = j + 1;
                n++;
            }
        }

        return (pts, rad, seq);
    }

    /// <summary>Apply depth scales, then the XW, YZ and XZ rotations in that order (as in figure F31).</summary>
    public static Vec4[] Transform(Vec4[] points, Julia151Parameters p, out double orthogonalityError)
    {
        var mXw = Rotation4.Matrix(Plane4.XW, Rotation4.DegToRad(p.XwDeg));
        var mYz = Rotation4.Matrix(Plane4.YZ, Rotation4.DegToRad(p.YzDeg));
        var mXz = Rotation4.Matrix(Plane4.XZ, Rotation4.DegToRad(p.XzDeg));
        orthogonalityError = Math.Max(Rotation4.OrthogonalityError(mXw), Math.Max(Rotation4.OrthogonalityError(mYz), Rotation4.OrthogonalityError(mXz)));
        var result = new Vec4[points.Length];
        for (var i = 0; i < points.Length; i++)
        {
            var q = points[i];
            q = new Vec4(q.X, q.Y, q.Z * p.SpatialDepth, q.W * p.HyperspatialDepth);
            q = Rotation4.Apply(mXw, q);
            q = Rotation4.Apply(mYz, q);
            q = Rotation4.Apply(mXz, q);
            result[i] = q;
        }

        return result;
    }

    public static Julia151Result Compute(Julia151Parameters p)
    {
        var (basePts, rad, seq) = Base();
        var pts4 = Transform(basePts, p, out var orthoErr);
        var pts3 = new Vec3[pts4.Length];
        var rad3 = new double[pts4.Length];
        for (var i = 0; i < pts4.Length; i++)
        {
            pts3[i] = Projection.Project4To3(pts4[i], p.Projection, p.ProjectionDistance);
            rad3[i] = p.Projection == ProjectionMode.Perspective
                ? rad[i] * Projection.PerspectiveFactor(pts4[i].W, p.ProjectionDistance)
                : rad[i];
        }

        // Visible change caused only by the XW rotation: compare with the same view at XW = 0.
        var ref4 = Transform(basePts, p with { XwDeg = 0.0 }, out _);
        double shift2 = 0, w2 = 0, n2 = 0;
        double zMin = double.PositiveInfinity, zMax = double.NegativeInfinity, wMin = double.PositiveInfinity, wMax = double.NegativeInfinity;
        double area = 0, vol = 0, hyp = 0;
        for (var i = 0; i < pts4.Length; i++)
        {
            var a = Projection.Project4To3(pts4[i], p.Projection, p.ProjectionDistance);
            var b = Projection.Project4To3(ref4[i], p.Projection, p.ProjectionDistance);
            var dx = a.X - b.X;
            var dy = a.Y - b.Y;
            shift2 += dx * dx + dy * dy;
            var q = pts4[i];
            w2 += q.W * q.W;
            n2 += q.X * q.X + q.Y * q.Y + q.Z * q.Z + q.W * q.W;
            zMin = Math.Min(zMin, q.Z);
            zMax = Math.Max(zMax, q.Z);
            wMin = Math.Min(wMin, q.W);
            wMax = Math.Max(wMax, q.W);
            var r = rad[i];
            area += Math.PI * r * r;
            vol += 4.0 / 3.0 * Math.PI * r * r * r;
            hyp += 0.5 * Math.PI * Math.PI * r * r * r * r;
        }

        var xy = new Vec2[pts3.Length];
        for (var i = 0; i < pts3.Length; i++)
        {
            xy[i] = new Vec2(pts3[i].X, pts3[i].Y);
        }

        var metrics = new Julia151Metrics(
            ElementCount: pts4.Length,
            SumDiscArea: area,
            SumBallVolume: vol,
            SumBallHypervolume: hyp,
            ProjectedUnionArea: Coverage.UnionArea(xy, rad3, CoverageCell),
            HiddenShare: n2 > 0 ? w2 / n2 : 0,
            XwVisibleShiftRms: Math.Sqrt(shift2 / pts4.Length),
            ZMin: zMin,
            ZMax: zMax,
            WMin: wMin,
            WMax: wMax,
            OrthogonalityError: orthoErr);
        return new Julia151Result(pts4, pts3, rad3, seq, metrics);
    }
}
