# Salary Calculator LWC — Specifications

## Capability 1: salary-calculator-ui

### Purpose
Container orchestration, input form, scenario routing, and conditional result rendering.

---

### Requirement: Input Form Collection

The system MUST collect all required inputs before triggering any calculation: country (CR | USA), position type (salaried | freelance), gross salary (positive number), payment period (monthly | annual), and exchange rate (CRC/USD, positive number, default 500).

#### Scenario: Valid inputs submitted — CR Salaried

- GIVEN user selects country=CR, positionType=salaried, grossSalary=4072680, period=monthly, exchangeRate=465
- WHEN user clicks "Calcular"
- THEN container fires calculation with scenario=CR_SALARIED and grossMonthlyCRC=4072680

#### Scenario: Annual period normalized before engine call

- GIVEN user selects country=CR, positionType=salaried, grossSalary=48872160, period=annual
- WHEN user clicks "Calcular"
- THEN container divides by 12 and calls CR engine with grossMonthlyCRC=4072680

#### Scenario: Missing required field blocks calculation

- GIVEN user has not entered grossSalary
- WHEN user clicks "Calcular"
- THEN form displays validation error and no engine is called

---

### Requirement: Scenario Routing

The container MUST route to the correct engine and result display based on country + positionType combination.

| country | positionType | Engine Called | Result Sections Shown |
|---------|-------------|--------------|----------------------|
| CR | salaried | crSalaryEngine.calculateCRAsalariado | CCSS cards + monthly tax bracket table + summary |
| CR | freelance | crSalaryEngine.calculateCRFreelance | CCSS estimate card + annual tax bracket table + summary |
| USA | salaried | usaSalaryEngine.calculateUSAW2 | SS card + Medicare card + federal tax table + summary |
| USA | freelance | usaSalaryEngine.calculateUSA1099 | SE tax card + federal tax table + 1099/LLC disclaimer + summary |

#### Scenario: Country change resets results

- GIVEN user has calculated a CR Salaried result
- WHEN user changes country to USA
- THEN previous result sections clear and no result is shown until next calculation

#### Scenario: USA Freelance shows LLC disclaimer

- GIVEN country=USA, positionType=freelance
- WHEN calculation completes
- THEN UI shows note: "LLC (single-member) is taxed identically to 1099 (pass-through). S-Corp election not modeled."

---

## Capability 2: deduction-display

### Purpose
Reusable presentational card rendering a single deduction line with label, rate, and amounts.

---

### Requirement: Deduction Card Rendering

The system MUST display each deduction as a card with: label (string), rate (percentage string, e.g. "5.50%"), amount in local currency (formatted), and amount in USD (formatted). The card MUST render correctly with any valid deduction data passed via @api props.

#### Scenario: CCSS SEM card renders correctly

- GIVEN label="SEM (Enfermedad y Maternidad)", rate="5.50%", amountCRC=223997.40, amountUSD=481.72, exchangeRate=465
- WHEN deductionCard renders
- THEN card shows label, "5.50%", "₡223,997.40", "$481.72"

#### Scenario: Zero-amount deduction renders as ₡0

- GIVEN amountCRC=0, rate="0%"
- WHEN deductionCard renders
- THEN card shows "₡0.00" and "$0.00" without errors

#### Scenario: CCSS Estimate card shows disclaimer badge

- GIVEN label="CCSS (Trabajador Independiente)", isEstimate=true
- WHEN deductionCard renders
- THEN card displays an "Estimado" badge or label next to the title

---

### Requirement: Amount Formatting

All monetary amounts MUST be formatted with thousand separators and 2 decimal places. CRC amounts MUST be prefixed with "₡". USD amounts MUST be prefixed with "$".

#### Scenario: Large CRC amount formatted correctly

- GIVEN amountCRC=3100939.04
- WHEN formatted
- THEN output is "₡3,100,939.04"

---

## Capability 3: tax-bracket-display

### Purpose
Renders a progressive tax bracket table showing per-bracket breakdown and grand total.

---

### Requirement: Tax Bracket Table Rendering

The system MUST render one row per bracket containing: range description, tax rate %, taxable amount in that bracket, and tax amount for that bracket. The table MUST include a TOTAL row summing all bracket tax amounts.

#### Scenario: CR Salaried bracket table — partial fill

