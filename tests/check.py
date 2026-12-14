import sqlite3,pathlib
db=sqlite3.connect('file:data/tickets.sqlite?mode=ro',uri=True)
results=[db.execute(q).fetchall() for q in pathlib.Path('sql/analysis.sql').read_text().strip().rstrip(';').split(';')]
assert len(results)==8 and all(x[3]==x[4] for x in results[0])
assert results[5]==[(12.8,)] and results[-1]==[(2020,200,1820,2000,1562,20,11)]
