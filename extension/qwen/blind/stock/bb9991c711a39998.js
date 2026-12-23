function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  const currentStock = {};
  for (const sku in initialStock) {
    if (Object.prototype.hasOwnProperty.call(initialStock, sku)) {
      currentStock[sku] = initialStock[sku];
    }
  }

  // Sort orders: rush orders first, then by arrival order (original index)
  const sortedOrders = [...orders].sort((a, b) => {
    if (a.rush && !b.rush) return -1;
    if (!a.rush && b.rush) return 1;
    return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
  });

  const results = [];

  for (const order of sortedOrders) {
    let canShip = true;
    const shortageMap = new Map();

    // Aggregate quantities per SKU for this order to handle repeated lines
    const skuTotals = {};
    for (const [sku, qty] of order.items) {
      if (!Object.prototype.hasOwnProperty.call(skuTotals, sku)) {
        skuTotals[sku] = 0;
      }
      skuTotals[sku] += qty;
    }

    // Check stock availability for all aggregated SKUs
    for (const sku in skuTotals) {
      if (!Object.prototype.hasOwnProperty.call(skuTotals, sku)) continue;
      const needed = skuTotals[sku];
      const available = currentStock[sku] || 0;

      if (needed > available) {
        canShip = false;
        shortageMap.set(sku, needed - available);
      }
    }

    if (canShip) {
      // Deduct stock
      for (const sku in skuTotals) {
        if (!Object.prototype.hasOwnProperty.call(skuTotals, sku)) continue;
        const qty = skuTotals[sku];
        currentStock[sku] -= qty;
      }

      results.push({
        id: order.id,
        status: "shipped",
        short: {}
      });
    } else {
      // Convert Map to plain object for JSON serialization
      const shortObj = {};
      shortageMap.forEach((val, key) => {
        shortObj[key] = val;
      });

      results.push({
        id: order.id,
        status: "waiting",
        short: shortObj
      });
    }
  }

  // Convert currentStock to plain object for JSON serialization
  const remaining = {};
  for (const sku in currentStock) {
    if (Object.prototype.hasOwnProperty.call(currentStock, sku)) {
      remaining[sku] = currentStock[sku];
    }
  }

  return { results, remaining };
}