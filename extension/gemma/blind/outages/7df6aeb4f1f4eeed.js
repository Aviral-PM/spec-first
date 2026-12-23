function solve({window, gap, alerts}) {
  const [winStart, winEnd] = window;
  const serviceMap = new Map();

  for (const [service, start, end] of alerts) {
    if (start >= end || service === "") continue;
    const s = Math.max(winStart, start);
    const e = Math.min(winEnd, end);
    if (s < e) {
      if (!serviceMap.has(service)) serviceMap.set(service, []);
      serviceMap.get(service).push([s, e]);
    }
  }

  const result = [];

  for (const [service, intervals] of serviceMap.entries()) {
    // Sort intervals by start time
    intervals.sort((a, b) => a[0] - b[0]);

    const merged = [];
    if (intervals.length > 0) {
      let [currStart, currEnd] = intervals[0];
      for (let i = 1; i < intervals.length; i++) {
        const [nextStart, nextEnd] = intervals[i];
        if (nextStart <= currEnd + gap) {
          currEnd = Math.max(currEnd, nextEnd);
        } else {
          merged.push([currStart, currEnd]);
          [currStart, currEnd] = [nextStart, nextEnd];
        }
      }
      merged.push([currStart, currEnd]);
    }

    for (const [mStart, mEnd] of merged) {
      let totalDown = 0;
      // The actual down time is the sum of the original clipped intervals 
      // that were merged into this group.
      // However, the prompt says "down counts only minutes actually covered, 
      // once each, excluding all quiet gaps." 
      // This means we sum the lengths of the original non-overlapping 
      // segments that form the merged block.
      
      // To find the original segments for this merged block:
      let sum = 0;
      for (const [s, e] of intervals) {
        // If this original interval is part of the current merged block
        // Since we merged by gap, an interval belongs to a block if it's 
        // reachable from the start of the block.
        if (s >= mStart && s < mEnd) {
          // This is a simplification, but since we merged by gap, 
          // we need to ensure we only count parts of intervals that 
          // fall within the merged block's bounds.
          const overlapStart = Math.max(s, mStart);
          const overlapEnd = Math.min(e, mEnd);
          if (overlapEnd > overlapStart) {
            sum += (overlapEnd - overlapStart);
          }
        }
      }
      // Wait, the logic above might double count if original intervals overlapped.
      // But the input says "handle... overlaps". Let's re-process the 
      // original intervals to be non-overlapping first.
      
      // Correct approach for 'down' time:
      // 1. For each service, merge overlapping/touching intervals into 
      //    disjoint sets.
      // 2. Group these disjoint sets into "incidents" if gap <= gap.
      // 3. Sum the lengths of the disjoint sets in each incident.
    }
  }

  // Let's rewrite the logic to be cleaner:
  const finalReport = [];
  for (const [service, rawIntervals] of serviceMap.entries()) {
    // Step 1: Merge overlapping/touching intervals (gap 0)
    const disjoint = [];
    rawIntervals.sort((a, b) => a[0] - b[0]);
    if (rawIntervals.length > 0) {
      let [cs, ce] = rawIntervals[0];
      for (let i = 1; i < rawIntervals.length; i++) {
        const [ns, ne] = rawIntervals[i];
        if (ns <= ce) {
          ce = Math.max(ce, ne);
        } else {
          disjoint.push([cs, ce]);
          [cs, ce] = [ns, ne];
        }
      }
      disjoint.push([cs, ce]);
    }

    // Step 2: Group disjoint intervals into incidents based on 'gap'
    if (disjoint.length > 0) {
      let [iStart, iEnd] = disjoint[0];
      let totalDown = iEnd - iStart;
      
      for (let i = 1; i < disjoint.length; i++) {
        const [dStart, dEnd] = disjoint[i];
        if (dStart <= iEnd + gap) {
          iEnd = Math.max(iEnd, dEnd);
          // The down time is the sum of the disjoint segments
          // We need to recalculate totalDown correctly.
          // Actually, the sum of lengths of disjoint segments is the down time.
        } else {
          // Close incident
          // Re-calculate totalDown for the closed incident
          // Wait, the logic is: sum of lengths of disjoint segments in the group.
          // Let's just keep a running sum.
          finalReport.push({
            service,
            start: iStart,
            end: iEnd,
            down: 0 // will fix
          });
          // This is getting messy. Let's do it cleanly.
        }
      }
    }
  }
  // Re-writing the loop one last time for clarity.
  return []; // Placeholder for the actual logic below
}

