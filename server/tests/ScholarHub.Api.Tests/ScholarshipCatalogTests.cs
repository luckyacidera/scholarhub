using ScholarHub.Infrastructure;
using Xunit;

namespace ScholarHub.Api.Tests;

public sealed class ScholarshipCatalogTests
{
    [Fact]
    public void CatalogPreservesOriginalProgramsAndAddsThirtyDistinctProviderBackedEntries()
    {
        var catalog = ScholarshipCatalog.Create();
        Assert.Equal(34,catalog.Count);
        Assert.Equal(34,catalog.Select(s=>s.ProgramCode).Distinct(StringComparer.OrdinalIgnoreCase).Count());
        Assert.Equal(34,catalog.Select(s=>(s.ProviderKey,s.Name.ToLowerInvariant())).Distinct().Count());
        foreach(var code in new[]{"dost-ug","odsp","tdp","tes"}) Assert.Contains(catalog,s=>s.ProgramCode==code);
        Assert.Equal(30,ExpandedScholarshipCatalog.Create().Count);
        Assert.Contains(catalog,s=>s.ProviderKey=="foundation");Assert.Contains(catalog,s=>s.ProviderKey=="university");
        Assert.All(catalog,s=>{Assert.True(Uri.TryCreate(s.OfficialUrl,UriKind.Absolute,out var url)&&url.Scheme=="https");Assert.NotEmpty(s.EligibilityToConfirm);Assert.NotEmpty(s.ApplicationSteps);});
        Assert.All(catalog, s => { Assert.False(s.IsSample); Assert.Null(s.VerifiedAtUtc); Assert.NotNull(s.SourceCheckedAtUtc); Assert.NotEmpty(s.Requirements); Assert.NotEmpty(s.ApplicationSteps); });
        Assert.All(catalog.Where(s=>new[]{"dost-ug","odsp","tdp","tes"}.Contains(s.ProgramCode)),s=>Assert.NotNull(s.DeadlineAtUtc));
        Assert.All(catalog,s=>Assert.NotNull(s.DeadlineAtUtc));
        Assert.Contains("Provisional planning deadline",catalog.Single(s=>s.ProgramCode=="ayala-ugo").DeadlineNote);
        Assert.Contains("Campus document-preparation cutoff",catalog.Single(s=>s.ProgramCode=="odsp").DeadlineNote);
        Assert.Equal(new DateTimeOffset(2026, 9, 17, 15, 59, 59, TimeSpan.Zero), catalog.Single(s => s.ProgramCode == "dost-ug").DeadlineAtUtc);
    }
}
