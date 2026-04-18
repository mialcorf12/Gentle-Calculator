import { LightningElement, api } from 'lwc';
import { formatCRC, formatUSD } from 'c/salaryUtils';

export default class SalarySummary extends LightningElement {
    /** Net salary in CRC */
    @api netSalaryCRC = 0;

    /** Net salary in USD (pre-calculated by container) */
    @api netSalaryUSD = 0;

    /** Gross salary in CRC */
    @api grossSalaryCRC = 0;

    /** Total deductions in CRC */
    @api totalDeductionsCRC = 0;

    /** Exchange rate used for conversion display */
    @api exchangeRate = 500;

    /** Currency of the original input ('CRC' | 'USD') */
    @api inputCurrency = 'CRC';

    get formattedNetCRC() {
        return formatCRC(this.netSalaryCRC || 0);
    }

    get formattedNetUSD() {
        return formatUSD(this.netSalaryUSD || 0);
    }

    get formattedGrossCRC() {
        return formatCRC(this.grossSalaryCRC || 0);
    }

    get formattedDeductionsCRC() {
        return formatCRC(this.totalDeductionsCRC || 0);
    }

    get retentionPercent() {
        if (!this.grossSalaryCRC || this.grossSalaryCRC === 0) return '0.00%';
        const pct = (this.totalDeductionsCRC / this.grossSalaryCRC) * 100;
        return `${pct.toFixed(2)}%`;
    }
}
