using System.Text.Json.Nodes;
using HdGen.Geometry;
using Xunit;

namespace HdGen.Geometry.Tests;

[Trait("Category", "Golden")]
public class GoldenVectorTests
{
    [Fact]
    public void Regenerate_when_requested()
    {
        if (Environment.GetEnvironmentVariable("HDGEN_REGENERATE_GOLDEN") != "1")
        {
            return;
        }

        File.WriteAllText(GoldenVectors.Path(), GoldenVectors.Serialize(GoldenVectors.Build()));
    }

    [Fact]
    public void Csharp_kernel_matches_golden_vectors()
    {
        var golden = JsonNode.Parse(File.ReadAllText(GoldenVectors.Path()))!.AsObject();
        var tol = golden["tolerance"]!.GetValue<double>();
        Assert.Equal(1e-9, tol);
        var fresh = JsonNode.Parse(GoldenVectors.Serialize(GoldenVectors.Build()));
        var count = 0;
        Compare(golden, fresh, "$", tol, ref count);
        Assert.True(count > 5_000, $"Only {count} numbers compared.");
    }

    private static void Compare(JsonNode? expected, JsonNode? actual, string path, double tol, ref int count)
    {
        switch (expected)
        {
            case JsonObject eo:
                var ao = Assert.IsType<JsonObject>(actual);
                foreach (var (k, v) in eo)
                {
                    Compare(v, ao[k], $"{path}.{k}", tol, ref count);
                }

                break;
            case JsonArray ea:
                var aa = Assert.IsType<JsonArray>(actual);
                Assert.Equal(ea.Count, aa.Count);
                for (var i = 0; i < ea.Count; i++)
                {
                    Compare(ea[i], aa[i], $"{path}[{i}]", tol, ref count);
                }

                break;
            case JsonValue ev when ev.TryGetValue<double>(out var e):
                var a = actual!.GetValue<double>();
                Assert.True(Math.Abs(e - a) <= tol, $"{path}: expected {e:R}, got {a:R}");
                count++;
                break;
            default:
                Assert.Equal(expected?.ToJsonString(), actual?.ToJsonString());
                break;
        }
    }
}
