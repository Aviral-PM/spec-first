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
      const current = items.get(sku) || 0;
      items.set(sku, current + qty);
    }

    let canShip = true;
    for (const [sku, qty] of items) {
      const available = currentStock.get(sku) || 0;
      if (available < qty) {
        canShip = false;
        break;
      }
    }

    if (canShip) {
      for (const [sku, qty] of items) {
        currentStock.set(sku, currentStock.get(sku) - qty);
      }
      results.push({
        id: order.id,
        status: "shipped",
        short: {}
      });
    } else {
      const short = {};
      for (const [sku, qty] of items) {
        const available = currentStock.get(sku) || 0;
        if (available < qty) {
          short[sku] = qty - available;
        }
      }
      results.push({
        id: order.id,
        status: "waiting",
        short: short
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

  for (const [sku, qty] of currentStock) {
    remaining[sku] = qty;
  }

  return {
    results,
    remaining
  };
}