import { LightningElement, api, track } from 'lwc';
import { formatCRC, formatUSD } from 'c/salaryUtils';

export default class TaxBracketTable extends LightningElement {
    /**
     * Array of bracket result objects from applyProgressiveBrackets():
     * [{ floor, ceiling, rate, taxableInRange, taxAmount }]
     */
    @api
    get brackets() {
        return this._brackets;
    }
    set brackets(value) {
        this._brackets = value || [];
    }

    /** Currency code — 'CRC' or 'USD' */
    @api currency = 'CRC';

    /** Table title / heading */
    @api title = 'Tramos de renta';

    @track _brackets = [];

    get isCRC() {
        return this.currency === 'CRC';
    }

    get tableRows() {
        return (this._brackets || []).map((b, index) => {
            const ceiling =
                b.ceiling === Infinity
                    ? `en adelante`
                    : this._formatAmount(b.ceiling);

            const floorLabel = this._formatAmount(b.floor);
            const rangeLabel =
                b.ceiling === Infinity
                    ? `Sobre ${floorLabel}`
                    : `${floorLabel} – ${ceiling}`;

            const rateLabel = `${(b.rate * 100).toFixed(2)}%`;
            const taxableLabel = this._formatAmount(b.taxableInRange);
            const amountLabel = this._formatAmount(b.taxAmount);

            return {
                key: index,
                rangeLabel,
                rateLabel,
                taxableLabel,
                amountLabel
            };
        });
    }

    get totalTax() {
        const sum = (this._brackets || []).reduce((acc, b) => acc + (b.taxAmount || 0), 0);
        return this._formatAmount(Math.round(sum * 100) / 100);
    }

    _formatAmount(amount) {
        if (this.isCRC) {
            return formatCRC(amount);
        }
        return formatUSD(amount);
    }
}
