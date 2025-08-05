# SpotDraft Data Parsing and Push Guide

## Overview

This document explains how to parse and push different data types to SpotDraft based on the metadata structure and actual data format.

## Data Type Mapping Table

| Field Type           | Parent Type    | Metadata Structure                             | Data Format                          | Push Format               | Example                             |
| -------------------- | -------------- | ---------------------------------------------- | ------------------------------------ | ------------------------- | ----------------------------------- |
| **string**           | string         | `"type": "string"`                             | `"field_name": "value"`              | Direct string value       | `"sd_governing_law": "test string"` |
| **string**           | text-box       | `"type": "string", "parent_type": "text-box"`  | `"field_name": "value"`              | Direct string value       | `"par": "Dummy para text"`          |
| **string**           | rich-text      | `"type": "string", "parent_type": "rich-text"` | `"field_name": "formatted_text"`     | Rich text with formatting | `"para_format": "Rich text"`        |
| **enum**             | dropdown       | `"type": "enum", "options": [...]`             | `"field_name": "option_value"`       | Single option value       | `"nda_type": "Unilateral"`          |
| **array of options** | multi-dropdown | `"type": "array of options", "options": [...]` | `"field_name": ["value1", "value2"]` | Array of selected values  | `"multi_drop": ["oP1"]`             |
| **boolean**          | check-box      | `"type": "boolean"`                            | `"field_name": true/false`           | Boolean value             | `"effective_execution_same": true`  |
| **date**             | date           | `"type": "date"`                               | `"field_name": "YYYY-MM-DD"`         | ISO date string           | `"sd_effective_date": "2024-11-29"` |
| **int**              | number         | `"type": "int"`                                | `"field_name": number`               | Integer value             | `"sd_term.value": 6`                |
| **float**            | number         | `"type": "float"`                              | `"field_name": decimal`              | Float value               | `"num_test": 52`                    |

## Complex Data Types

### Duration Type

| Component         | Type     | Format                               | Example            |
| ----------------- | -------- | ------------------------------------ | ------------------ |
| **Parent Object** | duration | Nested object with days, type, value | `"sd_term": {...}` |
| **days**          | int      | Calculated field (auto-computed)     | `"days": 180`      |
| **type**          | enum     | Time unit selection                  | `"type": "MONTHS"` |
| **value**         | int      | Numeric value                        | `"value": 6`       |

**Push Format:**

```json
"sd_term": {
  "days": 180,
  "type": "MONTHS",
  "value": 6
}
```

### Currency Type

| Component         | Type     | Format                            | Example              |
| ----------------- | -------- | --------------------------------- | -------------------- |
| **Parent Object** | currency | Nested object with type and value | `"curr_test": {...}` |
| **type**          | enum     | Currency code (ISO)               | `"type": "INR"`      |
| **value**         | float    | Amount value                      | `"value": 15000`     |

**Push Format:**

```json
"curr_test": {
  "type": "INR",
  "value": 15000
}
```

### Phone Number Type

| Component         | Type         | Format                      | Example                  |
| ----------------- | ------------ | --------------------------- | ------------------------ |
| **Parent Object** | phone-number | Nested object with metadata | `"ph_no": {...}`         |
| **country_code**  | enum         | ISO country code            | `"country_code": "US"`   |
| **code**          | enum         | Dialing code                | `"code": "+1"`           |
| **number**        | string       | Local number                | `"number": "1234567892"` |

**Push Format:**

```json
"ph_no": {
  "__type": "phone-number",
  "country_code": "US",
  "code": "+1",
  "number": "1234567892"
}
```

### Address Type

| Component            | Type    | Format                                | Example                     |
| -------------------- | ------- | ------------------------------------- | --------------------------- |
| **Parent Object**    | address | Nested object with address components | `"address": {...}`          |
| **line_one**         | string  | Street address                        | `"street": "Church St"`     |
| **line_two**         | string  | Optional second line                  | `"line_two": "Apt 123"`     |
| **city_name**        | string  | City name                             | `"city_name": "Bengaluru"`  |
| **state_name**       | string  | State/Province                        | `"state_name": "Karnataka"` |
| **zipcode**          | string  | Postal code                           | `"pincode": "876987"`       |
| **country_iso_code** | enum    | ISO country code                      | `"country_iso_code": "AFG"` |

**Push Format:**

```json
"address": {
  "__type": "address",
  "street": "Church St",
  "city_name": "Bengaluru",
  "state_name": "Karnataka",
  "pincode": "876987",
  "country_name": "Afghanistan",
  "country_id": 3,
  "country_iso_code": "AFG"
}
```

### File Upload Types

#### Single Image

| Component         | Type   | Format                       | Example                     |
| ----------------- | ------ | ---------------------------- | --------------------------- |
| **Parent Object** | image  | Nested object with file data | `"img": {...}`              |
| **name**          | string | Filename                     | `"name": "image.png"`       |
| **value**         | string | Base64 encoded data          | `"value": "iVBORw0KGgo..."` |

**Push Format:**

```json
"img": {
  "id": "uuid",
  "name": "blank-white-paper.png",
  "sizeBytes": 87819,
  "value": "base64_encoded_string"
}
```

#### Multiple Files

| Component         | Type       | Format                | Example                      |
| ----------------- | ---------- | --------------------- | ---------------------------- |
| **Parent Object** | multi-file | Array of file objects | `"supp_doc": [...]`          |
| **name**          | string     | Filename              | `"name": "document.pdf"`     |
| **value**         | string     | Base64 encoded data   | `"value": "VGhpcyBpcyBh..."` |

**Push Format:**

```json
"supp_doc": [
  {
    "id": "uuid",
    "name": "Sample_Contract.pdf",
    "value": "base64_encoded_string"
  }
]
```

### Repeating/Array Types

| Component         | Type      | Format                                  | Example                     |
| ----------------- | --------- | --------------------------------------- | --------------------------- |
| **Parent Object** | repeating | Array of objects with nested attributes | `"Product_and_fees": [...]` |
| **Nested Fields** | Various   | Based on attributes definition          | See attributes array        |

**Push Format:**

```json
"Product_and_fees": [
  {
    "description": "test string",
    "fee": {
      "type": "INR",
      "value": 15000
    },
    "product": "test string",
    "type_of_fee": "test string"
  }
]
```

## Data Validation Rules

### Required Fields

- Check `"required": true` in metadata
- For nested objects, check `"parent_required": true`
- Validate all required fields before pushing

### Default Values

- Use `"default_value"` from metadata when field is empty
- Boolean fields often have default values (e.g., `true` for effective_execution_same)

### Data Type Validation

- **Enums**: Validate against `options` array in metadata
- **Dates**: Must be in ISO format (YYYY-MM-DD)
- **Numbers**: Validate int/float types
- **Files**: Must be base64 encoded

## Special Handling Notes

1. **Duration Calculations**: The `days` field is auto-calculated based on `type` and `value`

   - DAYS: value × 1
   - WEEKS: value × 7
   - MONTHS: value × 30
   - YEARS: value × 365

2. **Address Fields**: Note the field name mapping:

   - Metadata: `line_one` → Data: `street`
   - Metadata: `zipcode` → Data: `pincode`

3. **Phone Numbers**: Always include `__type` metadata in the push format

4. **File Uploads**: Include additional metadata like `id`, `sizeBytes` for tracking

5. **Repeating Fields**: Can be empty arrays `[]` if no data provided

## Error Handling

- Validate enum values against allowed options
- Check required field constraints
- Ensure proper data type conversion
- Handle file encoding/decoding errors
- Validate date formats before submission
