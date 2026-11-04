using ScholarHub.Domain;

namespace ScholarHub.Infrastructure;

/// <summary>Provider-sourced catalog, reviewed 3 November 2026. Intake-specific unknowns stay explicit.</summary>
public static class ScholarshipCatalog
{
    public static IReadOnlyList<Scholarship> Create()
    {
        var checkedAt = new DateTimeOffset(2026, 11, 3, 0, 0, 0, TimeSpan.Zero);
        var odsp = Scholarship.Create("OFW Dependent Scholarship Program (ODSP)",
            "Overseas Workers Welfare Administration (OWWA)", "owwa", "Government", "ofw",
            "Education assistance for eligible OFW dependents taking a covered college course in the Philippines. Confirm the current school-year salary threshold, age and academic requirements with OWWA.",
            "https://scholarship.owwa.gov.ph/", new DateTimeOffset(2026, 11, 20, 15, 59, 0, TimeSpan.Zero),
            ["Eligible dependent of an active OWWA-member OFW", "Covered college course and year-level category",
             "OFW salary within the current OWWA intake memorandum's ceiling", "Age, academic standing and other grant restrictions in the current regional intake"],
            ["OWWA membership proof — OWWA regional office or member records", "OFW employment contract or OEC — parent or DMW",
             "Birth certificate — PSA or local civil registry", "Enrollment / registration certificate — school registrar",
             "Grades and current ODSP application forms — registrar and OWWA"],
            benefitAmount: "₱20,000 per school year", benefitDuration: "Covered undergraduate course; renewal subject to OWWA conditions",
            returnService: "Review the current OWWA scholarship agreement for obligations and renewal rules.",
            applicationSteps: ["Obtain the current ODSP category instructions from OWWA.", "Prepare membership, relationship, enrollment and income records.",
                "Submit through the official OWWA scholarship portal or channel specified by your regional office.", "Follow OWWA's validation and award instructions."]);
        odsp.PublishCatalog("odsp", null, "Campus document-preparation cutoff: 20 November 2026. This planning date does not replace the application window announced by OWWA.", checkedAt);

        var tdp = Scholarship.Create("Tulong Dunong Program (TDP)", "CHED / UniFAST", "unifast", "Government", "general",
            "Undergraduate education subsidy under UniFAST MC 02, s. 2026. Availability depends on funding and validation. New first-semester AY 2026–2027 awards initially cover that semester; continuation requires a subsequent allocation.",
            "https://www.unifast.gov.ph/assets/pdf/guidelines/revised-tdp-pr.pdf", new DateTimeOffset(2026, 11, 13, 15, 59, 0, TimeSpan.Zero),
            ["Filipino citizen enrolled in a first undergraduate degree", "Recognized HEI and program under a CHED-UniFAST agreement",
             "Meets admission, retention and maximum-residency requirements", "No conflicting national student-aid award; one-time assistance exceptions require confirmation"],
            ["TDP application form — CHED regional office / implementing partner", "COR / COE — school registrar",
             "Indigency certificate — barangay; permitted alternatives apply when unavailable"],
            benefitAmount: "₱7,500 per semester / ₱15,000 per academic year", benefitDuration: "Subject to allocation, enrollment and renewal",
            returnService: "Maintain enrollment and academic standing; follow grant and residency conditions.",
            applicationSteps: ["Ask the HEI or CHED regional office about its intake.", "Submit the application and supporting records through the implementing partner or CHEDRO.", "CHEDRO validates enrollment and checks duplicate grants.", "Follow the award and disbursement notice."]);
        tdp.PublishCatalog("tdp", null, "Campus document-preparation cutoff: 13 November 2026. Confirm the official submission window with the implementing HEI / CHED regional office.", checkedAt);

        var tes = Scholarship.Create("Tertiary Education Subsidy (TES)", "CHED / UniFAST", "unifast", "Government", "general",
            "Priority-based tertiary support under UniFAST MC 01, s. 2026. Amounts depend on school and beneficiary category. Listahanan / 4Ps, solo-parent and Indigenous Peoples categories involve official ranking and available funds.",
            "https://www.unifast.gov.ph/assets/pdf/guidelines/revised-tes-pr-v2.pdf", new DateTimeOffset(2026, 11, 6, 15, 59, 0, TimeSpan.Zero),
            ["Filipino student enrolled in a recognized first undergraduate program", "Meets HEI admission, retention and residency rules",
             "Official prioritization category and income ranking validated by the responsible agencies", "Funding, duplicate-assistance and institutional eligibility confirmed by UniFAST"],
            ["COR / COE — school registrar", "Priority-category evidence — relevant DSWD / NCIP / solo-parent records, if applicable",
             "Residency or PNSL eligibility evidence — HEI / local authority, if applicable", "PWD evidence for additional benefits, if applicable"],
            benefitAmount: "₱10,000–₱27,000 per year, depending on category", benefitDuration: "Undergraduate program, subject to retention and funds",
            returnService: "Continue satisfying enrollment, academic and grant conditions.",
            applicationSteps: ["Contact your campus TES focal person.", "Submit enrollment and applicable priority-category records.", "HEI and UniFAST validate and rank eligible applicants.", "Await the official grant and payment instructions."]);
        tes.PublishCatalog("tes", null, "Campus document-preparation cutoff: 6 November 2026. Confirm the official application window with your campus TES focal person.", checkedAt);

        var dost = Scholarship.Create("DOST-SEI Undergraduate Scholarships (2027)", "DOST – Science Education Institute", "dost", "Government", "stem",
            "Competitive S&T support for the AY 2027–2028 intake. Successful applicants must enter an approved priority program at an eligible institution. The qualifying examination is scheduled for 14–15 November 2026.",
            "https://ugs.science-scholarships.ph/pages/home.html", new DateTimeOffset(2026, 9, 17, 23, 59, 59, TimeSpan.FromHours(8)),
            ["Natural-born Filipino citizen", "Graduating Grade 12 or SHS graduate without post-secondary units",
             "STEM strand or top 5% of non-STEM class; pilot SHS exceptions apply", "Approved priority S&T degree at an eligible institution",
             "Good character, health, examination and scholarship-agreement conditions"],
            ["Forms C–J as applicable — official DOST portal and authorized signatories", "Birth certificate — PSA / civil registry",
             "Recent passport-size photo — follow portal specifications", "Income evidence — parents / guardian and relevant issuing office",
             "Additional guardianship / marriage records, when applicable"],
            benefitAmount: "₱8,000 monthly living allowance + other approved benefits",
            benefitDuration: "Normal degree duration, subject to scholarship agreement",
            returnService: "Service in the Philippines is required under the signed DOST scholarship agreement; review the applicable terms.",
            applicationSteps: ["Register through the DOST portal during its announced window.", "Upload the required forms and documentary evidence.", "Registered applicants had until 24 September 2026 to complete documents.", "Follow examination, selection and scholarship-agreement instructions."]);
        dost.PublishCatalog("dost-ug", new DateTimeOffset(2026, 8, 17, 0, 0, 0, TimeSpan.FromHours(8)),
            "Registration closed 17 September 2026; document completion for registered applicants ended 24 September 2026.", checkedAt);
        return [odsp, tdp, tes, dost, .. ExpandedScholarshipCatalog.Create()];
    }
}
