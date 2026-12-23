function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  const currentStock = {};
  for (const sku in initialStock) {
    if (Object.prototype.hasOwnProperty.call(initialStock, sku)) {
      currentStock[sku] = initialStock[sku];
    }
  }

  // Separate orders into rush and non-rush arrays while preserving original order within tiers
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

    // Calculate total demand per SKU for this order
    const demand = {};
    let canFulfill = true;
    
    for (const [sku, qty] of items) {
      if (!Object.prototype.hasOwnProperty.call(demand, sku)) {
        demand[sku] = 0;
      }
      demand[sku] += qty;
      
      // Check if we have enough stock for this specific SKU
      if (currentStock[sku] < demand[sku]) {
        canFulfill = false;
        break;
      }
    }

    if (canFulfill) {
      // Deduct stock
      for (const [sku, qty] of items) {
        currentStock[sku] -= qty;
      }
      
      results.push({
        id,
        status: 'shipped',
        short: {}
      });
    } else {
      // Calculate shortage
      const short = {};
      for (const [sku, qty] of items) {
        if (!Object.prototype.hasOwnProperty.call(short, sku)) {
          short[sku] = 0;
        }
        const available = currentStock[sku];
        if (available < demand[sku]) {
          short[sku] = demand[sku] - available;
        }
      }
      
      results.push({
        id,
        status: 'waiting',
        short
      });
    }
  }

  // Build remaining stock object including keys with zero quantity
  const remaining = {};
  for (const sku in currentStock) {
    if (Object.prototype.hasOwnProperty.call(currentStock, sku)) {
      remaining[sku] = currentStock[sku];
    }
  }

  return { results, remaining };
}