/**
 * usaSalaryEngine.js
 * USA salary calculation engine — W-2 (salaried) and 1099/LLC (freelance) scenarios.
 *
 * All monetary values are in USD.
 * State: Florida (no state income tax).
 * Year: 2026.
 */

import { applyProgressiveBrackets } from './taxBracketEngine';

// ---------------------------------------------------------------------------
// Constants — 2026
// ---------------------------------------------------------------------------
const SS_RATE = 0.062;                  // Social Security employee rate
const SS_WAGE_BASE = 176100;            // SS wage base cap
const MEDICARE_RATE = 0.0145;           // Base Medicare rate
const ADDITIONAL_MEDICARE_RATE = 0.009; // Additional Medicare above $200k
const ADDITIONAL_MEDICARE_THRESHOLD = 200000;
const STANDARD_DEDUCTION = 15000;       // Federal standard deduction (single)
const STATE_TAX = 0;                    // Florida — no state income tax

// Self-employment tax constants (1099)
const SE_INCOME_MULTIPLIER = 0.9235;    // Net earnings subject to SE tax
const SE_SS_RATE = 0.124;              // SE Social Security (both halves)
const SE_MEDICARE_RATE = 0.029;        // SE Medicare (both halves)
const SE_DEDUCTIBLE_FRACTION = 0.5;    // 50% of SE tax deductible from AGI

// Federal income tax brackets — 2026 (Single filer)
const USA_FEDERAL_BRACKETS = [
    { floor: 0,      ceiling: 11925,   rate: 0.10 },
    { floor: 11925,  ceiling: 48475,   rate: 0.12 },
    { floor: 48475,  ceiling: 103350,  rate: 0.22 },
    { floor: 103350, ceiling: 197300,  rate: 0.24 },
    { floor: 197300, ceiling: 250525,  rate: 0.32 },
    { floor: 250525, ceiling: 626350,  rate: 0.35 },
    { floor: 626350, ceiling: Infinity, rate: 0.37 }
];

// ---------------------------------------------------------------------------
// calculateUSAW2
// ---------------------------------------------------------------------------

/**
 * Calculates net salary for a USA W-2 salaried employee (Florida).
 *
 * @param {number} grossAnnualUSD  Gross annual salary in USD
 * @returns {{
 *   grossSalary: number,
 *   socialSecurity: { amount: number, rate: number, wageBaseCapped: boolean },
 *   medicare: { amount: number, rate: number },
 *   additionalMedicare: { amount: number, rate: number, threshold: number },
 *   agi: number,
 *   federalTax: { breakdown: Array, total: number },
 *   stateTax: number,
 *   totalDeductions: number,
 *   netSalary: number
 * }}
 */
export function calculateUSAW2(grossAnnualUSD) {
    const gross = Math.max(0, grossAnnualUSD);

    // Social Security — capped at wage base
    const ssWages = Math.min(gross, SS_WAGE_BASE);
    const ssAmount = Math.round(ssWages * SS_RATE * 100) / 100;
    const wageBaseCapped = gross > SS_WAGE_BASE;

    // Medicare — base rate on all wages
    const medicareAmount = Math.round(gross * MEDICARE_RATE * 100) / 100;

    // Additional Medicare — 0.9% on wages above $200k
    const additionalMedicareWages = Math.max(0, gross - ADDITIONAL_MEDICARE_THRESHOLD);
    const additionalMedicareAmount = Math.round(additionalMedicareWages * ADDITIONAL_MEDICARE_RATE * 100) / 100;

    // Federal income tax — apply standard deduction to get AGI
    const agi = Math.max(0, gross - STANDARD_DEDUCTION);
    const { breakdown, totalTax } = applyProgressiveBrackets(agi, USA_FEDERAL_BRACKETS);
    const federalTaxTotal = Math.round(totalTax * 100) / 100;

    const totalDeductions = Math.round(
        (ssAmount + medicareAmount + additionalMedicareAmount + federalTaxTotal + STATE_TAX) * 100
    ) / 100;
    const netSalary = Math.round((gross - totalDeductions) * 100) / 100;

    return {
        grossSalary: gross,
        socialSecurity: {
            amount: ssAmount,
            rate: SS_RATE,
            wageBaseCapped
        },
        medicare: {
            amount: medicareAmount,
            rate: MEDICARE_RATE
        },
        additionalMedicare: {
            amount: additionalMedicareAmount,
            rate: ADDITIONAL_MEDICARE_RATE,
            threshold: ADDITIONAL_MEDICARE_THRESHOLD
        },
        agi,
        federalTax: {
            breakdown,
            total: federalTaxTotal
        },
        stateTax: STATE_TAX,
        totalDeductions,
        netSalary
    };
}

