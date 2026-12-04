"""
Fetch daily par-yield-curve rates from Treasury.gov and land them in BigQuery.

Source: https://home.treasury.gov/resource-center/data-chart-center/interest-rates
In December 2026 Treasury moved home.treasury.gov to static hosting and retired
the dynamic `pages/xml?data=...&field_tdr_date_value=YYYY` feed (it now 404s).
The same data is published as static archive files, listed in a manifest:

  /api/rates/manifest.json
  .../daily-treasury-rate-archives/par-yield-curve-rates-1990-2023.xml  (ranges)
  .../daily-treasury-rate-archives/par-yield-curve-rates-2026.xml       (single years)

Each file is the same Atom/OData XML as the old feed, with one <entry> per
business day and one field per maturity (BC_1MONTH .. BC_30YEAR). We read the
manifest rather than hard-coding file names so we keep working if Treasury
rolls recent years into a new range file.

Every run re-fetches the full history (--start-year through the current year)
and does a single WRITE_TRUNCATE load into the raw table. The full dataset is
a few thousand rows, so re-fetching it daily is cheap, and a load job (unlike
a MERGE) doesn't require a GCP billing account to be attached to the project.

  --dry-run   parse and print/write JSON locally instead of touching BigQuery
"""

import argparse
import json
import re
import xml.etree.ElementTree as ET
from datetime import date, datetime
from pathlib import Path

import requests

BASE_URL = "https://home.treasury.gov"
MANIFEST_URL = f"{BASE_URL}/api/rates/manifest.json"
# par-yield-curve-rates-2026.xml or par-yield-curve-rates-1990-2023.xml
ARCHIVE_RE = re.compile(r"/par-yield-curve-rates-(\d{4})(?:-(\d{4}))?\.xml$")
TIMEOUT = 120

NS = {
    "atom": "http://www.w3.org/2005/Atom",
    "m": "http://schemas.microsoft.com/ado/2007/08/dataservices/metadata",
    "d": "http://schemas.microsoft.com/ado/2007/08/dataservices",
}

# (XML field, BigQuery column)
MATURITY_FIELDS = [
    ("BC_1MONTH", "bc_1month"),
    ("BC_2MONTH", "bc_2month"),
    ("BC_3MONTH", "bc_3month"),
    ("BC_4MONTH", "bc_4month"),
    ("BC_6MONTH", "bc_6month"),
    ("BC_1YEAR", "bc_1year"),
    ("BC_2YEAR", "bc_2year"),
    ("BC_3YEAR", "bc_3year"),
    ("BC_5YEAR", "bc_5year"),
    ("BC_7YEAR", "bc_7year"),
    ("BC_10YEAR", "bc_10year"),
    ("BC_20YEAR", "bc_20year"),
    ("BC_30YEAR", "bc_30year"),
]

RAW_TABLE = "raw_treasury_par_yields"


def _raw_schema():
    from google.cloud import bigquery

    return [
        bigquery.SchemaField("curve_date", "DATE", mode="REQUIRED"),
        *[bigquery.SchemaField(col, "FLOAT64") for _, col in MATURITY_FIELDS],
        bigquery.SchemaField("loaded_at", "TIMESTAMP", mode="REQUIRED"),
    ]


def list_archive_files(start_year: int, end_year: int) -> list[str]:
    """Pick the fewest manifest archive files that cover start_year..end_year.

    Greedy: repeatedly take the file covering the most still-needed years,
    preferring the narrower file on ties (so --start-year 2020 grabs
    2020-2023 rather than the 11 MB 1990-2023 file).
    """
    resp = requests.get(MANIFEST_URL, timeout=TIMEOUT)
    resp.raise_for_status()

    files: list[tuple[set[int], str]] = []
    for artifact in resp.json().get("artifacts", []):
        m = ARCHIVE_RE.search(artifact.get("path", ""))
        if m:
            first = int(m.group(1))
            last = int(m.group(2) or m.group(1))
            files.append((set(range(first, last + 1)), artifact["path"]))

    needed = set(range(start_year, end_year + 1))
    chosen: list[tuple[int, str]] = []
    while needed:
        best = max(files, key=lambda f: (len(f[0] & needed), -len(f[0])), default=None)
        if best is None or not best[0] & needed:
            break
        chosen.append((min(best[0]), best[1]))
        needed -= best[0]

    # Early January the current year may not be published yet; anything else
    # missing means the manifest layout changed and we should fail loudly.
    if needed - {date.today().year}:
        raise RuntimeError(f"No Treasury archive file in {MANIFEST_URL} covers years {sorted(needed)}")
    if needed:
        print(f"No archive file for {date.today().year} yet; skipping it")

    return [path for _, path in sorted(chosen)]


