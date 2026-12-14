using System.Text.Json;
using System.Text.Json.Serialization;

namespace IorLab.Api;

/// <summary>One IOR-LAB application as listed in contracts/catalog/apps.json.</summary>
public sealed record AppEntry(
    string Id,
    string Slug,
    string Title,
    string Domain,
    IReadOnlyList<string> Figures,
    string? ExperimentId,
    string FrameworkRef,
    string EvidenceLevel,
    bool EvidenceProvisional,
    string Status,
    string Stage,
    string Route);

public sealed record CatalogueDocument(int Version, string Source, string Note, IReadOnlyList<AppEntry> Apps);

/// <summary>The app catalogue, read once from the embedded contracts/catalog/apps.json.</summary>
public sealed class Catalogue
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        NumberHandling = JsonNumberHandling.Strict,
    };

    public Catalogue(CatalogueDocument document)
    {
        Document = document;
    }

    public CatalogueDocument Document { get; }

    public AppEntry? Find(string idOrSlug) =>
        Document.Apps.FirstOrDefault(a =>
            string.Equals(a.Id, idOrSlug, StringComparison.OrdinalIgnoreCase) ||
            string.Equals(a.Slug, idOrSlug, StringComparison.OrdinalIgnoreCase));

    public static Catalogue LoadEmbedded()
    {
        using var stream = typeof(Catalogue).Assembly.GetManifestResourceStream("IorLab.Api.catalog.apps.json")
            ?? throw new InvalidOperationException("The embedded app catalogue is missing.");
        var doc = JsonSerializer.Deserialize<CatalogueDocument>(stream, Options)
            ?? throw new InvalidOperationException("The app catalogue is empty.");
        return new Catalogue(doc);
    }
}
