using System.Text.Json.Serialization;
using IorLab.Api;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi(o =>
{
    o.AddDocumentTransformer((doc, _, _) =>
    {
        doc.Info.Title = "IOR-LAB API";
        doc.Info.Version = "0.1.0";
        doc.Info.Description = "App catalogue and server-side geometry for the IOR-LAB website (HD-GEN Track A). Every app also computes in the browser; this API is optional.";
        return Task.CompletedTask;
    });
});
builder.Services.ConfigureHttpJsonOptions(o =>
{
    o.SerializerOptions.Converters.Add(new JsonStringEnumConverter());
    o.SerializerOptions.NumberHandling = JsonNumberHandling.Strict;
});
builder.Services.AddProblemDetails();
builder.Services.AddSingleton(_ => Catalogue.LoadEmbedded());

var origins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? ["http://localhost:3000"];
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins(origins).AllowAnyHeader().WithMethods("GET", "POST")));

var app = builder.Build();

app.UseExceptionHandler();
app.UseCors();
app.MapOpenApi();

app.MapGet("/health", () => Results.Ok(new HealthResponse("ok", "IorLab.Api", typeof(Program).Assembly.GetName().Version?.ToString() ?? "0.0.0")))
    .WithName("Health")
    .WithTags("System")
    .Produces<HealthResponse>();

var api = app.MapGroup("/api");

api.MapGet("/apps", (Catalogue c) => Results.Ok(c.Document.Apps))
    .WithName("ListApps")
    .WithTags("Catalogue")
    .WithSummary("List the 21 IOR-LAB applications.")
    .Produces<IReadOnlyList<AppEntry>>();

api.MapGet("/apps/{idOrSlug}", (string idOrSlug, Catalogue c) => c.Find(idOrSlug) is { } a ? Results.Ok(a) : Results.NotFound())
    .WithName("GetApp")
    .WithTags("Catalogue")
    .WithSummary("Get one application by ID (APP-001) or slug (app-001-julia151).")
    .Produces<AppEntry>()
    .Produces(StatusCodes.Status404NotFound);

api.MapGeometry();

app.Run();

/// <summary>Liveness answer.</summary>
public sealed record HealthResponse(string Status, string Service, string Version);

/// <summary>Entry point, visible to integration tests.</summary>
public partial class Program;
