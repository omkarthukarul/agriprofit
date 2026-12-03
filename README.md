# AgriProfit

AgriProfit is a B2B and B2G produce marketplace with crop listings, bulk orders, logistics, hub inspections, procurement, and reviews. The React frontend and same-origin Express API deploy together on Vercel. Hosted accounts and transactions use MongoDB.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run build
npm start
```

Open [localhost:3000](http://localhost:3000). The local app uses a seeded SQLite database unless `MONGODB_URI` is supplied. Node can read local variables with `node --env-file=.env.local server/index.js`. The optional Demo Sandbox uses browser session storage.

```sh
npm test
npm run test:frontend
```

## Hosted data and API sources

Set the following server-side variables on Vercel. Keep provider credentials in sensitive environment variables. Copy `.env.example` to `.env.local` for local development.

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Required for the hosted marketplace, accounts and transaction state. MongoDB must support transactions. |
| `MONGODB_DB` | Optional database name. Defaults to `agriprofit`. |
| `DATA_GOV_API_KEY` | Fetch reported AGMARKNET modal mandi prices from the Government of India's data.gov.in API. Results show market, reporting date, and source. |
| `OPENROUTESERVICE_API_KEY` | Obtain road distance and time estimates between supported Maharashtra district headquarters. The provider receives public coordinates. |

When the mandi provider is unavailable, production shows no reported price for that query. The optimizer can still compare the listing's asking price and clearly labeled illustrative route estimates. Stale observations are excluded from price-based ranking. Transport tariffs and settlement are estimates, and the app records no real payments. Road figures supplied by OpenRouteService represent district-to-district estimates. Map data © OpenStreetMap contributors, routing © openrouteservice.org by HeiGIT.

Hosted public registration supports farmers, wholesalers, and delivery partners. Provision verified government or hub staff on a trusted machine with access to the target MongoDB database. The command reads the new account password from standard input and rejects duplicate emails.

```sh
node --env-file=.env.local server/provision-account.js \
  --role hubManager --email hub@example.org --display-name 'Hub Staff' \
  --district Pune --state Maharashtra --hub-id sahyadri < /path/to/password-file
```

For a government account, use `--role government` and supply the organisation and receiving details when needed. The public registration endpoint rejects privileged roles.

## Languages

The language selector is available in sign-in and across the workspace. English, Hindi and Marathi interface labels are bundled with the frontend. The language choice stays on the browser. Records stay in their original form. On browsers with an on-device Translator API, supported public crop text, profile bios and reviews also offer an optional translation. Names, identifiers and private fields remain verbatim.

## Checkpoint

Git tag `checkpoint-before-live-data` points to the Vercel MVP source before the live data and translation changes. Existing SQLite and MongoDB data remain in their respective databases.
