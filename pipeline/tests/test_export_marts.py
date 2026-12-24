import json
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "export"))

from export_marts import compact_history, round_spreads, to_json  # noqa: E402

ROWS = [
    {"curve_date": date(2026, 1, 5), "maturity_label": "10Y", "maturity_months": 120, "yield_pct": 4.1},
    {"curve_date": date(2026, 1, 2), "maturity_label": "10Y", "maturity_months": 120, "yield_pct": 4.0},
    {"curve_date": date(2026, 1, 5), "maturity_label": "1M", "maturity_months": 1, "yield_pct": 0.0},
]


def test_compact_history_orders_dates_and_maturities_and_keeps_gaps():
    assert compact_history(ROWS) == {
        "maturities": [{"label": "1M", "months": 1}, {"label": "10Y", "months": 120}],
        "rows": [["2026-01-02", None, 4.0], ["2026-01-05", 0.0, 4.1]],
    }


def test_round_spreads_drops_float_noise_and_keeps_nulls():
    rows = [{"yield_10y": 7.94, "spread_10y_2y": 0.07000000000000028, "spread_10y_3m": None}]
    assert round_spreads(rows) == [{"yield_10y": 7.94, "spread_10y_2y": 0.07, "spread_10y_3m": None}]


def test_history_json_is_compact():
    assert json.loads(to_json("mart_yield_history", ROWS))["rows"][0][0] == "2026-01-02"
    assert ": " not in to_json("mart_yield_history", ROWS)
