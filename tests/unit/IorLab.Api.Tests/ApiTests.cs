using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace IorLab.Api.Tests;

public class ApiTests(WebApplicationFactory<Program> factory) : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client = factory.CreateClient();
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Health_is_ok()
    {
        var doc = await _client.GetFromJsonAsync<JsonElement>("/health", Ct);
        Assert.Equal("ok", doc.GetProperty("status").GetString());
    }

    [Fact]
    public async Task Catalogue_lists_21_apps_with_unique_routes()
    {
        var apps = await _client.GetFromJsonAsync<JsonElement[]>("/api/apps", Ct);
        Assert.NotNull(apps);
        Assert.Equal(21, apps.Length);
        Assert.Equal(21, apps.Select(a => a.GetProperty("route").GetString()).Distinct().Count());
        Assert.All(apps, a => Assert.Matches("^E[1-4]$", a.GetProperty("evidenceLevel").GetString()));
    }

    [Fact]
    public async Task App_is_found_by_id_or_slug_and_404_otherwise()
    {
        var byId = await _client.GetFromJsonAsync<JsonElement>("/api/apps/APP-001", Ct);
        Assert.Equal("app-001-julia151", byId.GetProperty("slug").GetString());
        var bySlug = await _client.GetAsync("/api/apps/app-001-julia151", Ct);
        Assert.Equal(HttpStatusCode.OK, bySlug.StatusCode);
        var missing = await _client.GetAsync("/api/apps/APP-999", Ct);
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
    }

    [Fact]
    public async Task Rotate4_rotates_and_validates()
    {
        var ok = await _client.PostAsJsonAsync("/api/geometry/rotate4", new { points = new[] { new[] { 1.0, 2, 3, 0 } }, plane = "XW", thetaDeg = 90 }, Ct);
        ok.EnsureSuccessStatusCode();
        var body = await ok.Content.ReadFromJsonAsync<JsonElement>(Ct);
        var p = body.GetProperty("points")[0];
        Assert.Equal(1.0, p[3].GetDouble(), 12);
        Assert.Equal(0.0, p[0].GetDouble(), 12);

        var bad = await _client.PostAsJsonAsync("/api/geometry/rotate4", new { points = new[] { new[] { 1.0, 2 } }, plane = "XW", thetaDeg = 90 }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, bad.StatusCode);
    }

    [Fact]
    public async Task Julia151_returns_151_points_and_metrics()
    {
        var res = await _client.PostAsJsonAsync("/api/geometry/julia151", new { xwDeg = 50.0 }, Ct);
        res.EnsureSuccessStatusCode();
        var body = await res.Content.ReadFromJsonAsync<JsonElement>(Ct);
        Assert.Equal(151, body.GetProperty("points4").GetArrayLength());
        Assert.Equal(151, body.GetProperty("metrics").GetProperty("elementCount").GetInt32());
        Assert.StartsWith("E3", body.GetProperty("evidence").GetString());
    }

    [Fact]
    public async Task OpenApi_document_is_served()
    {
        var doc = await _client.GetFromJsonAsync<JsonElement>("/openapi/v1.json", Ct);
        Assert.True(doc.GetProperty("paths").TryGetProperty("/api/apps", out _));
    }
}
