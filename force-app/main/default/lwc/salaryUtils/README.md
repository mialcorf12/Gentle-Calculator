# salaryUtils

Pure JavaScript utility modules — no LWC dependencies. Safe to test with plain Jest.

## Modules

| File | Purpose |
|------|---------|
| `taxBracketEngine.js` | Generic progressive tax bracket calculator |
| `crSalaryEngine.js` | Costa Rica salaried + freelance engine |
| `usaSalaryEngine.js` | USA W-2 and 1099/LLC engine |
| `currencyUtils.js` | CRC ↔ USD conversion + Intl formatting |

## Usage

```js
import { calculateCRSalaried } from 'c/salaryUtils/crSalaryEngine';
```
