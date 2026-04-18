# Design: Salary Calculator LWC

## Technical Approach

Container/Presentational LWC architecture. One smart container (`salaryCalculator`) owns all state and dispatches to pure-JS engine modules per scenario. Four dumb presentational children receive data via `@api` — zero upward data flow. A generic `taxBracketEngine` powers ALL progressive tax calculations (CR and USA), making bracket configs data-driven and trivially updatable. No Apex, no server calls, no LMS.

## Architecture Decisions

| # | Decision | Choice | Alternatives Rejected | Rationale |
|---|----------|--------|-----------------------|-----------|
| 1 | Component pattern | Container/Presentational split | Monolithic single LWC; Apex-driven | Testable, reusable cards, SRP, clear data flow |
| 2 | Engine separation | One file per country (`crSalaryEngine`, `usaSalaryEngine`) | Single utility file | Independent testing, tree-shakeable, clearer responsibility |
| 3 | Tax bracket engine | Generic `applyProgressiveBrackets(income, brackets[])` | Hardcoded per-country logic | Reused by CR and USA; year updates = config change only |
| 4 | Conditional rendering | `if:true` / `if:false` | `lwc:if` (API v59+) | Max compatibility across org API versions; document upgrade path |
| 5 | Tax bracket table | Custom `<table class="slds-table">` | `lightning-datatable` | Full control over totals row styling, mobile-friendly |
| 6 | Currency formatting | `Intl.NumberFormat` in `currencyUtils.js` | `lightning-formatted-number` | Consistent formatting in both template and JS; CRC needs custom config (₡, no decimals, space separator) |
| 7 | Period normalization | CR engines work monthly; USA engines work annually | Unified period | Matches how each country's tax brackets are officially defined |
| 8 | Event architecture | Single `CustomEvent('calculate')` from input form | Two-way binding / pub-sub | Unidirectional data flow; container is the single source of truth |
| 9 | Exchange rate | Manual input, default ~500 CRC/USD | API integration | LWC cannot call external APIs without Apex; pure client-side constraint |

## Data Flow

```
┌─────────────────────┐
│ calculatorInputForm  │  (presentational)
│  lightning-input ×3  │
│  lightning-combobox  │
└────────┬────────────┘
         │ CustomEvent('calculate')
         │ detail: { country, positionType, grossSalary, period, exchangeRate }
         ▼
┌─────────────────────────────────────────────────┐
│              salaryCalculator                     │  (container)
│                                                   │
│  1. Normalize period (annual↔monthly)             │
│  2. Route: country + positionType → engine call   │
│     ├─ CR+salaried  → crSalaryEngine.calcSalaried │
│     ├─ CR+freelance → crSalaryEngine.calcFreelance│
│     ├─ USA+salaried → usaSalaryEngine.calcW2      │
│     └─ USA+freelance→ usaSalaryEngine.calc1099    │
│  3. Store result in reactive @track properties     │
│  4. Pass slices down via @api                      │
└───┬──────────┬────────────────┬─────────────────┘
    │          │                │
    ▼          ▼                ▼
┌────────┐ ┌──────────────┐ ┌──────────────┐
│deduction│ │taxBracketTable│ │salarySummary │
│Card ×N  │ │              │ │              │
│@api:    │ │@api:         │ │@api:         │
│ label   │ │ brackets[]   │ │ netSalary    │
│ rate    │ │ currency     │ │ grossSalary  │
│ amount  │ │ title        │ │ totalDeduct  │
│ iconName│ │              │ │ crc/usd      │
└─────────┘ └──────────────┘ └──────────────┘
```

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `force-app/main/default/lwc/salaryCalculator/*` | Create | Container — state, scenario routing, engine dispatch, conditional rendering |
| `force-app/main/default/lwc/calculatorInputForm/*` | Create | Input form — comboboxes + number input, fires `calculate` event |
| `force-app/main/default/lwc/deductionCard/*` | Create | Reusable card — icon, label, rate %, amount (CRC+USD) |
| `force-app/main/default/lwc/taxBracketTable/*` | Create | Progressive bracket rows + bold totals footer row |
| `force-app/main/default/lwc/salarySummary/*` | Create | Net salary display — both currencies, total deductions |
| `force-app/main/default/lwc/salaryUtils/crSalaryEngine.js` | Create | CR CCSS (salaried 10.67%, independent ~26.17%) + progressive income tax |
| `force-app/main/default/lwc/salaryUtils/usaSalaryEngine.js` | Create | USA SS 6.2% (W-2), Medicare 1.45%, SE tax 15.3% (1099), federal brackets |
| `force-app/main/default/lwc/salaryUtils/taxBracketEngine.js` | Create | Generic `applyProgressiveBrackets(income, brackets[])` → per-range amounts + total |
| `force-app/main/default/lwc/salaryUtils/currencyUtils.js` | Create | `crcToUSD()`, `usdToCRC()`, `formatCRC()`, `formatUSD()` using `Intl.NumberFormat` |