- GIVEN brackets=[{range:"₡0–₡929,000", rate:"0%", taxable:929000, amount:0}, {range:"₡929,001–₡1,363,000", rate:"10%", taxable:434000, amount:43400}, {range:"₡1,363,001–₡2,392,000", rate:"15%", taxable:1029000, amount:154350}, {range:"₡2,392,001–₡4,783,000", rate:"20%", taxable:1680680, amount:336136}, {range:"Sobre ₡4,783,000", rate:"25%", taxable:0, amount:0}]
- WHEN taxBracketTable renders
- THEN table shows 5 data rows plus 1 TOTAL row with sum=₡533,886

#### Scenario: Bracket with zero taxable amount is still shown

- GIVEN a bracket where taxable=0 and amount=0
- WHEN table renders
- THEN that row is displayed with "₡0.00" values (not hidden)

#### Scenario: TOTAL row always appears at bottom

- GIVEN any valid brackets array with ≥1 bracket
- WHEN table renders
- THEN last row is labeled "TOTAL" with bold formatting and shows the sum of all bracket amounts

---

## Capability 4: cr-salary-engine

### Purpose
Pure JS calculation engine for Costa Rica — both salaried (asalariado) and freelance (trabajador independiente) scenarios.

---

### Requirement: CR Asalariado CCSS Deductions

The engine MUST compute CCSS employee deductions on gross monthly salary: SEM=5.50%, IVM=4.17%, LPT=1.00%. Total CCSS deduction=10.67%.

#### Scenario: Acceptance test — CR Salaried CCSS

- GIVEN grossMonthlyCRC=4072680
- WHEN calculateCRAsalariado is called
- THEN ccss.sem=223997.40, ccss.ivm=169830.76, ccss.lpt=40726.80, ccss.total=434554.96

---

### Requirement: CR Asalariado Income Tax

The engine MUST apply 2026 monthly progressive brackets to (gross - CCSS):

| Floor (CRC) | Ceiling (CRC) | Rate |
|-------------|--------------|------|
| 0 | 929,000 | 0% |
| 929,001 | 1,363,000 | 10% |
| 1,363,001 | 2,392,000 | 15% |
| 2,392,001 | 4,783,000 | 20% |
| 4,783,001 | ∞ | 25% |

#### Scenario: Acceptance test — CR Salaried tax

- GIVEN grossMonthlyCRC=4072680, ccssTotal=434554.96, taxableIncome=3638125.04
- WHEN income tax brackets applied
- THEN totalTax=537186 (approx), netSalary=3100939.04

#### Scenario: Salary below exemption threshold

- GIVEN grossMonthlyCRC=800000
- WHEN calculateCRAsalariado is called
- THEN totalTax=0 and net=gross minus CCSS deductions only

---

### Requirement: CR Freelance CCSS

The engine MUST apply an estimated 14.28% CCSS independent worker rate on gross annual income (worker portion only, as specified by user). This MUST be flagged as isEstimate=true in the result.

#### Scenario: CR Freelance CCSS estimate computed

- GIVEN grossAnnualCRC=41850000
- WHEN calculateCRFreelance is called
- THEN ccssIndependent.rate="14.28%", ccssIndependent.isEstimate=true, ccssIndependent.amount=5976180

---

### Requirement: CR Freelance Income Tax

The engine MUST apply 2026 annual progressive brackets (Personas Físicas Actividades Lucrativas):

| Floor (CRC) | Ceiling (CRC) | Rate |
|-------------|--------------|------|
| 0 | 6,244,000 | 0% |
| 6,244,001 | 8,329,000 | 10% |
| 8,329,001 | 10,414,000 | 15% |
| 10,414,001 | 20,872,000 | 20% |
| 20,872,001 | ∞ | 25% |

#### Scenario: Acceptance test — CR Freelance tax brackets

- GIVEN grossAnnualCRC=41850000 (taxable after any deductions = full gross per spec)
- WHEN annual tax brackets applied
- THEN bracket amounts: 0%=₡0, 10%=₡208,500, 15%=₡312,750, 20%=₡2,091,600, 25%=₡5,244,500
- AND totalTax=₡7,857,350

---

## Capability 5: usa-salary-engine

### Purpose
Pure JS calculation engine for USA W-2 and 1099/LLC scenarios (Orlando, FL — no state tax).

