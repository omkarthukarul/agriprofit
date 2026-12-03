# AgriProfit

The frontend is the React and Tailwind application supplied in AgriProfit.rar. The same-origin Express API runs in a Vercel Function and uses MongoDB transactions for hosted data.

## Run locally

Use Node.js 24 and npm. Run `npm ci`, `npm run build`, and `npm start`. Open http://localhost:3000. The local app uses a seeded SQLite database unless a server-side `MONGODB_URI` is supplied. Run `npm test` for the API lifecycle test and `npm run test:frontend` for the frontend tests.

## Vercel

Configure `MONGODB_URI` as a sensitive server-side environment variable. The default database is `agriprofit`. Set `MONGODB_DB` only to override it. MongoDB must support transactions. Vercel runs the frontend build from the project root and dispatches `/api/*` to the Express API function.

Hosted registration supports farmers, wholesalers, and delivery partners. Government and hub accounts are privileged and require provisioning. All five roles can be explored through the frontend’s separate, explicitly labeled Demo Sandbox. Mandi prices, route assumptions, and settlement are simulated.

Existing local SQLite data remains in its local database. Hosted MongoDB starts with its own records.
