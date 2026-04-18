/**
 * salaryUtils.js — LWC service module entry point
 *
 * Re-exports all utility functions so other LWC components can import
 * everything from a single namespace: import { X } from 'c/salaryUtils'
 *
 * Internal files (taxBracketEngine, crSalaryEngine, usaSalaryEngine, currencyUtils)
 * can be imported directly by other files within this folder using relative paths.
 */

export { applyProgressiveBrackets } from './taxBracketEngine';
export { calculateCRSalaried, calculateCRFreelance } from './crSalaryEngine';
export { calculateUSAW2, calculateUSA1099, calculateUSALLC } from './usaSalaryEngine';
export { crcToUSD, usdToCRC, formatCRC, formatUSD, DEFAULT_EXCHANGE_RATE } from './currencyUtils';
