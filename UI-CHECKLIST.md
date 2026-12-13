# PulseShelf frontend implementation checklist

The scope is K:/PulseShelf-web. The API, database, ledger, marketplace connectors, pricing catalogue and authorization rules remain unchanged. The public payout walkthrough and opportunity estimate are illustrative. The scanner submits data to the existing scanner endpoint.

## Implementation

- [x] Review public, account and workspace routes and existing API contracts.
- [x] Apply shared typography, colors, navigation, responsive layouts and footer links.
- [x] Build the landing page, interactive payout example, CSV scanner, calculator, pricing and directory pages. Add 28 guides across products, integrations and solutions.
- [x] Refresh account entry, invitations, onboarding, contact, help, trust, status and legal layouts. Preserve the legal text and its draft notice.
- [x] Group workspace navigation, add contextual help and compact rows, refine date controls, and add search and sorting to the exception ledger.
- [x] Apply the workspace layout across 17 routes. Refine dashboard cards, operational tabs, metric groups, empty states, loading feedback and form labels.
- [x] Check the production build, browser rendering, key interactions and automated accessibility.
- [x] Correct mobile role selector overflow and label contrast and repeat the browser checks.

## Frontend file inventory

- App shell and public entry points include app/layout.tsx, app/studio.css, app/page.tsx and app/sitemap.ts.
- Page files under app include about, calculator, contact, demo, help, integrations, login, pricing, product, scanner, solutions, status and trust. Integrations, product and solutions also use [slug]/page.tsx and lib/showcase.ts.
- Public components include Logo, Navbar, Footer, Hero, PayoutView, Journey, Guide, PublicFrame, Opportunity, PricingSection, Scanner, LeakageScanner, ContactForm, LegalLayout and StatusPage in components/.
- Account and workspace components include AuthShell.tsx, AuthShell.module.css, AppShell.tsx, DeskTools.tsx, ReportDates.tsx, WorkspaceProvider.tsx and pulseshelf/CommandPalette.tsx in components/.
- app/(workspace) includes workspace.css, loading.tsx, dashboard/Overview.tsx and page.tsx files for dashboard, actions, claims, enterprise, finance, imports, margins, market, settings and supply. Other workspace pages inherit shared changes.

## Verification

- Next.js production build and TypeScript passed. No project dependencies were added. Formatting and browser checks used temporary tools.
- Local Chrome checked 39 routes at 1440, 390 and 320 CSS pixels with no document overflow detected. All 43 sitemap URLs returned successful responses.
- Interaction checks covered menu dismissal, payout details, sample scanning, Zepto filtering, annual pricing, login validation, dashboard help and exception search. Workspace checks used temporary test data.
- axe reported no violations under the selected WCAG 2 A, AA and 2.1 AA tags on home, pricing, login, dashboard, actions, claims, finance, margins, settings and imports at desktop width.

- Local Lighthouse measured performance of 96 on home and 99 on pricing. Both scored 100 for accessibility, best practices and SEO. Scores vary by run.

## Remaining validation

There is no project lint or test script. These browser checks do not certify accessibility or every nested workflow. Before release, check real-device Safari and Android, assistive technology, and staging accounts with different roles, large datasets, SSO, email links and live integrations. No production data changes or deployments were performed.
