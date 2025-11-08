# S&P 500 Sectors Dashboard

Live demo: https://jsubroto.github.io/sp500-sectors-dashboard

A fast, one-page dashboard showing S&P 500 sector weights and company breakdowns.  
Built with **Vite + TypeScript + Tailwind + Chart.js**. Data from jsDelivr snapshots.

## Features
- Daily-updated sector weights
- Company breakdown per sector
- Zero backend, instant load (CDN JSON + client-only)

## Quick start
```bash
pnpm i         # or npm i / yarn
pnpm dev       # http://localhost:5173
pnpm build     # output in dist/
```

## Tech

- Vite (TypeScript), TailwindCSS, Chart.js
- Data: https://cdn.jsdelivr.net/gh/jsubroto/sp500-sectors-data/data

## License

[MIT](LICENSE)
