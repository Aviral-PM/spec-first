function solve(input) {
    const { stock: initialStock, orders } = input;
    
    // Create a mutable copy of the stock map
    let currentStock = {};
    for (const sku in initialStock) {
        if (Object.prototype.hasOwnProperty.call(initialStock, sku)) {
            currentStock[sku] = initialStock[sku];
        } else {
            currentStock[sku] = 0;
        }
    }

    // Process orders: separate rush and non-rush, then sort by priority
    const rushOrders = [];
    const normalOrders = [];

    for (const order of orders) {
        if (order.rush) {
            rushOrders.push(order);
        } else {
            normalOrders.push(order);
        }
    }

    // Sort: Rush orders first (stable sort preserves original relative order), then normal orders
    // Since we push in original order, simple concatenation + stable sort by rush flag works.
    // However, to be explicit about "earlier arrival has first claim" within tiers:
    const sortedOrders = [...rushOrders, ...normalOrders];

    const results = [];

    for (const order of sortedOrders) {
        const { id, items } = order;
        
        // Handle empty orders
        if (!items || items.length === 0) {
            results.push({
                id,
                status: 'shipped',
                short: {}
            });
            continue;
        }

        // Aggregate demand for this order (combine repeated lines for same SKU)
        const demandMap = {};
        let canFulfill = true;
        const shortageMap = {};

        for (const [sku, qty] of items) {
            if (!demandMap.hasOwnProperty(sku)) {
                demandMap[sku] = 0;
            }
            demandMap[sku] += qty;
            
            // Check if we have enough stock immediately to decide status
            if (currentStock[sku] < demandMap[sku]) {
                canFulfill = false;
            }
        }

        if (canFulfill) {
            // Deduct stock
            for (const sku in demandMap) {
                if (Object.prototype.hasOwnProperty.call(demandMap, sku)) {
                    currentStock[sku] -= demandMap[sku];
                }
            }
            
            results.push({
                id,
                status: 'shipped',
                short: {}
            });
        } else {
            // Calculate shortages for the order
            const shortage = {};
            for (const [sku, qty] of items) {
                if (!demandMap.hasOwnProperty(sku)) {
                    demandMap[sku] = 0;
                }
                const available = currentStock[sku];
                if (available < demandMap[sku]) {
                    shortage[sku] = demandMap[sku] - available;
                }
            }

            results.push({
                id,
                status: 'waiting',
                short: shortage
            });
        }
    }

    // Build remaining stock object including zero quantities for all keys present in currentStock
    const remaining = {};
    for (const sku in currentStock) {
        if (Object.prototype.hasOwnProperty.call(currentStock, sku)) {
            remaining[sku] = currentStock[sku];
        }
    }

    return { results, remaining };
}