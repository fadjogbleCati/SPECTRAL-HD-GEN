namespace HdGen.Geometry;

/// <summary>Area of a union of discs, measured on a regular raster (cell centres inside at least one disc).</summary>
/// <remarks>The TypeScript kernel implements the same raster so the two agree exactly (golden vectors).</remarks>
public static class Coverage
{
    public static double UnionArea(IReadOnlyList<Vec2> centres, IReadOnlyList<double> radii, double cell)
    {
        if (centres.Count == 0)
        {
            return 0;
        }

        double x0 = double.PositiveInfinity, y0 = double.PositiveInfinity, x1 = double.NegativeInfinity, y1 = double.NegativeInfinity;
        for (var i = 0; i < centres.Count; i++)
        {
            x0 = Math.Min(x0, centres[i].X - radii[i]);
            y0 = Math.Min(y0, centres[i].Y - radii[i]);
            x1 = Math.Max(x1, centres[i].X + radii[i]);
            y1 = Math.Max(y1, centres[i].Y + radii[i]);
        }

        var nx = (int)Math.Ceiling((x1 - x0) / cell) + 1;
        var ny = (int)Math.Ceiling((y1 - y0) / cell) + 1;
        var grid = new bool[nx * ny];
        var count = 0;
        for (var i = 0; i < centres.Count; i++)
        {
            var c = centres[i];
            var r = radii[i];
            var r2 = r * r;
            var ia = Math.Max(0, (int)Math.Floor((c.X - r - x0) / cell));
            var ib = Math.Min(nx - 1, (int)Math.Ceiling((c.X + r - x0) / cell));
            var ja = Math.Max(0, (int)Math.Floor((c.Y - r - y0) / cell));
            var jb = Math.Min(ny - 1, (int)Math.Ceiling((c.Y + r - y0) / cell));
            for (var jy = ja; jy <= jb; jy++)
            {
                var dy = y0 + (jy + 0.5) * cell - c.Y;
                for (var ix = ia; ix <= ib; ix++)
                {
                    var dx = x0 + (ix + 0.5) * cell - c.X;
                    if (dx * dx + dy * dy <= r2)
                    {
                        var idx = jy * nx + ix;
                        if (!grid[idx])
                        {
                            grid[idx] = true;
                            count++;
                        }
                    }
                }
            }
        }

        return count * cell * cell;
    }
}
