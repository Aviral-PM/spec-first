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
      items.set(sku, (items.get(sku) || 0) + qty);
    }

    let canShip = true;
    const requirements = [];

    for (const [sku, qty] of items) {
      const available = currentStock.get(sku) || 0;
      if (available < qty) {
        canShip = false;
      }
      requirements.push({ sku, needed: qty, available: currentStock.get(sku) || 0 });
    }

    if (canShip) {
      for (const req of requirements) {
        currentStock.set(req.sku, currentStock.get(req.sku) - req.needed);
      }
      results.push({
        id: order.id,
        status: "shipped",
        short: {}
      });
    } else {
      const short = {};
      for (const req of requirements) {
        if (req.available < req.needed) {
          short[req.sku] = req.needed - req.available;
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