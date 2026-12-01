export const PLATFORMS = {
  depop: {
    id: 'depop',
    name: 'Depop',
    href: '/depop-fee-calculator/',
    shortRule: '0% US/UK fee + 3.3% + $0.45 processing',
  },
  whatnot: {
    id: 'whatnot',
    name: 'Whatnot',
    href: '/whatnot-fee-calculator/',
    shortRule: '8% (or 4%) commission + 2.9% + $0.30 processing',
  },
  poshmark: {
    id: 'poshmark',
    name: 'Poshmark',
    href: '/poshmark-fee-calculator/',
    shortRule: '$2.95 under $15 · 20% at $15+',
  },
  mercari: {
    id: 'mercari',
    name: 'Mercari',
    href: '/mercari-fee-calculator/',
    shortRule: '10% flat on item + buyer shipping',
  },
  tiktok: {
    id: 'tiktok',
    name: 'TikTok Shop',
    href: '/tiktok-shop-fee-calculator/',
    shortRule: '6% referral (select 8%) + optional affiliate %',
  },
  ebay: {
    id: 'ebay',
    name: 'eBay',
    href: '/ebay-fee-calculator/',
    shortRule: '13.6% (12.7% Store) + $0.30/$0.40 per order',
  },
};

export const PLATFORM_IDS = Object.keys(PLATFORMS);

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

const DEPOP_REGIONS = {
  us: { sellingPct: 0, procPct: 3.3, procFixed: 0.45, label: 'US (0% fee + 3.3% + $0.45)' },
  uk: { sellingPct: 0, procPct: 3.3, procFixed: 0.45, label: 'UK (0% fee + 3.3% + £0.45)' },
  ca_legacy: {
    sellingPct: 10,
    procPct: 3.3,
    procFixed: 0.45,
    label: 'CA / Legacy (10% + 3.3% + $0.45)',
  },
};