**Totals**: 9 new files/modules, 0 modified, 0 deleted.

## Interfaces / Contracts

```javascript
// taxBracketEngine.js — THE core reusable contract
export function applyProgressiveBrackets(income, brackets) { }
// brackets: [{ floor: Number, ceiling: Number|Infinity, rate: Number }]
// returns: { breakdown: [{ floor, ceiling, rate, taxableInRange, taxAmount }], totalTax: Number }

// crSalaryEngine.js
export function calculateCRSalaried(grossMonthlyCRC) { }
// returns: { ccss: { sem, ivm, lpt, total, rate }, taxBrackets: breakdown[], totalTax, netSalary }

export function calculateCRFreelance(grossAnnualCRC) { }
// returns: { ccssIndependent: { amount, rate }, taxBrackets: breakdown[], totalTax, netSalary }

// usaSalaryEngine.js
export function calculateUSAW2(grossAnnualUSD) { }
// returns: { socialSecurity: { amount, rate }, medicare: { amount, rate }, federalTax: { brackets: breakdown[], total }, netSalary }

export function calculateUSA1099(grossAnnualUSD) { }
// returns: { selfEmploymentTax: { amount, rate, ssAmount, medicareAmount }, seTaxDeduction, federalTax: { brackets: breakdown[], total }, netSalary }

// currencyUtils.js
export function crcToUSD(amountCRC, rate) { }
export function usdToCRC(amountUSD, rate) { }
export function formatCRC(amount) { }  // → "₡ 1 234 567"
export function formatUSD(amount) { }  // → "$1,234.56"
```

## Testing Strategy

| Layer | What to Test | Approach |
|-------|-------------|----------|
| Unit | `taxBracketEngine` — progressive calculation correctness | Jest: known inputs → expected bracket breakdown + total |
| Unit | `crSalaryEngine` — CCSS rates, CR tax brackets | Jest: verify each scenario against hand-calculated values |
| Unit | `usaSalaryEngine` — SS cap, Medicare, SE tax, federal brackets | Jest: edge cases (above SS wage base, Additional Medicare >$200k) |
| Unit | `currencyUtils` — conversion + formatting | Jest: rounding, locale formatting, edge cases (0, negative) |
| Component | `calculatorInputForm` — event dispatch | `@salesforce/sfdx-lwc-jest`: simulate input, verify CustomEvent detail |
| Component | `salaryCalculator` — scenario routing | Jest: mock engines, verify correct engine called per scenario |
| Integration | Full calculate flow | Jest: input → container → engine → verify child `@api` props populated |

**Priority**: Unit tests on engines FIRST (pure functions, highest value). Component tests second.

## Migration / Rollout

No migration required. Greenfield project — deploy LWC bundle to scratch org. Rollback = delete the 6 LWC folders. No org metadata, objects, or flows affected.

## Meta XML Configuration

- `salaryCalculator.js-meta.xml`: `isExposed: true`, targets: `lightning__AppPage, lightning__RecordPage, lightning__HomePage`
- All child components: `isExposed: false` (internal use only, not draggable in App Builder)

## Open Questions

- [ ] Confirm 2026 CCSS independent worker rate — using ~26.17% estimate
- [ ] Verify 2026 US federal brackets against IRS Rev. Proc. 2025-xx publication
- [ ] Target org minimum API version — determines `if:true` vs `lwc:if` usage
