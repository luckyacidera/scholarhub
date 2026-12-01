import { describe, expect, it } from "vitest";
import { initialWizardValues } from "../schema";
import { toAnswers, toFormValues } from "./use-eligibility-screening";

describe("saved eligibility profile", () => {
  it("restores saved numbers, yes/no and unknown answers without reusing consent", () => {
    const values = { ...initialWizardValues, yearLevel: "2" as const, program: "BS IT", currentlyEnrolled: "yes" as const,
      hasOtherNationalScholarship: "no" as const, householdIncomeAnnualPhp: "250000", ofwMonthlySalaryUsd: "0", reviewConsent: true };
    const answers = toAnswers(values);
    expect(answers.householdIncomeAnnualPhp).toBe(250000);
    expect(answers.currentlyEnrolled).toBe(true);
    expect(answers.activeOwwaMembership).toBeNull();
    expect(toFormValues(answers)).toEqual({ ...values, reviewConsent: false });
  });
});
