## Exploration: salary-calculator-lwc

### Current State
Greenfield project — no existing code. The working directory (`/Users/miguelalbertocorderofernandez/Documents/Kiro/Gentle-Calculator`) contains only reference assets:
- `Images/Screenshot 2026-04-17 at 5.20.39 PM.png` — UI mockup showing card-based deduction breakdown
- `Images/Screenshot 2026-04-17 at 5.20.48 PM.png` — UI mockup showing tax bracket table
- `Initial Prompt.txt` — original requirements in Spanish

No `sfdx-project.json`, no `package.json`, no LWC components exist yet.

---

### Domain Model — 4 Scenarios

**Scenario 1: CR Asalariado**
- Inputs: Gross salary (CRC or USD), payment period (monthly/annual → normalize to monthly)
- Deductions:
  - CCSS Employee: SEM 5.50% + IVM 4.17% + LPT 1.00% = 10.67%
  - Income tax: progressive brackets (monthly) — show ALL brackets with amount per bracket + total
- Monthly tax brackets (2026):
  - 0% on ≤ ₡929,000
  - 10% on ₡929,001–₡1,363,000
  - 15% on ₡1,363,001–₡2,392,000
  - 20% on ₡2,392,001–₡4,783,000
  - 25% on > ₡4,783,000
- Output: Net salary (CRC + USD), CCSS cards per component, tax bracket table + total

**Scenario 2: CR Freelance**
- Inputs: Same as Scenario 1
- Deductions:
  - CCSS Independent (Trabajador Independiente): both employer + employee portions ≈ 26.17%
    - SEM employer 9.25% + employee 5.50% = 14.75%
    - IVM employer 5.75% + employee 4.17% = 9.92%
    - LPT employee 1.00% + (employer 0.50%) = 1.50%
    - Note: exact independent rate may vary; use ≈26.17% as estimate
  - Income tax: annual brackets (Personas Físicas con Actividades Lucrativas):
    - 0% on ≤ ₡6,244,000
    - 10% on ₡6,244,001–₡8,329,000
    - 15% on ₡8,329,001–₡10,414,000
    - 20% on ₡10,414,001–₡20,872,000
    - 25% on > ₡20,872,000
- Output: Net salary (CRC + USD), CCSS estimate card, tax bracket table (annual) + total

**Scenario 3: USA Freelance (1099 vs LLC)**
- Inputs: Gross salary (USD), payment period
- 1099 Contractor:
  - Self-employment tax: 15.3% (SS 12.4% + Medicare 2.9%) on net self-employment income
  - Federal income tax: 2026 brackets (single filer)
  - SE tax deduction: can deduct 50% of SE tax from income
  - No state income tax (Orlando, FL)
- LLC (Single-member, taxed as sole proprietor by default):
  - Same SE tax as 1099 (pass-through)
  - Can elect S-Corp treatment above ~$60k to save on SE tax
  - Business expense deductions possible
  - Note: LLC itself doesn't change federal tax classification for single-member
- 2026 Federal brackets (MFJ/Single — use single):
  - 10% on $0–$11,925
  - 12% on $11,926–$48,475
  - 22% on $48,476–$103,350
  - 24% on $103,351–$197,300
  - 32% on $197,301–$250,525
  - 35% on $250,526–$626,350
  - 37% on > $626,350
- Output: Net salary, SE tax estimate, federal tax estimate — shown for both 1099 and LLC

**Scenario 4: USA Asalariado (W-2, Orlando FL)**
- Inputs: Gross salary (USD), payment period
- Deductions:
  - Social Security: 6.2% on wages up to $176,100 (2026 wage base)
  - Medicare: 1.45% (+ 0.9% Additional Medicare on wages > $200k)
  - Federal income tax: same brackets as above (withholding approximation)
  - No Florida state income tax
- Output: Net salary, SS card, Medicare card, federal tax estimate

---

### Component Architecture

#### Recommended Structure (Container/Presentational)

```
force-app/main/default/lwc/
├── salaryCalculator/           ← CONTAINER (smart)
│   ├── salaryCalculator.html
│   ├── salaryCalculator.js     ← orchestrates state, receives input events
│   └── salaryCalculator.js-meta.xml
│
├── calculatorInputForm/        ← PRESENTATIONAL (dumb)
│   ├── calculatorInputForm.html
│   ├── calculatorInputForm.js  ← fires 'calculate' event with input data
│   └── calculatorInputForm.js-meta.xml
│
├── deductionCard/              ← PRESENTATIONAL (reusable)
│   ├── deductionCard.html      ← icon + label + rate + amount
│   ├── deductionCard.js        ← @api: label, rate, amount, iconName
│   └── deductionCard.js-meta.xml
│
├── taxBracketTable/            ← PRESENTATIONAL (reusable)
│   ├── taxBracketTable.html    ← renders bracket rows + total
│   ├── taxBracketTable.js      ← @api: brackets (array), currency
│   └── taxBracketTable.js-meta.xml
│
├── salarySummary/              ← PRESENTATIONAL (reusable)
│   ├── salarySummary.html      ← net salary in CRC + USD, totals card
│   ├── salarySummary.js        ← @api: netSalary, totalDeductions, currency
│   └── salarySummary.js-meta.xml
│
└── salaryUtils/                ← SERVICE MODULE (no template, pure JS)
    ├── crSalaryEngine.js       ← CR tax/CCSS calculations
    ├── usaSalaryEngine.js      ← USA tax/SS calculations
    ├── taxBracketEngine.js     ← generic progressive bracket calculator
    └── currencyUtils.js        ← CRC ↔ USD conversion
```

