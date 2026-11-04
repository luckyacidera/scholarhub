import { z } from "zod";

const ynu = z.enum(["yes", "no", "unknown"]);
const optionalNumber = z.string().refine(value =>
  value === "" || (Number.isFinite(Number(value)) && Number(value) >= 0), "Enter a valid number or leave blank.");

export const eligibilityWizardSchema = z.object({
  yearLevel: z.enum(["unknown", "grade12", "incoming", "1", "2", "3", "4", "graduate"]).refine((value): boolean => value !== "unknown", "Select your year level."),
  program: z.string().trim().max(120),
  field: z.enum(["stem", "other", "unknown"]),
  stemStrand: z.enum(["stem", "nonstem", "unknown"]),
  topFivePercent: ynu,
  gwaPercent: optionalNumber.refine(v => v === "" || Number(v) <= 100, "Enter a GWA between 0 and 100."),
  region: z.string().max(80),
  institutionType: z.enum(["suc", "luc", "private", "other", "unknown"]),
  currentlyEnrolled: ynu,
  filipinoCitizen: ynu,
  firstUndergraduateDegree: ynu,
  householdIncomeAnnualPhp: optionalNumber.refine(v => v === "" || Number(v) <= 100000000, "Enter a valid annual income."),
  fourPsHousehold: ynu,
  listahananHousehold: ynu,
  hasOtherNationalScholarship: ynu,
  ofwDependent: ynu,
  ofwMonthlySalaryUsd: optionalNumber.refine(v => v === "" || Number(v) <= 1000000, "Enter a valid monthly salary."),
  coconutFarmerDependent: ynu,
  activeOwwaMembership: ynu,
  naturalBornCitizen: ynu,
  hasPostSecondaryUnits: ynu,
  priorityProgramConfirmed: ynu,
  withinResidencyLimit: ynu,
  reviewConsent: z.boolean().refine(Boolean, "Confirm this is only a preliminary screening."),
});
export type EligibilityWizardValues = z.infer<typeof eligibilityWizardSchema>;
export const initialWizardValues: EligibilityWizardValues = {
  yearLevel: "unknown", program: "", field: "unknown", stemStrand: "unknown", topFivePercent: "unknown",
  gwaPercent: "", region: "", institutionType: "unknown", currentlyEnrolled: "unknown",
  filipinoCitizen: "unknown", firstUndergraduateDegree: "unknown", householdIncomeAnnualPhp: "",
  fourPsHousehold: "unknown", listahananHousehold: "unknown", hasOtherNationalScholarship: "unknown",
  ofwDependent: "unknown", ofwMonthlySalaryUsd: "", coconutFarmerDependent: "unknown",
  reviewConsent: false,
  activeOwwaMembership: "unknown", naturalBornCitizen: "unknown", hasPostSecondaryUnits: "unknown",
  priorityProgramConfirmed: "unknown", withinResidencyLimit: "unknown",
};
export const nullableBool = (value: "yes" | "no" | "unknown"): boolean | null => value === "unknown" ? null : value === "yes";
export const nullableNumber = (value: string): number | null => value === "" ? null : Number(value);
