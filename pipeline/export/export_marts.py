"""Export dbt marts from BigQuery to the JSON files the Angular app serves statically."""

import json
import os
from datetime import date, datetime
from decimal import Decimal
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parents[2] / "public" / "data"

MARTS = [
    "mart_current_curve",
    "mart_yield_history",
    "mart_spread_10y_2y",
]

SPREAD_COLUMNS = ("spread_10y_2y", "spread_10y_3m")


def default(o):
    if isinstance(o, Decimal):
        return float(o)
    if isinstance(o, (datetime, date)):
        return o.isoformat()
    raise TypeError(f"not JSON serializable: {o!r}")


def compact_history(rows: list[dict]) -> dict:
    """Pivot one-row-per-(date, maturity) into one array per date.

    The long form repeats every key name ~100k times (11.8 MB); this carries the same
    values as {"maturities": [{label, months}], "rows": [[date, yield, ...]]}, with
    yields in maturities order and null where a maturity wasn't published that day.
    """
    maturities = sorted({(r["maturity_months"], r["maturity_label"]) for r in rows})
    position = {label: i for i, (_, label) in enumerate(maturities, start=1)}

    by_date: dict[str, list] = {}
    for r in rows:
        day = r["curve_date"] if isinstance(r["curve_date"], str) else r["curve_date"].isoformat()
        by_date.setdefault(day, [day] + [None] * len(maturities))[position[r["maturity_label"]]] = r["yield_pct"]

    return {
        "maturities": [{"label": label, "months": months} for months, label in maturities],
        "rows": [by_date[day] for day in sorted(by_date)],
    }


def round_spreads(rows: list[dict]) -> list[dict]:
    """Treasury publishes 2 decimals; drop float noise like 0.07000000000000028."""
    return [
        {k: round(v, 2) if k in SPREAD_COLUMNS and v is not None else v for k, v in r.items()} for r in rows
    ]


def to_json(mart: str, rows: list[dict]) -> str:
    if mart == "mart_yield_history":
        return json.dumps(compact_history(rows), separators=(",", ":"), default=default)
    if mart == "mart_spread_10y_2y":
        return json.dumps(round_spreads(rows), separators=(",", ":"), default=default)
    return json.dumps(rows, indent=2, default=default)


def main() -> None:
    from google.cloud import bigquery

    project = os.environ["BQ_PROJECT"]
    dataset = os.environ.get("BQ_DATASET", "yield_curve")

    OUT_DIR.mkdir(parents=True, exist_ok=True)

    client = bigquery.Client(project=project)
    for mart in MARTS:
        rows = [dict(row) for row in client.query(f"select * from `{project}.{dataset}.{mart}`").result()]

        out_path = OUT_DIR / f"{mart}.json"
        out_path.write_text(to_json(mart, rows), encoding="utf-8")
        print(f"Exported {len(rows)} rows -> {out_path}")


if __name__ == "__main__":
    main()