def fetch_file(path: str) -> list[dict]:
    resp = requests.get(BASE_URL + path, timeout=TIMEOUT)
    resp.raise_for_status()
    root = ET.fromstring(resp.content)

    rows = []
    for entry in root.findall("atom:entry", NS):
        props = entry.find("atom:content/m:properties", NS)
        if props is None:
            continue

        date_el = props.find("d:NEW_DATE", NS)
        if date_el is None or not date_el.text:
            continue
        curve_date = datetime.fromisoformat(date_el.text).date()

        row = {"curve_date": curve_date.isoformat()}
        for xml_field, column in MATURITY_FIELDS:
            el = props.find(f"d:{xml_field}", NS)
            row[column] = float(el.text) if el is not None and el.text not in (None, "") else None
        rows.append(row)

    return rows


def fetch_years(start_year: int, end_year: int) -> list[dict]:
    # Keyed by date so overlapping archive files can't produce duplicate rows.
    by_date: dict[str, dict] = {}
    for path in list_archive_files(start_year, end_year):
        file_rows = fetch_file(path)
        print(f"Fetched {len(file_rows)} observations from {path.rsplit('/', 1)[-1]}")
        for row in file_rows:
            if start_year <= int(row["curve_date"][:4]) <= end_year:
                by_date[row["curve_date"]] = row
    return [by_date[d] for d in sorted(by_date)]


def load_to_bigquery(rows: list[dict], project: str, dataset: str) -> None:
    from google.cloud import bigquery

    schema = _raw_schema()
    client = bigquery.Client(project=project)

    dataset_ref = bigquery.DatasetReference(project, dataset)
    client.create_dataset(bigquery.Dataset(dataset_ref), exists_ok=True)

    raw_ref = dataset_ref.table(RAW_TABLE)
    now = datetime.utcnow().isoformat()
    load_rows = [{**row, "loaded_at": now} for row in rows]

    job = client.load_table_from_json(
        load_rows,
        raw_ref,
        job_config=bigquery.LoadJobConfig(
            schema=schema,
            write_disposition=bigquery.WriteDisposition.WRITE_TRUNCATE,
        ),
    )
    job.result()

    print(f"Loaded {len(rows)} observations into {project}.{dataset}.{RAW_TABLE}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--start-year", type=int, default=1990, help="First year to fetch (default 1990, when the CMT par-yield series begins)")
    parser.add_argument("--project", default=None, help="GCP project; falls back to BQ_PROJECT env var")
    parser.add_argument("--dataset", default=None, help="BigQuery dataset; falls back to BQ_DATASET env var")
    parser.add_argument("--dry-run", action="store_true", help="Fetch and print/write locally; skip BigQuery entirely")
    parser.add_argument("--out", type=Path, default=None, help="With --dry-run, write parsed rows to this JSON file")
    args = parser.parse_args()

    current_year = date.today().year
    rows = fetch_years(args.start_year, current_year)
    print(f"Total observations fetched: {len(rows)}")

    if args.dry_run:
        if args.out:
            args.out.write_text(json.dumps(rows, indent=2), encoding="utf-8")
            print(f"Wrote {len(rows)} rows -> {args.out}")
        else:
            print(json.dumps(rows[:5], indent=2))
            print(f"... ({len(rows)} rows total, showing first 5)")
        return

    import os

    project = args.project or os.environ["BQ_PROJECT"]
    dataset = args.dataset or os.environ.get("BQ_DATASET", "yield_curve")
    load_to_bigquery(rows, project, dataset)


if __name__ == "__main__":
    main()