// ---------------------------------------------------------------------------
// calculateUSA1099
// ---------------------------------------------------------------------------

/**
 * Calculates net income for a USA 1099 contractor or single-member LLC (Florida).
 *
 * Self-employment tax covers both employee AND employer halves:
 * - SS: 12.4% on 92.35% of net earnings (capped at SS_WAGE_BASE × 0.9235)
 * - Medicare: 2.9% on 92.35% of net earnings
 * - Additional Medicare: 0.9% on gross above $200k (same threshold as W-2)
 * 50% of SE tax is deductible from AGI.
 * Federal income tax applied on (gross - seTaxDeduction - standardDeduction).
 * LLC single-member is treated identically (pass-through).
 *
 * @param {number} grossAnnualUSD  Gross annual revenue / income in USD
 * @returns {{
 *   grossSalary: number,
 *   netEarnings: number,
 *   selfEmploymentTax: { ssAmount: number, medicareAmount: number, additionalMedicare: number, total: number, rate: number },
 *   seTaxDeduction: number,
 *   agi: number,
 *   federalTax: { breakdown: Array, total: number },
 *   stateTax: number,
 *   totalDeductions: number,
 *   netSalary: number,
 *   llcNote: string
 * }}
 */
export function calculateUSA1099(grossAnnualUSD) {
    const gross = Math.max(0, grossAnnualUSD);

    // Net earnings subject to SE tax (92.35% of gross)
    const netEarnings = Math.round(gross * SE_INCOME_MULTIPLIER * 100) / 100;

    // SS component of SE tax — capped
    const ssNetEarningsCap = SS_WAGE_BASE * SE_INCOME_MULTIPLIER;
    const ssNetEarnings = Math.min(netEarnings, ssNetEarningsCap);
    const seSSAmount = Math.round(ssNetEarnings * SE_SS_RATE * 100) / 100;

    // Medicare component of SE tax (no cap)
    const seMedicareAmount = Math.round(netEarnings * SE_MEDICARE_RATE * 100) / 100;

    // Additional Medicare (applies on gross above $200k, same as W-2)
    const additionalMedicareWages = Math.max(0, gross - ADDITIONAL_MEDICARE_THRESHOLD);
    const additionalMedicareAmount = Math.round(additionalMedicareWages * ADDITIONAL_MEDICARE_RATE * 100) / 100;

    const seTaxTotal = Math.round((seSSAmount + seMedicareAmount + additionalMedicareAmount) * 100) / 100;

    // 50% SE tax deduction from AGI
    const seTaxDeduction = Math.round(seTaxTotal * SE_DEDUCTIBLE_FRACTION * 100) / 100;

    // AGI = gross - seTaxDeduction - standard deduction
    const agi = Math.max(0, gross - seTaxDeduction - STANDARD_DEDUCTION);

    const { breakdown, totalTax } = applyProgressiveBrackets(agi, USA_FEDERAL_BRACKETS);
    const federalTaxTotal = Math.round(totalTax * 100) / 100;

    const totalDeductions = Math.round((seTaxTotal + federalTaxTotal + STATE_TAX) * 100) / 100;
    const netSalary = Math.round((gross - totalDeductions) * 100) / 100;

    return {
        grossSalary: gross,
        netEarnings,
        selfEmploymentTax: {
            ssAmount: seSSAmount,
            medicareAmount: seMedicareAmount,
            additionalMedicare: additionalMedicareAmount,
            total: seTaxTotal,
            rate: SE_SS_RATE + SE_MEDICARE_RATE
        },
        seTaxDeduction,
        agi,
        federalTax: {
            breakdown,
            total: federalTaxTotal
        },
        stateTax: STATE_TAX,
        totalDeductions,
        netSalary,
        llcNote:
            'LLC (single-member) is taxed identically to 1099 (pass-through). S-Corp election not modeled.'
    };
}

// ---------------------------------------------------------------------------
// calculateUSALLC — alias for 1099 (single-member LLC = pass-through)
// ---------------------------------------------------------------------------

/**
 * Calculates net income for a USA single-member LLC (Florida).
 * Tax treatment is identical to 1099 (pass-through entity).
 *
 * @param {number} grossAnnualUSD  Gross annual revenue in USD
 * @returns {Object} Same shape as calculateUSA1099
 */
export function calculateUSALLC(grossAnnualUSD) {
    return calculateUSA1099(grossAnnualUSD);
}
