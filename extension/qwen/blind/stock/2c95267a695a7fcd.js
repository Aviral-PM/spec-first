function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  const remaining = {};
  for (const sku in initialStock) {
    if (Object.prototype.hasOwnProperty.call(initialStock, sku)) {
      remaining[sku] = initialStock[sku];
    }
  }

  // Process orders: prioritize rush orders, then by original index
  const processedOrders = [];
  
  // Separate rush and non-rush orders, keeping original indices for stability
  const rushOrders = [];
  const normalOrders = [];
  
  for (let i = 0; i < orders.length; i++) {
    const order = orders[i];
    if (order.rush) {
      rushOrders.push({ id: order.id, originalIndex: i, items: order.items });
    } else {
      normalOrders.push({ id: order.id, originalIndex: i, items: order.items });
    }
  }

  // Sort rush orders by original index (stable sort)
  rushOrders.sort((a, b) => a.originalIndex - b.originalIndex);
  
  // Sort normal orders by original index (stable sort)
  normalOrders.sort((a, b) => a.originalIndex - b.originalIndex);

  const allOrdersToProcess = [...rushOrders, ...normalOrders];

  const results = [];

  for (const order of allOrdersToProcess) {
    const { id, items } = order;
    
    // Handle empty orders: they ship immediately with no shortage
    if (!items || items.length === 0) {
      results.push({
        id,
        status: "shipped",
        short: {}
      });
      continue;
    }

    // Aggregate demand by SKU for this order
    const demand = {};
    let canShip = true;
    const shortageMap = {};

    for (const [sku, qty] of items) {
      if (!demand[sku]) demand[sku] = 0;
      demand[sku] += qty;

      if (!remaining[sku]) {
        remaining[sku] = 0;
      }

      if (remaining[sku] < demand[sku]) {
        canShip = false;
        shortageMap[sku] = demand[sku] - remaining[sku];
      }
    }

    if (canShip) {
      // Deduct stock
      for (const [sku, qty] of items) {
        if (!remaining[sku]) remaining[sku] = 0;
        remaining[sku] -= qty;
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

  return {
    results,
    remaining
  };
}