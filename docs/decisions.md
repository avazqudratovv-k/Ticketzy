# Key decisions

The main choices behind the Ticketzy API and why they were made.

| Decision | Why |
|---|---|
| **One conditional update per seat or ticket type**, no multi-document transactions | Two buyers can never get the same seat, and it works on a single MongoDB server without a replica set. |
| **Seats are held for 120 seconds** | Long enough to pay, short enough that an abandoned seat goes back on sale quickly. |
| **Expired holds are released by the batch job and by the API itself** | A sleeping or crashed batch process cannot leave seats locked. |
| **The QR token holds the ticket ID and an HMAC signature** | A forged code is rejected before any database lookup. |
| **The server loads the member on every request** instead of trusting the role in the token | A suspension or role change applies at once, not when the token expires. |
| **A password change ends older sessions** through a version number in the token | A stolen session stops working without a server-side list of tokens. |
| **Payments sit behind an interface, with a simulated provider** | The full order flow is real and tested, and a real provider can replace one class. |
| **Refunds cover the whole order, using the policy saved when it was bought** | An organizer cannot change the rules after the sale. |
| **Payout status is calculated, never stored** | A stored status could disagree with the orders it is based on. |
| **An event is over when its end time passes**, not when a job marks it | Late tickets cannot be sold because a job ran late. |
| **Account deletion is a soft delete** | Orders and tickets stay valid for organizers. The email can be used again after 30 days. |
| **AI only advises on event approval** | An admin makes every decision, and the site works fully with AI switched off. |
| **Guests get their own temporary buyer account** | Visitors can try the full flow without signing up, and they never see each other's orders. |

## Known trade-offs

- Rate limits are kept in memory, so they assume one API server. A second server would need a shared store such as Redis.
- Without transactions, a step that fails halfway is undone in code. The tests cover those paths.
