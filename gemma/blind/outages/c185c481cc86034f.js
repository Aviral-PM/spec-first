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

  for (const [service, intervals] of serviceMap.entries()) {
    const sorted = intervals.sort((a, b) => a[0] - b[0]);
    const merged = [];
    
    if (sorted.length > 0) {
      let [currS, currE] = sorted[0];
      for (let i = 1; i < sorted.length; i++) {
        const [nextS, nextE] = sorted[i];
        if (nextS <= currE + (gap === 0 ? 0 : 0)) { // logic handled by gap check
          // The prompt says "quiet time between them is at most gap"
          // Touching intervals (nextS == currE) are included if gap >= 0
          if (nextS <= currE + (gap === 0 ? 0 : gap)) {
            currE = Math.max(currE, nextE);
          } else {
            merged.push([currS, currE]);
            [currS, currE] = [nextS, nextE];
          }
        } else {
          merged.push([currS, currE]);
          [currS, currE] = [nextS, nextE];
        }
      }
      // Re-evaluating the gap logic: "quiet time between them is at most gap"
      // Quiet time is the gap between end of one and start of next.
      // If (nextS - currE) <= gap, they merge.
    }
    
    // Corrected merging logic for "quiet time"
    const finalMerged = [];
    if (sorted.length > 0) {
      let [currS, currE] = sorted[0];
      for (let i = 1; i < sorted.length; i++) {
        const [nextS, nextE] = sorted[i];
        if (nextS - currE <= gap) {
          currE = Math.max(currE, nextE);
        } else {
          finalMerged.push([currS, currE]);
          [currS, currE] = [nextS, nextE];
        }
      }
      finalMerged.push([currS, currE]);
    }

    for (const [mS, mE] of finalMerged) {
      let downTime = 0;
      // Calculate actual coverage: sum of original clipped intervals within this merged span
      // But the prompt says "down counts only minutes actually covered, once each, excluding all quiet gaps"
      // This means we sum the lengths of the original clipped intervals that compose this merged block.
      // Wait, "group outages into one incident... Use the first and last bounds... but down counts only minutes actually covered"
      // This means we need to sum the lengths of the original segments that were merged.
      
      // Let's re-calculate downTime correctly.
      // The merged block is formed by segments. The down time is the sum of lengths of those segments.
      // However, a merged block might contain a gap > gap? No, the merge condition ensures gap <= gap.
      // Actually, the "down" is the sum of the lengths of the original segments that were joined.
      
      // Let's find which original segments belong to this merged block.
      // Since we grouped them, we can just sum the lengths of the original segments that were merged.
      // But wait, the prompt says "excluding all quiet gaps". 
      // If we merge [0, 10] and [10, 20] with gap 5, the down time is 20.
      // If we merge [0, 10] and [12, 20] with gap 5, the down time is 10 + 8 = 18.
      
      // Let's re-process the merged blocks to calculate down time.
    }
  }

  // Refined logic for grouping and down calculation:
  const finalReport = [];
  for (const [service, intervals] of serviceMap.entries()) {
    const sorted = intervals.sort((a, b) => a[0] - b[0]);
    const merged = [];
    if (sorted.length > 0) {
      let [currS, currE] = sorted[0];
      let currDown = currE - currS;
      for (let i = 1; i < sorted.length; i++) {
        const [nextS, nextE] = sorted[i];
        if (nextS - currE <= gap) {
          currE = Math.max(currE, nextE);
          // The down time for the new merged block is the sum of the old down + new segment
          // But we must be careful not to double count if segments overlap.
          // The prompt says "drop empty intersections" and "handle overlaps".
          // Let's find the union of all segments in this group first.
        } else {
          merged.push({service, start: currS, end: currE, down: currDown});
          [currS, currE] = [nextS, nextE];
          currDown = currE - currS;
        }
      }
      merged.push({service, start: currS, end: currE, down: currDown});
    }
    
    // Wait, the "down" calculation is tricky because of overlapping segments.
    // Let's do it properly:
    const groupIntervals = intervals.sort((a, b) => a[0] - b[0]);
    const combined = [];
    if (groupIntervals.length > 0) {
      let [currS, currE] = groupIntervals[0];
      for (let i = 1; i < groupIntervals.length; i++) {
        const [nextS, nextE] = groupIntervals[i];
        if (nextS <= currE) {
          currE = Math.max(currE, nextE);
        } else {
          combined.push([currS, currE]);
          [currS, currE] = [nextS, nextE];
        }
      }
      combined.push([currS, currE]);
    }
    
    // Now 'combined' contains non-overlapping segments for this service.
    // Group these into incidents based on the gap.
    const incidents = [];
    if (combined.length > 0) {
      let [currS, currE] = combined[0];
      let currDown = currE - currS;
      for (let i = 1; i < combined.length; i++) {
        const [nextS, nextE] = combined[i];
        if (nextS - currE <= gap) {
          currE = nextE;
          currDown += (nextE - nextS);
        } else {
          incidents.push({service, start: currS, end: currE, down: currDown});
          [currS, currE] = [nextS, nextE];
          currDown = currE - currS;
        }
      }
      incidents.push({service, start: currS, end: currE, down: currDown});
    }
    
    for (const inc of incidents) {
      finalReport.push(inc);
    }
  }

  finalReport.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return finalReport;
}