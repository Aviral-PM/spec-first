function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  let currentStock = {};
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

  // Helper to process a single order
  function processOrder(order, stockMap) {
    const orderItems = order.items;
    
    // Handle empty orders
    if (orderItems.length === 0) {
      return { status: 'shipped', short: {} };
    }

    // Aggregate quantities per SKU for this order
    const aggregatedDemand = {};
    let totalQuantityNeeded = 0;
    
    for (const [sku, qty] of orderItems) {
      if (!aggregatedDemand[sku]) {
        aggregatedDemand[sku] = 0;
      }
      aggregatedDemand[sku] += qty;
      totalQuantityNeeded += qty;
    }

    // Check if we can fulfill the entire order
    const shortage = {};
    let canFulfill = true;

    for (const sku in aggregatedDemand) {
      if (Object.prototype.hasOwnProperty.call(aggregatedDemand, sku)) {
        const needed = aggregatedDemand[sku];
        const available = stockMap[sku] || 0;
        
        if (available < needed) {
          shortage[sku] = needed - available;
          canFulfill = false;
        }
      }
    }

    if (canFulfill) {
      // Deduct stock
      for (const sku in aggregatedDemand) {
        if (Object.prototype.hasOwnProperty.call(aggregatedDemand, sku)) {
          currentStock[sku] -= aggregatedDemand[sku];
        }
      }
      return { status: 'shipped', short: {} };
    } else {
      return { status: 'waiting', short: shortage };
    }
  }

  const results = [];

  // Process rush orders first (maintaining their original relative order)
  for (const order of rushOrders) {
    const result = processOrder(order, currentStock);
    results.push({ id: order.id, status: result.status, short: result.short });
  }

  // Process normal orders next (maintaining their original relative order)
  for (const order of normalOrders) {
    const result = processOrder(order, currentStock);
    results.push({ id: order.id, status: result.status, short: result.short });
  }

  return { results, remaining: currentStock };
}