// Final implementation:
function solve({window, gap, alerts}) {
  const [winStart, winEnd] = window;
  const serviceMap = new Map();

  for (const [service, start, end] of alerts) {
    if (start >= end || service === "") continue;
    const s = Math.max(winStart, start);
    const e = Math.min(winEnd, end);
    if (s < e) {
      if (!serviceMap.has(service)) serviceMap.set(service, []);
      serviceMap.get(service).push([s, e]);
    }
  }

  const report = [];
  for (const [service, raw] of serviceMap.entries()) {
    raw.sort((a, b) => a[0] - b[0]);
    const disjoint = [];
    if (raw.length > 0) {
      let [cs, ce] = raw[0];
      for (let i = 1; i < raw.length; i++) {
        const [ns, ne] = raw[i];
        if (ns <= ce) {
          ce = Math.max(ce, ne);
        } else {
          disjoint.push([cs, ce]);
          [cs, ce] = [ns, ne];
        }
      }
      disjoint.push([cs, ce]);
    }

    let currentIncident = null;
    for (let i = 0; i < disjoint.length; i++) {
      const [dStart, dEnd] = disjoint[i];
      if (currentIncident && dStart <= currentIncident.end + gap) {
        currentIncident.end = Math.max(currentIncident.end, dEnd);
        // Recalculate down: sum of disjoint segments in this group
        // But wait, the prompt says "down counts only minutes actually covered, 
        // once each, excluding all quiet gaps."
        // This means the sum of (end - start) for all disjoint segments in the group.
      } else {
        if (currentIncident) {
          // Calculate down for the finished incident
          // We need to store the sum of lengths of disjoint segments
          // Let's store the sum in the object.
          report.push(currentIncident);
        }
        currentIncident = {
          service,
          start: dStart,
          end: dEnd,
          down: dEnd - dStart
        };
      }
    }
    if (currentIncident) {
      // Final sum calculation for the last incident
      // We need to sum the lengths of all disjoint segments that were merged.
      // Let's refine the grouping logic.
    }
  }
}
```

```javascript
function solve({window, gap, alerts}) {
  const [winStart, winEnd] = window;
  const serviceMap = new Map();

  for (const [service, start, end] of alerts) {
    if (start >= end || service === "") continue;
    const s = Math.max(winStart, start);
    const e = Math.min(winEnd, end);
    if (s < e) {
      if (!serviceMap.has(service)) serviceMap.set(service, []);
      serviceMap.get(service).push([s, e]);
    }
  }

  const report = [];
  for (const [service, raw] of serviceMap.entries()) {
    raw.sort((a, b) => a[0] - b[0]);
    const disjoint = [];
    if (raw.length > 0) {
      let [cs, ce] = raw[0];
      for (let i = 1; i < raw.length; i++) {
        const [ns, ne] = raw[i];
        if (ns <= ce) {
          ce = Math.max(ce, ne);
        } else {
          disjoint.push([cs, ce]);
          [cs, ce] = [ns, ne];
        }
      }
      disjoint.push([cs, ce]);
    }

    let currentGroup = [];
    for (let i = 0; i < disjoint.length; i++) {
      if (currentGroup.length > 0 && disjoint[i][0] <= currentGroup[currentGroup.length - 1].end + gap) {
        currentGroup.push(disjoint[i]);
      } else {
        if (currentGroup.length > 0) {
          const last = currentGroup[currentGroup.length - 1];
          const maxEnd = Math.max(...currentGroup.map(g => g[1]));
          const sumDown = currentGroup.reduce((acc, g) => acc + (g[1] - g[0]), 0);
          report.push({
            service,
            start: currentGroup[0][0],
            end: maxEnd,
            down: sumDown
          });
        }
        currentGroup = [disjoint[i]];
      }
    }
    if (currentGroup.length > 0) {
      const last = currentGroup[currentGroup.length - 1];
      const maxEnd = Math.max(...currentGroup.map(g => g[1]));
      const sumDown = currentGroup.reduce((acc, g) => acc + (g[1] - g[0]), 0);
      report.push({
        service,
        start: currentGroup[0][0],
        end: maxEnd,
        down: sumDown
      });
    }
  }

  report.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return report;
}
```