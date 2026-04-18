import { LightningElement, track } from 'lwc';
import { DEFAULT_EXCHANGE_RATE } from 'c/salaryUtils';

const COUNTRY_OPTIONS = [
    { label: 'Costa Rica (₡ CRC)', value: 'CR' },
    { label: 'Estados Unidos ($ USD)', value: 'USA' }
];

const POSITION_TYPE_OPTIONS = [
    { label: 'Asalariado', value: 'salaried' },
    { label: 'Trabajador Independiente / Freelance', value: 'freelance' }
];

const PERIOD_OPTIONS = [
    { label: 'Mensual', value: 'monthly' },
    { label: 'Anual', value: 'annual' }
];

const CURRENCY_OPTIONS = [
    { label: 'CRC (₡)', value: 'CRC' },
    { label: 'USD ($)', value: 'USD' }
];

export default class CalculatorInputForm extends LightningElement {
    @track country = 'CR';
    @track positionType = 'salaried';
    @track grossSalary = '';
    @track period = 'monthly';
    @track exchangeRate = DEFAULT_EXCHANGE_RATE;
    @track inputCurrency = 'CRC';
    @track validationError = '';

    get countryOptions() {
        return COUNTRY_OPTIONS;
    }

    get positionTypeOptions() {
        return POSITION_TYPE_OPTIONS;
    }

    get periodOptions() {
        return PERIOD_OPTIONS;
    }

    get currencyOptions() {
        return CURRENCY_OPTIONS;
    }

    get hasValidationError() {
        return !!this.validationError;
    }

    get showExchangeRate() {
        // Always show exchange rate — needed for displaying amounts in both currencies
        return true;
    }

    handleCountryChange(event) {
        this.country = event.detail.value;
        // Reset currency to country default
        this.inputCurrency = this.country === 'CR' ? 'CRC' : 'USD';
        this.validationError = '';
    }

    handlePositionTypeChange(event) {
        this.positionType = event.detail.value;
    }

    handlePeriodChange(event) {
        this.period = event.detail.value;
    }

    handleCurrencyChange(event) {
        this.inputCurrency = event.detail.value;
    }

    handleGrossSalaryChange(event) {
        this.grossSalary = event.detail.value;
        this.validationError = '';
    }

    handleExchangeRateChange(event) {
        this.exchangeRate = parseFloat(event.detail.value) || DEFAULT_EXCHANGE_RATE;
    }

    handleCalculate() {
        // Validate required fields
        if (!this.grossSalary || parseFloat(this.grossSalary) <= 0) {
            this.validationError = 'Por favor ingresá un salario bruto válido (mayor a 0).';
            return;
        }

        if (!this.exchangeRate || this.exchangeRate <= 0) {
            this.validationError = 'Por favor ingresá un tipo de cambio válido.';
            return;
        }

        this.validationError = '';

        const detail = {
            country: this.country,
            positionType: this.positionType,
            grossSalary: parseFloat(this.grossSalary),
            period: this.period,
            exchangeRate: parseFloat(this.exchangeRate) || DEFAULT_EXCHANGE_RATE,
            inputCurrency: this.inputCurrency
        };

        this.dispatchEvent(new CustomEvent('calculate', { detail, bubbles: true, composed: false }));
    }
}
