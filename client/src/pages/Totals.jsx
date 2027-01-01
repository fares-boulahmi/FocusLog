import { useEffect, useState } from "react";
import api, { errMsg } from "../api/client.js";
import { BottomNavBar, TopNavBar } from "../components/Nav.jsx";
import TotalsCharts from "../components/TotalsCharts.jsx";
import { duration } from "../utils/time.js";

const hm = (minutes) =>
  `${minutes < 0 ? "−" : ""}${duration(Math.abs(minutes) * 60_000)}`;
const today = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Tunis" });

async function exportData() {
  const res = await api.get("/export", { responseType: "blob" });
  const link = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(res.data),
    download: "focuslog-export.json",
  });
  link.click();
  URL.revokeObjectURL(link.href);
}

export default function Totals() {
  const [kind, setKind] = useState("week");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [selected, setSelected] = useState([]);
  const [areas, setAreas] = useState([]);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/areas")
      .then((res) => setAreas(res.data.areas))
      .catch((err) => setError(errMsg(err)));
  }, []);
  useEffect(() => {
    let live = true; // ignore an older, slower answer
    setData(null);
    setError("");
    const period =
      kind === "week"
        ? { week: from }
        : kind === "month"
          ? { month: from.slice(0, 7) }
          : { from, to };
    api
      .get("/totals", {
        params: { ...period, areas: selected.join(",") || undefined },
      })
      .then(
        (res) => live && setData(res.data),
        (err) => live && setError(errMsg(err)),
      );
    return () => {
      live = false;
    };
  }, [kind, from, to, selected]);

  const d = data ?? {
    focus: 0,
    waste: 0,
    neutral: 0,
    unknown: 0,
    difference: 0,
    perArea: [],
    targets: [],
  };
  const roots = d.perArea.filter(
    (x) => selected.length || !areas.find((a) => a._id === x.areaId)?.parentId,
  );
  const max = Math.max(1, ...roots.map((x) => x.minutes));
  const bars = [...roots]
    .sort((a, b) => b.minutes - a.minutes)
    .map((x) => ({
      name: x.label,
      time: hm(x.minutes),
      pct: (x.minutes / max) * 100,
      color: {
        focus: "bg-primary-container",
        waste: "bg-error",
        neutral: "bg-secondary",
      }[x.type],
      textColor: x.type === "waste" ? "text-error" : "text-on-surface",
    }));
  const pct = (t) => Math.min(100, Math.round((t.done / t.target) * 100));

  return (
    <div className="min-h-screen pb-24 md:pb-10">
      <TopNavBar activeTab="totals" />

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-4 md:py-8 space-y-6 md:space-y-8">
        <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-headline-sm md:text-headline-lg font-headline-sm md:font-headline-lg text-on-surface">
              Totals
            </h1>
            <p className="hidden md:block text-body-md font-body-md text-on-surface-variant mt-1">
              Analytical breakdown of your logged focus, waste, and area
              targets.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex p-1 rounded-lg bg-surface-container-low border border-outline-variant">
              {["Week", "Month", "Custom"].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setKind(p.toLowerCase())}
                  className={`px-3.5 py-1.5 rounded-md text-label-md md:text-label-lg font-label-md md:font-label-lg transition-all duration-150 ${
                    kind === p.toLowerCase()
                      ? "bg-surface-container-highest text-on-surface"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <div
              type="button"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-on-surface text-label-md font-label-md hover:bg-surface-container-high active:scale-95 transition-all duration-150"
            >
              <span className="material-symbols-outlined text-on-surface-variant text-[18px]">
                calendar_today
              </span>
              <input
                type="date"
                aria-label="Date"
                className="bg-transparent"
                value={from}
                onChange={(e) => e.target.value && setFrom(e.target.value)}
              />
              {kind === "custom" && (
                <input
                  type="date"
                  aria-label="End date"
                  className="bg-transparent"
                  value={to}
                  onChange={(e) => e.target.value && setTo(e.target.value)}
                />
              )}
              <span>{data ? `${data.from} – ${data.to}` : "…"}</span>
            </div>

            <div className="relative">
              <select
                aria-label="Filter by Area"
                value={selected[0] ?? "all"}
                onChange={(e) =>
                  setSelected(e.target.value === "all" ? [] : [e.target.value])
                }
                className="appearance-none pl-3.5 pr-9 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-on-surface text-label-md md:text-label-lg font-label-md md:font-label-lg focus:outline-none focus:border-primary cursor-pointer"
              >
                <option value="all">All Areas</option>
                {areas.map((x) => (
                  <option key={x._id} value={x._id}>
                    {x.label}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
                expand_more
              </span>
            </div>

            <button
              type="button"
              onClick={() => exportData().catch((err) => setError(errMsg(err)))}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-on-surface text-label-md md:text-label-lg font-label-md md:font-label-lg hover:bg-surface-container-high active:scale-95 transition-all duration-150"
            >
              <span className="material-symbols-outlined text-on-surface-variant text-[18px]">
                download
              </span>
              <span>Export JSON</span>
            </button>
          </div>
        </section>

        {error && (
          <p role="alert" className="alert alert-error alert-soft">
            {error}
          </p>
        )}
        {/* Summary Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4">
          <div className="p-4 md:p-5 rounded-xl bg-surface-container-low border border-outline-variant flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-label-sm font-label-sm uppercase text-on-surface-variant">
                Focus
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-primary-container"></span>
            </div>
            <div>
              <div className="text-headline-lg-mobile md:text-headline-md font-label-md text-primary">
                {hm(d.focus)}
              </div>
              <p className="hidden md:block text-body-sm font-body-sm text-on-surface-variant mt-1">
                Deep work &amp; study
              </p>
            </div>
          </div>

          <div className="p-4 md:p-5 rounded-xl bg-surface-container-low border border-outline-variant flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-label-sm font-label-sm uppercase text-on-surface-variant">
                Waste
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-error"></span>
            </div>
            <div>
              <div className="text-headline-lg-mobile md:text-headline-md font-label-md text-error">
                {hm(d.waste)}
              </div>
              <p className="hidden md:block text-body-sm font-body-sm text-on-surface-variant mt-1">
                Distractions logged
              </p>
            </div>
          </div>

          <div className="p-4 md:p-5 rounded-xl bg-surface-container-low border border-outline-variant flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-label-sm font-label-sm uppercase text-on-surface-variant">
                Neutral
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-secondary"></span>
            </div>
            <div>
              <div className="text-headline-lg-mobile md:text-headline-md font-label-md text-secondary">
                {hm(d.neutral)}
              </div>
              <p className="hidden md:block text-body-sm font-body-sm text-on-surface-variant mt-1">
                Routine &amp; admin
              </p>
            </div>
          </div>

          <div className="p-4 md:p-5 rounded-xl bg-surface-container-low border border-outline-variant flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-label-sm font-label-sm uppercase text-on-surface-variant">
                Unknown
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-outline"></span>
            </div>
            <div>
              <div className="text-headline-lg-mobile md:text-headline-md font-label-md text-on-surface-variant">
                {d.unknown === null ? "-" : hm(d.unknown)}
              </div>
              <p className="hidden md:block text-body-sm font-body-sm text-on-surface-variant mt-1">
                Uncategorized gaps
              </p>
            </div>
          </div>

          <div className="col-span-2 lg:col-span-1 p-4 md:p-5 rounded-xl bg-surface-container border border-outline-variant flex flex-row lg:flex-col items-center lg:items-stretch justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-label-sm font-label-sm uppercase text-on-surface-variant">
                Difference
              </span>
              <span className="hidden lg:inline-block px-2 py-0.5 rounded-full bg-primary-container/20 text-primary text-label-sm font-label-sm">
                Focus - Waste
              </span>
            </div>
            <div>
              <div
                className={`text-headline-lg-mobile md:text-headline-md font-label-md ${d.difference < 0 ? "text-error" : "text-primary"}`}
              >
                {d.difference >= 0 ? "+" : ""}
                {hm(d.difference)}
              </div>
              <p className="hidden md:block text-body-sm font-body-sm text-on-surface-variant mt-1">
                Focus minus Waste
              </p>
            </div>
          </div>
        </section>

        {/* Two-Column Breakdown */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-5 md:p-6 rounded-xl bg-surface-container-low border border-outline-variant flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-headline-sm font-headline-sm text-on-surface">
                  Time per Area
                </h2>
                <p className="text-body-sm font-body-sm text-on-surface-variant mt-0.5">
                  Distribution across tracked categories
                </p>
              </div>
              <span className="text-label-md font-label-md text-on-surface-variant">
                {hm(d.focus + d.waste + d.neutral)} total
              </span>
            </div>

            <div className="space-y-4">
              {bars.map((item) => (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${item.color}`}
                      ></span>
                      <span className="text-label-lg font-label-lg text-on-surface">
                        {item.name}
                      </span>
                    </div>
                    <span
                      className={`text-label-md font-label-md ${item.textColor}`}
                    >
                      {item.time}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-surface-container-highest overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: `${item.pct}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 md:p-6 rounded-xl bg-surface-container-low border border-outline-variant flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-headline-sm font-headline-sm text-on-surface">
                  Targets
                </h2>
                <p className="text-body-sm font-body-sm text-on-surface-variant mt-0.5">
                  Milestone progress for active goals
                </p>
              </div>
              <span className="text-label-md font-label-md text-on-surface-variant">
                {d.targets.length} active
              </span>
            </div>

            <div className="space-y-4">
              {d.targets.map((t) => (
                <div
                  key={t.areaId}
                  className="p-4 rounded-xl bg-surface-container border border-outline-variant space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-tertiary text-[20px]">
                        deployed_code
                      </span>
                      <span className="text-label-lg font-label-lg text-on-surface">
                        {t.label}
                      </span>
                    </div>
                    <span className="text-label-md font-label-md text-on-surface-variant">
                      {hm(t.done)} / {t.target / 60} h
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-surface-container-highest overflow-hidden">
                    <div
                      className="h-full rounded-full bg-tertiary"
                      style={{ width: `${pct(t)}%` }}
                    ></div>
                  </div>
                  <div className="flex items-center justify-between text-body-sm font-body-sm text-on-surface-variant">
                    <span>{pct(t)}% completed</span>
                    <span>
                      {t.ready
                        ? "Ready to judge"
                        : `${hm(t.target - t.done)} remaining`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        {data && <TotalsCharts data={data} areas={areas} />}
      </main>

      <BottomNavBar activeTab="totals" />
    </div>
  );
}
