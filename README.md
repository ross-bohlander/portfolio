# Portfolio

Source for [portfolio.rbohlander.workers.dev](https://portfolio.rbohlander.workers.dev): an
Angular single-page app plus the data pipelines behind its live dashboards.

## Projects

| Dashboard | Pipeline | Refresh |
|---|---|---|
| [Indianapolis AQI](https://portfolio.rbohlander.workers.dev/projects/openaq-aqi) | OpenAQ → DuckDB + dbt ([`pipeline/openaq`](pipeline/openaq)) | Daily |
| [Treasury Yield Curve](https://portfolio.rbohlander.workers.dev/projects/yield-curve) | Treasury.gov → BigQuery + dbt ([`pipeline`](pipeline)) | Weekdays |
| [Squad Planner](https://portfolio.rbohlander.workers.dev/projects/squad-planner) | Game export → Snowflake + dbt ([`pipeline/squad_planner`](pipeline/squad_planner)) | Manual |

Each pipeline exports its marts as JSON to `public/data/`, which the app reads as static files.
The scheduled GitHub Actions workflows commit refreshed JSON to `develop`; Cloudflare Workers
serves the build (`wrangler.jsonc`).

## Structure

```
src/app/
  layout/       header, footer
  pages/        one folder per route; dashboards live under pages/projects/
  shared/       models, data services, chart setup, utilities
pipeline/       ingestion, dbt projects, JSON exporters, tests
public/data/    exported marts
```

Charts import from `shared/charts/echarts.ts`, which registers only the ECharts pieces in use.
A new series or component type has to be added there.

## Development

```bash
npm install
npm start                      # http://localhost:4200
npm run build                  # production build -> dist/
npm test -- --watch=false      # unit tests (Vitest)
npm run lint                   # ESLint
pytest pipeline/tests          # exporter tests
```

Pull requests run all of these through `.github/workflows/ci.yml`.
