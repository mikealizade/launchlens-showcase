# LaunchLens Showcase

LaunchLens is an AI powered application for auditing AI-built and early-stage 
web apps for production readiness.

This showcase keeps the original React/TypeScript client, Node/Express backend,
Prisma data layer, and worker structure, but only includes the slices that
demonstrate GitHub installation access, repository lookup, audit creation, and
Stripe purchase flow.

How it fits together:

- The client contains the UI that starts the GitHub install flow and shows the
  post-install success and audit screens.
- The backend routes and controllers handle GitHub callback validation, Stripe
  session checks, and audit requests from the client.
- Service modules coordinate the business flow, while model modules isolate
  database access and keep the request logic thin.
- The worker code represents the async side of the product, where repository
  cloning and evidence preparation would happen before an audit is analysed.
- Tests are included to show how these flows are exercised at the boundaries
  without exposing the full production implementation.

Technical signals:

- Server-side GitHub App auth uses installation IDs and short-lived access tokens.
- Audit data is modelled as a stored report with grouped findings and strengths.
- The code is intentionally trimmed to show architecture and decision-making,
  not the full commercial product.
