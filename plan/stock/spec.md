# Stock reservations

## Problem
Decide which orders the shop can ship without overselling.

## Users
The shop operator supplies orders. Packers read the packing screen.

## Requirements and acceptance criteria
1. Accept {stock, orders}. Stock maps SKU to available units. Each order in the array has {id, rush, items}, with boolean rush and an array of [sku, quantity] pairs. Accept case-sensitive nonempty ASCII alphanumeric SKU names and unique order IDs of the same form, positive integer quantities, nonnegative integer stock and safe integer totals.
   - Acceptance: return {results, remaining}. Results has one {id, status, short} for each order in original input order.
2. Prioritize rush orders.
   - Acceptance: all rush orders get a turn before ordinary orders. Within each tier the earlier arrival has first claim.
3. Reserve complete orders only.
   - Acceptance: when stock covers all lines, deduct the full demand and report "shipped" with short equal to {}. Otherwise report "waiting" and leave all stock unchanged. Continue to the next order in either case.
4. Explain shortages and expose final inventory.
   - Acceptance: short maps exactly the deficient SKUs to units missing at the order's turn. Remaining maps exactly the incoming stock keys to their final quantities, including zero.

## Edge cases
Combine repeated lines for the same SKU. Treat absent stock as zero. Empty orders ship.

## Out of scope
Restocks, persistence and input validation.
