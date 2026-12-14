using HdGen.Geometry;
using Xunit;

namespace HdGen.Geometry.Tests;

public class GeometryTests
{
    [Theory]
    [InlineData(Plane4.XY)]
    [InlineData(Plane4.XZ)]
    [InlineData(Plane4.XW)]
    [InlineData(Plane4.YZ)]
    [InlineData(Plane4.YW)]
    [InlineData(Plane4.ZW)]
    public void Rotation_is_orthogonal_and_preserves_norm(Plane4 plane)
    {
        var m = Rotation4.Matrix(plane, 0.7);
        Assert.True(Rotation4.OrthogonalityError(m) < 1e-15);
        var p = new Vec4(1, -2, 3, 0.5);
        Assert.Equal(p.Norm, Rotation4.Apply(m, p).Norm, 12);
    }

    [Fact]
    public void Xw_rotation_by_90_degrees_moves_x_into_w_and_leaves_y_z()
    {
        var q = Rotation4.Rotate(new Vec4(1, 2, 3, 0), Plane4.XW, Math.PI / 2);
        Assert.Equal(0, q.X, 12);
        Assert.Equal(2, q.Y, 12);
        Assert.Equal(3, q.Z, 12);
        Assert.Equal(1, q.W, 12);
    }

    [Fact]
    public void Perspective_projection_scales_by_d_over_d_minus_w()
    {
        var v = Projection.Project4To3(new Vec4(1, 1, 1, 1), ProjectionMode.Perspective, 3);
        Assert.Equal(1.5, v.X, 12);
        Assert.Throws<ArgumentOutOfRangeException>(() => Projection.Project4To3(new Vec4(0, 0, 0, 3), ProjectionMode.Perspective, 3));
    }

    [Fact]
    public void Julia151_has_151_elements_in_one_centre_and_five_spirals_of_30()
    {
        var (pts, rad, seq) = Julia151.Base();
        Assert.Equal(151, pts.Length);
        Assert.Equal(151, rad.Length);
        Assert.Single(seq, s => s == 0);
        for (var j = 1; j <= 5; j++)
        {
            Assert.Equal(30, seq.Count(s => s == j));
        }
    }

    [Fact]
    public void Ground_formation_is_independent_of_the_hidden_depths()
    {
        // P_xy(H) = C: without rotations the ground projection does not depend on z or w.
        var a = Julia151.Compute(new Julia151Parameters(0, 0, 0, 1, 1));
        var b = Julia151.Compute(new Julia151Parameters(0, 0, 0, 0.2, 1.9));
        for (var i = 0; i < 151; i++)
        {
            Assert.Equal(a.Points3[i].X, b.Points3[i].X, 14);
            Assert.Equal(a.Points3[i].Y, b.Points3[i].Y, 14);
        }

        Assert.Equal(0, a.Metrics.XwVisibleShiftRms, 14);
    }

    [Fact]
    public void Xw_rotation_changes_the_visible_pattern_but_not_the_element_measures()
    {
        var a = Julia151.Compute(new Julia151Parameters(XwDeg: 0));
        var b = Julia151.Compute(new Julia151Parameters(XwDeg: 50));
        Assert.True(b.Metrics.XwVisibleShiftRms > 0.05);
        Assert.Equal(a.Metrics.SumDiscArea, b.Metrics.SumDiscArea, 14);
        Assert.Equal(a.Metrics.SumBallHypervolume, b.Metrics.SumBallHypervolume, 14);
    }

    [Fact]
    public void Union_area_of_one_disc_approaches_pi_r_squared()
    {
        var area = Coverage.UnionArea([new Vec2(0, 0)], [1.0], 0.002);
        Assert.InRange(area, Math.PI - 0.01, Math.PI + 0.01);
    }
}
