using ScholarHub.Application;

namespace ScholarHub.Application.Eligibility;

// Saved screening answers belong to the authenticated student profile.
public sealed record EligibilityWizardInput(
    string YearLevel, string Program, string Field, string StemStrand, bool? TopFivePercent,
    decimal? GwaPercent, string Region, string InstitutionType, bool? CurrentlyEnrolled,
    bool? FilipinoCitizen, bool? FirstUndergraduateDegree, decimal? HouseholdIncomeAnnualPhp,
    bool? FourPsHousehold, bool? ListahananHousehold, bool? HasOtherNationalScholarship,
    bool? OfwDependent, decimal? OfwMonthlySalaryUsd, bool? CoconutFarmerDependent,
    bool? ActiveOwwaMembership = null, bool? NaturalBornCitizen = null,
    bool? HasPostSecondaryUnits = null, bool? PriorityProgramConfirmed = null,
    bool? WithinResidencyLimit = null);

public sealed record CriterionCheck(string Criterion, string Status, string Explanation);

public sealed record ScreeningItem(string ScholarshipId, string Name, string Provider, string OfficialUrl,
    string Status, IReadOnlyList<string> Reasons, string CriteriaSource, IReadOnlyList<CriterionCheck>? Checks = null);
public sealed record EligibilityWizardResult(IReadOnlyList<ScreeningItem> Items,
    string Disclaimer = "Preliminary screening only. Providers decide final eligibility, prioritization, funding and admission. Confirm the current official intake.");

public static class EligibilityScreening
{
    public static bool IsValid(EligibilityWizardInput input) =>
        new[] { "unknown", "grade12", "incoming", "1", "2", "3", "4", "graduate" }.Contains(input.YearLevel) &&
        new[] { "stem", "other", "unknown" }.Contains(input.Field) &&
        new[] { "stem", "nonstem", "unknown" }.Contains(input.StemStrand) &&
        new[] { "suc", "luc", "private", "other", "unknown" }.Contains(input.InstitutionType) &&
        input.Program is { Length: <= 120 } && input.Region is { Length: <= 80 } &&
        input.GwaPercent is null or >= 0 and <= 100 &&
        input.HouseholdIncomeAnnualPhp is null or >= 0 and <= 100000000 &&
        input.OfwMonthlySalaryUsd is null or >= 0 and <= 1000000;

