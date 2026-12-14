# IT Service Desk Analytics

Does a smaller queue mean customers receive faster service?

## Run locally

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1 --directory dist` and open http://127.0.0.1:8000/. The interface uses HTML, CSS and JavaScript without a build step. Links back to the portfolio require permission.

## Method and findings

The browser filters 2,020 simulated tickets by priority, category, location and period. The SQL kit contains the same data. Use SQLite 3.30+ and run `sqlite3 -header -column data/tickets.sqlite ".read sql/analysis.sql"` from the repository root. See data/README.txt for field definitions. The eight queries use CTEs, window functions and conditional aggregates.

January through June reconciles as 200 opening tickets plus 1,820 arrivals less 2,000 resolutions, leaving 20. New closures met 86.3% of deadlines, compared with 78.1% overall. Separate inherited work in the weekly review and assign owners to the 11 overdue tickets. Simulated first-contact flags are illustrative.

Run `python tests/check.py` to verify monthly balances, the 12.8-hour median and snapshot totals.

## Scope

Caleb Underdown developed these portfolio examples with assistance from ChatGPT Sites and Codex for implementation, synthetic data, documentation and validation. The demonstration records contain no employer, church or client data.

[Executive brief](reports/executive-brief.pdf)

![Executive report preview](screenshots/brief.png)