---

### Requirement: USA W-2 Payroll Tax

The engine MUST compute: Social Security=6.2% on wages up to $176,100 wage base; Medicare=1.45% on all wages; Additional Medicare=0.9% on wages above $200,000.

#### Scenario: W-2 below SS wage base

- GIVEN grossAnnualUSD=90000
- WHEN calculateUSAW2 is called
- THEN ss.amount=5580, ss.wageBaseCapped=false, medicare.amount=1305, additionalMedicare.amount=0

#### Scenario: W-2 above SS wage base

- GIVEN grossAnnualUSD=200000
- WHEN calculateUSAW2 is called
- THEN ss.amount=10918.20 (6.2% × 176100), ss.wageBaseCapped=true

#### Scenario: W-2 above Additional Medicare threshold

- GIVEN grossAnnualUSD=250000
- WHEN calculateUSAW2 is called
- THEN additionalMedicare.amount=450 (0.9% × 50000 above $200k)

---

### Requirement: USA W-2 Federal Income Tax

The engine MUST apply the 2026 federal standard deduction ($15,000 single) to gross wages before applying progressive tax brackets.

| Floor (USD) | Ceiling (USD) | Rate |
|-------------|--------------|------|
| 0 | 11,925 | 10% |
| 11,926 | 48,475 | 12% |
| 48,476 | 103,350 | 22% |
| 103,351 | 197,300 | 24% |
| 197,301 | 250,525 | 32% |
| 250,526 | 626,350 | 35% |
| 626,351 | ∞ | 37% |

#### Scenario: Standard deduction applied before brackets

- GIVEN grossAnnualUSD=90000
- WHEN calculateUSAW2 is called
- THEN AGI=75000 (90000 - 15000), federal tax computed on 75000

#### Scenario: Florida state tax is always zero

- GIVEN any grossAnnualUSD value
- WHEN calculateUSAW2 is called
- THEN result.stateTax=0 always

---

### Requirement: USA 1099 Self-Employment Tax

The engine MUST compute self-employment tax as 15.3% on 92.35% of net earnings (SE income). The engine MUST deduct 50% of SE tax from AGI before computing federal income tax. SS component caps at $176,100 × 0.9235 net earnings base.

#### Scenario: 1099 SE tax computation

- GIVEN grossAnnualUSD=90000
- WHEN calculateUSA1099 is called
- THEN netEarnings=83115 (90000×0.9235), seTax=12717.60 (83115×0.153)
- AND deductibleSETax=6358.80 (seTax×0.50)
- AND AGI=83641.20 (90000 - 6358.80 - 15000 standard deduction)

#### Scenario: LLC single-member result equals 1099

- GIVEN same grossAnnualUSD input
- WHEN calculateUSALLC is called
- THEN result is identical to calculateUSA1099 result
- AND result includes note: "LLC single-member taxed as sole proprietor (same as 1099)"

---

## Capability 6: currency-conversion

### Purpose
CRC ↔ USD conversion utilities with configurable exchange rate.

---

### Requirement: Bidirectional Currency Conversion

The system MUST provide crcToUSD(amountCRC, exchangeRate) and usdToCRC(amountUSD, exchangeRate) returning a number rounded to 2 decimal places. exchangeRate MUST be a positive number (CRC per 1 USD). Division by zero MUST return 0 with a logged warning.

#### Scenario: CRC to USD conversion

- GIVEN amountCRC=3100939.04, exchangeRate=465
- WHEN crcToUSD is called
- THEN result=6668.69

#### Scenario: USD to CRC conversion

- GIVEN amountUSD=90000, exchangeRate=465
- WHEN usdToCRC is called
- THEN result=41850000

#### Scenario: Zero exchange rate handled safely

- GIVEN exchangeRate=0
- WHEN crcToUSD or usdToCRC is called
- THEN result=0 and warning is logged (no thrown error)

---

### Requirement: Default Exchange Rate

The system MUST provide a DEFAULT_EXCHANGE_RATE constant of 500 CRC/USD. Input form MUST pre-populate the exchange rate field with this default and label it "Tipo de cambio referencial (actualizar según BCCR)".

#### Scenario: Default rate pre-populated in form

- GIVEN user opens the calculator for the first time
- WHEN form renders
- THEN exchange rate field value=500 and label includes "referencial"
