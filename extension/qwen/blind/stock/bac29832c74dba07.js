function solve(input) {
  const { stock, orders } = input;
  
  // Create a mutable copy of the stock map for tracking remaining units
  let currentStock = {};
  for (const sku in stock) {
    if (stock.hasOwnProperty(sku)) {
      currentStock[sku] = stock[sku];
    }
  }

  // Separate orders into rush and non-rush tiers while preserving original indices
  const rushOrders = [];
  const normalOrders = [];
  
  for (let i = 0; i < orders.length; i++) {
    if (orders[i].rush) {
      rushOrders.push({ id: orders[i].id, index: i });
    } else {
      normalOrders.push({ id: orders[i].id, index: i });
    }
  }

  // Sort rush orders by their original arrival order (stable sort based on index)
  rushOrders.sort((a, b) => a.index - b.index);
  
  // Sort normal orders by their original arrival order (stable sort based on index)
  normalOrders.sort((a, b) => a.index - b.index);

  const allProcessed = [...rushOrders, ...normalOrders];

  const results = new Array(orders.length);
  let remaining = {};

  // Initialize remaining with original stock keys
  for (const sku in currentStock) {
    if (currentStock.hasOwnProperty(sku)) {
      remaining[sku] = currentStock[sku];
    }
  }

  // Process each order
  for (const { id, index } of allProcessed) {
    const order = orders[index];
    let canShip = true;
    const missing = {};

    // Calculate total required quantity per SKU for this order
    const skuTotals = {};
    for (const item of order.items) {
      const [sku, qty] = item;
      if (!skuTotals[sku]) {
        skuTotals[sku] = 0;
      }
      skuTotals[sku] += qty;
    }

    // Check availability for each SKU in the order
    for (const sku in skuTotals) {
      if (skuTotals.hasOwnProperty(sku)) {
        const required = skuTotals[sku];
        const available = currentStock[sku] || 0;

        if (available < required) {
          canShip = false;
          missing[sku] = required - available;
        }
      }
    }

    // Determine status and short object
    if (canShip) {
      results[index] = { id, status: "shipped", short: {} };
      
      // Deduct from current stock
      for (const item of order.items) {
        const [sku, qty] = item;
        if (currentStock[sku] !== undefined) {
          currentStock[sku] -= qty;
        }
      }
    } else {
      results[index] = { id, status: "waiting", short: missing };
    }
  }

  // Ensure remaining has exactly the original stock keys
  const originalStockKeys = Object.keys(stock);
  remaining = {};
  for (const sku of originalStockKeys) {
    remaining[sku] = currentStock[sku];
  }

  return { results, remaining };
}