function solve(input) {
    const { window: [winStart, winEnd], gap, alerts } = input;
    
    // Filter valid alerts: non-empty, start < end, and within the global window bounds (strictly inside for coverage calculation, though we need to clip them first)
    // The problem states "Only count the part inside the window". 
    // We must also ignore zero-length or reversed alerts.
    
    let rawOutages = [];
    for (const alert of alerts) {
        const [service, s, e] = alert;
        if (typeof service !== 'string' || service.length === 0) continue;
        if (typeof s !== 'number' || typeof e !== 'number') continue;
        if (s >= e) continue; // Ignore zero-length or reversed
        
        // Clip to window
        const clipStart = Math.max(s, winStart);
        const clipEnd = Math.min(e, winEnd);
        
        if (clipStart < clipEnd) {
            rawOutages.push({ service, start: clipStart, end: clipEnd });
        }
    }

    // Group by service
    const byService = new Map();
    for (const o of rawOutages) {
        if (!byService.has(o.service)) {
            byService.set(o.service, []);
        }
        byService.get(o.service).push(o);
    }

    let result = [];

    for (const [service, outages] of byService.entries()) {
        // Sort outages by start time
        outages.sort((a, b) => a.start - b.start);

        // Merge intervals based on gap
        // "group outages into one incident whenever the quiet time between them is at most gap"
        let currentIncident = null;

        for (const o of outages) {
            if (!currentIncident) {
                // Start new incident
                currentIncident = { service, start: o.start, end: o.end, down: 0 };
            } else {
                const quietTime = o.start - currentIncident.end;
                if (quietTime <= gap) {
                    // Merge into current incident
                    currentIncident.end = Math.max(currentIncident.end, o.end);
                    // We will calculate 'down' at the end to handle overlaps correctly within the incident
                } else {
                    // Close current incident and start a new one
                    result.push(currentIncident);
                    currentIncident = { service, start: o.start, end: o.end, down: 0 };
                }
            }
        }
        
        if (currentIncident) {
            result.push(currentIncident);
        }
    }

    // Calculate 'down' for each incident
    // "down counts only minutes actually covered, once each, excluding all quiet gaps"
    // This implies we need to merge overlapping intervals within the incident and sum their lengths.
    
    const incidents = result;
    const finalReport = [];

    for (const inc of incidents) {
        // Collect all intervals belonging to this incident
        const intervals = [];
        // Re-iterate original outages for this service to get the raw clips that formed this incident?
        // Actually, we lost the specific interval list after merging. Let's re-process or store it.
        // Better approach: Store the merged structure with the constituent intervals or just re-calculate from the sorted list of outages that belong to this incident.
        
        // Let's refine the logic inside the loop above to keep track of the active set of intervals or just recalculate 'down' by merging the specific intervals that were grouped.
        // Since we merged based on gap, the 'inc.end' is the max end so far. But there might be overlaps.
        // To calculate 'down' correctly (union of time), we need the list of intervals that formed this incident.
        
        // Let's restart the grouping logic to capture the interval list for down calculation.
    }

    // Re-doing the service loop with interval collection
    const byService2 = new Map();
    for (const o of rawOutages) {
        if (!byService2.has(o.service)) {
            byService2.set(o.service, []);
        }
        byService2.get(o.service).push(o);
    }

    result = [];

    for (const [service, outages] of byService2.entries()) {
        outages.sort((a, b) => a.start - b.start);

        let currentIncident = null;
        const incidentIntervals = []; // Store the clipped intervals belonging to this incident

        for (const o of outages) {
            if (!currentIncident) {
                currentIncident = { service, start: o.start, end: o.end, down: 0 };
                incidentIntervals.push(o);
            } else {
                const quietTime = o.start - currentIncident.end;
                if (quietTime <= gap) {
                    // Merge into current incident
                    currentIncident.end = Math.max(currentIncident.end, o.end);
                    incidentIntervals.push(o);
                } else {
                    // Finalize current incident
                    // Calculate down: merge intervals and sum lengths
                    let unionStart = 0;
                    let unionEnd = 0;
                    
                    // Sort intervals (already sorted by start)
                    for (const iv of incidentIntervals) {
                        if (iv.start >= unionEnd) {
                            unionEnd = iv.end;
                        } else {
                            unionEnd = Math.max(unionEnd, iv.end);
                        }
                    }
                    
                    // Actually, simple merging:
                    let mergedStart = incidentIntervals[0].start;
                    let mergedEnd = incidentIntervals[0].end;
                    let coveredLength = 0;
                    
                    for (let i = 1; i < incidentIntervals.length; i++) {
                        const iv = incidentIntervals[i];
                        if (iv.start <= mergedEnd) {
                            // Overlaps or touches, extend end
                            mergedEnd = Math.max(mergedEnd, iv.end);
                        } else {
                            // Gap within the incident (which shouldn't happen if we only merge on gap <= limit? 
                            // Wait, the definition says "group... whenever quiet time is at most gap".
                            // If quiet time > gap, we split. So inside an incident, every adjacent pair has gap <= original_gap.
                            // However, intervals might overlap significantly.
                            // Example: [0, 10], [5, 15] with gap=2. 
                            // Quiet between 0-10 end and 5 start is -5 (overlap). 
                            // Quiet between 10 end and next? If next starts at 13, quiet is 3. If gap=2, split.
                            // So inside an incident, there are no gaps > gap. But there can be overlaps.
                            // We need to calculate the union length.
                            
                            coveredLength += mergedEnd - mergedStart;
                            mergedStart = iv.start;
                            mergedEnd = iv.end;
                        }
                    }
                    coveredLength += mergedEnd - mergedStart;

                    result.push({ service, start: mergedStart, end: mergedEnd, down: coveredLength });
                    
                    // Start new incident
                    currentIncident = { service, start: o.start, end: o.end, down: 0 };
                    incidentIntervals = [];
                    incidentIntervals.push(o);
                }
            }
        }
        
        if (currentIncident) {
            let mergedStart = incidentIntervals[0].start;
            let mergedEnd = incidentIntervals[0].end;
            let coveredLength = 0;
            
            for (let i = 1; i < incidentIntervals.length; i++) {
                const iv = incidentIntervals[i];
                if (iv.start <= mergedEnd) {
                    mergedEnd = Math.max(mergedEnd, iv.end);
                } else {
                    coveredLength += mergedEnd - mergedStart;
                    mergedStart = iv.start;
                    mergedEnd = iv.end;
                }
            }
            coveredLength += mergedEnd - mergedStart;

            result.push({ service, start: mergedStart, end: mergedEnd, down: coveredLength });
        }
    }

    // Sort the whole report by start, then service in ASCII order, then end, all ascending.
    result.sort((a, b) => {
        if (a.start !== b.start) return a.start - b.start;
        if (a.service !== b.service) return a.service.localeCompare(b.service);
        return a.end - b.end;
    });

    return result;
}