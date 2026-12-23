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

  // Combine both lists: rush first, then normal. Since we pushed in original order,
  // the "earlier arrival" requirement is naturally satisfied within each tier.
  const allOrdersToProcess = [...rushOrders, ...normalOrders];

  const results = [];

  for (const order of allOrdersToProcess) {
    const { id, items } = order;
    
    // Handle empty orders: they ship immediately with no shortage
    if (items.length === 0) {
      results.push({
        id,
        status: "shipped",
        short: {}
      });
      continue;
    }

    // Calculate total demand per SKU for this order
    const demand = {};
    let hasShortage = false;
    
    for (const [sku, qty] of items) {
      if (!Object.prototype.hasOwnProperty.call(demand, sku)) {
        demand[sku] = 0;
      }
      demand[sku] += qty;
      
      // Check if we have enough stock for this specific SKU
      if (currentStock[sku] < demand[sku]) {
        hasShortage = true;
      }
    }

    if (!hasShortage) {
      // Order can be fully shipped
      results.push({
        id,
        status: "shipped",
        short: {}
      });
      
      // Deduct stock
      for (const [sku, qty] of items) {
        currentStock[sku] -= qty;
      }
    } else {
      // Order cannot be fully shipped. Calculate shortages.
      const shortage = {};
      for (const [sku, qty] of items) {
        if (currentStock[sku] < qty) {
          shortage[sku] = qty - currentStock[sku];
        }
      }
      
      results.push({
        id,
        status: "waiting",
        short: shortage
      });
      // Stock remains unchanged
    }
  }

  return {
    results,
    remaining: currentStock
  };
}