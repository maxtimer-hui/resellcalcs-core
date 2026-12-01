import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePlatformResult,
  solveTargetListPrice,
  compareAllPlatforms,
  calculateWhatnotShow,
  formatCsv,
} from '../src/fees.mjs';

test('Depop US/UK 2026: 0% fee, 3.3% + $0.45/£0.45, Boosted 12% Depop label vs self-ship', () => {
  const standard = calculatePlatformResult('depop', {
    salePrice: 50,
    buyerShipping: 6,
    salesTaxPct: 7,
    prepaidBuyerShipping: true,
    itemCost: 15,
    sellerShippingCost: 0,
    packagingCost: 0,
    region: 'us',
    boosted: false,
  });
  // orderTotal = 56 + 3.92 = 59.92 -> 59.92*0.033 + 0.45 = 2.42736 -> 2.43
  assert.equal(standard.fees.total, 2.43);
  assert.equal(standard.marketplacePayout, 47.57);
  assert.equal(standard.netProfit, 32.57);

  const uk = calculatePlatformResult('depop', {
    salePrice: 50,
    buyerShipping: 0,
    salesTaxPct: 0,
    prepaidBuyerShipping: true,
    region: 'uk',
  });
  assert.equal(uk.fees.total, 2.1);

  const boostedDepopLabel = calculatePlatformResult('depop', {
    salePrice: 50,
    buyerShipping: 6,
    salesTaxPct: 7,
    prepaidBuyerShipping: true,
    region: 'us',
    boosted: true,
    boostedPct: 12,
  });
  // 2.42736 + 12% * 50 (6.00) = 8.42736 -> 8.43
  assert.equal(boostedDepopLabel.fees.total, 8.43);
  assert.equal(boostedDepopLabel.marketplacePayout, 41.57);

  const boostedSelfShip = calculatePlatformResult('depop', {
    salePrice: 50,
    buyerShipping: 6,
    salesTaxPct: 7,
    prepaidBuyerShipping: false,
    region: 'us',
    boosted: true,
    boostedPct: 12,
  });
  // 2.42736 + 12% * (50 + 6) = 2.42736 + 6.72 = 9.14736 -> 9.15
  assert.equal(boostedSelfShip.fees.total, 9.15);
});

test('Whatnot 2026: prepaid buyer shipping excluded from seller payout, included in 2.9% + $0.30 base', () => {
  const withTaxAndShip = calculatePlatformResult('whatnot', {
    salePrice: 50,
    buyerShipping: 5,
    prepaidBuyerShipping: true,
    salesTaxPct: 8,
    commissionPct: 8,
    itemCost: 15,
  });
  // orderTotal = 55 + 4.40 = 59.40 -> 8% * 50 (4.00) + (0.029 * 59.40 + 0.30 = 2.0226) = 6.02
  assert.equal(withTaxAndShip.fees.total, 6.02);
  assert.equal(withTaxAndShip.marketplacePayout, 43.98);
  assert.equal(withTaxAndShip.netProfit, 28.98);
});

test('Poshmark 2026: $2.95 under $15 vs 20% at $15+, plus $6.49 Ground Advantage free-ship discount', () => {
  const under15 = calculatePlatformResult('poshmark', {
    salePrice: 14,
    buyerShipping: 6.49,
    prepaidBuyerShipping: true,
  });
  assert.equal(under15.fees.total, 2.95);
  assert.equal(under15.marketplacePayout, 11.05);

  const at15 = calculatePlatformResult('poshmark', { salePrice: 15, prepaidBuyerShipping: true });
  assert.equal(at15.fees.total, 3);

  const fiftyFreeShip = calculatePlatformResult('poshmark', {
    salePrice: 50,
    buyerShipping: 6.49,
    prepaidBuyerShipping: true,
    itemCost: 15,
    shippingDiscount: 6.49,
  });
  assert.equal(fiftyFreeShip.fees.total, 10);
  assert.equal(fiftyFreeShip.sellerCosts.extraSellerCost, 6.49);
  assert.equal(fiftyFreeShip.netProfit, 18.51);
});

test('Mercari 2026: 10% flat on item + buyer shipping, prepaid label payout vs self-funded free shipping', () => {
  const buyerPaysLabel = calculatePlatformResult('mercari', {
    salePrice: 50,
    buyerShipping: 6,
    prepaidBuyerShipping: true,
    instantPay: false,
  });
  // Fee = 10% * (50 + 6) = 5.60; Seller only receives item sale (50) - 5.60 = 44.40
  assert.equal(buyerPaysLabel.fees.total, 5.6);
  assert.equal(buyerPaysLabel.marketplacePayout, 44.4);

  const freeShip = calculatePlatformResult('mercari', {
    salePrice: 50,
    buyerShipping: 0,
    prepaidBuyerShipping: false,
    sellerShippingCost: 6,
    instantPay: false,
  });
  assert.equal(freeShip.fees.total, 5);
  assert.equal(freeShip.netProfit, 39);

  const instant = calculatePlatformResult('mercari', {
    salePrice: 50,
    buyerShipping: 10,
    prepaidBuyerShipping: true,
    instantPay: true,
  });
  assert.equal(instant.fees.total, 9);
  assert.equal(instant.marketplacePayout, 41);
});