    public static EligibilityWizardResult Evaluate(EligibilityWizardInput input, IEnumerable<ScholarshipDto> scholarships)
    {
        var results = new List<ScreeningItem>();
        foreach (var program in scholarships)
        {
            var mismatch = new List<string>();
            var review = new List<string>();
            var notes = new List<string>();
            var checks = new List<CriterionCheck>();
            var name = program.Name.ToLowerInvariant();
            string source;
            void Require(bool? value, string rule)
            {
                checks.Add(new(rule, value == true ? "met" : value == false ? "unmet" : "unknown",
                    value == true ? "Your saved profile meets this condition." : value == false ? "Your saved answer does not meet this condition." : "Add this information to your student profile."));
                if (value == false) mismatch.Add(rule);
                else if (value == null) review.Add("Confirm: " + rule);
            }
            void Income(decimal? amount, decimal ceiling, string rule)
            {
                if (amount is null) review.Add("Confirm " + rule + ".");
                else if (amount > ceiling) mismatch.Add($"Reported {rule} exceeds the published ₱{ceiling:N0} limit.");
            }
            if (name.Contains("tertiary education subsidy"))
            {
                source = "UniFAST TES 2026–2027 information";
                Require(input.FilipinoCitizen, "Filipino citizenship required.");
                Require(input.FirstUndergraduateDegree, "First undergraduate degree required.");
                Require(input.CurrentlyEnrolled, "Current tertiary enrollment required.");
                Require(input.WithinResidencyLimit, "Within the program's permitted residency period.");
                Require(input.InstitutionType == "unknown" ? null : input.InstitutionType is "suc" or "luc" or "private", "Enrolled at an SUC, CHED-recognized LUC or private HEI.");
                notes.Add("4Ps/Listahanan may affect TES prioritization, not guarantee an award. Confirm funding and institution procedures.");
            }
            else if (name.Contains("tulong dunong"))
            {
                source = "UniFAST 2026 revised TDP guidelines; confirm campus intake rules";
                Require(input.FilipinoCitizen, "Filipino citizenship required.");
                Require(input.FirstUndergraduateDegree, "First undergraduate degree required.");
                Require(input.CurrentlyEnrolled, "Current tertiary enrollment required.");
                Require(input.WithinResidencyLimit, "Within the maximum-residency period and meeting the HEI's retention rules.");
                Require(input.InstitutionType == "unknown" ? null : input.InstitutionType is "suc" or "luc" or "private", "Enrolled at a recognized participating higher education institution.");
                Require(input.HasOtherNationalScholarship is null ? null : !input.HasOtherNationalScholarship.Value, "Not receiving TES, CHED CSP or other national government student aid.");
                review.Add("Confirm income documentation, prioritization and funding with the implementing office; older program pages quote a ₱400,000 ceiling.");
            }
            else if (name.Contains("ched merit"))
            {
                source = "CHED Memorandum Order 13, s. 2025";
                Require(input.FilipinoCitizen, "Filipino citizenship required.");
                Require(input.FirstUndergraduateDegree, "First undergraduate degree required.");
                if (input.YearLevel is "unknown" or "grade12") review.Add("Confirm current intake year-level requirements for incoming first-year students.");
                else if (input.YearLevel is not ("incoming" or "1")) mismatch.Add("CHED Merit 2025 guidelines target incoming/current first-year students.");
                if (input.GwaPercent == null) review.Add("Confirm senior high school GWA (%).");
                else if (input.GwaPercent < 93) mismatch.Add("Reported GWA is below the 93% threshold in CMO 13, s. 2025.");
                Income(input.HouseholdIncomeAnnualPhp, 500000, "annual parental/guardian gross income");
                if (input.HasOtherNationalScholarship == true) mismatch.Add("An existing national government scholarship generally excludes CHED Merit applicants.");
                if (input.HasOtherNationalScholarship == null) review.Add("Confirm existing government-funded scholarship restrictions.");
                review.Add("Check your exact program against CHED regional priority and recognized-school lists.");
            }
            else if (name.Contains("dost-sei undergraduate"))
            {
                source = "DOST-SEI 2027 Undergraduate helpdesk";
                Require(input.NaturalBornCitizen, "Natural-born Filipino citizen.");
                Require(input.HasPostSecondaryUnits is null ? null : !input.HasPostSecondaryUnits.Value, "No college or technical/vocational units earned.");
                Require(input.YearLevel == "unknown" ? null : input.YearLevel is "grade12" or "incoming", "Graduating Grade 12 or SHS graduate who has not enrolled in college.");
                Require(input.PriorityProgramConfirmed, "Intends to enroll in an officially approved S&T program at an eligible institution.");
                Require(input.Field == "unknown" ? null : input.Field == "stem", "Intended degree is in a covered science and technology field.");
                Require(input.StemStrand == "unknown" ? null : input.StemStrand == "stem" || input.TopFivePercent == true ? true : input.TopFivePercent, "STEM strand or top 5% of the non-STEM class (check pilot SHS exceptions).");
                if (input.YearLevel == "unknown") review.Add("Confirm current year level for the 2027 DOST-SEI intake.");
                else if (input.YearLevel is not ("grade12" or "incoming")) mismatch.Add("The 2027 undergraduate intake targets graduating Grade 12 or SHS graduates not enrolled in college.");
                if (input.Field == "other") mismatch.Add("Intended study field must be a covered S&T priority program.");
                if (input.Field == "unknown") review.Add("Confirm intended degree is a covered S&T priority program.");
                if (input.StemStrand == "nonstem" && input.TopFivePercent == false) mismatch.Add("Non-STEM applicants must satisfy the published top-5%-of-class condition.");
                else if (input.StemStrand == "nonstem" && input.TopFivePercent is null) review.Add("Confirm non-STEM top-5%-of-class standing.");
                else if (input.StemStrand == "unknown") review.Add("Confirm STEM strand or non-STEM class ranking.");
                review.Add("Confirm other requirements and examination details on the DOST-SEI portal.");
            }
            else if (name.Contains("ofw dependent") || name.Contains("ofw dependents") || name.Contains("ofw-dependents"))
            {
                source = "OWWA — OFW-Dependents Scholarship Program";
                Require(input.OfwDependent, "Eligible OFW dependent relationship required.");
                Require(input.ActiveOwwaMembership, "OFW parent's OWWA membership is active.");
                Require(input.YearLevel == "unknown" ? null : input.YearLevel is "incoming" or "1" or "2" or "3" or "4", "Incoming or current college student in the covered ODSP category.");
                review.Add("Confirm OFW salary against the current school-year OWWA memorandum; the official portal does not publish a fixed nationwide ceiling.");
                review.Add("Confirm dependent age, course coverage and academic conditions with your OWWA regional office.");
            }
            else if (name.Contains("education for development"))
            {
                source = "OWWA — Education for Development Scholarship";
                Require(input.OfwDependent, "Eligible OFW dependent relationship required.");
                review.Add("Confirm OWWA membership and DOST examination/selection details.");
            }
            else if (name.Contains("coconut farmers"))
            {
                source = "CHED–PCA CoScho 2023 guidelines";
                Require(input.FilipinoCitizen, "Filipino citizenship required.");
                Require(input.CoconutFarmerDependent, "Registered coconut farmer or dependent relationship required.");
                Income(input.HouseholdIncomeAnnualPhp, 300000, "annual parental household income (exceptions may be assessed)");
                if (input.GwaPercent is null) review.Add("Confirm relevant 80% GWA benchmark.");
                else if (input.GwaPercent < 80) mismatch.Add("Reported GWA below the normal 80% benchmark.");
                review.Add("Confirm current program requirements and any exceptional income consideration.");
            }
            else
            {
                source = "Official program-specific criteria must be reviewed";
                review.Add("The current official program conditions require manual review.");
            }
            if (input.Region.Length > 0) notes.Add("Confirm regional availability in " + input.Region + ".");
            foreach (var rule in review.Where(rule => !rule.StartsWith("Confirm: ", StringComparison.Ordinal)))
                checks.Add(new(rule, "selfCheck", "Confirm this condition with the official provider."));
            var status = mismatch.Count > 0 ? "possibleMismatch" : checks.Any(c => c.Status == "unknown") || checks.All(c => c.Status != "met") ? "needsReview" : "possibleMatch";
            results.Add(new ScreeningItem(program.Id, program.Name, program.Provider, program.OfficialUrl, status,
                [.. mismatch, .. review, .. notes], source, checks));
        }
        return new EligibilityWizardResult(results.OrderBy(x => x.Status switch { "possibleMatch" => 0, "needsReview" => 1, _ => 2 }).ThenBy(x => x.Name).ToList());
    }
}

public sealed class EligibilityWizardHandler(IPortalRepository repository)
{
    public async Task<EligibilityWizardResult> Handle(EligibilityWizardInput input, bool showSamples, CancellationToken ct)
    {
        var data = await repository.SearchScholarships(null, null, 1, 50, showSamples, ct);
        return EligibilityScreening.Evaluate(input, data.Items);
    }
}
