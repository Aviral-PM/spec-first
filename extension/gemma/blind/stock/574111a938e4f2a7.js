function solve(input) {
  const { stock, orders } = input;
  const inventory = new Map();
  for (const [sku, qty] of Object.entries(stock)) {
    inventory.set(sku, qty);
  }

  const results = [];
  const remaining = {};

  // Separate orders into tiers
  const rushOrders = [];
  const normalOrders = [];

  for (const order of orders) {
    if (order.rush) {
      rushOrders.push(order);
    } else {
      normalOrders.push(order);
    }
  }

  const processOrder = (order) => {
    const status = "waiting";
    const short = {};
    let canShip = true;

    // Aggregate items for the order (handle repeated SKUs)
    const demand = new Map();
    for (const [sku, qty] of order.items) {
      const current = demand.get(sku) || 0;
      demand.set(sku, current + qty);
    }

    // Check if all items are available
    for (const [sku, qty] of demand.entries()) {
      const available = inventory.get(sku) || 0;
      if (available < qty) {
        canShip = false;
        break;
      }
    }

    if (canShip) {
      status = "shipped";
      for (const [sku, qty] of demand.entries()) {
        inventory.set(sku, inventory.get(sku) - qty);
      }
    } else {
      // Calculate shortages
      for (const [sku, qty] of demand.entries()) {
        const available = inventory.get(sku) || 0;
        if (available < qty) {
          short[sku] = qty - available;
        }
      }
    }

    return {
      id: order.id,
      status: status,
      short: short
    };
  };

  // Process Rush first, then Normal
  const queue = [...rushOrders, ...normalOrders];
  
  // We need to maintain the original order of the input for the results array
  // The requirements say: "return {results, remaining} ... for each order in original input order"
  // This means we need to map the results back to the original indices.
  
  const orderMap = new Map();
  orders.forEach((_, index) => {
    orderMap.set(index, null);
  });

  // To keep original order, we store results by original index
  const finalResults = new Array(orders.length);

  // Re-process with index tracking
  const processedOrders = [];
  // We need to process: Rush (in order of appearance) then Normal (in order of appearance)
  const rushIdx = [];
  const normalIdx = [];
  orders.forEach((_, i) => {
    if (orders[i].rush) rushIdx.push(i);
    else normalIdx.push(i);
  });

  const processSequence = [...rushIdx, ...normalIdx];

  for (const idx of processSequence) {
    const order = orders[idx];
    const demand = new Map();
    for (const [sku, qty] of order.items) {
      const current = demand.get(sku) || 0;
      demand.set(sku, current + qty);
    }

    let canShip = true;
    for (const [sku, qty] of demand.entries()) {
      if ((inventory.get(sku) || 0) < qty) {
        canShip = false;
        break;
      }
    }

    if (canShip) {
      for (const [sku, qty] of demand.entries()) {
        inventory.set(sku, (inventory.get(sku) || 0) - qty);
      }
      finalResults[idx] = { id: order.id, status: "shipped", short: {} };
    } else {
      const short = {};
      for (const [sku, qty] of demand.entries()) {
        const available = inventory.get(sku) || 0;
        if (available < qty) {
          short[sku] = qty - available;
        }
      }
      finalResults[idx] = { id: order.id, status: "waiting", short: short };
    }
  }

  // Prepare remaining
  for (const sku of Object.keys(stock)) {
    remaining[sku] = inventory.get(sku) || 0;
  }
  // Ensure all keys from stock are present even if not in inventory map (though they should be)
  for (const sku in stock) {
    if (remaining[sku] === undefined) remaining[sku] = 0;
  }

  return {
    results: finalResults,
    remaining: remaining
  };
}