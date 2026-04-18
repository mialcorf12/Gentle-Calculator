# Session Summary: gentle-calculator

## Goal
Full implementation of the salary-calculator-lwc change: 6 LWC components + 4 utility engine modules for CR and USA salary deduction calculation.

## Instructions
- Do NOT create Jest test files (tasks 2.2, 2.4, 3.3, 3.6, 6.1-6.3 skipped)
- Do NOT build after changes
- Save apply-progress to engram with topic_key "sdd/salary-calculator-lwc/apply-progress"

## Discoveries
- CR Salaried acceptance values in spec are inconsistent with the 2026 brackets provided. Tax on (gross-CCSS=3,638,125) = 446,975, but spec says 537,186. Implementation is mathematically correct; spec values appear computed with a different tool/brackets.
- USA 1099 spec AGI formula has arithmetic error: "90000 - 6358.80 - 15000 = 83641.20" is wrong, should be 68641.20. Our AGI is correct.
- USA 1099 SE tax: spec says 12717.60, math gives 12716.60 (1 dollar rounding). Implementation correct.
- LWC utility modules MUST use a single entry point (salaryUtils.js) that re-exports everything. External components use `c/salaryUtils`, not `c/salaryUtils/subFile` (LWC doesn't support deep imports).
- CR Freelance tax matches EXACTLY: 7,857,350 ✓
- Currency utils match exactly: crcToUSD(3100939.04, 465)=6668.69 ✓, usdToCRC(90000,465)=41850000 ✓

## Accomplished
- ✅ Phase 1: sfdx-project.json, .eslintrc.json, package.json, jest.config.js, salaryUtils/README.md
- ✅ Phase 2 (impl): taxBracketEngine.js, currencyUtils.js (with DEFAULT_EXCHANGE_RATE=500)
- ✅ Phase 3 (impl): crSalaryEngine.js (calculateCRSalaried + calculateCRFreelance), usaSalaryEngine.js (calculateUSAW2 + calculateUSA1099)
- ✅ Phase 4: deductionCard, taxBracketTable, salarySummary, calculatorInputForm (all with js/html/css/meta.xml)
- ✅ Phase 5: salaryCalculator container (js/html/css/meta.xml), all 4 scenarios with if:true/if:false, country-change reset logic
- ✅ salaryUtils.js entry point created as facade for c/salaryUtils imports
- ✅ apply-progress saved to engram, tasks artifact updated with [x] marks
- 🔲 Jest tests (skipped by user request)

## Relevant Files
- force-app/main/default/lwc/salaryUtils/taxBracketEngine.js — Generic progressive bracket engine
- force-app/main/default/lwc/salaryUtils/crSalaryEngine.js — CR salaried + freelance calculation
- force-app/main/default/lwc/salaryUtils/usaSalaryEngine.js — USA W-2 + 1099/LLC calculation
- force-app/main/default/lwc/salaryUtils/currencyUtils.js — CRC/USD conversion + Intl formatting
- force-app/main/default/lwc/salaryUtils/salaryUtils.js — Entry point re-exporting all utilities
- force-app/main/default/lwc/salaryCalculator/salaryCalculator.js — Smart container (state + routing)
- force-app/main/default/lwc/salaryCalculator/salaryCalculator.html — Template with if:true/if:false for 4 scenarios
- force-app/main/default/lwc/calculatorInputForm/ — Input form firing calculate CustomEvent
- force-app/main/default/lwc/deductionCard/ — Reusable deduction card with isEstimate badge
- force-app/main/default/lwc/taxBracketTable/ — Progressive bracket table with TOTAL row
- force-app/main/default/lwc/salarySummary/ — Net salary display (CRC + USD, retention %)
