function solve(input) {
    const { stock: initialStock, orders } = input;
    
    // Create a mutable copy of the stock map
    const currentStock = {};
    for (const sku in initialStock) {
        if (initialStock.hasOwnProperty(sku)) {
            currentStock[sku] = initialStock[sku];
        } else {
            currentStock[sku] = 0;
        }
    }

    // Define the processing order: Rush orders first, then non-rush orders
    // We need to preserve the original relative order within each tier.
    const rushOrders = [];
    const normalOrders = [];

    for (let i = 0; i < orders.length; i++) {
        if (orders[i].rush) {
            rushOrders.push(orders[i]);
        } else {
            normalOrders.push(orders[i]);
        }
    }

    const processingOrder = [...rushOrders, ...normalOrders];

    // Results array to store outcomes in the original input order
    const results = new Array(orders.length);

    // Helper to process a single order
    function processOrder(order) {
        if (order.items.length === 0) {
            return { status: 'shipped', short: {} };
        }

        // Aggregate quantities per SKU for this order
        const needed = {};
        let totalNeeded = 0;

        for (const item of order.items) {
            const sku = item[0];
            const qty = item[1];
            
            if (!needed[sku]) {
                needed[sku] = 0;
            }
            needed[sku] += qty;
            totalNeeded += qty;
        }

        // Check availability
        let canFulfill = true;
        const missing = {};

        for (const sku in needed) {
            if (currentStock[sku] === undefined) {
                currentStock[sku] = 0;
            }
            
            if (currentStock[sku] < needed[sku]) {
                canFulfill = false;
                const deficit = needed[sku] - currentStock[sku];
                missing[sku] = deficit;
            }
        }

        if (canFulfill) {
            // Reserve the stock
            for (const sku in needed) {
                currentStock[sku] -= needed[sku];
            }
            return { status: 'shipped', short: {} };
        } else {
            return { status: 'waiting', short: missing };
        }
    }

    // Process orders in the defined priority order
    for (const order of processingOrder) {
        const result = processOrder(order);
        
        // Find the original index to place the result correctly
        const originalIndex = orders.findIndex(o => o.id === order.id);
        results[originalIndex] = result;
    }

    // Construct remaining stock object ensuring all original keys are present
    const remaining = {};
    for (const sku in initialStock) {
        if (initialStock.hasOwnProperty(sku)) {
            remaining[sku] = currentStock[sku];
        } else {
            remaining[sku] = 0;
        }
    }

    return { results, remaining };
}