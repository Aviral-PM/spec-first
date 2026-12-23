function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  let currentStock = {};
  for (const sku in initialStock) {
    currentStock[sku] = initialStock[sku];
  }

  // Separate orders into rush and non-rush tiers while preserving original order
  const rushOrders = [];
  const normalOrders = [];
  
  for (let i = 0; i < orders.length; i++) {
    if (orders[i].rush) {
      rushOrders.push(orders[i]);
    } else {
      normalOrders.push(orders[i]);
    }
  }

  // Combine tiers: Rush first (preserving their relative order), then Normal (preserving their relative order)
  const sortedOrders = [...rushOrders, ...normalOrders];

  const results = [];
  
  // Process orders in the prioritized sequence
  for (const order of sortedOrders) {
    let canShip = true;
    const missing = {};
    
    // Check if all items in the order can be fulfilled
    for (const item of order.items) {
      const [sku, qty] = item;
      if (!currentStock.hasOwnProperty(sku)) {
        currentStock[sku] = 0;
      }
      
      if (currentStock[sku] < qty) {
        canShip = false;
        // Track the deficit for this SKU
        const deficit = qty - currentStock[sku];
        missing[sku] = (missing[sku] || 0) + deficit;
      } else {
        // Consume stock
        currentStock[sku] -= qty;
      }
    }

    if (canShip) {
      results.push({
        id: order.id,
        status: 'shipped',
        short: {}
      });
    } else {
      results.push({
        id: order.id,
        status: 'waiting',
        short: missing
      });
    }
  }

  // Ensure remaining stock has all original keys (even if zero)
  const remaining = {};
  for (const sku in initialStock) {
    remaining[sku] = currentStock[sku];
  }

  return { results, remaining };
}