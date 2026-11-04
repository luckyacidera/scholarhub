# Eligibility screening research and scope

This file records the official guidance reviewed on **2 November 2026** for the ScholarHub preliminary eligibility checker. **Rules vary by program, academic year, region, available funding, and the applicant's circumstances.** The checker deliberately errs on the side of `needsReview` when evidence is incomplete.

| Program | Inputs used | Official reference | Limitations |
|---|---|---|---|
| TES | Filipino citizen; enrolled; first undergraduate degree; HEI type; optional 4Ps/Listahanan | https://www.unifast.gov.ph/tes.html | 4Ps/Listahanan are prioritization data. No automatic award. Institutional submission and funding remain outside the checker. |
| TDP | Citizenship; first degree; enrolled; combined annual household income; other national scholarships | https://www.unifast.gov.ph/tes.html | UniFAST currently lists ₱400,000 and exclusions; check newest specific intake notice. |
| CHED Merit | Citizenship; incoming/current first-year; SHS GWA; parental income; first degree; other scholarships | https://legacy.ched.gov.ph/wp-content/uploads/CMO-NO.-13-S.-2025.pdf | 93% and ₱500,000 from **CMO 13, s. 2025**. Course recognition and region priority lists need human verification. Older regional pages can show different historic values. |
| DOST-SEI Undergraduate | Grade 12/SHS graduate not yet enrolled; STEM or non-STEM top-5%; intended S&T program | https://helpdesk.sei.dost.gov.ph/faqs | 2027 intake; exam/other conditions require confirmation. No GWA cutoff invented. |
| OWWA EDSP | OFW dependent | https://owwa.gov.ph/baccalaureate-courses/ | Exam, OFW membership and selection not established by the questionnaire. |
| OWWA ODSP | OFW dependent; OFW monthly salary in USD | https://owwa.gov.ph/baccalaureate-courses/ | Salary limit US$1,000/month; other OWWA eligibility must be confirmed. Do not compare PHP annual household income with USD monthly salary. |
| CoScho | Filipino citizenship; registered coconut farmer/family; GWA; annual parental income | https://ched.gov.ph/wp-content/uploads/20230913-JMC-No-01-S-2023-Implementing-Guidelines-of-the-Scholarship-Program-for-Coconut-Farmers-and-their-Families-CoScho.pdf | Normal GWA 80%, household income ₱300,000; exceptional income cases assessed by CHED. |

The input `region` supports context and a requirement to verify regional availability; it does not itself establish scholarship eligibility. The exact free-text course is intentionally **not** matched to priority course lists because those change and are not yet modeled in a verified dataset. GWA is entered on a 0–100 percentage scale; students on 1.00–5.00 scales must rely on school-issued equivalence. Unknown answers must not be silently treated as negative.

Privacy: Screening uses an anonymous POST and no persistence. Do not log HTTP request bodies or analytic events containing financial or household status. Prefer `unknown` over forcing disclosure. Government officials/providers, not ScholarHub, decide eligibility and award amounts.
