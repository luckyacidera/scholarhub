import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../../../lib/api/client";
import { initialWizardValues, nullableBool, nullableNumber, type EligibilityWizardValues } from "../schema";

export type ScreeningStatus = "possibleMatch" | "needsReview" | "possibleMismatch";
export type ScreeningItem = {
  scholarshipId: string;
  name: string;
  provider: string;
  officialUrl: string;
  status: ScreeningStatus;
  reasons: string[];
  criteriaSource: string;
  checks: { criterion: string; status: "met" | "unmet" | "unknown" | "selfCheck"; explanation: string }[];
};
export type ScreeningResponse = { items: ScreeningItem[]; disclaimer: string };
export type EligibilityAnswers = ReturnType<typeof toAnswers>;
export type StudentEligibilityProfile = { answers: EligibilityAnswers | null; savedAt: string | null; screening: ScreeningResponse | null };
export const eligibilityProfileKey = ["account", "eligibility-profile"] as const;
export function useStudentEligibility(enabled = true) {
  return useQuery({ queryKey: eligibilityProfileKey, queryFn: () => apiRequest<StudentEligibilityProfile>("/profile/eligibility"), enabled });
}
export function toFormValues(answers: EligibilityAnswers): EligibilityWizardValues {
  const result: Record<string, unknown> = { ...initialWizardValues, ...answers, reviewConsent: false };
  for (const [key, value] of Object.entries(answers)) {
    if (typeof initialWizardValues[key as keyof EligibilityWizardValues] === "string" &&
        ["topFivePercent", "currentlyEnrolled", "filipinoCitizen", "firstUndergraduateDegree", "fourPsHousehold", "listahananHousehold", "hasOtherNationalScholarship", "ofwDependent", "coconutFarmerDependent", "activeOwwaMembership", "naturalBornCitizen", "hasPostSecondaryUnits", "priorityProgramConfirmed", "withinResidencyLimit"].includes(key))
      result[key] = value === true ? "yes" : value === false ? "no" : "unknown";
    else if (["gwaPercent", "householdIncomeAnnualPhp", "ofwMonthlySalaryUsd"].includes(key)) result[key] = value == null ? "" : String(value);
  }
  return result as EligibilityWizardValues;
}
export function useEligibilityScreening() {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: async (value: EligibilityWizardValues) => {
      const profile = await apiRequest<StudentEligibilityProfile>("/profile/eligibility", {
        method: "PUT", body: JSON.stringify({ answers: toAnswers(value), saveConsent: value.reviewConsent }),
      });
      cache.setQueryData(eligibilityProfileKey, profile);
      await cache.invalidateQueries({ queryKey: ["account", "profile"] });
      return profile.screening!;
    },
  });
}
export function toAnswers(value: EligibilityWizardValues) {
  return {
        yearLevel: value.yearLevel, program: value.program, field: value.field,
        stemStrand: value.stemStrand, topFivePercent: nullableBool(value.topFivePercent),
        gwaPercent: nullableNumber(value.gwaPercent), region: value.region,
        institutionType: value.institutionType, currentlyEnrolled: nullableBool(value.currentlyEnrolled),
        filipinoCitizen: nullableBool(value.filipinoCitizen),
        firstUndergraduateDegree: nullableBool(value.firstUndergraduateDegree),
        householdIncomeAnnualPhp: nullableNumber(value.householdIncomeAnnualPhp),
        fourPsHousehold: nullableBool(value.fourPsHousehold),
        listahananHousehold: nullableBool(value.listahananHousehold),
        hasOtherNationalScholarship: nullableBool(value.hasOtherNationalScholarship),
        ofwDependent: nullableBool(value.ofwDependent),
        ofwMonthlySalaryUsd: nullableNumber(value.ofwMonthlySalaryUsd),
        coconutFarmerDependent: nullableBool(value.coconutFarmerDependent),
        activeOwwaMembership: nullableBool(value.activeOwwaMembership),
        naturalBornCitizen: nullableBool(value.naturalBornCitizen),
        hasPostSecondaryUnits: nullableBool(value.hasPostSecondaryUnits),
        priorityProgramConfirmed: nullableBool(value.priorityProgramConfirmed),
        withinResidencyLimit: nullableBool(value.withinResidencyLimit),
      };
}