test('TikTok Shop 2026: 6% standard & 8% category tier + 10% affiliate + break-even ROAS', () => {
  const res = calculatePlatformResult('tiktok', {
    salePrice: 50,
    buyerShipping: 0,
    itemCost: 18,
    sellerShippingCost: 4,
    packagingCost: 1,
    sampleCost: 2,
    adSpend: 5,
    referralPct: 6,
    affiliatePct: 10,
  });
  assert.equal(res.fees.total, 8);
  assert.equal(res.netProfit, 12);
  assert.equal(res.breakEvenRoas, 2.94);

  const tier8 = calculatePlatformResult('tiktok', {
    salePrice: 50,
    buyerShipping: 0,
    referralPct: 8,
    affiliatePct: 0,
  });
  assert.equal(tier8.fees.total, 4);
});

test('eBay 2026: 13.6% on total sale incl. tax + $0.30 (<=$10) / $0.40 (>$10)', () => {
  const over10 = calculatePlatformResult('ebay', {
    salePrice: 50,
    buyerShipping: 0,
    salesTaxPct: 0,
    fvfPct: 13.6,
  });
  assert.equal(over10.fees.total, 7.2);

  const under10 = calculatePlatformResult('ebay', {
    salePrice: 8,
    buyerShipping: 0,
    salesTaxPct: 0,
    fvfPct: 13.6,
  });
  assert.equal(under10.fees.total, 1.39);
});

test('solveTargetListPrice handles prepaid shipping and piecewise Poshmark/eBay cliffs', () => {
  const platforms = ['depop', 'whatnot', 'poshmark', 'mercari', 'tiktok', 'ebay'];
  for (const p of platforms) {
    const base = {
      itemCost: 12,
      sellerShippingCost: p === 'poshmark' || p === 'whatnot' || p === 'mercari' ? 0 : 4,
      packagingCost: 1,
      buyerShipping: 6.49,
      prepaidBuyerShipping: p === 'poshmark' || p === 'whatnot' || p === 'mercari',
      salesTaxPct: 7,
    };
    const targetProfit = 25;
    const price = solveTargetListPrice(p, base, targetProfit);
    const check = calculatePlatformResult(p, { ...base, salePrice: price });
    assert.ok(check.netProfit >= targetProfit - 0.01, `${p} net ${check.netProfit} < ${targetProfit}`);
    assert.ok(check.netProfit <= targetProfit + 0.15, `${p} net ${check.netProfit} overshot`);
  }

  const poshPrice = solveTargetListPrice('poshmark', { itemCost: 0, prepaidBuyerShipping: true }, 12);
  const poshCheck = calculatePlatformResult('poshmark', { salePrice: poshPrice, itemCost: 0, prepaidBuyerShipping: true });
  assert.ok(poshCheck.netProfit >= 12);
});

test('compareAllPlatforms ranks fairly with Poshmark prepaid shipping parity', () => {
  const forward = compareAllPlatforms({
    salePrice: 45,
    itemCost: 12,
    buyerShipping: 6,
    sellerShippingCost: 6,
    packagingCost: 1,
    salesTaxPct: 7,
  });
  assert.equal(forward.length, 6);
  assert.equal(forward[0].rank, 1);
  assert.equal(forward[0].diffFromBest, 0);
  const posh = forward.find((x) => x.platformId === 'poshmark');
  // 45 - 9 (20%) - 12 - 1 = 23.00 (no double-charged sellerShippingCost)
  assert.equal(posh.netProfit, 23);

  const reverse = compareAllPlatforms(
    {
      itemCost: 12,
      buyerShipping: 6,
      sellerShippingCost: 6,
      packagingCost: 1,
      salesTaxPct: 7,
    },
    { mode: 'reverse', targetNetProfit: 20 }
  );
  assert.equal(reverse.length, 6);
  assert.equal(reverse[0].rank, 1);
  assert.equal(reverse[0].diffFromBest, 0);
});

test('calculateWhatnotShow excludes carrier-collected buyer shipping and deducts giveaway drag', () => {
  const show = calculateWhatnotShow({
    lotsSold: 20,
    avgSalePrice: 20,
    avgCogs: 5,
    avgBuyerShipping: 4.5,
    packagingPerLot: 0.5,
    salesTaxPct: 0,
    commissionPct: 8,
    giveawayCount: 4,
    giveawayShippingPerUnit: 4.5,
    giveawayItemCost: 1,
  });
  assert.equal(show.totalGrossSales, 400);
  assert.equal(show.totalGiveawayDrag, 22);
  assert.equal(show.totalFees, 52.2);
  // 400 - 52.20 - 20*(5+0.5) - 22 = 215.80
  assert.equal(show.totalNetProfit, 215.8);
});

test('formatCsv properly quotes commas and quotes', () => {
  const csv = formatCsv([
    {
      date: '2026-11-30',
      item: 'Vintage "Carhartt" Jacket, XL',
      platformName: 'Depop',
      salePrice: 65,
      itemCost: 18,
      shippingAndPkg: 8,
      feesTotal: 2.9,
      payout: 62.1,
      netProfit: 36.1,
      marginPct: 55.5,
    },
  ]);
  assert.match(csv, /"Vintage ""Carhartt"" Jacket, XL"/);
});
