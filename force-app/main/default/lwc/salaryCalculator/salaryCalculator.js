import { LightningElement, track } from 'lwc';
import {
    calculateCRSalaried,
    calculateCRFreelance,
    calculateUSAW2,
    calculateUSA1099,
    crcToUSD,
    usdToCRC,
    DEFAULT_EXCHANGE_RATE
} from 'c/salaryUtils';

// Scenario keys — used for conditional rendering
const SCENARIO = {
    CR_SALARIED:  'CR_SALARIED',
    CR_FREELANCE: 'CR_FREELANCE',
    USA_W2:       'USA_W2',
    USA_1099:     'USA_1099'
};

export default class SalaryCalculator extends LightningElement {
    // -----------------------------------------------------------------------
    // Reactive state — ALL owned by the container
    // -----------------------------------------------------------------------
    @track result      = null;   // Result from the active engine
    @track scenario    = null;   // One of the SCENARIO keys
    @track showResults = false;  // Toggle results section visibility
    @track exchangeRate = DEFAULT_EXCHANGE_RATE;
    @track lastCountry  = null;  // Detect country change for reset

    // -----------------------------------------------------------------------
    // Derived getters — scenario flags for if:true / if:false
    // -----------------------------------------------------------------------
    get isCRSalaried()  { return this.scenario === SCENARIO.CR_SALARIED; }
    get isCRFreelance() { return this.scenario === SCENARIO.CR_FREELANCE; }
    get isUSAW2()       { return this.scenario === SCENARIO.USA_W2; }
    get isUSA1099()     { return this.scenario === SCENARIO.USA_1099; }
    get isCR()          { return this.isCRSalaried || this.isCRFreelance; }
    get isUSA()         { return this.isUSAW2 || this.isUSA1099; }

    // -----------------------------------------------------------------------
    // CR Salaried — card data
    // -----------------------------------------------------------------------
    get crSalaryCards() {
        if (!this.result || !this.isCRSalaried) return [];
        const { ccss, grossSalary } = this.result;
        const er = this.exchangeRate;
        return [
            {
                key: 'sem',
                label: 'SEM — Enfermedad y Maternidad',
                rate: '5.50%',
                iconName: 'utility:heart',
                amountCRC: ccss.sem,
                amountUSD: crcToUSD(ccss.sem, er),
                isEstimate: false
            },
            {
                key: 'ivm',
                label: 'IVM — Invalidez, Vejez y Muerte',
                rate: '4.17%',
                iconName: 'utility:shield',
                amountCRC: ccss.ivm,
                amountUSD: crcToUSD(ccss.ivm, er),
                isEstimate: false
            },
            {
                key: 'lpt',
                label: 'LPT — Ley de Protección al Trabajador',
                rate: '1.00%',
                iconName: 'utility:case',
                amountCRC: ccss.lpt,
                amountUSD: crcToUSD(ccss.lpt, er),
                isEstimate: false
            },
            {
                key: 'tax',
                label: 'Impuesto sobre la Renta',
                rate: 'Progresivo',
                iconName: 'utility:announcement',
                amountCRC: this.result.totalTax,
                amountUSD: crcToUSD(this.result.totalTax, er),
                isEstimate: false
            }
        ];
    }

    get crSalarySummary() {
        if (!this.result || !this.isCRSalaried) return {};
        const { netSalary, grossSalary, totalDeductions } = this.result;
        return {
            netSalaryCRC: netSalary,
            netSalaryUSD: crcToUSD(netSalary, this.exchangeRate),
            grossSalaryCRC: grossSalary,
            totalDeductionsCRC: totalDeductions
        };
    }

