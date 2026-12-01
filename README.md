# ResellCalcs Core

Zero-dependency JavaScript fee engine, reverse target-profit solver, and multi-platform payout comparator powering **[ResellCalcs (https://resellcalcs.com)](https://resellcalcs.com)**.

## Live Calculators

- **[Compare All 6 Marketplaces Side-by-Side](https://resellcalcs.com/)** — Rank Depop, Whatnot, Poshmark, Mercari, TikTok Shop, and eBay by net profit or solve reverse listing prices simultaneously.
- **[Depop Fee Calculator](https://resellcalcs.com/depop-fee-calculator/)** — US/UK `0%` selling fee, `3.3% + $0.45` (`£0.45` UK) Depop Payments processing, and `12%` Boosted Listing rules.
- **[Whatnot Fee & Live Show Profit Calculator](https://resellcalcs.com/whatnot-fee-calculator/)** — `8%` (`4%` Coins) commission, `2.9% + $0.30` processing, plus multi-lot Live Show batch mode accounting for giveaway shipping drag.
- **[Poshmark Fee & Offer Discount Calculator](https://resellcalcs.com/poshmark-fee-calculator/)** — `$2.95` under `$15` vs `20%` at `$15+`, plus Offer-to-Likers discounts (`$5.95`, `$4.99`, and `$6.49` USPS Ground Advantage free shipping).
- **[Mercari 10% Seller Fee Calculator](https://resellcalcs.com/mercari-fee-calculator/)** — Flat `10%` fee on item price + buyer-paid shipping, `$0` processing, and `$0` ACH vs `$3.00` Instant Pay comparison.
- **[TikTok Shop Fee, Affiliate & ROAS Calculator](https://resellcalcs.com/tiktok-shop-fee-calculator/)** — `6%` standard referral (`8%` select categories, `5%` pre-owned/jewelry, `3%` new seller), creator affiliate %, sample costs, and Break-Even ROAS.
- **[eBay Final Value Fee Calculator](https://resellcalcs.com/ebay-fee-calculator/)** — `13.6%` standard (`12.7%` Basic Store, `8%` Sneakers `≥ $150`, `15.3%` Books & Media) + `$0.40` (`$0.30` `≤ $10`) + Promoted Listings.

## Verified 2026 US Fee Schedule

| Platform | Selling / Referral Fee | Payment Processing | Fee Base & Key Notes |
| :--- | :--- | :--- | :--- |
| **Depop (US/UK)** | `0%` (optional `12%` Boosted) | `3.3% + $0.45` (`£0.45`) | Processing applies to item + shipping + sales tax. Boosted applies to item price on Depop labels (item + shipping if self-shipping). |
| **Whatnot** | `8%` (`4%` Coins & Money) | `2.9% + $0.30` | Commission on hammer price; processing on item + shipping + tax. Sellers fund giveaway postage out of pocket. |
| **Poshmark** | `$2.95` (`<$15`) / `20%` (`≥$15`) | Included (`$0`) | Applies to item price only; `$6.49` USPS Ground Advantage buyer-paid flat rate; OTL discounts deducted from earnings. |
| **Mercari** | `10%` flat | Included (`$0`) | Applies to item price + buyer-paid shipping; `$0` ACH direct deposit or `$3.00` Instant Pay. |
| **TikTok Shop** | `6%` (`8%` select / `5%` / `3%` new) | Included | Optional creator affiliate commission, sample write-offs, and Break-Even ROAS (`salePrice / preAdProfit`). |
| **eBay (US)** | `13.6%` (`12.7%` Store) | `$0.40` (`$0.30` `≤$10`) | Final Value Fee applies to total sale including shipping and sales tax. |

## Prepaid Label Pass-Through Accounting

When `prepaidBuyerShipping: true` is passed (for official Depop labels, Whatnot, Poshmark, and Mercari buyer-paid labels), buyer shipping is still included in marketplace percentage/processing fee bases (matching official rules) while being excluded from `grossRevenue` and `marketplacePayout` so carrier postage never inflates seller net profit.

## Quick Usage (ESM)

```js
import { calculatePlatformResult, solveTargetListPrice, compareAllPlatforms } from './src/fees.mjs';

const depop = calculatePlatformResult('depop', {
  salePrice: 50,
  buyerShipping: 6,
  salesTaxPct: 7,
  prepaidBuyerShipping: true,
  itemCost: 14,
});

const listPriceFor25Profit = solveTargetListPrice('poshmark', {
  itemCost: 12,
  prepaidBuyerShipping: true,
  shippingDiscount: 1.5,
}, 25);

const ranked = compareAllPlatforms({
  salePrice: 50,
  itemCost: 14,
  buyerShipping: 6,
  sellerShippingCost: 6,
  salesTaxPct: 7,
});
```

## Run Unit Tests

```bash
npm test
```

Runs with Node's built-in `node:test` runner and zero external dependencies.