const FEE_COMPUTERS = {
  depop(ctx) {
    const region = DEPOP_REGIONS[ctx.region] || DEPOP_REGIONS.us;
    const boostedPct = ctx.boosted ? num(ctx.boostedPct, 12) : 0;
    const sellingFee = ctx.hasOrder ? ctx.buyerCheckoutSubtotal * (region.sellingPct / 100) : 0;
    const processingFee = ctx.hasOrder
      ? ctx.orderTotal * (region.procPct / 100) + region.procFixed
      : 0;
    const boostBase = ctx.prepaidBuyerShipping ? ctx.salePrice : ctx.salePrice + ctx.buyerShipping;
    const boostFee = ctx.hasOrder && boostedPct > 0 ? boostBase * (boostedPct / 100) : 0;
    const breakdown = [];
    if (sellingFee > 0) {
      breakdown.push({ label: `Depop Selling Fee (${region.sellingPct}%)`, amount: round2(sellingFee) });
    } else {
      breakdown.push({ label: 'Depop Selling Fee (0% US/UK)', amount: 0 });
    }
    const fixedStr = region.procFixed.toFixed(2);
    breakdown.push({
      label: `Depop Payments (${region.procPct}% + ${ctx.region === 'uk' ? '£' : '$'}${fixedStr} on total incl. tax)`,
      amount: round2(processingFee),
    });
    if (boostFee > 0) {
      breakdown.push({
        label: ctx.prepaidBuyerShipping
          ? `Boosted Listing Fee (${boostedPct}% of item; Depop label exempt)`
          : `Boosted Listing Fee (${boostedPct}% of item + self-shipping)`,
        amount: round2(boostFee),
      });
    }
    return {
      feeTotal: sellingFee + processingFee + boostFee,
      breakdown,
      extraSellerCost: 0,
      extraCostLabel: null,
    };
  },

  whatnot(ctx) {
    const commissionPct = num(ctx.commissionPct, 8);
    const commissionFee = ctx.hasOrder ? ctx.salePrice * (commissionPct / 100) : 0;
    const processingFee = ctx.hasOrder ? ctx.orderTotal * 0.029 + 0.30 : 0;
    return {
      feeTotal: commissionFee + processingFee,
      breakdown: [
        { label: `Whatnot Commission (${commissionPct}% of item)`, amount: round2(commissionFee) },
        { label: 'Payment Processing (2.9% + $0.30 on total incl. tax)', amount: round2(processingFee) },
      ],
      extraSellerCost: 0,
      extraCostLabel: null,
    };
  },

  poshmark(ctx) {
    let sellingFee = 0;
    let label = 'Poshmark Fee (20% of item)';
    if (ctx.hasOrder) {
      if (ctx.salePrice < 15) {
        sellingFee = 2.95;
        label = 'Poshmark Flat Fee ($2.95 for sales under $15)';
      } else {
        sellingFee = ctx.salePrice * 0.20;
      }
    }
    const shippingDiscount = ctx.hasOrder ? num(ctx.shippingDiscount, 0) : 0;
    return {
      feeTotal: sellingFee,
      breakdown: [
        { label, amount: round2(sellingFee) },
        { label: 'Payment Processing (Included)', amount: 0 },
      ],
      extraSellerCost: shippingDiscount,
      extraCostLabel: shippingDiscount > 0 ? 'Seller Shipping Discount (OTL / Free Ship)' : null,
    };
  },

  mercari(ctx) {
    const sellingPct = num(ctx.mercariPct, 10);
    const sellingFee = ctx.hasOrder ? ctx.buyerCheckoutSubtotal * (sellingPct / 100) : 0;
    const cashoutFee = ctx.hasOrder && ctx.instantPay ? 3.00 : 0;
    const breakdown = [
      { label: `Mercari Flat Seller Fee (${sellingPct}% of item + buyer shipping)`, amount: round2(sellingFee) },
      { label: 'Payment Processing ($0 for sellers)', amount: 0 },
    ];
    if (cashoutFee > 0) {
      breakdown.push({ label: 'Instant Pay Cash-Out Fee', amount: round2(cashoutFee) });
    }
    return {
      feeTotal: sellingFee + cashoutFee,
      breakdown,
      extraSellerCost: 0,
      extraCostLabel: null,
    };
  },

  tiktok(ctx) {
    const referralPct = num(ctx.referralPct, 6);
    const affiliatePct = num(ctx.affiliatePct, 0);
    const discount = Math.min(ctx.salePrice, num(ctx.sellerDiscount, 0));
    const referralBase = ctx.buyerCheckoutSubtotal;
    const affiliateBase = Math.max(0, ctx.salePrice - discount);
    const referralFee = ctx.hasOrder ? referralBase * (referralPct / 100) : 0;
    const affiliateFee = ctx.hasOrder && affiliatePct > 0 ? affiliateBase * (affiliatePct / 100) : 0;
    const adSpend = num(ctx.adSpend, 0);
    const sampleCost = num(ctx.sampleCost, 0);
    const breakdown = [
      { label: `TikTok Shop Referral Fee (${referralPct}%)`, amount: round2(referralFee) },
    ];
    if (affiliateFee > 0) {
      breakdown.push({ label: `Creator Affiliate Commission (${affiliatePct}%)`, amount: round2(affiliateFee) });
    }
    return {
      feeTotal: referralFee + affiliateFee,
      breakdown,
      extraSellerCost: adSpend + sampleCost,
      adSpend,
      sampleCost,
      sellerDiscount: discount,
    };
  },

  ebay(ctx) {
    const fvfPct = num(ctx.fvfPct, 13.6);
    const promotedPct = num(ctx.promotedPct, 0);
    const fvfFee = ctx.hasOrder ? ctx.orderTotal * (fvfPct / 100) : 0;
    const fixedFee = ctx.hasOrder ? (ctx.orderTotal <= 10 ? 0.30 : 0.40) : 0;
    const promotedFee = ctx.hasOrder && promotedPct > 0 ? ctx.orderTotal * (promotedPct / 100) : 0;
    const breakdown = [
      { label: `eBay Final Value Fee (${fvfPct}% of total incl. tax)`, amount: round2(fvfFee) },
      { label: `Per-Order Fixed Fee ($${fixedFee.toFixed(2)})`, amount: round2(fixedFee) },
    ];
    if (promotedFee > 0) {
      breakdown.push({ label: `Promoted Listings Ad Fee (${promotedPct}%)`, amount: round2(promotedFee) });
    }
    return {
      feeTotal: fvfFee + fixedFee + promotedFee,
      breakdown,
      extraSellerCost: 0,
      extraCostLabel: null,
    };
  },
};

