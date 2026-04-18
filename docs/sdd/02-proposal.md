# Proposal: Salary Calculator LWC

## Intent

Build a pure client-side Salesforce LWC salary calculator that computes net take-home pay for 4 employment scenarios across Costa Rica and USA (Orlando, FL). No Apex. Deployable to any Salesforce org.

## Scope

### In Scope
- 1 container LWC: `salaryCalculator` — owns state, routes scenarios, calls engines
- 4 presentational LWCs: `calculatorInputForm`, `deductionCard`, `taxBracketTable`, `salarySummary`
- 4 JS utility modules in `c/salaryUtils`: `crSalaryEngine`, `usaSalaryEngine`, `taxBracketEngine`, `currencyUtils`
- 4 calculation scenarios: CR Salaried, CR Freelance, USA Freelance (1099/LLC), USA Salaried (W-2)
- Progressive tax bracket table with per-range amounts and total row
- Currency conversion CRC ↔ USD via manual exchange rate input
- SLDS card-based layout matching reference screenshots

### Out of Scope
- Apex classes or server-side logic
- Live exchange rate API integration
- USA LLC S-Corp election optimization (v2)
- CCSS patronal (employer portion for salaried employees)
- Multi-user or persistence (Salesforce records)
- Mobile-first optimization beyond SLDS responsive grid

## Capabilities

### New Capabilities
- `salary-calculator-ui`: Input form + container orchestration + scenario routing and result display
- `deduction-display`: Reusable deduction card rendering label, rate %, and CRC/USD amount
- `tax-bracket-display`: Progressive bracket table with per-bracket breakdown and totals
- `cr-salary-engine`: CCSS + income tax calculations for CR Salaried and CR Freelance
- `usa-salary-engine`: SE tax, SS, Medicare, and federal income tax for USA Salaried and USA Freelance
- `currency-conversion`: CRC ↔ USD conversion with configurable exchange rate

### Modified Capabilities
- None (greenfield project)

## Approach

Container/Presentational pattern. The `salaryCalculator` container owns all reactive state. `calculatorInputForm` fires a single `calculate` CustomEvent with `{ country, positionType, grossSalary, period, exchangeRate }`. Container routes to the appropriate engine (CR vs USA, salaried vs freelance), stores result, and passes slices down to dumb presentational children via `@api`. Tax engines are pure JS functions (no side effects) — data-driven bracket configs make year updates trivial. `lwc:if` (API v59+) for conditional rendering; fallback to `if:true` for older orgs.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `force-app/main/default/lwc/salaryCalculator/` | New | Container component — state, routing, engine dispatch |
| `force-app/main/default/lwc/calculatorInputForm/` | New | Input form — gross salary, country, period, exchange rate |
| `force-app/main/default/lwc/deductionCard/` | New | Reusable card — label, icon, rate %, CRC/USD amount |
| `force-app/main/default/lwc/taxBracketTable/` | New | Progressive bracket table with totals footer |
| `force-app/main/default/lwc/salarySummary/` | New | Net salary summary in both currencies |
| `force-app/main/default/lwc/salaryUtils/` | New | 4 service modules — CR engine, USA engine, bracket engine, currency utils |
| `force-app/main/default/lwc/salaryUtils/crSalaryEngine.js` | New | CR CCSS + income tax — salaried and freelance |
| `force-app/main/default/lwc/salaryUtils/usaSalaryEngine.js` | New | USA SS, Medicare, federal tax — W-2 and 1099 |
| `force-app/main/default/lwc/salaryUtils/taxBracketEngine.js` | New | Generic progressive bracket calculator |
| `force-app/main/default/lwc/salaryUtils/currencyUtils.js` | New | CRC ↔ USD conversion helpers |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| CCSS independent rate (~26.17%) is an estimate | Med | Label as "Estimado" in UI; add disclaimer tooltip |
| USA LLC modeled same as 1099 (no S-Corp) | Low | Show disclaimer; defer S-Corp to v2 |
| 2026 US federal brackets are projected | Low | Externalize as config object; easy to update |
| `lwc:if` vs `if:true` org API version mismatch | Low | Default to `if:true` for compatibility; document assumption |
| Exchange rate staleness (manual input) | Low | Default to ~500 CRC/USD with "referencial" label |

## Rollback Plan

Greenfield — no existing components to break. Rollback = delete the 5 LWC folders and `salaryUtils/` directory. No org metadata is modified. No Apex, no objects, no flows. Safe to deploy and undeploy independently.

## Dependencies

- Salesforce org with LWC support (API v55+ minimum; v59+ for `lwc:if`)
- SLDS available (standard in any Salesforce org)
- Reference screenshots in `Images/` directory for UI alignment
- 2026 CCSS rate confirmation from official source (risk item)

## Success Criteria

- [ ] All 4 scenarios produce numerically correct net salary calculations
- [ ] Tax bracket table renders all ranges with per-bracket amounts and grand total
- [ ] Currency conversion CRC ↔ USD works in both directions with user-supplied rate
- [ ] UI layout matches card-based reference screenshots (icons, labels, percentages, amounts)
- [ ] CCSS and tax estimates labeled with "estimado" disclaimer where applicable
- [ ] Component deploys to a scratch org without errors
- [ ] Pure JS engines are unit-testable (input → output, no DOM dependency)
