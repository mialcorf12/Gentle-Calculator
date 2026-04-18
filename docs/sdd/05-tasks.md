# Tasks: Salary Calculator LWC

## Phase 1: Project Scaffold

- [x] 1.1 Create `sfdx-project.json` with `sourceApiVersion: "59.0"` and namespace `""`
- [x] 1.2 Create `force-app/main/default/lwc/.eslintrc.json` with LWC Jest baseline rules
- [x] 1.3 Create `package.json` with `@salesforce/sfdx-lwc-jest` dev dependency + `test` script
- [x] 1.4 Create `jest.config.js` pointing to `@salesforce/sfdx-lwc-jest/jest-preset`
- [x] 1.5 Create `force-app/main/default/lwc/salaryUtils/` directory (empty placeholder `README.md`)

## Phase 2: Pure Utility Modules

- [x] 2.1 Create `salaryUtils/taxBracketEngine.js` — export `applyProgressiveBrackets(income, brackets[])` returning `{ breakdown[], totalTax }`; each bracket entry: `{ floor, ceiling, rate, taxableInRange, taxAmount }`
- [x] 2.2 SKIPPED — Jest test files not created per user instruction
- [x] 2.3 Create `salaryUtils/currencyUtils.js` — export `crcToUSD`, `usdToCRC` (round to 2 decimals, guard division by zero), `formatCRC`, `formatUSD` using `Intl.NumberFormat`, `DEFAULT_EXCHANGE_RATE = 500`
- [x] 2.4 SKIPPED — Jest test files not created per user instruction

## Phase 3: Country Engines

- [x] 3.1 Create `salaryUtils/crSalaryEngine.js` — export `calculateCRSalaried(grossMonthlyCRC)`: CCSS (SEM 5.50%, IVM 4.17%, LPT 1.00%), then call `applyProgressiveBrackets` on `gross - ccssTotal` with 2026 monthly brackets (0%/10%/15%/20%/25%), return full result shape
- [x] 3.2 Create `salaryUtils/crSalaryEngine.js` (same file) — export `calculateCRFreelance(grossAnnualCRC)`: CCSS 14.28% flagged `isEstimate: true`, then annual brackets (0%/10%/15%/20%/25%), return result shape
- [x] 3.3 SKIPPED — Jest test files not created per user instruction
- [x] 3.4 Create `salaryUtils/usaSalaryEngine.js` — export `calculateUSAW2(grossAnnualUSD)`: SS 6.2% capped at $176,100, Medicare 1.45%, Additional Medicare 0.9% above $200k, standard deduction $15,000, federal brackets via `applyProgressiveBrackets`, FL state tax always 0
- [x] 3.5 Create `salaryUtils/usaSalaryEngine.js` (same file) — export `calculateUSA1099(grossAnnualUSD)`: SE tax 15.3% on 92.35% net earnings (SS portion capped), deduct 50% SE tax + $15,000 from AGI, then federal brackets; result includes `llcNote` string
- [x] 3.6 SKIPPED — Jest test files not created per user instruction

## Phase 4: Presentational LWCs

- [x] 4.1 Create `deductionCard/deductionCard.js|html|css|js-meta.xml` — `@api label, rate, amountCRC, amountUSD, isEstimate`; renders "Estimado" badge when `isEstimate=true`; `isExposed: false`
- [x] 4.2 Create `taxBracketTable/taxBracketTable.js|html|css|js-meta.xml` — `@api brackets[], currency, title`; `<table class="slds-table">` with one row per bracket + bold TOTAL footer row; brackets with taxable=0 still render; `isExposed: false`
- [x] 4.3 Create `salarySummary/salarySummary.js|html|css|js-meta.xml` — `@api netSalaryCRC, netSalaryUSD, grossSalaryCRC, totalDeductionsCRC`; `isExposed: false`
- [x] 4.4 Create `calculatorInputForm/calculatorInputForm.js|html|js-meta.xml` — comboboxes for country (CR|USA) and positionType (salaried|freelance), `lightning-input` for grossSalary and exchangeRate (default `DEFAULT_EXCHANGE_RATE`), required field validation, fires `CustomEvent('calculate', { detail: { country, positionType, grossSalary, period, exchangeRate } })`; `isExposed: false`

## Phase 5: Container LWC

- [x] 5.1 Create `salaryCalculator/salaryCalculator.js` — `@track` state: `result`, `scenario`, `showResults`; handle `calculate` event: normalize period (annual÷12 for CR, monthly×12 for USA), route to correct engine, store result
- [x] 5.2 Create `salaryCalculator/salaryCalculator.html` — conditional rendering via `if:true`/`if:false`: CR Salaried → N deductionCards + taxBracketTable (monthly) + salarySummary; CR Freelance → 1 deductionCard (estimate) + taxBracketTable (annual) + salarySummary; USA W2 → SS card + Medicare card + federal taxBracketTable + salarySummary; USA 1099 → SE card + federal taxBracketTable + LLC disclaimer text + salarySummary
- [x] 5.3 Create `salaryCalculator/salaryCalculator.js-meta.xml` — `isExposed: true`, targets: `lightning__AppPage, lightning__RecordPage, lightning__HomePage`
- [x] 5.4 Add country change reset logic — when `country` in event differs from stored scenario country, clear `result` and `showResults` before recalculating

## Phase 6: Integration Tests (SKIPPED per user instruction)

- [x] 6.1 SKIPPED — Jest test files not created
- [x] 6.2 SKIPPED — Jest test files not created
- [x] 6.3 SKIPPED — Jest test files not created