/**
 * Computes itemized marketplace fees, net payout, margin, ROI, and break-even price.
 * When `prepaidBuyerShipping` is true, buyer shipping is included in marketplace fee bases
 * (like processing/Mercari 10%) but excluded from `grossRevenue` / `marketplacePayout`
 * because the marketplace collects and remits prepaid label funds directly.
 */
export function calculatePlatformResult(platformId, rawParams = {}, options = {}) {
  const computer = FEE_COMPUTERS[platformId];
  if (!computer) {
    throw new Error(`Unknown platformId: ${platformId}`);
  }

  const salePrice = num(rawParams.salePrice, 0);
  const buyerShipping = num(rawParams.buyerShipping, 0);
  const itemCost = num(rawParams.itemCost, 0);
  const sellerShippingCost = num(rawParams.sellerShippingCost, 0);
  const packagingCost = num(rawParams.packagingCost, 0);
  const salesTaxPct = num(rawParams.salesTaxPct, 0);
  const prepaidBuyerShipping = Boolean(rawParams.prepaidBuyerShipping);
  const hasOrder = salePrice > 0;

  const discount =
    platformId === 'tiktok' ? Math.min(salePrice, num(rawParams.sellerDiscount, 0)) : 0;
  const itemSubtotalAfterDiscount = Math.max(0, salePrice - discount);
  const buyerCheckoutSubtotal = itemSubtotalAfterDiscount + buyerShipping;
  const salesTax = buyerCheckoutSubtotal * (salesTaxPct / 100);
  const orderTotal = buyerCheckoutSubtotal + salesTax;
  const sellerGrossRevenue = prepaidBuyerShipping
    ? itemSubtotalAfterDiscount
    : buyerCheckoutSubtotal;

  const computed = computer({
    ...rawParams,
    salePrice,
    buyerShipping,
    salesTaxPct,
    prepaidBuyerShipping,
    buyerCheckoutSubtotal,
    sellerGrossRevenue,
    salesTax,
    orderTotal,
    hasOrder,
  });

  const feeTotal = computed.feeTotal;
  const marketplacePayout = sellerGrossRevenue - feeTotal;
  const baseSellerCosts = itemCost + sellerShippingCost + packagingCost;
  const totalSellerCosts = baseSellerCosts + (computed.extraSellerCost || 0);
  const netProfit = marketplacePayout - totalSellerCosts;
  const effectiveFeePct = sellerGrossRevenue > 0 ? (feeTotal / sellerGrossRevenue) * 100 : 0;
  const profitMarginPct = sellerGrossRevenue > 0 ? (netProfit / sellerGrossRevenue) * 100 : 0;
  const roiPct = totalSellerCosts > 0 ? (netProfit / totalSellerCosts) * 100 : 0;

  let breakEvenRoas = null;
  if (platformId === 'tiktok') {
    const preAdProfit =
      marketplacePayout - (baseSellerCosts + (computed.sampleCost || 0));
    breakEvenRoas = preAdProfit > 0 && salePrice > 0 ? round2(salePrice / preAdProfit) : null;
  }

  const breakEvenPrice = options.skipBreakEven
    ? null
    : solveTargetListPrice(platformId, rawParams, 0);

  return {
    platformId,
    platformName: PLATFORMS[platformId].name,
    href: PLATFORMS[platformId].href,
    salePrice: round2(salePrice),
    buyerShipping: round2(buyerShipping),
    prepaidBuyerShipping,
    buyerCheckoutSubtotal: round2(buyerCheckoutSubtotal),
    grossRevenue: round2(sellerGrossRevenue),
    salesTax: round2(salesTax),
    orderTotal: round2(orderTotal),
    fees: {
      total: round2(feeTotal),
      effectiveFeePct: round2(effectiveFeePct),
      breakdown: computed.breakdown,
    },
    marketplacePayout: round2(marketplacePayout),
    sellerCosts: {
      itemCost: round2(itemCost),
      sellerShippingCost: round2(sellerShippingCost),
      packagingCost: round2(packagingCost),
      extraSellerCost: round2(computed.extraSellerCost || 0),
      extraCostLabel: computed.extraCostLabel || null,
      total: round2(totalSellerCosts),
    },
    netProfit: round2(netProfit),
    profitMarginPct: round2(profitMarginPct),
    roiPct: round2(roiPct),
    breakEvenPrice,
    breakEvenRoas,
  };
}

