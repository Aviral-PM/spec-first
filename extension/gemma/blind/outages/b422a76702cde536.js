function solve(input) {
  const { window, gap, alerts } = input;
  const [winStart, winEnd] = window;
  const serviceGroups = {};

  for (const [service, start, end] of alerts) {
    if (start >= end) continue;
    const s = Math.max(start, winStart);
    const e = Math.min(end, winEnd);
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

    // Now merge overlapping/touching periods for the same service to ensure unique coverage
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
      // Calculate down time: sum of lengths of original non-overlapping segments
      // However, the requirement says "down counts each covered minute once and excludes all quiet time"
      // Since we merged based on gap, we need to re-evaluate the actual coverage.
      // The "merged" periods are the incident boundaries. 
      // To get 'down', we need the sum of the original clipped periods that fall within this merged span.
      
      // Re-calculating 'down' for the specific merged span [s, e]:
      // A period [ps, pe] contributes to this incident if it's part of the chain.
      // Actually, the simplest way is to sum the lengths of the original clipped periods 
      // that were combined into this specific merged incident.
      
      // Let's refine the logic:
      // 1. Group by service.
      // 2. For each service, find overlapping/touching segments.
      // 3. For each group of segments joined by gap <= gap, calculate total down time.
    }
    
    // Corrected logic for grouping and down time:
    const finalIncidents = [];
    let currentGroup = [];
    for (let i = 0; i < periods.length; i++) {
      const [s, e] = periods[i];
      if (currentGroup.length > 0 && s <= currentGroup[currentGroup.length - 1][1] + gap) {
        currentGroup.push([s, e]);
      } else {
        if (currentGroup.length > 0) {
          // Process currentGroup
          let maxE = 0;
          let groupStart = 0;
          let groupEnd = 0;
          let totalDown = 0;
          
          // Merge overlapping/touching in the group first to find true bounds
          let sorted = [...currentGroup].sort((a, b) => a[0] - b[0]);
          let merged = [];
          for (const [ps, pe] of sorted) {
            if (merged.length === 0 || ps > merged[merged.length - 1][1]) {
              merged.push([ps, pe]);
            } else {
              merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], pe);
            }
          }
          
          groupStart = merged[0][0];
          groupEnd = merged[merged.length - 1][1];
          
          // The 'down' is the sum of the merged segments
          for (const [ms, me] of merged) {
            totalDown += (me - ms);
          }
          
          finalIncidents.push({ service, start: groupStart, end: groupEnd, down: totalDown });
        }
        currentGroup = [[s, e]];
      }
      // Note: The logic above needs to handle the fact that 'periods' might have overlaps.
      // Let's simplify:
    }
  }
  
  // Re-writing the core logic for clarity and correctness:
  const finalReport = [];
  for (const service in serviceGroups) {
    const raw = serviceGroups[service].sort((a, b) => a[0] - b[0]);
    // 1. Merge overlapping/touching raw periods into "continuous" blocks
    const blocks = [];
    if (raw.length > 0) {
      let [currS, currE] = raw[0];
      for (let i = 1; i < raw.length; i++) {
        const [nextS, nextE] = raw[i];
        if (nextS <= currE) {
          currE = Math.max(currE, nextE);
        } else {
          blocks.push([currS, currE]);
          [currS, currE] = [nextS, nextE];
        }
      }
      blocks.push([currS, currE]);
    }

    // 2. Group blocks into incidents based on gap
    const incidents = [];
    if (blocks.length > 0) {
      let currentInc = [blocks[0]];
      for (let i = 1; i < blocks.length; i++) {
        if (blocks[i][0] <= currentInc[currentInc.length - 1][1] + gap) {
          currentInc.push(blocks[i]);
        } else {
          incidents.push(currentInc);
          currentInc = [blocks[i]];
        }
      }
      incidents.push(currentInc);
    }

    for (const group of incidents) {
      const start = group[0][0];
      const end = group[group.length - 1][1];
      let down = 0;
      for (const [s, e] of group) {
        down += (e - s);
      }
      finalReport.push({ service, start, end, down });
    }
  }

  finalReport.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return finalReport;
}