#### Data Flow

```
calculatorInputForm
  → fires CustomEvent('calculate', { detail: { country, grossSalary, period, positionType, exchangeRate } })
    ↓
salaryCalculator (container)
  → receives event
  → calls salaryUtils engine based on country + positionType
  → stores result in reactive properties
  → passes result down to:
    ├── deductionCard (×N)
    ├── taxBracketTable
    └── salarySummary
```

No Apex. No @wire adapters. Pure client-side. No LMS needed (single page).

---

### Shared Service Modules (salaryUtils/)

LWC supports ES6 service modules (no `extends LightningElement`, no template).
Import pattern: `import { calculateCRSalary } from 'c/salaryUtils'`

**crSalaryEngine.js** exports:
```javascript
export function calculateCRAsalariado(grossMonthlyCRC) → {
  ccss: { sem, ivm, lpt, total },
  taxBrackets: [{ range, rate, taxable, amount }],
  totalTax,
  netSalary
}

export function calculateCRFreelance(grossAnnualCRC) → {
  ccssIndependent: { amount, rate },
  taxBrackets: [{ range, rate, taxable, amount }],
  totalTax,
  netSalary
}
```

**usaSalaryEngine.js** exports:
```javascript
export function calculateUSAW2(grossAnnualUSD) → {
  socialSecurity: { amount, rate, wageBase },
  medicare: { amount, rate },
  federalTax: { brackets: [...], total },
  netSalary
}

export function calculateUSA1099(grossAnnualUSD) → {
  selfEmploymentTax: { amount, rate },
  federalTax: { brackets: [...], total },
  netSalary
}

export function calculateUSALLC(grossAnnualUSD) → {
  // Same as 1099 for single-member LLC (sole prop default)
  // Note: S-Corp election not modeled (out of scope for v1)
  selfEmploymentTax: { amount, rate },
  federalTax: { brackets: [...], total },
  netSalary
}
```

**taxBracketEngine.js** (generic, country-agnostic):
```javascript
export function applyProgressiveBrackets(income, brackets) → {
  // brackets: [{ floor, ceiling, rate }]
  // returns: [{ floor, ceiling, rate, taxable, amount }] + totalTax
}
```

**currencyUtils.js**:
```javascript
export function crcToUSD(amountCRC, exchangeRate) → number
export function usdToCRC(amountUSD, exchangeRate) → number
```

---

### Currency Handling

**Decision: Manual exchange rate input (no external API)**
- User provides exchange rate in the input form
- Default: ~500 CRC/USD (approximate 2026 rate, user can override)
- For USA scenarios: all amounts in USD only
- For CR scenarios: display both CRC and USD using provided rate

Rationale: Salesforce LWC cannot call external APIs directly without Apex + Named Credentials. Pure client-side constraint means no live rate fetch. Manual input is the correct approach.

---

### SLDS Components to Use

| UI Element | SLDS/Base Component |
|---|---|
| Main card wrapper | `lightning-card` |
| Deduction cards | `lightning-card` + SLDS utility classes |
| Input fields | `lightning-input` (type="number") |
| Country selector | `lightning-combobox` |
| Period selector | `lightning-combobox` |
| Position type | `lightning-radio-group` |
| Tax bracket table | `lightning-datatable` OR custom HTML `<table class="slds-table">` |
| Currency display | `lightning-formatted-number` |
| Icon on cards | `lightning-icon` |
| Layout grid | SLDS grid `slds-grid slds-gutters` |
| Responsive columns | `slds-col slds-size_1-of-1 slds-medium-size_1-of-3` |

**Tax bracket table**: prefer custom `<table class="slds-table slds-table_bordered">` over `lightning-datatable` — gives full control over row styling and totals row.

---

### Approaches Compared

#### Approach A: Monolithic single component
- Pros: Simple to start, no event wiring
- Cons: Unmaintainable, untestable, violates SRP, cannot reuse deduction cards
- Effort: Low initially, High long-term
- ❌ Rejected

