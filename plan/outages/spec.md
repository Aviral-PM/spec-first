# Shift outage report

## Problem
Turn noisy outage alerts into incidents for a shift without double-counting downtime.

## Users
On-call engineers supply alerts. The service desk reads the report.

## Requirements and acceptance criteria
1. Accept {window, gap, alerts}. Window is [start,end] with positive length. Alerts is an array of [service,start,end]. Service IDs are case-sensitive nonempty ASCII alphanumeric strings. Gap is a nonnegative integer in minutes. Times are integer minutes and arithmetic is safe integer.
   - Acceptance: count only the intersection of each alert with the window. Include start and exclude end.
2. Group outages by service.
   - Acceptance: two consecutive periods of downtime belong to the same incident if the quiet time between them is at most gap. This applies across a chain of periods.
3. Report incident span and downtime.
   - Acceptance: return one {service,start,end,down} per incident in an array. Start and end are the first and last clipped bounds. Down counts each covered minute once and excludes all quiet time within the span.
4. Order the combined report.
   - Acceptance: sort ascending by start, then ASCII service ID, then end.

## Edge cases
Ignore reversed and zero-length alerts and empty intersections. Unsorted alerts, duplicates and overlaps must preserve the same coverage. Touching periods belong together even at gap zero.

## Out of scope
Date conversion, input validation and storage.