    // -----------------------------------------------------------------------
    // CR Freelance — card data
    // -----------------------------------------------------------------------
    get crFreelanceCards() {
        if (!this.result || !this.isCRFreelance) return [];
        const { ccssIndependent } = this.result;
        const er = this.exchangeRate;
        return [
            {
                key: 'ccss-ind',
                label: 'CCSS — Trabajador Independiente',
                rate: '14.28% (estimado)',
                iconName: 'utility:heart',
                amountCRC: ccssIndependent.amount,
                amountUSD: crcToUSD(ccssIndependent.amount, er),
                isEstimate: true
            },
            {
                key: 'tax',
                label: 'Impuesto sobre la Renta (Anual)',
                rate: 'Progresivo',
                iconName: 'utility:announcement',
                amountCRC: this.result.totalTax,
                amountUSD: crcToUSD(this.result.totalTax, er),
                isEstimate: false
            }
        ];
    }

    get crFreelanceSummary() {
        if (!this.result || !this.isCRFreelance) return {};
        const { netSalary, grossSalary, totalDeductions } = this.result;
        return {
            netSalaryCRC: netSalary,
            netSalaryUSD: crcToUSD(netSalary, this.exchangeRate),
            grossSalaryCRC: grossSalary,
            totalDeductionsCRC: totalDeductions
        };
    }

    // -----------------------------------------------------------------------
    // USA W-2 — card data
    // -----------------------------------------------------------------------
    get usaW2Cards() {
        if (!this.result || !this.isUSAW2) return [];
        const { socialSecurity, medicare, additionalMedicare, federalTax } = this.result;
        const er = this.exchangeRate;

        const cards = [
            {
                key: 'ss',
                label: `Seguro Social (W-2)${socialSecurity.wageBaseCapped ? ' — Tope aplicado' : ''}`,
                rate: '6.20%',
                iconName: 'utility:shield',
                amountCRC: usdToCRC(socialSecurity.amount, er),
                amountUSD: socialSecurity.amount,
                isEstimate: false
            },
            {
                key: 'medicare',
                label: 'Medicare',
                rate: '1.45%',
                iconName: 'utility:heart',
                amountCRC: usdToCRC(medicare.amount, er),
                amountUSD: medicare.amount,
                isEstimate: false
            }
        ];

        if (additionalMedicare.amount > 0) {
            cards.push({
                key: 'addl-medicare',
                label: 'Medicare Adicional (>$200k)',
                rate: '0.90%',
                iconName: 'utility:warning',
                amountCRC: usdToCRC(additionalMedicare.amount, er),
                amountUSD: additionalMedicare.amount,
                isEstimate: false
            });
        }

        cards.push({
            key: 'federal-tax',
            label: 'Impuesto Federal (single)',
            rate: 'Progresivo',
            iconName: 'utility:announcement',
            amountCRC: usdToCRC(federalTax.total, er),
            amountUSD: federalTax.total,
            isEstimate: false
        });

        return cards;
    }

    get usaW2Summary() {
        if (!this.result || !this.isUSAW2) return {};
        const { netSalary, grossSalary, totalDeductions } = this.result;
        const er = this.exchangeRate;
        return {
            netSalaryCRC: usdToCRC(netSalary, er),
            netSalaryUSD: netSalary,
            grossSalaryCRC: usdToCRC(grossSalary, er),
            totalDeductionsCRC: usdToCRC(totalDeductions, er)
        };
    }

    // -----------------------------------------------------------------------
    // USA 1099 — card data
    // -----------------------------------------------------------------------
    get usa1099Cards() {
        if (!this.result || !this.isUSA1099) return [];
        const { selfEmploymentTax, federalTax } = this.result;
        const er = this.exchangeRate;
        return [
            {
                key: 'se-tax',
                label: 'Impuesto por Cuenta Propia (SE Tax)',
                rate: '15.30% sobre 92.35%',
                iconName: 'utility:money',
                amountCRC: usdToCRC(selfEmploymentTax.total, er),
                amountUSD: selfEmploymentTax.total,
                isEstimate: false
            },
            {
                key: 'federal-tax',
                label: 'Impuesto Federal (single)',
                rate: 'Progresivo',
                iconName: 'utility:announcement',
                amountCRC: usdToCRC(federalTax.total, er),
                amountUSD: federalTax.total,
                isEstimate: false
            }
        ];
    }