/**
 * Solves the minimum listing price (rounded up to cents) that yields at least `targetNetProfit`.
 * Uses binary search plus local cent-stepping to handle piecewise fee jumps (Poshmark $15 / eBay $10).
 */
export function solveTargetListPrice(platformId, baseParams = {}, targetNetProfit = 0) {
  const target = Number.isFinite(Number(targetNetProfit)) ? Number(targetNetProfit) : 0;
  let low = 0;
  let high = 100000;

  for (let i = 0; i < 64; i += 1) {
    const mid = (low + high) / 2;
    const res = calculatePlatformResult(
      platformId,
      { ...baseParams, salePrice: mid },
      { skipBreakEven: true }
    );
    if (res.netProfit >= target) {
      high = mid;
    } else {
      low = mid;
    }
  }

  let candidate = Math.ceil(high * 100) / 100;
  for (let step = 0; step < 500; step += 1) {
    const check = calculatePlatformResult(
      platformId,
      { ...baseParams, salePrice: candidate },
      { skipBreakEven: true }
    );
    if (check.netProfit >= target - 1e-9) {
      return round2(candidate);
    }
    candidate = round2(candidate + 0.01);
  }
  return round2(candidate);
}

/**
 * Compares all 6 marketplaces side-by-side and ranks them descending by net profit.
 */
export function compareAllPlatforms(commonParams = {}, options = {}) {
  const mode = options.mode === 'reverse' ? 'reverse' : 'forward';
  const targetProfit = num(options.targetNetProfit, 20);
  const buyerShip = num(commonParams.buyerShipping, 0);
  const sellerShip = num(commonParams.sellerShippingCost, 0);

  const results = PLATFORM_IDS.map((platformId) => {
    const platformOverrides = {
      ...(commonParams.platformOverrides?.[platformId] || {}),
    };
    if (platformId === 'poshmark') {
      platformOverrides.prepaidBuyerShipping = true;
      platformOverrides.sellerShippingCost = 0;
      if (buyerShip === 0 && platformOverrides.shippingDiscount === undefined) {
        platformOverrides.shippingDiscount = sellerShip;
      }
    }
    const perPlatformOverrides = {
      ...commonParams,
      ...platformOverrides,
    };

    if (mode === 'reverse') {
      const requiredPrice = solveTargetListPrice(platformId, perPlatformOverrides, targetProfit);
      const result = calculatePlatformResult(
        platformId,
        { ...perPlatformOverrides, salePrice: requiredPrice },
        { skipBreakEven: true }
      );
      return { ...result, requiredListPrice: requiredPrice };
    }
    const result = calculatePlatformResult(platformId, perPlatformOverrides, {
      skipBreakEven: true,
    });
    return { ...result, requiredListPrice: result.salePrice };
  });

  if (mode === 'reverse') {
    results.sort((a, b) => a.requiredListPrice - b.requiredListPrice);
    const bestPrice = results[0].requiredListPrice;
    return results.map((r, index) => ({
      ...r,
      rank: index + 1,
      diffFromBest: round2(r.requiredListPrice - bestPrice),
    }));
  }

  results.sort((a, b) => b.netProfit - a.netProfit);
  const bestProfit = results[0].netProfit;
  return results.map((r, index) => ({
    ...r,
    rank: index + 1,
    diffFromBest: round2(r.netProfit - bestProfit),
  }));
}

