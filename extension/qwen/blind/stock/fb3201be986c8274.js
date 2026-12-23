function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  let currentStock = {};
  for (const sku in initialStock) {
    currentStock[sku] = initialStock[sku];
  }

  // Separate orders into rush and non-rush while preserving original indices
  const rushOrders = [];
  const normalOrders = [];
  
  orders.forEach((order, index) => {
    if (order.rush) {
      rushOrders.push({ order, index });
    } else {
      normalOrders.push({ order, index });
    }
  });

  // Sort rush orders by their original arrival order (index)
  rushOrders.sort((a, b) => a.index - b.index);
  
  // Sort normal orders by their original arrival order (index)
  normalOrders.sort((a, b) => a.index - b.index);

  const allProcessed = [...rushOrders, ...normalOrders];

  const results = new Array(orders.length).fill(null).map(() => ({ id: null, status: null, short: null }));
  
  // Process orders
  for (const { order, index } of allProcessed) {
    const { id, items } = order;
    
    if (items.length === 0) {
      results[index] = { id, status: 'shipped', short: {} };
      continue;
    }

    // Calculate total required per SKU for this order
    const needed = {};
    let canShip = true;
    const missing = {};

    for (const [sku, qty] of items) {
      if (!needed[sku]) needed[sku] = 0;
      needed[sku] += qty;

      if (!currentStock.hasOwnProperty(sku)) {
        currentStock[sku] = 0;
      }

      if (currentStock[sku] < needed[sku]) {
        canShip = false;
        // Track missing quantity for this SKU at this turn
        const deficit = needed[sku] - currentStock[sku];
        if (!missing[sku]) missing[sku] = 0;
        missing[sku] += deficit;
      }
    }

    if (canShip) {
      // Deduct stock
      for (const [sku, qty] of items) {
        currentStock[sku] -= qty;
      }
      results[index] = { id, status: 'shipped', short: {} };
    } else {
      results[index] = { id, status: 'waiting', short: missing };
    }
  }

  // Ensure remaining stock has all original keys (even if zero)
  const remaining = {};
  for (const sku in initialStock) {
    remaining[sku] = currentStock[sku];
  }

  return { results, remaining };
}