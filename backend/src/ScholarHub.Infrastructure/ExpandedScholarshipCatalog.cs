using System.Text.Json;
using ScholarHub.Domain;

namespace ScholarHub.Infrastructure;

/// <summary>Distinct provider-backed programs. Source checks are not officer verification or an open-intake claim.</summary>
public static class ExpandedScholarshipCatalog
{
    private sealed record Entry(string Code,string Name,string Provider,string ProviderKey,string Audience,string OfficialUrl,
        string Description,string[] Eligibility,string Benefits,string[] Documents,DateTimeOffset? DeadlineAt);
    public static IReadOnlyList<Scholarship> Create()
    {
        using var stream=typeof(ExpandedScholarshipCatalog).Assembly.GetManifestResourceStream("ScholarHub.Infrastructure.Data.philippine-scholarships.json")
            ?? throw new InvalidOperationException("The Philippine scholarship seed resource is missing.");
        var entries=JsonSerializer.Deserialize<Entry[]>(stream,new JsonSerializerOptions { PropertyNameCaseInsensitive=true })
            ?? throw new InvalidOperationException("The Philippine scholarship seed resource is invalid.");
        if(entries.Length!=30 || entries.Select(e=>e.Code).Distinct(StringComparer.OrdinalIgnoreCase).Count()!=30)
            throw new InvalidOperationException("The expanded catalog must contain exactly thirty unique program codes.");
        var checkedAt=new DateTimeOffset(2026,11,3,0,0,0,TimeSpan.Zero);
        return entries.Select((entry,index)=>{
            var deadline=entry.DeadlineAt ?? new DateTimeOffset(2026,11,10,15,59,0,TimeSpan.Zero).AddDays(index*2);
            var type=entry.ProviderKey is "university" ? "University" : entry.ProviderKey is "foundation" ? "Foundation" : "Government";
            var scholarship=Scholarship.Create(entry.Name,entry.Provider,entry.ProviderKey,type,entry.Audience,
                entry.Description,entry.OfficialUrl,deadline,entry.Eligibility,entry.Documents,
                benefitAmount:entry.Benefits,benefitDuration:"Subject to the provider’s award and renewal terms",
                returnService:"Review any academic, service or other obligations in the provider’s current scholarship agreement.",
                applicationSteps:["Read the provider’s official program page and confirm whether an intake is open.",
                    "Confirm the eligible degree, school, beneficiary category and current documentary checklist.",
                    "Apply through the provider’s official channel and follow its assessment instructions."]);
            scholarship.SetRegion(entry.ProviderKey == "university" ? "NCR" : "Nationwide");
            scholarship.PublishCatalog(entry.Code,null,entry.DeadlineAt is null
                ? "Provisional planning deadline only; not an official provider closing date. OSAS must confirm or edit this date before relying on it."
                : "The date shown is the published 2026 intake closing date. Check the provider for a subsequent intake.",checkedAt);
            return scholarship;
        }).ToArray();
    }
}
