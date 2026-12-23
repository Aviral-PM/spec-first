function solve(input) {
    const { window: [winStart, winEnd], gap, alerts } = input;
    
    // Filter and normalize alerts
    let validAlerts = [];
    for (const alert of alerts) {
        if (!Array.isArray(alert) || alert.length !== 3) continue;
        const [service, start, end] = alert;
        
        // Validate service ID: nonempty ASCII alphanumeric
        if (typeof service !== 'string' || service.length === 0) continue;
        if (!/^[a-zA-Z0-9]+$/.test(service)) continue;
        
        // Validate times: integers, start included, end excluded, positive length
        const s = Number(start);
        const e = Number(end);
        if (Number.isInteger(s) && Number.isInteger(e) && s < e) {
            validAlerts.push({ service, start: s, end: e });
        }
    }

    // Filter alerts to only those overlapping with the window [winStart, winEnd)
    const clippedAlerts = validAlerts.filter(a => a.start < winEnd && a.end > winStart);

    // Group by service
    const groups = new Map();
    for (const alert of clippedAlerts) {
        if (!groups.has(alert.service)) {
            groups.set(alert.service, []);
        }
        groups.get(alert.service).push(alert);
    }

    const result = [];

    // Process each service group
    for (const [service, alerts] of groups) {
        // Sort alerts by start time
        alerts.sort((a, b) => a.start - b.start);

        let currentIncidentStart = null;
        let currentIncidentEnd = null;
        let currentDownTime = 0;
        let lastEnd = -Infinity;

        for (const alert of alerts) {
            const start = alert.start;
            const end = alert.end;

            // Skip if this alert is completely before the previous one's end + gap
            // Actually, we need to check if there is a gap between the last processed interval and current.
            // But since we are merging based on 'gap', we look at the distance from the last END of the chain.
            
            if (currentIncidentStart === null) {
                // First alert in this service group
                currentIncidentStart = start;
                currentIncidentEnd = end;
                currentDownTime = end - start;
                lastEnd = end;
            } else {
                // Check gap between lastEnd and current start
                const quietTime = start - lastEnd;

                if (quietTime <= gap) {
                    // Merge: extend the incident
                    currentIncidentEnd = Math.max(currentIncidentEnd, end);
                    
                    // Add down time only if there is no overlap with existing covered time
                    // Since we process in order and merge, we just need to add the new part that wasn't covered.
                    // The new part is [currentIncidentEnd, end).
                    if (end > currentIncidentEnd) {
                        currentDownTime += end - currentIncidentEnd;
                    }
                    
                    lastEnd = end;
                } else {
                    // Gap is too large, finalize the current incident and start a new one
                    result.push({ service, start: currentIncidentStart, end: currentIncidentEnd, down: currentDownTime });
                    
                    currentIncidentStart = start;
                    currentIncidentEnd = end;
                    currentDownTime = end - start;
                    lastEnd = end;
                }
            }
        }

        // Push the final incident for this service group
        if (currentIncidentStart !== null) {
            result.push({ service, start: currentIncidentStart, end: currentIncidentEnd, down: currentDownTime });
        }
    }

    // Sort the whole report by start, then service in ASCII order, then end, all ascending
    result.sort((a, b) => {
        if (a.start !== b.start) return a.start - b.start;
        if (a.service !== b.service) return a.service.localeCompare(b.service);
        return a.end - b.end;
    });

    return result;
}