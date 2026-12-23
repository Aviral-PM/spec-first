function solve({ stock, orders }) {
  const remaining = { ...stock };
  const results = [];
  const orderData = orders.map(o => ({ ...o, items: o.items, status: null, short: null }));

  const processOrder = (order) => {
    const requirements = {};
    for (const [sku, qty] of order.items) {
      requirements[sku] = (requirements[sku] || 0) + qty;
    }

    let canFill = true;
    for (const sku in requirements) {
      if (!remaining[sku] || remaining[sku] < requirements[sku]) {
        canFill = false;
        break;
      }
    }

    if (canFill) {
      for (const sku in requirements) {
        remaining[sku] -= requirements[sku];
      }
      return true;
    }
    return false;
  };

  // Sort by priority (Rush first), then by original index
  const sortedIndices = orderData
    .map((_, index) => index)
    .sort((a, b) => {
      if (orderData[a].rush !== orderData[b].rush) {
        return orderData[a].rush ? -1 : 1;
      }
      return a - b;
    });

  const processed = new Set();
  
  // We need to iterate until no more orders can be fulfilled to ensure 
    // we don't miss a later order that might fit because an earlier one failed.
    // However, the prompt implies a single pass logic: "Reserve each order in full or leave the stock alone and keep trying later orders."
    // This means we iterate through the sorted list once.
    
    for (const idx of sortedIndices) {
      const order = orderData[idx];
      if (order.items.length === 0) {
        order.status = "shipped";
        order.short = {};
        continue;
      }

      const requirements = {};
      for (const [sku, qty] of order.items) {
        requirements[sku] = (requirements[sku] || 0) + qty;
      }

      let canFill = true;
      for (const sku in requirements) {
        if (!remaining[sku] || remaining[sku] < requirements[sku]) {
          canFill = false;
          break;
        }
      }

      if (canFill) {
        for (const sku in requirements) {
          remaining[sku] -= requirements[sku];
        }
        order.status = "shipped";
        order.short = {};
      } else {
        const short = {};
        for (const sku in requirements) {
          const available = remaining[sku] || 0;
          short[sku] = requirements[sku] - available;
        }
        order.status = "waiting";
        order.short = short;
      }
    }

    const finalResults = orderData.map(o => ({
      id: o.id,
      status: o.status,
      short: o.short
    }));

    return {
      results: finalResults,
      remaining: remaining
    };
  };

  // The logic above actually needs to be executed. 
  // The function needs to return the object directly.
  
  // Re-writing to ensure it executes and returns correctly.
  const orderData_ = orders.map((o, index) => ({ ...o, originalIndex: index }));
  const currentRemaining = { ...stock };

  const sortedIndices = orderData_.map((_, i) => i).sort((a, b) => {
    if (orderData_[a].rush !== orderData_[b].rush) {
      return orderData_[a].rush ? -1 : 1;
    }
    return a - b;
  });

  const results_ = [];
  
  // Standard greedy approach: try to fulfill in priority order.
  for (const idx of sortedIndices) {
    const order = orderData_[idx];
    const requirements = {};
    for (const [sku, qty] of order.items) {
      requirements[sku] = (requirements[sku] || 0) + qty;
    }

    let canFill = true;
    for (const sku in requirements) {
      if (!currentRemaining[sku] || currentRemaining[sku] < requirements[sku]) {
        canFill = false;
        break;
      }
    }

    if (canFill) {
      for (const sku in requirements) {
        currentRemaining[sku] -= requirements[sku];
      }
      results_.push({ id: order.id, status: "shipped", short: {} });
    } else {
      const short = {};
      for (const sku in requirements) {
        short[sku] = requirements[sku] - (currentRemaining[sku] || 0);
      }
      results_.push({ id: order.id, status: "waiting", short: short });
    }
  }

  // Map results back to original order
  const finalResults = orders.map((_, i) => {
    // This is tricky because the results_ array corresponds to sortedIndices.
    // Let's just store the result per order ID.
  });

  // Let's refine the storage:
  const orderMap = {};
  // Resetting logic for clarity
  const finalRemaining = { ...stock };
  const finalResultsMap = {};

  for (const idx of sortedIndices) {
    const order = orderData_[idx];
    const requirements = {};
    for (const [sku, qty] of order.items) {
      requirements[sku] = (requirements[sku] || 0) + qty;
    }

    let canFill = true;
    for (const sku in requirements) {
      if (!finalRemaining[sku] || finalRemaining[sku] < requirements[sku]) {
        canFill = false;
        break;
      }
    }

    if (canFill) {
      for (const sku in requirements) {
        finalRemaining[sku] -= requirements[sku];
      }
      finalResultsMap[order.id] = { status: "shipped", short: {} };
    } else {
      const short = {};
      for (const sku in requirements) {
        short[sku] = requirements[sku] - (finalRemaining[sku] || 0);
      }
      finalResultsMap[order.id] = { status: "waiting", short: short };
    }
  }

  return {
    results: orders.map(o => ({ id: o.id, ...finalResultsMap[o.id] })),
    remaining: finalRemaining
  };
}