using System.Text.Json;
using System.Text.Json.Nodes;
using HdGen.Geometry;

namespace HdGen.Geometry.Tests;

/// <summary>
/// Shared golden vectors in contracts/golden/kernel-v1.json. The C# kernel writes them (HDGEN_REGENERATE_GOLDEN=1);
/// both the C# and the TypeScript kernel must reproduce every number to within the file's tolerance (1e-9).
/// </summary>
public static class GoldenVectors
{
    public const double Tolerance = 1e-9;
    public const string FileName = "kernel-v1.json";

    public static string Path()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null)
        {
            var candidate = System.IO.Path.Combine(dir.FullName, "contracts", "golden");
            if (Directory.Exists(candidate))
            {
                return System.IO.Path.Combine(candidate, FileName);
            }

            dir = dir.Parent;
        }

        throw new DirectoryNotFoundException("contracts/golden not found above the test output folder.");
    }

    private static readonly Vec4[] RotateInputs = [new(1, 2, 1.3, 1.25), new(-0.3, 0.7, 1.1, -2.2), new(0.123456789, -9.87654321, 0, 1e-3)];
    private static readonly double[] Angles = [0, 30, 90, -47.5, 180, 372.3];

    public static readonly Julia151Parameters[] JuliaCases =
    [
        new(),
        new(XwDeg: 50),
        new(0, 0, 0, 1, 1),
        new(-35, 70, 123.4, 0.5, 1.7, ProjectionMode.Perspective, 4.0),
    ];

    public static JsonObject Build()
    {
        var rotate = new JsonArray();
        foreach (var plane in Enum.GetValues<Plane4>())
        {
            foreach (var deg in Angles)
            {
                foreach (var p in RotateInputs)
                {
                    var q = Rotation4.Rotate(p, plane, Rotation4.DegToRad(deg));
                    rotate.Add(new JsonObject
                    {
                        ["plane"] = plane.ToString(),
                        ["thetaDeg"] = deg,
                        ["input"] = Arr(p.ToArray()),
                        ["expected"] = Arr(q.ToArray()),
                    });
                }
            }
        }

        var project = new JsonArray();
        foreach (var d in new[] { 3.0, 5.5 })
        {
            foreach (var p in RotateInputs)
            {
                var o3 = Projection.Project4To3(p, ProjectionMode.Orthographic);
                var p3 = Projection.Project4To3(p, ProjectionMode.Perspective, d);
                project.Add(new JsonObject
                {
                    ["distance"] = d,
                    ["input"] = Arr(p.ToArray()),
                    ["orthographic3"] = Arr(o3.ToArray()),
                    ["perspective3"] = Arr(p3.ToArray()),
                    ["orthographic2"] = Arr(Projection.Project3To2(o3, ProjectionMode.Orthographic).ToArray()),
                    ["perspective2"] = Arr(Projection.Project3To2(o3, ProjectionMode.Perspective, d).ToArray()),
                });
            }
        }

        var julia = new JsonArray();
        foreach (var c in JuliaCases)
        {
            var r = Julia151.Compute(c);
            var m = r.Metrics;
            julia.Add(new JsonObject
            {
                ["params"] = new JsonObject
                {
                    ["yzDeg"] = c.YzDeg,
                    ["xzDeg"] = c.XzDeg,
                    ["xwDeg"] = c.XwDeg,
                    ["spatialDepth"] = c.SpatialDepth,
                    ["hyperspatialDepth"] = c.HyperspatialDepth,
                    ["projection"] = c.Projection == ProjectionMode.Perspective ? "perspective" : "orthographic",
                    ["projectionDistance"] = c.ProjectionDistance,
                },
                ["points4"] = new JsonArray(r.Points4.Select(p => (JsonNode)Arr(p.ToArray())).ToArray()),
                ["points3"] = new JsonArray(r.Points3.Select(p => (JsonNode)Arr(p.ToArray())).ToArray()),
                ["radii3"] = Arr(r.Radii3),
                ["sequence"] = new JsonArray(r.Sequence.Select(s => (JsonNode)JsonValue.Create(s)).ToArray()),
                ["metrics"] = new JsonObject
                {
                    ["elementCount"] = m.ElementCount,
                    ["sumDiscArea"] = m.SumDiscArea,
                    ["sumBallVolume"] = m.SumBallVolume,
                    ["sumBallHypervolume"] = m.SumBallHypervolume,
                    ["projectedUnionArea"] = m.ProjectedUnionArea,
                    ["hiddenShare"] = m.HiddenShare,
                    ["xwVisibleShiftRms"] = m.XwVisibleShiftRms,
                    ["zMin"] = m.ZMin,
                    ["zMax"] = m.ZMax,
                    ["wMin"] = m.WMin,
                    ["wMax"] = m.WMax,
                },
            });
        }

        return new JsonObject
        {
            ["version"] = 1,
            ["tolerance"] = Tolerance,
            ["generator"] = "HdGen.Geometry (C#), tests/unit/HdGen.Geometry.Tests/GoldenVectors.cs",
            ["conventions"] = "Rotation R[i,i]=R[j,j]=cos, R[i,j]=-sin, R[j,i]=sin, p' = R p. Julia-151: scale z and w, then XW, YZ, XZ. Perspective factor d/(d - hidden).",
            ["rotate4"] = rotate,
            ["project"] = project,
            ["julia151"] = julia,
        };
    }

    private static JsonArray Arr(IEnumerable<double> values) => new(values.Select(v => (JsonNode)JsonValue.Create(v)).ToArray());

    public static string Serialize(JsonObject o) => o.ToJsonString(new JsonSerializerOptions { WriteIndented = false }) + "\n";
}
