/**
 * crSalaryEngine.js
 * Costa Rica salary calculation engine — salaried (asalariado) and freelance
 * (trabajador independiente) scenarios.
 *
 * All monetary values are in CRC (Costa Rican Colón).
 * Tax brackets are for 2026 (Hacienda CR).
 */

import { applyProgressiveBrackets } from './taxBracketEngine';

// ---------------------------------------------------------------------------
// CCSS rates — Salaried (asalariado) — employee portion only
// ---------------------------------------------------------------------------
const CCSS_SALARIED = {
    sem: 0.055,  // Seguro de Enfermedad y Maternidad
    ivm: 0.0417, // Invalidez, Vejez y Muerte
    lpt: 0.01    // Ley de Protección al Trabajador
};

// ---------------------------------------------------------------------------
// Income tax brackets — Monthly (Asalariado) — 2026
// ---------------------------------------------------------------------------
const CR_MONTHLY_BRACKETS = [
    { floor: 0,       ceiling: 929000,  rate: 0.00 },
    { floor: 929000,  ceiling: 1363000, rate: 0.10 },
    { floor: 1363000, ceiling: 2392000, rate: 0.15 },
    { floor: 2392000, ceiling: 4783000, rate: 0.20 },
    { floor: 4783000, ceiling: Infinity, rate: 0.25 }
];

// ---------------------------------------------------------------------------
// Income tax brackets — Annual (Personas Físicas Actividades Lucrativas) — 2026
// ---------------------------------------------------------------------------
const CR_ANNUAL_FREELANCE_BRACKETS = [
    { floor: 0,        ceiling: 6244000,  rate: 0.00 },
    { floor: 6244000,  ceiling: 8329000,  rate: 0.10 },
    { floor: 8329000,  ceiling: 10414000, rate: 0.15 },
    { floor: 10414000, ceiling: 20872000, rate: 0.20 },
    { floor: 20872000, ceiling: Infinity, rate: 0.25 }
];

// ---------------------------------------------------------------------------
// calculateCRSalaried
// ---------------------------------------------------------------------------

/**
 * Calculates net salary for a Costa Rica salaried employee.
 *
 * @param {number} grossMonthlyCRC  Gross monthly salary in CRC
 * @returns {{
 *   grossSalary: number,
 *   ccss: { sem: number, ivm: number, lpt: number, total: number, rates: Object },
 *   taxableIncome: number,
 *   taxBrackets: Array,
 *   totalTax: number,
 *   totalDeductions: number,
 *   netSalary: number
 * }}
 */
export function calculateCRSalaried(grossMonthlyCRC) {
    const gross = Math.max(0, grossMonthlyCRC);

    // CCSS deductions (employee portion)
    const sem = Math.round(gross * CCSS_SALARIED.sem * 100) / 100;
    const ivm = Math.round(gross * CCSS_SALARIED.ivm * 100) / 100;
    const lpt = Math.round(gross * CCSS_SALARIED.lpt * 100) / 100;
    const ccssTotal = Math.round((sem + ivm + lpt) * 100) / 100;

    // Taxable income = gross minus CCSS
    const taxableIncome = Math.max(0, gross - ccssTotal);

    // Apply monthly income tax brackets
    const { breakdown, totalTax } = applyProgressiveBrackets(taxableIncome, CR_MONTHLY_BRACKETS);

    const totalDeductions = Math.round((ccssTotal + totalTax) * 100) / 100;
    const netSalary = Math.round((gross - totalDeductions) * 100) / 100;

    return {
        grossSalary: gross,
        ccss: {
            sem,
            ivm,
            lpt,
            total: ccssTotal,
            rates: {
                sem: CCSS_SALARIED.sem,
                ivm: CCSS_SALARIED.ivm,
                lpt: CCSS_SALARIED.lpt
            }
        },
        taxableIncome,
        taxBrackets: breakdown,
        totalTax: Math.round(totalTax * 100) / 100,
        totalDeductions,
        netSalary
    };
}

// ---------------------------------------------------------------------------
// calculateCRFreelance
// ---------------------------------------------------------------------------

const CCSS_INDEPENDENT_RATE = 0.1428; // ~14.28% estimate — worker portion

/**
 * Calculates net income for a Costa Rica freelance worker (trabajador independiente).
 *
 * IMPORTANT: CCSS rate for independientes is an ESTIMATE (exact rate depends on
 * category registered at CCSS and declared income class).
 *
 * @param {number} grossAnnualCRC  Gross annual income in CRC
 * @returns {{
 *   grossSalary: number,
 *   ccssIndependent: { amount: number, rate: number, isEstimate: boolean },
 *   taxBrackets: Array,
 *   totalTax: number,
 *   totalDeductions: number,
 *   netSalary: number
 * }}
 */
export function calculateCRFreelance(grossAnnualCRC) {
    const gross = Math.max(0, grossAnnualCRC);

    // CCSS — estimated independent worker rate
    const ccssAmount = Math.round(gross * CCSS_INDEPENDENT_RATE * 100) / 100;

    // Income tax on full gross annual (Personas Físicas — Actividades Lucrativas)
    // Note: CR freelance income tax is calculated on gross income before CCSS
    const { breakdown, totalTax } = applyProgressiveBrackets(gross, CR_ANNUAL_FREELANCE_BRACKETS);

    const roundedTax = Math.round(totalTax * 100) / 100;
    const totalDeductions = Math.round((ccssAmount + roundedTax) * 100) / 100;
    const netSalary = Math.round((gross - totalDeductions) * 100) / 100;

    return {
        grossSalary: gross,
        ccssIndependent: {
            amount: ccssAmount,
            rate: CCSS_INDEPENDENT_RATE,
            isEstimate: true
        },
        taxBrackets: breakdown,
        totalTax: roundedTax,
        totalDeductions,
        netSalary
    };
}
