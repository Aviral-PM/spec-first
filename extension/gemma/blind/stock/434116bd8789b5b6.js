function solve(input) {
  const { stock, orders } = input;
  const currentStock = new Map();
  for (const [sku, qty] of Object.entries(stock)) {
    currentStock.set(sku, qty);
  }

  const results = [];
  const remaining = {};

  const processOrder = (order) => {
    const items = new Map();
    for (const [sku, qty] of order.items) {
      const existing = items.get(sku) || 0;
      items.set(sku, existing + qty);
    }

    let canShip = true;
    const short = {};

    for (const [sku, qty] of items) {
      const available = currentStock.get(sku) || 0;
      if (available < qty) {
        canShip = false;
        short[sku] = qty - available;
      }
    }

    if (canShip) {
      for (const [sku, qty] of items) {
        currentStock.set(sku, (currentStock.get(sku) || 0) - qty);
      }
      results.push({
        id: order.id,
        status: "shipped",
        short: {}
      });
    } else {
      const fullShort = {};
      for (const [sku, qty] of items) {
        const available = currentStock.get(sku) || 0;
        if (available < qty) {
          fullShort[sku] = qty - available;
        }
      }
      results.push({
        id: order.id,
        status: "waiting",
        short: fullShort
      });
    }
  };

  const rushOrders = [];
  const normalOrders = [];

  for (const order of orders) {
    if (order.rush) {
      rushOrders.push(order);
    } else {
      normalOrders.push(order);
    }
  }

  for (const order of rushOrders) {
    processOrder(order);
  }
  for (const order of normalOrders) {
    processOrder(order);
  }

  for (const sku of Object.keys(stock)) {
    remaining[sku] = currentStock.get(sku) || 0;
  }

  return {
    results,
    remaining
  };
}