/**
 * Estimates net profit for an entire Whatnot Live Show including buyer-free giveaways.
 */
export function calculateWhatnotShow(rawShow = {}) {
  const lotsSold = Math.max(1, Math.floor(num(rawShow.lotsSold, 25)));
  const avgSalePrice = num(rawShow.avgSalePrice, 18);
  const avgCogs = num(rawShow.avgCogs, 5);
  const avgBuyerShipping = num(rawShow.avgBuyerShipping, 4.5);
  const packagingPerLot = num(rawShow.packagingPerLot, 0.5);
  const salesTaxPct = num(rawShow.salesTaxPct, 7);
  const commissionPct = num(rawShow.commissionPct, 8);

  const giveawayCount = Math.floor(num(rawShow.giveawayCount, 3));
  const giveawayShippingPerUnit = num(rawShow.giveawayShippingPerUnit, 4.35);
  const giveawayItemCost = num(rawShow.giveawayItemCost, 1.5);

  const perLot = calculatePlatformResult(
    'whatnot',
    {
      salePrice: avgSalePrice,
      buyerShipping: avgBuyerShipping,
      prepaidBuyerShipping: true,
      itemCost: avgCogs,
      sellerShippingCost: 0,
      packagingCost: packagingPerLot,
      salesTaxPct,
      commissionPct,
    },
    { skipBreakEven: true }
  );

  const totalGrossSales = round2(lotsSold * avgSalePrice);
  const totalFees = round2(lotsSold * perLot.fees.total);
  const totalPayoutBeforeGiveaways = round2(lotsSold * perLot.marketplacePayout);
  const totalLotCosts = round2(lotsSold * (avgCogs + packagingPerLot));
  const totalGiveawayDrag = round2(
    giveawayCount * (giveawayShippingPerUnit + giveawayItemCost)
  );
  const totalNetProfit = round2(
    totalPayoutBeforeGiveaways - totalLotCosts - totalGiveawayDrag
  );
  const netProfitPerLot = round2(totalNetProfit / lotsSold);
  const effectiveShowFeePct =
    totalGrossSales > 0 ? round2((totalFees / totalGrossSales) * 100) : 0;

  return {
    lotsSold,
    totalGrossSales,
    totalFees,
    totalGiveawayDrag,
    totalLotCosts,
    totalNetProfit,
    netProfitPerLot,
    effectiveShowFeePct,
    giveawayDragPerSoldLot: round2(totalGiveawayDrag / lotsSold),
  };
}

/**
 * Escapes and serializes local flip history rows into RFC 4180 CSV.
 */
export function formatCsv(rows = []) {
  const headers = [
    'Date',
    'Item',
    'Platform',
    'List Price ($)',
    'COGS ($)',
    'Seller Ship + Pkg ($)',
    'Marketplace Fees ($)',
    'Payout ($)',
    'Net Profit ($)',
    'Margin (%)',
  ];
  const escapeCell = (val) => {
    const str = String(val ?? '');
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [headers.map(escapeCell).join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.date,
        r.item,
        r.platformName,
        r.salePrice,
        r.itemCost,
        r.shippingAndPkg,
        r.feesTotal,
        r.payout,
        r.netProfit,
        r.marginPct,
      ]
        .map(escapeCell)
        .join(',')
    );
  }
  return lines.join('\r\n');
}
