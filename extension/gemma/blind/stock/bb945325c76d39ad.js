function solve(input) {
  const { stock, orders } = input;
  const inventory = new Map();
  for (const [sku, qty] of Object.entries(stock)) {
    inventory.set(sku, qty);
  }

  const results = [];
  const remaining = {};

  // Separate orders into tiers: Rush first, then Normal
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
    const orderShort = {};
    let canShip = true;

    // Aggregate items for the same SKU in the same order
    const demand = new Map();
    for (const [sku, qty] of order.items) {
      demand.set(sku, (demand.get(sku) || 0) + qty);
    }

    // Check if all items are available
    for (const [sku, qty] of demand) {
      const available = inventory.get(sku) || 0;
      if (available < qty) {
        canShip = false;
        orderShort[sku] = qty - available;
      }
    }

    if (canShip) {
      // Deduct from inventory
      for (const [sku, qty] of demand) {
        inventory.set(sku, (inventory.get(sku) || 0) - qty);
      }
      return {
        id: order.id,
        status: "shipped",
        short: {}
      };
    } else {
      // Calculate shortages for all items in this order
      for (const [sku, qty] of demand) {
        const available = inventory.get(sku) || 0;
        if (available < qty) {
          orderShort[sku] = qty - available;
        }
      }
      return {
        id: order.id,
        status: "waiting",
        short: orderShort
      };
    }
  };

  // Process Rush orders
  for (const order of rushOrders) {
    results.push(processOrder(order));
  }

  // Process Normal orders
  for (const order of normalOrders) {
    results.push(processOrder(order));
  }

  // Final inventory state
  for (const [sku, qty] of inventory) {
    remaining[sku] = qty;
  }

  return {
    results,
    remaining
  };
}