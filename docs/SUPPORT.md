# Community Support

Every Nexus feature is free to use. The public `/toss-a-coin` page shows the
latest monthly snapshot once an admin enables **Show latest funding figures**
in **Admin → Community Support**. The published view is at `/toss-a-coin#funding`.

The launch banner stays off until an admin schedules it. Linked contributions
and historical grants are eligible for public recognition and the supporters
list by default. Users can opt out of either separately, even before giving.
The change to these defaults preserves existing supporters’ visibility.

## Give and link a contribution

1. Choose **Give on Ko-fi** on `/toss-a-coin`, then **Continue to Ko-fi** to
   open Ko-fi in a new tab. You can tip once or monthly without linking a
   Nexus account.
2. For recognition, include the Discord user ID you use for Nexus in your Ko-fi
   message, or DM your Ko-fi confirmation to **@_byteslicer** on Discord from
   that account. Leave out card and bank details.
3. A Nexus admin checks the gift in Ko-fi and links it manually. You can
   hide your marks and public list entry separately in **Settings → Supporter
   Recognition**.

## Connect Ko-fi as a creator

1. In [Ko-fi Payment Settings](https://ko-fi.com/settings?tab=payment), connect
   PayPal, Stripe, or both. In [Memberships](https://ko-fi.com/memberships/settings),
   choose **Simple monthly tips (no tiers)** to offer both monthly and one-time
   gifts. Ko-fi handles checkout; Nexus never collects card or bank details.
2. To import payments automatically, optionally set the server-only
   `KOFI_WEBHOOK_TOKEN` to the creator verification token from
   [Ko-fi Webhooks](https://ko-fi.com/manage/webhooks) and register
   `https://nimble.nexus/api/webhooks/kofi` after deploying. Check test payments
   and renewals in a disposable preview; Nexus records test deliveries like
   real ones. The webhook only imports payments and never links accounts or
   stores Ko-fi checkout emails or payment messages.

### Payment records and routes

| Field or route | What it does |
| --- | --- |
| `support_payments.user_id` | Links a payment to a Nexus account once an admin confirms the match. |
| `POST /_actions/manageSupport` | Lets admins link, unlink, or correct payments. Looks up the account by its existing Discord user ID or Nexus username. |
| `POST /_actions/supportAccount` | Saves a signed-in user’s own recognition visibility preferences. |
| `POST /api/webhooks/kofi` | Records authenticated tip and renewal notifications once, without linking them to an account. |

## Reconcile and thank supporters

In **Admin → Community Support → Payment reconciliation**, search for the
Ko-fi payment reference. Verify the payment and the submitted Discord user ID
against your Ko-fi records and, for DMs, the account that sent the confirmation.
Open the payment, paste the Discord user ID or enter the Nexus username, and
select **Save payment**. If there’s no webhook or the payment isn’t listed,
use **Record a verified payment** with its original reference, date, and USD
amount. Enter the Nexus username to link it at the same time and select
**Recurring payment** for a monthly gift or renewal. An unclaimed gift can
stay unmatched.
Grant historical Supporter or Legendary Supporter status if you
can verify eligibility without individual receipts. If you know the actual
amount, record the payment instead so it counts toward the lifetime total.
Do not enter the same payment twice or paste personal or billing details into
a payment reference.

- **Supporter:** Any verified linked contribution with a positive amount after
  refunds qualifies, in any currency.
- **Monthly Supporter:** A linked recurring payment unlocks monthly ink for one
  month from the payment date. A linked renewal extends it. Ko-fi doesn't send
  cancellations, so the ink expires after the paid month without a linked
  renewal. Link each renewal in Payment reconciliation.
- **Legendary Supporter:** More than $100 in net lifetime USD gifts, recurring
  or one-time, earns the heart bookmark. Monthly support is not required, and
  eligibility does not expire when monthly support ends. Verify USD-equivalent
  eligibility separately before granting it based on non-USD payments.

Nexus shows the highest eligible label. A Legendary Supporter who also gives
monthly can show both the ink and the bookmark. When monthly ink expires, a
current Monthly Supporter falls back to Supporter and keeps their visibility
choices. Enter cumulative Ko-fi or manual-payment refunds and reversals manually;
they can change payment-based eligibility. Correct affected historical grants
manually too.

When a name is visible, it carries the public recognition. If only the avatar
is shown, active monthly supporters get an ink ring around it and Legendary
Supporters get a heart bookmark at its upper-left edge. The same opt-out
controls both placements.

## Publish funding figures

In **Admin → Community Support**, enter the goal, expenses, total active monthly
commitments and gift totals in USD. Count each active monthly supporter once.
Enter the one-time gifts received in the snapshot month separately and exclude
recurring charges from that field. The public bar adds both figures toward the
goal: green for monthly commitments and blue for one-time gifts. For example,
$85 in active monthly commitments and $45 in one-time gifts show as $130 of a
$150 goal (87%). This is a funding snapshot, not a cash receipts report.

Save the snapshot and enable **Show latest funding figures** to publish the
latest month. The payment ledger handles recognition and reconciliation; it
doesn't calculate or publish funding figures. Update the snapshot when plans
are canceled or payments are reversed. Past snapshots remain available only to
admins.
