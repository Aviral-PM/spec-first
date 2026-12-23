function solve({ window, gap, alerts }) {
  const [winStart, winEnd] = window;
  const serviceMap = new Map();

  for (const [service, start, end] of alerts) {
    if (start >= end || service === "") continue;

    const actualStart = Math.max(winStart, start);
    const actualEnd = Math.min(winEnd, end);

    if (actualStart < actualEnd) {
      if (!serviceMap.has(service)) serviceMap.set(service, []);
      serviceMap.get(service).push([actualStart, actualEnd]);
    }
  }

  const result = [];

  for (const [service, intervals] of serviceMap.entries()) {
    // Sort by start time
    intervals.sort((a, b) => a[0] - b[0]);

    const merged = [];
    if (intervals.length > 0) {
      let [currStart, currEnd] = intervals[0];

      for (let i = 1; i < intervals.length; i++) {
        const [nextStart, nextEnd] = intervals[i];
        // If gap is <= gap, merge. Note: "touching" means gap is 0.
        if (nextStart <= currEnd + gap) {
          currEnd = Math.max(currEnd, nextEnd);
        } else {
          merged.push([currStart, currEnd]);
          [currStart, currEnd] = [nextStart, nextEnd];
        }
      }
      merged.push([currStart, currEnd]);

      // Calculate down time for each merged incident
      // Since we merged based on gap, we need to subtract the gaps
      // However, the prompt says "group outages into one incident whenever the quiet time... is at most gap".
      // And "down counts only minutes actually covered, once each, excluding all quiet gaps".
      // This implies we need to calculate the union of the original overlapping/touching 
      // intervals that were merged into this group.
      
      // Re-evaluating: The "merged" list above represents the continuous blocks 
      // of "active" time (including the gap-allowed connections).
      // To get the "down" time, we need the sum of the lengths of the original 
      // overlapping/touching segments that formed this group.
      
      // Let's re-process the original intervals for this service to find the true union.
      let unionStart = merged[0][0];
      let unionEnd = merged[0][1];
      let totalDown = 0;

      // The logic actually simplifies: the "merged" intervals ARE the 
      // consolidated blocks. But the "down" time is the sum of the 
      // lengths of the original intervals that were joined.
      // Wait, the prompt says "group... into one incident... Use the first and last bounds... 
      // for the span, but down counts only minutes actually covered".
      
      // Let's find the original intervals belonging to this merged block.
      let currentMergedBlock = [];
      let j = 0;
      for (let k = 0; k < merged.length; k++) {
        const mStart = merged[k][0];
        const mEnd = merged[k][1];
        
        // Find all original intervals that fall into this merged block
        // Since we merged by gap, an original interval might be split? 
        // No, because we merged by gap, the merged blocks are disjoint.
        
        // Find original intervals that contribute to this merged block.
        // Because we merged by gap, any original interval that overlaps 
        // with the "merged" block's range (minus the gaps) belongs to it.
        
        // Actually, the simplest way to get "down" is to sum the lengths 
        // of the original intervals, but we must handle overlaps.
        // Let's just calculate the union of original intervals first.
      }
    }
  }

  // Let's restart the logic for clarity:
  const finalReport = [];
  for (const [service, intervals] of serviceMap.entries()) {
    // 1. Sort original clipped intervals
    intervals.sort((a, b) => a[0] - b[0]);
    
    // 2. Merge into groups based on gap
    const groups = [];
    if (intervals.length > 0) {
      let currentGroup = [intervals[0]];
      for (let i = 1; i < intervals.length; i++) {
        const lastInGroup = currentGroup[currentGroup.length - 1];
        if (intervals[i][0] <= lastInGroup[1] + gap) {
          currentGroup.push(intervals[i]);
        } else {
          groups.push(currentGroup);
          currentGroup = [intervals[i]];
        }
      }
      groups.push(currentGroup);
    }

    // 3. For each group, calculate span and down time
    for (const group of groups) {
      let minStart = Infinity;
      let maxEnd = -Infinity;
      let totalDown = 0;
      
      // To calculate "down" correctly (union of overlapping intervals in group)
      // Sort by start (already sorted)
      let currentUnionStart = group[0][0];
      let currentUnionEnd = group[0][1];
      
      let groupDown = 0;
      // Standard interval union algorithm
      let tempStart = group[0][0];
      let tempEnd = group[0][1];
      
      for (let i = 1; i < group.length; i++) {
        if (group[i][0] < tempEnd) {
          tempEnd = Math.max(tempEnd, group[i][1]);
        } else {
          groupDown += (tempEnd - tempStart);
          tempStart = group[i][0];
          tempEnd = group[i][1];
        }
      }
      groupDown += (tempEnd - tempStart);
      
      // The "down" time is the sum of the lengths of the union of 
      // the original intervals in this group.
      // Wait, the prompt says "down counts only minutes actually covered... excluding all quiet gaps".
      // This means we sum the lengths of the original intervals, 
      // but if they overlap, we count the union.
      
      // Let's re-calculate groupDown correctly:
      let actualDown = 0;
      let currentUnionStart = group[0][0];
      let currentUnionEnd = group[0][1];
      for (let i = 1; i < group.length; i++) {
        if (group[i][0] < currentUnionEnd) {
          currentUnionEnd = Math.max(currentUnionEnd, group[i][1]);
        } else {
          actualDown += (currentUnionEnd - currentUnionStart);
          currentUnionStart = group[i][0];
          currentUnionEnd = group[i][1];
        }
      }
      actualDown += (currentUnionEnd - currentUnionStart);

      // The "span" is the first start and last end of the group
      // But wait, the group is already merged by gap. 
      // The "first and last bounds of the clipped outages" for the span.
      // Since we merged by gap, the first start is group[0][0] 
      // and the last end is group[group.length-1][1].
      
      // However, there's a catch: if a group was formed by a gap, 
      // the "first" and "last" bounds are the min/max of the original 
      // clipped intervals in that group.
      
      let minS = group[0][0];
      let maxE = group[group.length - 1][1];
      // Since they are sorted, group[0][0] is min, group[last][1] is max.
      // But we need to ensure we take the absolute min and max of all in group.
      for(const [s, e] of group) {
        if (s < minS) minS = s;
        if (e > maxE) maxE = e;
      }

      finalReport.push({
        service,
        start: minS,
        end: maxE,
        down: actualDown
      });
    }
  }

  // Sort: start (asc), service (asc), end (asc)
  finalReport.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return finalReport;
}