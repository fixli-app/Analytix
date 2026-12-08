import time

SIZES = (50_000, 500_000)

for row_count in SIZES:
    started = time.perf_counter()
    rows = [{"C1": str(index), "C2": str(index * 2)} for index in range(row_count)]
    total = sum(int(row["C1"]) for row in rows)
    elapsed = time.perf_counter() - started
    print(f"{row_count} rows: elapsed={elapsed:.3f}s sum={total}")
