function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  const currentStock = {};
  for (const [sku, qty] of Object.entries(initialStock)) {
    currentStock[sku] = Number(qty);
  }

  // Process orders: separate into rush and non-rush, then sort each group by arrival order
  const rushOrders = [];
  const normalOrders = [];

  for (const order of orders) {
    if (order.rush) {
      rushOrders.push(order);
    } else {
      normalOrders.push(order);
    }
  }

  // Sort by arrival order (index in original array) to maintain stability within tiers
  rushOrders.sort((a, b) => orders.indexOf(a) - orders.indexOf(b));
  normalOrders.sort((a, b) => orders.indexOf(a) - orders.indexOf(b));

  const allProcessedOrders = [...rushOrders, ...normalOrders];

  const results = [];
  let remainingStock = {};

  // Initialize remaining stock from currentStock
  for (const sku in currentStock) {
    remainingStock[sku] = currentStock[sku];
  }

  for (const order of allProcessedOrders) {
    const { id, rush, items } = order;
    
    // Handle empty orders
    if (items.length === 0) {
      results.push({ id, status: "shipped", short: {} });
      continue;
    }

    // Aggregate demand for each SKU in this order
    const demandMap = {};
    for (const [sku, qty] of items) {
      if (!demandMap[sku]) {
        demandMap[sku] = 0;
      }
      demandMap[sku] += Number(qty);
    }

    // Calculate shortages
    const short = {};
    let canShip = true;

    for (const sku in demandMap) {
      const available = remainingStock[sku] || 0;
      const needed = demandMap[sku];
      
      if (available < needed) {
        short[sku] = needed - available;
        canShip = false;
      }
    }

    if (canShip) {
      // Deduct stock
      for (const sku in demandMap) {
        remainingStock[sku] -= demandMap[sku];
      }
      results.push({ id, status: "shipped", short: {} });
    } else {
      results.push({ id, status: "waiting", short });
    }
  }

  return { results, remaining: remainingStock };
}