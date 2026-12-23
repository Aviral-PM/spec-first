function solve(input) {
  const { stock, orders } = input;
  const inventory = new Map();
  for (const [sku, qty] of Object.entries(stock)) {
    inventory.set(sku, qty);
  }

  const results = [];
  const remaining = {};

  // Separate orders into rush and non-rush while maintaining original order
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
    const short = {};
    let canShip = true;

    // Aggregate quantities for the same SKU in one order
    const demand = new Map();
    for (const [sku, qty] of order.items) {
      demand.set(sku, (demand.get(sku) || 0) + qty);
    }

    // Check availability
    for (const [sku, qty] of demand) {
      const available = inventory.get(sku) || 0;
      if (available < qty) {
        canShip = false;
        short[sku] = qty - available;
      }
    }

    if (canShip) {
      // Deduct stock
      for (const [sku, qty] of demand) {
        const current = inventory.get(sku) || 0;
        inventory.set(sku, current - qty);
      }
      return {
        id: order.id,
        status: "shipped",
        short: {}
      };
    } else {
      // Calculate shortages for all items in the order
      for (const [sku, qty] of demand) {
        const available = inventory.get(sku) || 0;
        if (available < qty) {
          short[sku] = qty - available;
        }
      }
      return {
        id: order.id,
        status: "waiting",
        short: short
      };
    }
  };

  // Process all rush orders first
  for (const order of rushOrders) {
    results.push(processOrder(order));
  }

  // Process all normal orders
  for (const order of normalOrders) {
    results.push(processOrder(order));
  }

  // Final inventory mapping
  for (const sku in stock) {
    remaining[sku] = inventory.get(sku) || 0;
  }

  return {
    results,
    remaining
  };
}