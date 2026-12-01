using ScholarHub.Application;
using ScholarHub.Application.Eligibility;
using Xunit;

namespace ScholarHub.Application.Tests;
public sealed class EligibilityScreeningTests
{
    private static EligibilityWizardInput Input(decimal? income=200000, decimal? gwa=95, bool? ofw=false) =>
        new("incoming", "BS Information Technology", "stem", "stem", null, gwa, "Region I — Ilocos",
            "suc", true, true, true, income, false, null, false, ofw, null, false);
    private static ScholarshipDto Scholarship(string name) => new(Guid.NewGuid().ToString(), name, "Provider", "ched",
        "Scholarship", "general", "Description", "https://ched.gov.ph/", "ched.gov.ph", null, null,
        null, [], [], true, "Draft");

    [Fact]
    public void Tdp_DoesNotApplyTheSupersededIncomeCutoff()
    {
        var result = EligibilityScreening.Evaluate(Input(income:450000), [Scholarship("Tulong Dunong Program (TDP)")]);
        Assert.NotEqual("possibleMismatch", result.Items[0].Status);
        Assert.Contains(result.Items[0].Reasons, r => r.Contains("income documentation"));
    }

    [Fact]
    public void Ched_BelowGradeThreshold_IsPossibleMismatch()
    {
        var result = EligibilityScreening.Evaluate(Input(gwa:90), [Scholarship("CHED Merit Scholarship Program")]);
        Assert.Equal("possibleMismatch", result.Items[0].Status);
    }

    [Fact]
    public void Tes_FourPsIsNotAutomaticApproval()
    {
        var result = EligibilityScreening.Evaluate(Input() with { FourPsHousehold = true },
            [Scholarship("Tertiary Education Subsidy (TES)")]);
        Assert.Contains(result.Items[0].Reasons, r => r.Contains("prioritization"));
        Assert.DoesNotContain(result.Items[0].Reasons, r => r.Contains("guarantee an award") && r.StartsWith("Eligible"));
    }

    [Fact]
    public void Odsp_CurrentIntakeSalaryCeilingNeedsProviderConfirmation()
    {
        var result = EligibilityScreening.Evaluate(Input(ofw:true) with { OfwMonthlySalaryUsd = 1200 },
            [Scholarship("OFW Dependent Scholarship Program (ODSP)")]);
        Assert.NotEqual("possibleMismatch", result.Items[0].Status);
        Assert.Contains(result.Items[0].Checks!, c => c.Status == "selfCheck" && c.Criterion.Contains("salary"));
    }

    [Fact]
    public void Odsp_InactiveMembershipIsAMismatch()
    {
        var result = EligibilityScreening.Evaluate(Input(ofw:true) with { ActiveOwwaMembership = false },
            [Scholarship("OFW Dependent Scholarship Program (ODSP)")]);
        Assert.Equal("possibleMismatch", result.Items[0].Status);
        Assert.Contains(result.Items[0].Checks!, c => c.Status == "unmet" && c.Criterion.Contains("membership"));
    }

    [Fact]
    public void Tes_MissingAnswersCannotBeDeclaredAMatch()
    {
        var result = EligibilityScreening.Evaluate(Input() with { CurrentlyEnrolled = null },
            [Scholarship("Tertiary Education Subsidy (TES)")]);
        Assert.Equal("needsReview", result.Items[0].Status);
    }

    [Fact]
    public void Dost_CollegeUnitsExcludeUndergraduateIntake()
    {
        var result = EligibilityScreening.Evaluate(Input() with { HasPostSecondaryUnits = true },
            [Scholarship("DOST-SEI Undergraduate Scholarships (2027)")]);
        Assert.Equal("possibleMismatch", result.Items[0].Status);
    }

    [Fact]
    public void UnknownProgramIsNotDeclartedEligible()
    {
        var result = EligibilityScreening.Evaluate(Input(), [Scholarship("Unspecified Scholarship")]);
        Assert.Equal("needsReview", result.Items[0].Status);
    }
}