#### Approach B: Container + presentational split (RECOMMENDED)
- Pros: Testable units, reusable cards, clear data flow, follows architect conventions, each component has one job
- Cons: More files upfront, requires event wiring discipline
- Effort: Medium
- ✅ Recommended

#### Approach C: Apex-based calculations
- Pros: Server-side validation, cacheable, audit trail
- Cons: Over-engineered for pure math, adds latency, requires Apex deployment, fails pure client-side constraint
- Effort: High
- ❌ Rejected

#### Approach D: Single utility file vs. split by country
- Split by country (crSalaryEngine.js + usaSalaryEngine.js) wins over one giant file
- Pros: Tree-shakeable, independently testable, clearer responsibility
- Effort: Same

---

### Scenario Routing Strategy

Container component handles scenario routing via a computed getter:

```javascript
get currentScenario() {
  const { country, positionType } = this.inputs;
  if (country === 'CR' && positionType === 'salaried') return 'CR_SALARIED';
  if (country === 'CR' && positionType === 'freelance') return 'CR_FREELANCE';
  if (country === 'USA' && positionType === 'salaried') return 'USA_SALARIED';
  if (country === 'USA' && positionType === 'freelance') return 'USA_FREELANCE';
  return null;
}
```

Template uses `if:true` / `if:false` conditionals (or `lwc:if` in API 59+) to show/hide scenario-specific result sections. Each scenario renders different sets of deductionCards and taxBracketTables.

---

### Period Normalization

All engines work in a canonical period. Decision:
- **CR engines**: work in MONTHLY amounts (CCSS and income tax computed monthly)
- **USA engines**: work in ANNUAL amounts (SE tax and federal brackets are annual)
- Container normalizes: if user selects "Annual" for CR → divide by 12 before calling engine
- Display shows both monthly and annual in summary

---

### CCSS Independent Rate — Research Note

The official CCSS rate for Trabajadores Independientes (2026) varies by income tier. The simplified estimate used:
- Total ≈ 26.17% (using employer + employee combined rates)
- This is an ESTIMATE — the UI must label it clearly as "Estimado CCSS (trabajador independiente)"
- A disclaimer/note in the UI is recommended

---

### Risks

1. **CCSS independent worker rate accuracy**: The exact rate for independent workers depends on CCSS income category declarations. The 26.17% composite is an approximation. **Mitigation**: Label as "estimado", add tooltip/note, link to official source.

2. **USA LLC tax treatment oversimplification**: Single-member LLC defaults to sole proprietor (same as 1099 for SE tax). S-Corp election optimization (paying yourself a "reasonable salary" to reduce SE tax) is a common real-world strategy but complex to model. **Mitigation**: V1 shows same result as 1099 with a disclaimer; S-Corp modeling is a v2 feature.

3. **Exchange rate staleness**: Manual entry means user must know the current rate. **Mitigation**: Show default rate with "Tipo de cambio referencial" label and date; add "update" button UX hint.

4. **LWC `if:true` vs `lwc:if` API version**: `lwc:if` was introduced in API version 59 (Summer '23). Older orgs may require `if:true={condition}`. Must check target org API version. **Mitigation**: Use `if:true` for maximum compatibility; document the API version assumption.

5. **2026 US Federal tax bracket confirmation**: The brackets listed use projected 2026 values (IRS inflation adjustment). These should be verified against IRS Rev. Proc. 2025-xx before finalizing. **Mitigation**: Externalize brackets as a config object (not hardcoded in logic), making updates trivial.

6. **Mobile/narrow viewport in Salesforce**: SLDS grid responds, but `lightning-datatable` can be problematic on mobile. **Mitigation**: Use custom `<table class="slds-table">` for bracket display — gives full control.

---

### Recommended Approach

**Container/Presentational split with shared JS utility modules.**

1. One `salaryCalculator` container — owns all state, routes between scenarios, calls engines
2. One `calculatorInputForm` — fires a single `calculate` custom event with all inputs
3. One reusable `deductionCard` — renders any labeled deduction (CCSS, taxes, SS)
4. One reusable `taxBracketTable` — renders progressive bracket rows + total footer
5. One `salarySummary` — shows net salary in both currencies + deduction totals
6. Three service modules: `crSalaryEngine`, `usaSalaryEngine`, `taxBracketEngine` (generic), `currencyUtils`

This architecture is:
- Testable: each engine is a pure function (input → output), trivially unit-testable with Jest
- Maintainable: adding a new country = new engine file + new case in container
- SLDS-compliant: every UI element uses base Lightning components
- Performant: no server calls, sub-millisecond calculations
- Extensible: bracket tables are data-driven — updating 2027 brackets = update config object only

### Ready for Proposal
Yes. Requirements are well-defined, architecture is clear, risks are identified and mitigated. Next phase: `sdd-propose` to formalize scope and rollback plan, then `sdd-spec` for detailed scenarios.
