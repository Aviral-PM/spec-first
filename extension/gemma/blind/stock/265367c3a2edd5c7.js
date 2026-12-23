function solve(input) {
  const { stock, orders } = input;
  const currentStock = new Map();
  for (const [sku, qty] of Object.entries(stock)) {
    currentStock.set(sku, qty);
  }

  const results = [];
  const remaining = {};

  // Group orders by priority: Rush first, then non-rush
  const rushOrders = [];
  const normalOrders = [];

  for (const order of orders) {
    if (order.rush) {
      rushOrders.push(order);
    } else {
      normalOrders.push(order);
    }
  }

  const processOrder = (order) => {
    const short = {};
    let canShip = true;

    // Aggregate items in case of repeated SKUs in the same order
    const demand = new Map();
    for (const [sku, qty] of order.items) {
      demand.set(sku, (demand.get(sku) || 0) + qty);
    }

    // Check if all items are available
    for (const [sku, qty] of demand) {
      const available = currentStock.get(sku) || 0;
      if (available < qty) {
        canShip = false;
        short[sku] = (demand.get(sku)) - available;
      }
    }

    if (canShip) {
      for (const [sku, qty] of demand) {
        currentStock.set(sku, currentStock.get(sku) - qty);
      }
      return {
        id: order.id,
        status: "shipped",
        short: {}
      };
    } else {
      // Calculate shortages for all items in this order
      for (const [sku, qty] of demand) {
        const available = currentStock.get(sku) || 0;
        if (available < qty) {
          short[sku] = qty - available;
        }
      }
      return {
        id: order.id,
        status: "waiting",
        short: short
      };
    }
  };

  // Process orders in priority order
  const allOrdersToProcess = [...rushOrders, ...normalOrders];
  
  // We need to maintain the original order of results, 
  // but the logic requires processing in priority order.
  // Let's map original indices to results.
  const resultMap = new Map();
  
  // To preserve original order, we'll iterate through the original list 
  // but the logic must be applied to the priority-sorted list.
  // Actually, the requirement says "return results in original input order".
  
  const processedResults = [];
  // Re-evaluating: The logic must be: 
  // 1. Determine order of processing (Rush first, then original order)
  // 2. Execute processing
  // 3. Map results back to original indices.

  const orderQueue = [];
  for (let i = 0; i < orders.length; i++) {
    orderQueue.push({ order: orders[i], originalIndex: i });
  }

  // Sort: Rush first, then by original index
  orderQueue.sort((a, b) => {
    if (a.order.rush !== b.order.rush) {
      return a.order.rush ? -1 : 1;
    }
    return a.originalIndex - b.originalIndex;
  });

  const finalResults = new Array(orders.length);

  for (const entry of orderQueue) {
    const res = processOrder(entry.order);
    finalResults[entry.originalIndex] = res;
  }

  // Prepare remaining stock
  for (const [sku, qty] of currentStock) {
    remaining[sku] = qty;
  }
  // Ensure all original keys are in remaining
  for (const sku in stock) {
      if (remaining[sku] === undefined) remaining[sku] = 0;
    }

  return {
    results: finalResults,
    remaining: remaining
  };
}