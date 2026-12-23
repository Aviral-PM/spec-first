function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  const currentStock = {};
  for (const sku in initialStock) {
    if (Object.prototype.hasOwnProperty.call(initialStock, sku)) {
      currentStock[sku] = initialStock[sku];
    }
  }

  // Separate orders into rush and non-rush, preserving original order within tiers
  const rushOrders = [];
  const normalOrders = [];
  
  for (const order of orders) {
    if (order.rush) {
      rushOrders.push(order);
    } else {
      normalOrders.push(order);
    }
  }

  // Process rush orders first, then normal orders
  const allOrdersToProcess = [...rushOrders, ...normalOrders];
  
  const results = [];

  for (const order of allOrdersToProcess) {
    const { id, items } = order;
    
    // Handle empty orders: they ship immediately with no shortage
    if (items.length === 0) {
      results.push({
        id,
        status: 'shipped',
        short: {}
      });
      continue;
    }

    // Aggregate demand by SKU for this order
    const demand = {};
    let canFulfill = true;
    const shortage = {};

    for (const [sku, qty] of items) {
      if (!Object.prototype.hasOwnProperty.call(demand, sku)) {
        demand[sku] = 0;
      }
      demand[sku] += qty;
      
      if (!Object.prototype.hasOwnProperty.call(currentStock, sku)) {
        currentStock[sku] = 0;
      }

      if (demand[sku] > currentStock[sku]) {
        canFulfill = false;
        shortage[sku] = demand[sku] - currentStock[sku];
      }
    }

    if (canFulfill) {
      // Deduct stock
      for (const [sku, qty] of items) {
        if (!Object.prototype.hasOwnProperty.call(demand, sku)) continue;
        currentStock[sku] -= demand[sku];
      }
      
      results.push({
        id,
        status: 'shipped',
        short: {}
      });
    } else {
      // Calculate remaining stock for the report (currentStock already reflects what's left after failed attempts? No, we didn't deduct)
      // Wait, requirement says "leave all stock unchanged" if not complete.
      // So currentStock is still the original available stock at this point.
      
      results.push({
        id,
        status: 'waiting',
        short: shortage
      });
    }
  }

  const remaining = {};
  for (const sku in currentStock) {
    if (Object.prototype.hasOwnProperty.call(currentStock, sku)) {
      remaining[sku] = currentStock[sku];
    }
  }

  return { results, remaining };
}