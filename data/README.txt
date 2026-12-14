Caleb Underdown | Service Desk Analytics
Question: Can falling backlog mask missed deadlines?
Run in a directory containing the extracted files:
sqlite3 -header -column tickets.sqlite ".read analysis.sql"
Or open tickets.sqlite in DB Browser for SQLite and execute analysis.sql.
No import is required. tickets.csv is a matching copy with headers.
All tickets, sites and assignments are simulated. AI-assisted code and data.
Each row is one ticket. Negative open minutes precede Jan 1, 2026 UTC.
Empty resolved_min means open at the June 30 close. No business-hour pauses.
P1 to P4 targets are 4, 12, 48 and 96 elapsed hours. Equality counts as on time.
Technicians are fictional single owners. first_contact is a modeled flag (1 = yes)
assigned to a sample of new tickets closed within four hours. Divide by closures.
Repeated titles flag training opportunities, not confirmed repeat callers.
Compare query 1's last balance to query 8 and query 3's cohorts before inferring performance.
The calculations use the full snapshot, independent of dashboard filters.