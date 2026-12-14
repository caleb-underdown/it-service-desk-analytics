-- Caleb Underdown | Service desk | SQLite 3.30+ | Fictional H1 2026
-- Minutes relative to Jan 1 at 00:00 UTC. Intervals include start, exclude end.
-- 1. Reconcile stock and flow, including tickets carried in from December.
WITH months(m,lo,hi) AS (VALUES ('Jan',0,44640),('Feb',44640,84960),
 ('Mar',84960,129600),('Apr',129600,172800),('May',172800,217440),('Jun',217440,260640)),
flow AS (
 SELECT m,lo,
 count(*) FILTER (WHERE opened_min>=lo AND opened_min<hi) AS arrivals,
 count(*) FILTER (WHERE resolved_min>=lo AND resolved_min<hi) AS closures,
 count(*) FILTER (WHERE opened_min<hi AND coalesce(resolved_min,260640)>=hi) AS outstanding
 FROM months CROSS JOIN tickets GROUP BY m,lo)
SELECT m,arrivals,closures,outstanding,
 (SELECT count(*) FROM tickets WHERE opened_min<0)
 +sum(arrivals-closures) OVER (ORDER BY lo) AS reconciled,
 arrivals-lag(arrivals) OVER (ORDER BY lo) AS volume_change FROM flow ORDER BY lo;

-- 2. Elapsed resolution service level by priority. Include carry-in closures.
SELECT priority,count(*) AS closed,
 sum(resolved_min-opened_min<=target_min) AS on_time,
 round(100*avg(resolved_min-opened_min<=target_min),1) AS sla_pct
FROM tickets WHERE resolved_min>=0 AND resolved_min<260640 GROUP BY priority;

-- 3. Measure how the opening queue influences service levels.
SELECT CASE WHEN opened_min<0 THEN 'Carry-in' ELSE 'New' END AS cohort,
 count(*) AS closed,round(100*avg(resolved_min-opened_min<=target_min),1) AS sla_pct
FROM tickets WHERE resolved_min IS NOT NULL GROUP BY cohort;

-- 4. Age unresolved work as of July 1, 00:00 UTC.
WITH pending AS (SELECT 260640-opened_min AS age,target_min FROM tickets WHERE resolved_min IS NULL)
SELECT CASE WHEN age<1440 THEN 'a. <1 day' WHEN age<4320 THEN 'b. 1 to <3 days'
 WHEN age<10080 THEN 'c. 3 to <7 days' ELSE 'd. 7+ days' END AS bucket,
 count(*) AS pending,sum(age>target_min) AS overdue FROM pending GROUP BY bucket;

-- 5. Most frequent issue in each category. Preserve ties.
WITH freq AS (SELECT category,issue,count(*) AS n FROM tickets WHERE opened_min>=0 GROUP BY category,issue),
ranked AS (SELECT *,dense_rank() OVER (PARTITION BY category ORDER BY n DESC) AS rnk FROM freq)
SELECT category,issue,n FROM ranked WHERE rnk=1 ORDER BY n DESC;

-- 6. Median elapsed hours for all resolved work.
WITH times AS (SELECT resolved_min-opened_min AS minutes,
 row_number() OVER (ORDER BY resolved_min-opened_min,ticket) AS seq,
 count(*) OVER () AS n FROM tickets WHERE resolved_min IS NOT NULL)
SELECT round(avg(minutes)/60,1) AS median_hours FROM times WHERE seq IN ((n+1)/2,(n+2)/2);

-- 7. Workload and simulated first-contact outcome per technician.
SELECT technician,count(*) AS assigned,count(resolved_min) AS resolved,
 round(100*avg(first_contact) FILTER (WHERE resolved_min IS NOT NULL),1) AS first_contact_pct
FROM tickets GROUP BY technician ORDER BY assigned DESC;

-- 8. Snapshot controls. Expect 2020, 200, 1820, 2000, 1562, 20, 11.
SELECT count(*) AS records,sum(opened_min<0) AS opening,sum(opened_min>=0) AS arrivals,
 count(resolved_min) AS resolved,sum(resolved_min-opened_min<=target_min) AS met,
 sum(resolved_min IS NULL) AS pending,
 count(*) FILTER (WHERE resolved_min IS NULL AND 260640-opened_min>target_min) AS overdue FROM tickets;
