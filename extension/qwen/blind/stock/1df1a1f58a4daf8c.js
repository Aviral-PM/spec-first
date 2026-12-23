function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  let currentStock = {};
  for (const sku in initialStock) {
    if (initialStock.hasOwnProperty(sku)) {
      currentStock[sku] = initialStock[sku];
    }
  }

  // Separate orders into rush and non-rush, maintaining original relative order within each tier
  const rushOrders = [];
  const normalOrders = [];

  for (const order of orders) {
    if (order.rush) {
      rushOrders.push(order);
    } else {
      normalOrders.push(order);
    }
  }

  // Combine tiers: Rush first, then Normal
  const sortedOrders = [...rushOrders, ...normalOrders];

  const results = [];

  for (const order of sortedOrders) {
    let canShip = true;
    const shortages = {};

    // Check if we have enough stock for every line in the order
    for (let i = 0; i < order.items.length; i++) {
      const [sku, qty] = order.items[i];
      
      // Treat absent stock as zero
      const availableQty = currentStock[sku] !== undefined ? currentStock[sku] : 0;

      if (availableQty < qty) {
        canShip = false;
        shortages[sku] = qty - availableQty;
      }
    }

    if (canShip) {
      // Deduct stock
      for (let i = 0; i < order.items.length; i++) {
        const [sku, qty] = order.items[i];
        currentStock[sku] -= qty;
      }
      results.push({
        id: order.id,
        status: 'shipped',
        short: {}
      });
    } else {
      // Report waiting with shortages
      results.push({
        id: order.id,
        status: 'waiting',
        short: shortages
      });
    }
  }

  // Prepare remaining stock, including zero values for SKUs that were fully depleted or never touched
  const remaining = {};
  
  // First, include all original stock keys with their final values
  for (const sku in currentStock) {
    if (currentStock.hasOwnProperty(sku)) {
      remaining[sku] = currentStock[sku];
    }
  }

  // Second, ensure any SKU mentioned in orders that ended up at zero is present in the result
  // This handles the "including zero" requirement for SKUs that might not be in original stock if they were consumed? 
  // Actually, re-reading: "Remaining maps exactly the incoming stock keys". 
  // So we should only return keys that existed in the initial input.
  // However, if a SKU was in orders but not in initial stock, it effectively has 0 remaining.
  // The requirement says "maps exactly the incoming stock keys". This implies we only output keys present in `initialStock`.
  
  // Let's stick to the strict interpretation: "maps exactly the incoming stock keys".
  // We already built `remaining` from `currentStock` which is a copy of `initialStock`.
  // So `remaining` only contains keys from `initialStock`.

  return { results, remaining };
}