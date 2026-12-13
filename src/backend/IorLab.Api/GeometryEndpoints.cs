using System.ComponentModel.DataAnnotations;
using HdGen.Geometry;

namespace IorLab.Api;

/// <summary>Rotate points of R⁴ by one simple rotation.</summary>
public sealed record Rotate4Request(
    [property: Required] IReadOnlyList<double[]> Points,
    Plane4 Plane,
    double ThetaDeg);

public sealed record Rotate4Response(IReadOnlyList<double[]> Points, double OrthogonalityError);

public sealed record Julia151Response(
    IReadOnlyList<double[]> Points4,
    IReadOnlyList<double[]> Points3,
    IReadOnlyList<double> Radii3,
    IReadOnlyList<int> Sequence,
    Julia151Metrics Metrics,
    string Evidence);

public static class GeometryEndpoints
{
    public const int MaxPoints = 100_000;

    public static RouteGroupBuilder MapGeometry(this RouteGroupBuilder api)
    {
        var g = api.MapGroup("/geometry").WithTags("Geometry");

        g.MapPost("/rotate4", (Rotate4Request req) =>
            {
                if (req.Points is null || req.Points.Count > MaxPoints || req.Points.Any(p => p is null || p.Length != 4 || p.Any(v => !double.IsFinite(v))))
                {
                    return Results.ValidationProblem(new Dictionary<string, string[]>
                    {
                        ["points"] = [$"Give 1 to {MaxPoints} points, each with 4 finite numbers (x, y, z, w)."],
                    });
                }

                if (!double.IsFinite(req.ThetaDeg))
                {
                    return Results.ValidationProblem(new Dictionary<string, string[]> { ["thetaDeg"] = ["Must be a finite number."] });
                }

                var m = Rotation4.Matrix(req.Plane, Rotation4.DegToRad(req.ThetaDeg));
                var outPts = req.Points.Select(p => Rotation4.Apply(m, Vec4.FromArray(p)).ToArray()).ToArray();
                return Results.Ok(new Rotate4Response(outPts, Rotation4.OrthogonalityError(m)));
            })
            .WithName("Rotate4")
            .WithSummary("Rotate points in one plane of R⁴ (HdGen.Geometry kernel).")
            .Produces<Rotate4Response>()
            .ProducesValidationProblem();

        g.MapPost("/julia151", (Julia151Parameters req) =>
            {
                var finite = new[] { req.YzDeg, req.XzDeg, req.XwDeg, req.SpatialDepth, req.HyperspatialDepth, req.ProjectionDistance }.All(double.IsFinite);
                if (!finite || req.SpatialDepth is < 0 or > 2 || req.HyperspatialDepth is < 0 or > 2 || req.ProjectionDistance is < 1.5 or > 100)
                {
                    return Results.ValidationProblem(new Dictionary<string, string[]>
                    {
                        ["parameters"] = ["Angles must be finite; depths in [0, 2]; projection distance in [1.5, 100]."],
                    });
                }

                var r = Julia151.Compute(req);
                return Results.Ok(new Julia151Response(
                    r.Points4.Select(p => p.ToArray()).ToArray(),
                    r.Points3.Select(p => p.ToArray()).ToArray(),
                    r.Radii3,
                    r.Sequence,
                    r.Metrics,
                    "E3: parametric approximation, not a survey-accurate digitization. Resemblance is not evidence of origin."));
            })
            .WithName("Julia151")
            .WithSummary("Compute the Julia-151 4D model and its metrics (APP-001).")
            .Produces<Julia151Response>()
            .ProducesValidationProblem();

        return api;
    }
}
