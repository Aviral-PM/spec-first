function solve(input) {
  const { stock, orders } = input;
  const inventory = new Map();
  for (const [sku, qty] of Object.entries(stock)) {
    inventory.set(sku, qty);
  }

  const results = [];
  const remaining = {};

  const processOrder = (order) => {
    const itemsMap = new Map();
    for (const [sku, qty] of order.items) {
      itemsMap.set(sku, (itemsMap.get(sku) || 0) + qty);
    }

    let canShip = true;
    const short = {};

    for (const [sku, qty] of itemsMap) {
      const available = inventory.get(sku) || 0;
      if (available < qty) {
        canShip = false;
        short[sku] = qty - available;
      }
    }

    if (canShip) {
      for (const [sku, qty] of itemsMap) {
        inventory.set(sku, inventory.get(sku) - qty);
      }
      results.push({
        id: order.id,
        status: "shipped",
        short: {}
      });
    } else {
      const finalShort = {};
      for (const [sku, qty] of itemsMap) {
        const available = inventory.get(sku) || 0;
        if (available < qty) {
          finalShort[sku] = qty - available;
        }
      }
      results.push({
        id: order.id,
        status: "waiting",
        short: finalShort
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

  for (const [sku, qty] of inventory) {
    remaining[sku] = qty;
  }

  return {
    results,
    remaining
  };
}