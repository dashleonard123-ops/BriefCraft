# Early-access sign-up: proposed implementation

Status: prototype only (`early-access-prototype.html`). Nothing is connected, and the homepage shows no form until this works.

## Why email only
One field keeps the ask small and the data minimal. No name, company or role until there is a reason to ask.

## What the sign-up must say
What they get (one email when access opens), what they don't (no account, no payment, no promise of a free brief), how to leave (unsubscribe link), and a link to a published privacy policy. The prototype carries this copy.

## Proposed build (needs your approval)
1. **Storage**: one `early_access` table (id, email, created_at, confirmed_at, unsubscribed_at, source) in the planned Supabase project. No tracking fields beyond `source`.
2. **Endpoint**: a small serverless function that validates the email, rate-limits by IP, stores it and sends a confirmation email. It is a new endpoint, separate from the brief engine, billing and auth.
3. **Double opt-in**: the address counts only after the person clicks the link in the confirmation email.
4. **Email sender**: any transactional provider with a verified sending domain.
5. **Honest states**: success only after the server confirms. Errors show plainly. No fake "you're number 412" counters.
6. **Launch email**: a manual send to confirmed addresses, with unsubscribe.

## Decisions I need from you
1. Do you want a waitlist at all before accounts open?
2. Which email provider and which domain will send mail?
3. The privacy policy and consent wording (a lawyer should check them) and the retention period.
4. Who monitors replies, and from which address?
5. Where the data is stored (region).
6. Do you want to promise anything to early-access people, such as a free brief? Today the page promises nothing.
7. Permission to build the endpoint. It touches the backend, so I haven't.
