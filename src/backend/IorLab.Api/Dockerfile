# IOR-LAB API (ASP.NET Core, .NET 10). Build context: repository root.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY Directory.Build.props Directory.Packages.props ./
COPY contracts/catalog contracts/catalog
COPY src/backend/HdGen.Geometry src/backend/HdGen.Geometry
COPY src/backend/IorLab.Api src/backend/IorLab.Api
RUN dotnet publish src/backend/IorLab.Api -c Release -o /app -p:OpenApiGenerateDocuments=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
ENV ASPNETCORE_URLS=http://+:8080
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "IorLab.Api.dll"]
