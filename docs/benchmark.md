# Workbook benchmark

Run:

```sh
python scripts/benchmark_workbook.py
```

The script constructs and scans 50,000 and 500,000 in-memory string rows. It is a data-layer baseline only. It does not measure React rendering or browser memory.

Browser benchmarks are included in `e2e/workbook-benchmark.spec.ts`, `e2e/workbook-edit-benchmark.spec.ts`, and `e2e/workbook-virtual-scroll.spec.ts`. They measure Chromium store replacement at 50,000 and 500,000 rows, last-row edit/undo state, IndexedDB save/load, virtualized scroll to the final row, and a 20,000-row TSV paste through the worksheet event handler.

A recent local Chromium run rendered 20-21 row cells for the 500,000-row sheet, reached the last row in about 49-142 ms, and edited the last row in about 1.6-4.4 s depending on concurrent browser load. It saved and loaded the 500k-row document in IndexedDB (roughly 1.5-2.1 s save and 0.3-0.4 s load). Pasting 20,000 TSV rows through the worksheet event path took about 0.2-0.4 s and left only 20 rendered cells in the DOM. These are environment-specific measurements, not release thresholds; rerun on named target hardware before making a general performance claim. The suite does not measure paste beyond 20,000 rows or manual screen-reader behavior.

## Production startup

After deferring the report builder, quality toolkit, Innovation Studio dialogs, portfolio and Stickyboard until first use, the main application entry chunk decreased from 3,241.29 kB (890.56 kB gzip) to 1,554.79 kB (439.70 kB gzip), a 52% raw / 51% gzip reduction. Dialogs remain mounted after first opening so their local state survives closing and reopening; their code is not requested during initial startup.

A five-run Chromium measurement against the local production preview, using a fresh browser context for each run with no network throttling, had median first contentful paint of 104 ms, document load of 146 ms and visible home heading of 333 ms. Initial JavaScript resource transfer totaled about 520 kB including the statistics worker. This is a local cold-context baseline, not a real-user or slow-network claim.

The report builder (642 kB) and Innovation Workbench (876 kB) still produce chunks above the 500 kB build warning, but they are deferred until opened. The main `App.tsx` coordinator remains about 12,125 lines and still needs staged source-level extraction. Follow-up measurements should use named target devices and network conditions.
