// ---------------------------------------------------------------
// Billing: the one place the client portal talks to a payment company.
//
// Stripe is NOT connected yet. Until it is, every function here does nothing and says so
// ({ connected: false }), and the portal works on its own: care plan changes are saved and
// shown in the admin with the date they take effect, and you bill clients yourself.
//
// To connect Stripe later:
//   1. In server/, run:  npm install stripe
//   2. On Render, add STRIPE_SECRET_KEY (Stripe > Developers > API keys, the secret key).
//   3. On the admin page's Pricing tab, paste each care plan's Stripe Price ID (price_...) into
//      its "Stripe price" box. On the Clients tab, paste each client's Stripe customer ID (cus_...)
//      and subscription ID (sub_...) into their Billing box.
//   4. Fill in the three functions below where they say STRIPE. Each one has the Stripe call it needs.
//   5. Optional: a webhook so paid Stripe invoices show as paid in the portal (see the note at the bottom).
// Nothing else in the portal needs to change: it already calls these functions at the right moments.
// ---------------------------------------------------------------

// true once STRIPE_SECRET_KEY is set on the server
const billingReady = () => Boolean(process.env.STRIPE_SECRET_KEY);

// const stripe = billingReady() ? require("stripe")(process.env.STRIPE_SECRET_KEY) : null;

// A client picked a new care plan. It should start at their next billing date, not today.
//   client     the client (has stripe_customer_id and stripe_subscription_id once you add them)
//   plan       the care plan they picked (has stripe_price_id once you add it)
//   effective  "YYYY-MM-DD", the next billing date
const scheduleCarePlanChange = async (client, plan, effective) => {
    if (!billingReady()) {
        return { connected: false };
    }
    // STRIPE: change the subscription's price without charging for the rest of this month, so the
    // new price starts on the next invoice:
    // await stripe.subscriptions.update(client.stripe_subscription_id, {
    //     items: [{ id: (await stripe.subscriptions.retrieve(client.stripe_subscription_id)).items.data[0].id, price: plan.stripe_price_id }],
    //     proration_behavior: "none"
    // });
    return { connected: true, done: false, note: "Stripe is connected but scheduleCarePlanChange isn't filled in yet" };
};

// A client cancelled a care plan change they had picked, before it took effect.
const cancelCarePlanChange = async (client, currentPlan) => {
    if (!billingReady()) {
        return { connected: false };
    }
    // STRIPE: put the subscription back on the current plan's price the same way as above.
    return { connected: true, done: false };
};

// A link the client can press to pay an invoice. Until Stripe is connected, the portal shows the
// pay link typed on the invoice in the admin (a Xero or Stripe payment link), if there is one.
const payLinkFor = async (invoice) => {
    if (!billingReady() || !invoice.stripe_invoice_id) {
        return invoice.pay_url || "";
    }
    // STRIPE: const found = await stripe.invoices.retrieve(invoice.stripe_invoice_id);
    // return found.hosted_invoice_url;
    return invoice.pay_url || "";
};

// Webhook (later): add a route in index.js like  app.post("/api/billing/webhook", express.raw({ type: "application/json" }), ...)
// that checks the signature with STRIPE_WEBHOOK_SECRET and, on "invoice.paid", marks the portal invoice
// with that stripe_invoice_id as Paid. Put it ABOVE app.use(express.json()) so Stripe's raw body survives.

module.exports = { billingReady, scheduleCarePlanChange, cancelCarePlanChange, payLinkFor };