    get usa1099Summary() {
        if (!this.result || !this.isUSA1099) return {};
        const { netSalary, grossSalary, totalDeductions } = this.result;
        const er = this.exchangeRate;
        return {
            netSalaryCRC: usdToCRC(netSalary, er),
            netSalaryUSD: netSalary,
            grossSalaryCRC: usdToCRC(grossSalary, er),
            totalDeductionsCRC: usdToCRC(totalDeductions, er)
        };
    }

    get usa1099Note() {
        return this.result ? this.result.llcNote : '';
    }

    // -----------------------------------------------------------------------
    // Tax bracket getters
    // -----------------------------------------------------------------------
    get taxBracketsForCR() {
        if (!this.result || !this.isCR) return [];
        return this.result.taxBrackets || [];
    }

    get taxBracketsForUSAW2() {
        if (!this.result || !this.isUSAW2) return [];
        return this.result.federalTax ? this.result.federalTax.breakdown : [];
    }

    get taxBracketsForUSA1099() {
        if (!this.result || !this.isUSA1099) return [];
        return this.result.federalTax ? this.result.federalTax.breakdown : [];
    }

    get taxBracketCurrency() {
        return this.isCR ? 'CRC' : 'USD';
    }

    get crBracketTitle() {
        return this.isCRSalaried
            ? 'Tramos de Renta Mensual 2026'
            : 'Tramos de Renta Anual 2026 (Personas Físicas)';
    }

    // -----------------------------------------------------------------------
    // Event handler — calculate
    // -----------------------------------------------------------------------
    handleCalculate(event) {
        const { country, positionType, grossSalary, period, exchangeRate, inputCurrency } = event.detail;

        // Store exchange rate for display
        this.exchangeRate = exchangeRate || DEFAULT_EXCHANGE_RATE;

        // Task 5.4 — Country change resets previous results before recalculating
        if (this.lastCountry !== null && this.lastCountry !== country) {
            this.result = null;
            this.showResults = false;
        }
        this.lastCountry = country;

        // Normalize salary to the engine's required period
        let normalizedSalary = grossSalary;

        // Convert currency if needed
        if (country === 'CR' && inputCurrency === 'USD') {
            normalizedSalary = usdToCRC(grossSalary, exchangeRate);
        } else if (country === 'USA' && inputCurrency === 'CRC') {
            normalizedSalary = crcToUSD(grossSalary, exchangeRate);
        }

        // CR engines work monthly — normalize annual input ÷ 12
        if (country === 'CR' && positionType === 'salaried' && period === 'annual') {
            normalizedSalary = normalizedSalary / 12;
        }
        // CR freelance works on annual — normalize monthly × 12
        if (country === 'CR' && positionType === 'freelance' && period === 'monthly') {
            normalizedSalary = normalizedSalary * 12;
        }
        // USA engines work annually — normalize monthly × 12
        if (country === 'USA' && period === 'monthly') {
            normalizedSalary = normalizedSalary * 12;
        }

        // Route to the correct engine
        if (country === 'CR' && positionType === 'salaried') {
            this.result = calculateCRSalaried(normalizedSalary);
            this.scenario = SCENARIO.CR_SALARIED;
        } else if (country === 'CR' && positionType === 'freelance') {
            this.result = calculateCRFreelance(normalizedSalary);
            this.scenario = SCENARIO.CR_FREELANCE;
        } else if (country === 'USA' && positionType === 'salaried') {
            this.result = calculateUSAW2(normalizedSalary);
            this.scenario = SCENARIO.USA_W2;
        } else if (country === 'USA' && positionType === 'freelance') {
            this.result = calculateUSA1099(normalizedSalary);
            this.scenario = SCENARIO.USA_1099;
        }

        this.showResults = !!this.result;
    }
}
