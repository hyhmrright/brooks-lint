# Custom Risk Loading Guide

## Loading

Validate each project `custom_risks` entry before applying filters. Require a
`C` followed by digits, a nonempty `name`, diagnostic `question`, nonempty
`symptoms` list and a `severity` map with at least one of `critical`, `warning`,
`suggestion`. Skip invalid entries including R/T conflicts and report each
config warning (e.g. "Config warning: C1 missing 'symptoms'"). Register valid
codes for `disable`, `focus` and `severity` in the same config.

## Scanning

After standard checks, test each enabled question against observed symptoms.
Apply the project's tier map, Iron Law and standard deductions. Place supported
findings under the heading below after standard findings. Group by explicit
nested tier or put the matching emoji immediately before each bold title.
Never inherit the previous tier. Keep the code, English tier and all four fields.

```markdown
### Project-Specific Risks

#### 🟡 Warning

**C1 Project Risk Name — Concrete finding title (Warning)**
Symptom: [observed evidence and file location]
Source: [Project-defined risk] — Project Risk Name
Consequence: [specific impact]
Remedy: [specific corrective action]
```
