/**
 * currencyUtils.js
 * CRC ↔ USD bidirectional conversion + Intl.NumberFormat wrappers.
 *
 * DEFAULT_EXCHANGE_RATE — referential value; user should update from BCCR daily rate.
 */

export const DEFAULT_EXCHANGE_RATE = 500;

/**
 * Convert CRC amount to USD.
 * @param {number} amountCRC
 * @param {number} exchangeRate  CRC per 1 USD (positive number)
 * @returns {number}  rounded to 2 decimal places; returns 0 if rate ≤ 0
 */
export function crcToUSD(amountCRC, exchangeRate) {
    if (!exchangeRate || exchangeRate <= 0) {
        // eslint-disable-next-line no-console
        console.warn('[currencyUtils] exchangeRate must be a positive number. Returning 0.');
        return 0;
    }
    return Math.round((amountCRC / exchangeRate) * 100) / 100;
}

/**
 * Convert USD amount to CRC.
 * @param {number} amountUSD
 * @param {number} exchangeRate  CRC per 1 USD (positive number)
 * @returns {number}  rounded to 2 decimal places; returns 0 if rate ≤ 0
 */
export function usdToCRC(amountUSD, exchangeRate) {
    if (!exchangeRate || exchangeRate <= 0) {
        // eslint-disable-next-line no-console
        console.warn('[currencyUtils] exchangeRate must be a positive number. Returning 0.');
        return 0;
    }
    return Math.round(amountUSD * exchangeRate * 100) / 100;
}

/**
 * Format a CRC amount using Intl.NumberFormat.
 * Output example: "₡3,100,939.04"
 * @param {number} amount
 * @returns {string}
 */
export function formatCRC(amount) {
    const formatted = new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
    return `₡${formatted}`;
}

/**
 * Format a USD amount using Intl.NumberFormat.
 * Output example: "$6,668.69"
 * @param {number} amount
 * @returns {string}
 */
export function formatUSD(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}
