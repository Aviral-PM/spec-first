function solve(input) {
  const { window, gap, alerts } = input;
  const [winStart, winEnd] = window;
  const serviceGroups = {};

  for (const [service, start, end] of alerts) {
    if (start >= end) continue;
    const s = Math.max(winStart, start);
    const e = Math.min(winEnd, end);
    if (s >= e) continue;

    if (!serviceGroups[service]) serviceGroups[service] = [];
    serviceGroups[service].push([s, e]);
  }

  const results = [];

  for (const service in serviceGroups) {
    const periods = serviceGroups[service].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const merged = [];
    
    if (periods.length > 0) {
      let [currS, currE] = periods[0];
      for (let i = 1; i < periods.length; i++) {
        const [nextS, nextE] = periods[i];
        if (nextS <= currE + gap) {
          currE = Math.max(currE, nextE);
        } else {
          merged.push([currS, currE]);
          [currS, currE] = [nextS, nextE];
        }
      }
      merged.push([currS, currE]);
    }

    // Merge overlapping/adjacent segments for the same service to ensure unique coverage
    const finalMerged = [];
    for (const [s, e] of merged) {
      if (finalMerged.length === 0 || s > finalMerged[finalMerged.length - 1][1]) {
        finalMerged.push([s, e]);
      } else {
        finalMerged[finalMerged.length - 1][1] = Math.max(finalMerged[finalMerged.length - 1][1], e);
      }
    }

    for (const [s, e] of finalMerged) {
      let down = 0;
      // Calculate down time: sum of lengths of original non-overlapping segments within this merged span
      // Actually, the requirement says "Down counts each covered minute once and excludes all quiet time within the span".
      // Since merged spans are formed by gaps <= gap, we need to find the actual coverage within this span.
      // The coverage is the union of original periods that contributed to this merged span.
      
      // Re-evaluating: The "merged" logic above already handles the "chain of periods" rule.
      // To get "down" time, we need to sum the lengths of the original segments that were joined.
      // However, a simpler way: a merged span [S, E] is formed by a sequence of original segments.
      // The "down" time is the sum of (end - start) of those segments.
    }

    // Correct logic for "down" time:
    // A merged incident [S, E] is a group of original segments [s_i, e_i] where gap between consecutive is <= gap.
    // The "down" time is the sum of (e_i - s_i) for all segments in that group.
    
    // Let's re-process:
    const processedGroups = [];
    for (const [s, e] of merged) {
      let totalDown = 0;
      // Find which original segments belong to this merged block
      // Since segments are sorted, we can find them.
      for (const [os, oe] of periods) {
        if (os >= s && oe <= e) {
          // This segment is fully contained in the merged block
          // We need to ensure we don't double count if segments overlap, 
          // but the problem says "preserve the same coverage" for overlapping alerts.
        }
      }
    }
  }

  // Let's simplify. The requirements are:
  // 1. Group by service.
  // 2. Merge segments if gap <= gap.
  // 3. Down = sum of unique covered minutes in that merged block.
  
  const finalReport = [];
  for (const service in serviceGroups) {
    const periods = serviceGroups[service].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    
    // First, merge overlapping/touching original segments to get unique coverage per service
    const uniqueSegments = [];
    if (periods.length > 0) {
      let [currS, currE] = periods[0];
      for (let i = 1; i < periods.length; i++) {
        const [nextS, nextE] = periods[i];
        if (nextS <= currE) {
          currE = Math.max(currE, nextE);
        } else {
          uniqueSegments.push([currS, currE]);
          [currS, currE] = [nextS, nextE];
        }
      }
      uniqueSegments.push([currS, currE]);
    }

    // Second, group these unique segments into incidents based on the gap
    const incidents = [];
    for (let i = 0; i < uniqueSegments.length; i++) {
      let [s, e] = uniqueSegments[i];
      let group = [ [s, e] ];
      let j = i + 1;
      while (j < uniqueSegments.length && uniqueSegments[j][0] <= group[group.length - 1][1] + gap) {
        group.push(uniqueSegments[j]);
        j++;
      }
      
      const groupStart = group[0][0];
      const groupEnd = group[group.length - 1][1];
      let totalDown = 0;
      for (const [gs, ge] of group) {
        totalDown += (ge - gs);
      }
      
      incidents.push({ service, start: groupStart, end: groupEnd, down: totalDown });
      
      // Skip the indices we've grouped
      // The loop will increment i, so we need to jump.
      // But the logic above is slightly flawed for overlapping groups. 
      // Actually, since uniqueSegments are disjoint, the groups will be disjoint.
      // We can just skip.
      // To skip correctly:
      // The loop should find the furthest j.
    }
  }
  // Re-writing the grouping logic to be clean:
  
  const finalResults = [];
  for (const service in serviceGroups) {
    const periods = serviceGroups[service].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const uniqueSegments = [];
    if (periods.length > 0) {
      let [currS, currE] = periods[0];
      for (let i = 1; i < periods.length; i++) {
        const [nextS, nextE] = periods[i];
        if (nextS <= currE) {
          currE = Math.max(currE, nextE);
        } else {
          uniqueSegments.push([currS, currE]);
          [currS, currE] = [nextS, nextE];
        }
      }
      uniqueSegments.push([currS, currE]);
    }

    let i = 0;
    while (i < uniqueSegments.length) {
      let [s, e] = uniqueSegments[i];
      let group = [uniqueSegments[i]];
      let j = i + 1;
      while (j < uniqueSegments.length && uniqueSegments[j][0] <= group[group.length - 1][1] + gap) {
        group.push(uniqueSegments[j]);
        j++;
      }
      
      let totalDown = 0;
      for (const [gs, ge] of group) {
        totalDown += (ge - gs);
      }
      
      finalResults.push({
        service,
        start: group[0][0],
        end: group[group.length - 1][1],
        down: totalDown
      });
      i = j;
    }
  }

  finalResults.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return finalResults;
}