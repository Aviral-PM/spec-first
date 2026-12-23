function solve(input) {
    const { window: [winStart, winEnd], gap, alerts } = input;
    
    // Filter alerts that have a non-empty intersection with the window
    // Intersection is [max(winStart, alertStart), min(winEnd, alertEnd))
    // We only care if max < min
    const clippedAlerts = alerts.filter(alert => {
        const [aStart, aEnd] = alert;
        const iStart = Math.max(winStart, aStart);
        const iEnd = Math.min(winEnd, aEnd);
        return iStart < iEnd;
    });

    // Sort by start time to ensure chronological processing
    clippedAlerts.sort((a, b) => {
        if (a[0] !== b[0]) return a[0] - b[0];
        if (a[1] !== b[1]) return a[1] - b[1];
        return 0; // Service ID order doesn't matter for sorting alerts initially, but we group by service later
    });

    const incidents = [];
    
    // Grouping logic:
    // We iterate through sorted intervals. If the current interval overlaps or touches (within gap)
    // the previous accumulated incident's end, we extend the incident. Otherwise, we close the old one and start a new one.
    
    let currentIncident = null;

    for (const [service, iStart, iEnd] of clippedAlerts) {
        if (!currentIncident) {
            // Start a new incident
            currentIncident = {
                service: service,
                start: iStart,
                end: iEnd,
                down: iEnd - iStart
            };
        } else {
            const prevEnd = currentIncident.end;
            
            // Check if this interval connects to the previous one
            // Connection condition: iStart <= prevEnd + gap
            if (iStart <= prevEnd + gap) {
                // Extend the incident
                currentIncident.end = Math.max(currentIncident.end, iEnd);
                
                // Recalculate downtime. The new interval adds (iEnd - iStart) minutes.
                // However, we must subtract the "quiet time" between the old end and the new start.
                // Quiet time = iStart - prevEnd.
                // If iStart <= prevEnd, quiet time is 0 (or negative overlap which is handled by max logic in end update).
                // Actually, simpler approach: 
                // New Down = Old Down + (New Interval Length) - (Quiet Time between them)
                // Quiet Time = max(0, iStart - prevEnd)
                
                const quietTime = Math.max(0, iStart - prevEnd);
                currentIncident.down += (iEnd - iStart) - quietTime;
            } else {
                // Gap is too large, close the current incident and start a new one
                incidents.push(currentIncident);
                currentIncident = {
                    service: service,
                    start: iStart,
                    end: iEnd,
                    down: iEnd - iStart
                };
            }
        }
    }

    // Push the last incident if any exists
    if (currentIncident) {
        incidents.push(currentIncident);
    }

    // Sort final report by start, then service ID, then end
    incidents.sort((a, b) => {
        if (a.start !== b.start) return a.start - b.start;
        if (a.service !== b.service) return a.service.localeCompare(b.service);
        return a.end - b.end;
    });

    // Format output as required: array of objects
    return incidents.map(inc => ({
        service: inc.service,
        start: inc.start,
        end: inc.end,
        down: inc.down
    }));
}