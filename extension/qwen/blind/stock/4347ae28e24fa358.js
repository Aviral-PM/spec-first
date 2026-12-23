function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  const currentStock = {};
  for (const sku in initialStock) {
    if (Object.prototype.hasOwnProperty.call(initialStock, sku)) {
      currentStock[sku] = initialStock[sku];
    } else {
      currentStock[sku] = 0;
    }
  }

  // Separate orders into rush and non-rush arrays to prioritize
  const rushOrders = [];
  const normalOrders = [];

  for (const order of orders) {
    if (order.rush) {
      rushOrders.push(order);
    } else {
      normalOrders.push(order);
    }
  }

  // Combine both arrays maintaining priority: rush first, then normal
  const sortedOrders = [...rushOrders, ...normalOrders];

  const results = [];

  for (const order of sortedOrders) {
    const { id, items } = order;
    
    // Handle empty orders
    if (!items || items.length === 0) {
      results.push({
        id,
        status: "shipped",
        short: {}
      });
      continue;
    }

    // Aggregate quantities per SKU for the current order
    const aggregatedDemand = {};
    for (const [sku, qty] of items) {
      if (!aggregatedDemand[sku]) {
        aggregatedDemand[sku] = 0;
      }
      aggregatedDemand[sku] += qty;
    }

    // Check availability for all SKUs in the order
    let canShip = true;
    const shortageMap = {};

    for (const sku in aggregatedDemand) {
      if (!Object.prototype.hasOwnProperty.call(aggregatedDemand, sku)) continue;
      
      const required = aggregatedDemand[sku];
      const available = currentStock[sku] || 0;

      if (available < required) {
        canShip = false;
        shortageMap[sku] = required - available;
      }
    }

    if (canShip) {
      // Deduct stock
      for (const sku in aggregatedDemand) {
        if (Object.prototype.hasOwnProperty.call(aggregatedDemand, sku)) {
          currentStock[sku] -= aggregatedDemand[sku];
        }
      }
      
      results.push({
        id,
        status: "shipped",
        short: {}
      });
    } else {
      // Order cannot be fully shipped
      results.push({
        id,
        status: "waiting",
        short: shortageMap
      });
    }
  }

  // Prepare remaining stock (only include keys that exist in currentStock)
  const remaining = {};
  for (const sku in currentStock) {
    if (Object.prototype.hasOwnProperty.call(currentStock, sku)) {
      remaining[sku] = currentStock[sku];
    }
  }

  return { results, remaining };
}