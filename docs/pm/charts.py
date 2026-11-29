"""Draw the risk heat maps and the release burnup from risks.csv and sprint-points.csv.
Run from the repository root: python3 docs/pm/charts.py  (needs matplotlib)."""
import csv, os
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import ListedColormap

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "design")
NAVY = "#1a2d70"

def grade(score):
    return 2 if score >= 15 else 1 if score >= 8 else 0

def heatmaps():
    rows = list(csv.DictReader(open(os.path.join(HERE, "risks.csv"))))
    fig, axes = plt.subplots(1, 2, figsize=(11, 4.8))
    cmap = ListedColormap(["#d1fae5", "#fde68a", "#fca5a5"])
    for ax, (lk, ik, title) in zip(axes, [("l3", "i3", "Report 1 (Week 3)"), ("l5", "i5", "Report 2 (Week 5)")]):
        grid = [[grade(l * i) for i in range(1, 6)] for l in range(1, 6)]
        ax.imshow(grid, cmap=cmap, origin="lower", extent=(0.5, 5.5, 0.5, 5.5))
        cells = {}
        for r in rows:
            if r[lk] and r[ik]:
                cells.setdefault((int(r[lk]), int(r[ik])), []).append(r["id"])
        for (l, i), ids in cells.items():
            txt = "\n".join(", ".join(ids[k:k + 2]) for k in range(0, len(ids), 2))
            ax.text(i, l, txt, ha="center", va="center", fontsize=8.5, color=NAVY, fontweight="bold")
        ax.set_xticks(range(1, 6)); ax.set_yticks(range(1, 6))
        ax.set_xlabel("Impact"); ax.set_ylabel("Likelihood")
        n = sum(len(v) for v in cells.values())
        high = sum(1 for r in rows if r[lk] and int(r[lk]) * int(r[ik]) >= 15)
        ax.set_title(f"{title}: {n} open risks, {high} high", color=NAVY, fontsize=11, fontweight="bold")
        for x in range(1, 5):
            ax.axvline(x + 0.5, color="white", lw=2); ax.axhline(x + 0.5, color="white", lw=2)
    fig.text(0.5, 0.01, "Score = likelihood × impact: 15+ high (red), 8–14 medium (amber), below 8 low (green). R11 closed; R13–R18 new.",
             ha="center", fontsize=8.5, color="#4b5563")
    fig.tight_layout(rect=(0, 0.04, 1, 1))
    fig.savefig(os.path.join(OUT, "risk-heatmap.png"), dpi=160)

def burnup():
    rows = list(csv.DictReader(open(os.path.join(HERE, "sprint-points.csv"))))
    total = sum(int(r["planned_points"]) for r in rows)
    labels = ["Start"] + [r["sprint"] for r in rows]
    planned, done, cum_p, cum_d = [0], [0], 0, 0
    for r in rows:
        cum_p += int(r["planned_points"]); planned.append(cum_p)
        if r["done_points"]:
            cum_d += int(r["done_points"]); done.append(cum_d)
    fig, ax = plt.subplots(figsize=(8, 4.2))
    x = range(len(labels))
    ax.plot(x, [total] * len(labels), "--", color="#9ca3af", label=f"Scope ({total} points)")
    ax.plot(x, planned, "-o", color="#3b9bd5", label="Planned (cumulative)")
    ax.plot(range(len(done)), done, "-o", color=NAVY, lw=2.5, label="Done (actual)")
    for i, v in enumerate(done):
        ax.annotate(str(v), (i, v), textcoords="offset points", xytext=(0, 8), ha="center", color=NAVY, fontsize=9)
    ax.set_xticks(list(x)); ax.set_xticklabels(labels)
    ax.set_ylabel("Story points"); ax.set_ylim(0, total + 10)
    ax.set_title("PolicyNest release burnup", color=NAVY, fontweight="bold")
    ax.grid(axis="y", alpha=0.3); ax.legend(loc="upper left", fontsize=9)
    fig.tight_layout()
    fig.savefig(os.path.join(OUT, "burnup.png"), dpi=160)

if __name__ == "__main__":
    heatmaps(); burnup(); print("wrote risk-heatmap.png and burnup.png")
