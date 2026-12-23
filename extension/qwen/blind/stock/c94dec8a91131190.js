function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  const currentStock = {};
  for (const sku in initialStock) {
    if (initialStock.hasOwnProperty(sku)) {
      currentStock[sku] = initialStock[sku];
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

  // Combine both lists: rush first, then normal. 
  // Since we iterate the original array to separate them, the relative order within each tier is preserved.
  const sortedOrders = [...rushOrders, ...normalOrders];

  const results = [];

  for (const order of sortedOrders) {
    const { id, items } = order;
    
    // Handle empty orders
    if (items.length === 0) {
      results.push({
        id,
        status: 'shipped',
        short: {}
      });
      continue;
    }

    // Aggregate demand for this order to handle repeated SKUs in the same order
    const demand = {};
    let canShip = true;
    const shortage = {};

    for (const [sku, qty] of items) {
      if (!demand.hasOwnProperty(sku)) {
        demand[sku] = 0;
      }
      demand[sku] += qty;
      
      // Check if we have enough stock immediately to flag potential failure
      if (currentStock[sku] === undefined || currentStock[sku] < qty) {
        canShip = false;
      }
    }

    if (canShip) {
      // Deduct stock
      for (const sku in demand) {
        if (demand.hasOwnProperty(sku)) {
          currentStock[sku] -= demand[sku];
        }
      }
      
      results.push({
        id,
        status: 'shipped',
        short: {}
      });
    } else {
      // Calculate exact shortage
      const finalShortage = {};
      for (const sku in demand) {
        if (demand.hasOwnProperty(sku)) {
          const available = currentStock[sku] || 0;
          if (available < demand[sku]) {
            finalShortage[sku] = demand[sku] - available;
          }
        }
      }
      
      results.push({
        id,
        status: 'waiting',
        short: finalShortage
      });
    }
  }

  // Build remaining stock object including zero quantities
  const remaining = {};
  for (const sku in currentStock) {
    if (currentStock.hasOwnProperty(sku)) {
      remaining[sku] = currentStock[sku];
    }
  }

  return { results, remaining };
}