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

    // Now handle overlaps within the same service to ensure no double counting
    // The problem states "preserve the same coverage", implying we need the union of intervals
    const finalMerged = [];
    if (merged.length > 0) {
      let [currS, currE] = merged[0];
      for (let i = 1; i < merged.length; i++) {
        const [nextS, nextE] = merged[i];
        if (nextS <= currE) {
          currE = Math.max(currE, nextE);
        } else {
          finalMerged.push([currS, currE]);
          [currS, currE] = [nextS, nextE];
        }
      }
      finalMerged.push([currS, currE]);
    }

    for (const [s, e] of finalMerged) {
      let down = 0;
      // Calculate down time: sum of lengths of individual segments that make up this merged block
      // However, the requirement says "Down counts each covered minute once and excludes all quiet time within the span."
      // Since we merged by gap, we need to find the original segments that contributed to this block.
      
      // Re-evaluating: The logic should be:
      // 1. Merge overlapping/touching alerts into "coverage blocks".
      // 2. Group these blocks into "incidents" if gap <= gap.
      // 3. For each incident, down = sum of lengths of the coverage blocks.
    }
    
    // Let's restart the logic for a service to be cleaner:
    const coverageBlocks = [];
    const raw = serviceGroups[service].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (raw.length > 0) {
      let [cs, ce] = raw[0];
      for (let i = 1; i < raw.length; i++) {
        const [ns, ne] = raw[i];
        if (ns <= ce) {
          ce = Math.max(ce, ne);
        } else {
          coverageBlocks.push([cs, ce]);
          [cs, ce] = [ns, ne];
        }
      }
      coverageBlocks.push([cs, ce]);
    }

    const incidents = [];
    if (coverageBlocks.length > 0) {
      let [is, ie] = coverageBlocks[0];
      let currentDown = ie - is;
      let currentIdx = 0;
      
      for (let i = 1; i < coverageBlocks.length; i++) {
        const [ns, ne] = coverageBlocks[i];
        if (ns <= ie + gap) {
          ie = Math.max(ie, ne);
          // The down time is the sum of lengths of the original non-overlapping blocks
          // but we need to subtract the gaps.
          // Actually, the easiest way is to sum the lengths of the coverageBlocks 
          // that belong to this incident.
        } else {
          // Close incident
          // Calculate down: sum of (end - start) for all coverageBlocks in this group
          // We need to track which coverageBlocks belong to which incident.
        }
      }
    }
    
    // Corrected logic for grouping:
    const finalIncidents = [];
    if (coverageBlocks.length > 0) {
      let currentGroup = [coverageBlocks[0]];
      for (let i = 1; i < coverageBlocks.length; i++) {
        const prevEnd = currentGroup[currentGroup.length - 1][1];
        const nextStart = coverageBlocks[i][0];
        if (nextStart <= prevEnd + gap) {
          currentGroup.push(coverageBlocks[i]);
        } else {
          finalIncidents.push(currentGroup);
          currentGroup = [coverageBlocks[i]];
        }
      }
      finalIncidents.push(currentGroup);
    }

    for (const group of finalIncidents) {
      const start = group[0][0];
      const end = group[group.length - 1][1];
      let down = 0;
      for (const [s, e] of group) {
        down += (e - s);
      }
      results.push({ service, start, end, down });
    }
  }

  results.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service.localeCompare(b.service);
    return a.end - b.end;
  });

  return results;
}