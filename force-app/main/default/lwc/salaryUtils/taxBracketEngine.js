/**
 * taxBracketEngine.js
 * Generic progressive tax bracket calculator.
 * Reused by CR salaried, CR freelance, USA W-2 and USA 1099 engines.
 *
 * @param {number} income      Taxable income (already net of any pre-tax deductions)
 * @param {Array}  brackets    Array of { floor: number, ceiling: number|Infinity, rate: number }
 * @returns {{ breakdown: Array, totalTax: number }}
 *   breakdown: each item has { floor, ceiling, rate, taxableInRange, taxAmount }
 *   totalTax:  sum of all taxAmount values
 */
export function applyProgressiveBrackets(income, brackets) {
    if (!Array.isArray(brackets) || brackets.length === 0) {
        return { breakdown: [], totalTax: 0 };
    }

    const positiveIncome = Math.max(0, income);
    let totalTax = 0;

    const breakdown = brackets.map((bracket) => {
        const { floor, ceiling, rate } = bracket;
        const effectiveCeiling = ceiling === Infinity ? Infinity : ceiling;

        // How much of income falls into this bracket range
        const taxableInRange =
            positiveIncome <= floor
                ? 0
                : effectiveCeiling === Infinity
                  ? Math.max(0, positiveIncome - floor)
                  : Math.max(0, Math.min(positiveIncome, effectiveCeiling) - floor);

        const taxAmount = taxableInRange * rate;
        totalTax += taxAmount;

        return {
            floor,
            ceiling: effectiveCeiling,
            rate,
            taxableInRange,
            taxAmount
        };
    });

    return {
        breakdown,
        totalTax
    };
}
