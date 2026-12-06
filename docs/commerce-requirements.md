# PRIME commerce requirements

Keep the current homepage, product presentation, navigation, and motion as the design baseline. Add storefront buying controls and dedicated screens in the existing PRIME typography, flat dark surfaces, and thin rules. The frontend previews use fictional fixtures and give the team a way to review the information layout before commerce services are connected.

## Guest browsing and checkout

1. Anyone can browse, open product pages, add an available SKU, and open the cart. Cart lines show variant or pack size, unit price, quantity, and line total. Include quantity limits, remove, empty cart, unavailable item, and a changed-price message. Store the guest cart locally for browser refreshes. The browser cart carries intent, while the checkout API owns price, currency, tax, shipping, and inventory.
2. On Checkout, a confirmed guest sees an authentication dialog with Log in, Create account, and Google. A signed-in customer proceeds directly. Offer a close button and Escape, keep keyboard focus inside the dialog, and restore focus to Checkout when it closes. Keep the cart if the dialog closes or authentication fails. The preview dialog reuses the existing authentication fields and validation. A full-page or provider redirect should return to an approved checkout destination. [W3C dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) · [Baymard sign-in return research](https://baymard.com/research-articles/account-sign-in-flows)
3. After successful login, signup, or SSO, recover the same cart and resume checkout. If the account already has a cart, merge by SKU, cap quantities at available stock, and show all adjustments before proceeding. If the session service cannot confirm the customer, show a retryable service error with the cart intact.
4. Checkout collects delivery details, shows available shipping methods and estimated dates, and presents a final review of items, discounts, shipping, tax, and total. Hand payment details to the selected provider. Show pending, declined, expired, unknown-result, success, and retry states. Preserve entered details on a recoverable failure. A verified payment event confirms the order and triggers fulfillment once, even on retries or duplicate callbacks. [Shopify checkout requirements](https://help.shopify.com/en/manual/checkout-settings) · [Stripe fulfillment guidance](https://docs.stripe.com/checkout/fulfillment?ui=full-page)
5. Order confirmation shows the number, order summary, delivery address summary, and a link to the account’s order detail. Confirmations and shipping updates need a delivery channel and an error strategy. If the provider redirects back before payment settles, show processing and recheck status rather than rendering a paid receipt.

**Policy decision recorded for this design.** Guests can browse and build a cart. PRIME asks them to authenticate at Checkout. Baymard’s research shows that requiring an account adds checkout friction. Measure the share of anonymous Checkout clicks that reach a paid order before deciding whether to offer purchase as a guest in a later release. [Baymard checkout research](https://baymard.com/research-articles/make-guest-checkout-prominent)

## Customer account requirements

| Surface | First release | Later or conditional |
| --- | --- | --- |
| Overview | Latest order, delivery summary, and links to Orders, Addresses, and Profile | Personalized product suggestions and reorder |
| Orders | History, order number and date, total, payment and delivery status, empty state, order detail | Order search, receipt download, returns |
| Order detail | Purchased items and quantities, original price breakdown, currency, delivery address summary, payment outcome and receipt reference | Cancellation or return actions based on store policy |
| Delivery | Timeline for confirmed, packed, shipped, and delivered, with delayed and exception states. Carrier, tracking number, and estimate when available | Carrier notifications and split shipment views |
| Addresses | Add, edit, remove, and select a default. Checkout can also accept an address without saving it | International address rules once markets are decided |
| Profile | Name, email, sign out, and account recovery entry when supported | Verified email changes, payment methods through provider tokenization, privacy requests |

The cart is a storefront feature available to both guests and customers. An Account shortcut can open the same cart if the design needs it. Earlier orders keep their original contact and address snapshots when customers update their profiles. Avoid showing raw card input or full payment details in Account. [Shopify customer account capabilities](https://help.shopify.com/en/manual/customers/customer-accounts/upgrade/compare-features) · [Shopify order detail snapshots](https://help.shopify.com/en/manual/fulfillment/managing-orders/managing-order-details)

## Admin requirements

| Area | Required screens and actions | Important states and safeguards |
| --- | --- | --- |
| Dashboard | Orders needing attention, ready to ship, low stock, returns and refunds awaiting review. Date range and links to matching lists | Loading, empty, failed request, and when data last refreshed. Define revenue and refund metrics before showing them |
| Products and inventory | Search and filter, create and edit product, product photos and descriptions, variants and pack sizes, SKU, currency and price, stock adjustment, availability and publish controls | Draft, active, archived, out of stock. Validate duplicate SKUs and stock changes. Track available versus reserved units and handle simultaneous updates |
| Orders | Search by order number, fulfillment and payment filters, order detail, item and totals snapshot, staff notes, cancel and fulfill controls, carrier and tracking entry | Show order, payment, fulfillment, delivery, and returns independently. Confirm cancellations and reflect payment consequence before executing |
| Transactions | Search by order or provider reference. Payment attempts, capture, void, refund, amount, currency, time, outcome, and links to the order | Pending, failed, succeeded, partial refund, refunded, and disputed when supported. Refunds require authorization, amount review, and a reason |
| Activity log | Read-only event list with actor, action, timestamp and time zone, entity, outcome, reason, and changed fields as appropriate. Filter on actor, entity, and action | Redact secrets and sensitive fields. Make financial changes and permission changes traceable, including failed or retried operations |
| Trash and archive | Recoverable archived products and drafts, original section link, who archived it, when, and Restore action | Preserve order snapshots and financial records. Use cancellation, refunds, or archiving for financial history. Define retention and restore rules before any permanent cleanup |
| Customers and support | Find a customer or order, review permitted contact and order history, track a support issue, and link a return or refund | Limit personal data by role. Record support changes. Add self-service returns when rules and operations are ready |
| Settings and access | Staff invitation, role assignment, shipping and payment configuration, low-stock thresholds, notification templates, and operations contact information | Separate catalog, fulfillment, finance, and owner permissions. Audit sensitive changes. Keep credentials in backend configuration |

Give tables search and filters where data volume warrants it, clear sorting and pagination, usable narrow-screen views, visible focus, and loading/empty/error states. Show disabled actions with why they are unavailable and confirm irreversible operational changes. Shopify documents independent order and fulfillment states, historical order snapshots, stock categories, and product archiving. OWASP supplies criteria for business and security logging. [Order statuses](https://help.shopify.com/en/manual/fulfillment/managing-orders/order-status) · [Inventory states](https://help.shopify.com/en/manual/inventory-and-locations/fundamentals/inventory-states) · [Product archiving](https://help.shopify.com/en/manual/products/product-status) · [OWASP logging guide](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)

## Frontend review target

The current build covers the mock cart, checkout, customer workspace, and staff operations. See [PRIME handoff](../HANDOFF.md) for the review paths, payment outcomes, and adapter entry points. Provider-specific behavior and authorization remain integration work.

Complete and review the customer and staff journeys against mock services before backend integration. From the existing storefront, a reviewer should be able to add an item, edit the cart, open and dismiss the sign-in dialog, resume checkout after simulated authentication, place a sample order, and see it in Account. Staff should be able to review and operate the sample catalog, inventory, orders, refunds, logs, and archive. Cover each screen at desktop and mobile widths, including loading, empty, error, and retry states. Record the frontend data shapes, actions, and expected responses so the handoff is connecting these screens to real services and enforcing access on the server.

## Handoff to the backend team

- Catalog and cart contracts need a stable product/variant ID, SKU, sellable pack, display media, currency and minor-unit amount, available stock, quantity rules, quote expiry, and a way to signal price or availability changes. Define what happens to guest carts on login and sign-out, across devices, and after inactivity.
- Checkout and order contracts need an order number, customer ID, immutable line and delivery snapshots, cost breakdown, payment reference, status timestamps, and a checkout idempotency key. Payment pending or return from the provider must never be enough to dispatch goods. Stock reservations need a timeout and recovery path. [Stripe fulfillment guidance](https://docs.stripe.com/checkout/fulfillment?ui=full-page)
- Fulfillment contracts need a carrier and tracking number, tracking URL where available, shipment and item identifiers, dated status updates, and an error or delay reason where relevant. Choose manual tracking entry or carrier events for v1.
- Admin actions need stable record identifiers, server-validated permissions, conflict and stale-data responses, and audit events. Design for merchant owner, catalog, fulfillment, finance, and support needs even if an initial team shares fewer roles. A signed-in customer may access their own order by URL. Staff routes require authorization and API ownership or permission checks on every request. [OWASP authorization guide](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- Define shared list and error shapes with the backend team. Include empty lists, session expiration, denied access, current data version, validation errors, and transient network failures. Serve mock previews with fictional data only. Remove or disable preview access before connecting real customer, payment, or operational data.

## Delivery sequence

1. Review the admin and account fixtures and agree on role boundaries, status names, order detail fields, and mobile priorities.
2. Build cart and accessible checkout authentication with mocked contracts. Review reload, dismissal, failed login, retry, and redirect recovery. Add checkout review and simulated payment states.
3. Connect orders and account tracking to the agreed backend APIs. Add admin catalog, stock, order queues, transaction history, and logs. Test archive and restore with mock records before connecting data.
4. Test a full purchase, payment failure and retry, a duplicate provider event, concurrent stock changes, a cancelled order, refund and delivery exceptions, and direct access by the wrong account. Validate platform support and accessibility. Replace fixture routes with protected operational views.
5. Add support and returns workflows as the team confirms the rules. Defer discounts, multi-location stock, bundled packs, loyalty, and saved payment methods until the initial workflow has been validated.

Before live checkout, the team needs to decide launch markets and currency, pack pricing, shipping coverage and carrier, payment provider, tax handling, refunds and cancellations, inventory ownership, and staff roles. In development, `/account` displays the customer preview immediately and `/admin` opens a frontend-only Google sign-in demo before showing staff sections in a sidebar. Both workspaces use sample records. A production-mode static preview build requires `PRIME_COMMERCE_PREVIEW=1`. The normal export uses the existing session check at `/account` and renders the not-found page at `/admin` and `/account/preview`.
