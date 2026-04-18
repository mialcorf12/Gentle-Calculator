import { LightningElement, api } from 'lwc';
import { formatCRC, formatUSD } from 'c/salaryUtils';

export default class DeductionCard extends LightningElement {
    /** Display label for the deduction (e.g. "SEM (Enfermedad y Maternidad)") */
    @api label = '';

    /** Rate string displayed as subtitle (e.g. "5.50%") */
    @api rate = '';

    /** Amount in CRC (numeric) */
    @api amountCRC = 0;

    /** Amount in USD (numeric) */
    @api amountUSD = 0;

    /** SLDS icon name (e.g. "utility:money") */
    @api iconName = 'utility:money';

    /** When true, renders an "Estimado" badge next to the title */
    @api isEstimate = false;

    get formattedCRC() {
        return formatCRC(this.amountCRC || 0);
    }

    get formattedUSD() {
        return formatUSD(this.amountUSD || 0);
    }
}
