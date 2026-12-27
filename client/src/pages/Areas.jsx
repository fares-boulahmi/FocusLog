import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { errMsg } from "../api/client.js";
import { BottomNavBar, TopNavBar } from "../components/Nav.jsx";
import { duration } from "../utils/time.js";

const EMPTY = { name: "", parentId: "", type: "focus", hours: "" };
const STYLE = {
  Focus: {
    dotColor: "bg-primary-container",
    badgeClass: "bg-primary-container/15 text-primary border border-primary/30",
  },
  Waste: {
    dotColor: "bg-error",
    badgeClass: "bg-error-container/30 text-error border border-error/30",
  },
  Neutral: {
    dotColor: "bg-secondary",
    badgeClass:
      "bg-secondary-container/25 text-secondary border border-secondary/30",
  },
};
const hm = (minutes) => duration(minutes * 60_000);

export default function Areas() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState("All");
  const [collapsed, setCollapsed] = useState({});
  const [openMenuId, setOpenMenuId] = useState(null);
  const [areas, setAreas] = useState([]);
  const [totals, setTotals] = useState({ perArea: [], targets: [] });
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    const [a, t] = await Promise.all([
      api.get("/areas"),
      api.get("/totals", { params: { from: "2000-01-01", to: "2999-12-31" } }),
    ]);
    setAreas(a.data.areas);
    setTotals(t.data);
  };
  useEffect(() => {
    load().catch((err) => setError(errMsg(err)));
  }, []);
  const save = async (request) => {
    setBusy(true);
    setError("");
    try {
      await request();
      await load();
      setForm(null);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };
  const submit = (e) => {
    e.preventDefault();
    const body = {
      name: form.name,
      parentId: form.parentId || null,
      type: form.parentId ? undefined : form.type,
      targetMinutes: form.hours ? Math.round(Number(form.hours) * 60) : null,
    };
    save(() =>
      form.id ? api.patch(`/areas/${form.id}`, body) : api.post("/areas", body),
    );
  };
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handlePlay = (areaId) =>
    save(async () => {
      await api.post("/timer/start", { areaId });
      navigate("/");
    });
  const edit = (id) => {
    const a = areas.find((x) => x._id === id);
    setOpenMenuId(null);
    setForm({
      id,
      name: a.name,
      parentId: a.parentId ?? "",
      type: a.type,
      hours: a.targetMinutes ? a.targetMinutes / 60 : "",
    });
  };
  const archive = (id) => {
    setOpenMenuId(null);
    save(() => api.patch(`/areas/${id}`, { archived: filter !== "Archived" }));
  };
  const time = (id) =>
    hm(totals.perArea.find((x) => x.areaId === id)?.minutes ?? 0);
  const under = (id) =>
    areas
      .filter((a) => a.parentId === id && !a.archived)
      .flatMap((a) => [a, ...under(a._id)]);
  const toRow = (a) => {
    const category = a.type[0].toUpperCase() + a.type.slice(1);
    const t = totals.targets.find((x) => x.areaId === a._id);
    const children = under(a._id).map((c) => ({
      id: c._id,
      name: c.label,
      time: time(c._id),
    }));
    return {
      id: a._id,
      name: a.label,
      category,
      ...STYLE[category],
      time: time(a._id),
      children: children.length && filter !== "Archived" ? children : null,
      target: t && {
        label: t.ready ? "Ready to judge" : "Target",
        progressText: `${hm(t.done)} / ${t.target / 60} h`,
        pct: Math.min(100, Math.round((t.done / t.target) * 100)),
      },
    };
  };
  const tableRows = areas
    .filter((a) =>
      filter === "Archived" ? a.archived : !a.archived && !a.parentId,
    )
    .map(toRow);
  const filteredAreas = ["All", "Archived"].includes(filter)
    ? tableRows
    : tableRows.filter((a) => a.category === filter);

  return (
    <div className="min-h-screen pb-24 md:pb-10">
      <TopNavBar activeTab="areas" />

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-4 md:py-8 space-y-5 md:space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
            <h1 className="text-headline-sm md:text-headline-lg font-headline-sm md:font-headline-lg text-on-surface">
              Areas
            </h1>
            <div
              className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1"
              role="tablist"
            >
              {[
                { key: "All", dot: null },
                { key: "Focus", dot: "bg-primary-container" },
                { key: "Waste", dot: "bg-error" },
                { key: "Neutral", dot: "bg-secondary" },
                { key: "Archived", dot: null },
              ].map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setFilter(pill.key)}
                  className={`px-3.5 py-1.5 rounded-lg text-label-lg font-label-lg border whitespace-nowrap transition-all duration-150 active:scale-95 flex items-center gap-2 ${
                    filter === pill.key
                      ? "border-primary/50 bg-primary-container/15 text-primary"
                      : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
                  }`}
                >
                  {pill.dot && (
                    <span className={`w-2 h-2 rounded-full ${pill.dot}`}></span>
                  )}
                  <span>{pill.key}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <button
              onClick={() => setForm(EMPTY)}
              type="button"
              className="px-4 py-2 rounded-lg bg-primary-container text-on-primary-container text-label-lg font-label-lg flex items-center gap-1.5 hover:bg-primary transition-all duration-150 active:scale-95"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              <span>New Area</span>
            </button>
          </div>
        </div>

        <section className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden">
          <div className="hidden md:grid grid-cols-12 items-center px-6 py-3.5 border-b border-outline-variant bg-surface-container text-label-md font-label-md text-on-surface-variant uppercase tracking-wider">
            <div className="col-span-5">Area / Sub-area</div>
            <div className="col-span-2">Category</div>
            <div className="col-span-3">Target Progress</div>
            <div className="col-span-2 text-right">Logged Time</div>
          </div>

          <div className="divide-y divide-outline-variant">
            {filteredAreas.map((area) => (
              <div key={area.id}>
                <div className="grid grid-cols-12 items-center px-4 md:px-6 py-4 hover:bg-surface-container transition-colors duration-150">
                  <div className="col-span-7 md:col-span-5 flex items-center gap-2.5 md:gap-3 min-w-0">
                    {area.children ? (
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsed({
                            ...collapsed,
                            [area.id]: !collapsed[area.id],
                          })
                        }
                        aria-expanded={!collapsed[area.id]}
                        className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-transform duration-150"
                      >
                        <span className="material-symbols-outlined text-[20px]">
                          {!collapsed[area.id]
                            ? "expand_more"
                            : "chevron_right"}
                        </span>
                      </button>
                    ) : (
                      <span className="w-7 shrink-0"></span>
                    )}
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${area.dotColor} shrink-0`}
                    ></span>
                    <span className="text-body-lg md:text-headline-sm font-semibold text-on-surface truncate">
                      {area.name}
                    </span>
                  </div>

                  <div className="hidden md:block md:col-span-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-label-md font-label-md ${area.badgeClass}`}
                    >
                      {area.category}
                    </span>
                  </div>

                  <div className="hidden md:flex md:col-span-3 flex-col gap-1.5 pr-6">
                    {area.target ? (
                      <div>
                        <div className="flex items-center justify-between text-body-sm font-body-sm mb-1">
                          <span className="text-on-surface-variant">
                            {area.target.label}
                          </span>
                          <span className="font-label-md text-label-md text-on-surface">
                            {area.target.progressText}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
                          <div
                            className="h-full bg-primary-container rounded-full"
                            style={{ width: `${area.target.pct}%` }}
                          ></div>
                        </div>
                      </div>
                    ) : (
                      <span className="text-body-sm font-body-sm text-on-surface-variant">
                        —
                      </span>
                    )}
                  </div>

                  <div className="col-span-5 md:col-span-2 flex items-center justify-end gap-2 md:gap-3">
                    <span className="font-label-md text-label-md text-on-surface tabular-nums">
                      {area.time}
                    </span>
                    <button
                      type="button"
                      onClick={() => handlePlay(area.id)}
                      aria-label={`Start timer for ${area.name}`}
                      className="p-1.5 rounded-lg bg-primary-container/15 text-primary hover:bg-primary-container hover:text-on-primary-container transition-all duration-150 active:scale-95"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        play_arrow
                      </span>
                    </button>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuId(openMenuId === area.id ? null : area.id)
                        }
                        aria-label={`More options for ${area.name}`}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-all duration-150"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          more_vert
                        </span>
                      </button>
                      {openMenuId === area.id && (
                        <div className="absolute right-0 mt-1 w-36 rounded-lg bg-surface-container-high border border-outline-variant shadow-lg z-30 py-1">
                          <button
                            type="button"
                            onClick={() => edit(area.id)}
                            className="w-full text-left px-3 py-2 text-body-sm font-body-sm text-on-surface hover:bg-surface-container flex items-center gap-2"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              edit
                            </span>
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => archive(area.id)}
                            className="w-full text-left px-3 py-2 text-body-sm font-body-sm text-error hover:bg-surface-container flex items-center gap-2"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              archive
                            </span>
                            <span>
                              {filter === "Archived" ? "Restore" : "Archive"}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {area.children && !collapsed[area.id] && (
                  <div className="bg-surface-container-lowest/60 border-t border-outline-variant/60 divide-y divide-outline-variant/40">
                    {area.children.map((sub) => (
                      <div
                        key={sub.id}
                        className="grid grid-cols-12 items-center px-4 md:px-6 py-3 pl-12 md:pl-16 hover:bg-surface-container/60 transition-colors duration-150"
                      >
                        <div className="col-span-7 md:col-span-5 flex items-center gap-3 min-w-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-outline shrink-0"></span>
                          <span className="text-body-md font-body-md text-on-surface truncate">
                            {sub.name}
                          </span>
                        </div>
                        <div className="hidden md:block md:col-span-2">
                          <span className="text-body-sm font-body-sm text-on-surface-variant">
                            Sub-area
                          </span>
                        </div>
                        <div className="hidden md:block md:col-span-3"></div>
                        <div className="col-span-5 md:col-span-2 flex items-center justify-end gap-3">
                          <span className="font-label-md text-label-md text-on-surface-variant tabular-nums">
                            {sub.time}
                          </span>
                          <button
                            type="button"
                            aria-label={`Edit ${sub.name}`}
                            onClick={() => edit(sub.id)}
                            className="material-symbols-outlined text-[18px] text-on-surface-variant"
                          >
                            edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePlay(sub.id)}
                            aria-label={`Start timer for ${sub.name}`}
                            className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-primary-container/15 transition-all duration-150 active:scale-95"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              play_arrow
                            </span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>

      {error && !form && (
        <p role="alert" className="alert alert-error alert-soft">
          {error}
        </p>
      )}
      {form && (
        <dialog className="modal modal-open">
          <form onSubmit={submit} className="modal-box panel">
            <input
              required
              maxLength={60}
              className="input w-full"
              placeholder="Area name"
              aria-label="Area name"
              value={form.name}
              onChange={set("name")}
            />
            <select
              className="select w-full"
              aria-label="Parent"
              value={form.parentId}
              onChange={set("parentId")}
            >
              <option value="">No parent (top level)</option>
              {areas
                .filter((a) => !a.archived && a._id !== form.id)
                .map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.label}
                  </option>
                ))}
            </select>
            {!form.parentId && (
              <select
                className="select w-full"
                aria-label="Type"
                value={form.type}
                onChange={set("type")}
              >
                <option value="focus">Focus</option>
                <option value="waste">Waste</option>
                <option value="neutral">Neutral</option>
              </select>
            )}
            <input
              type="number"
              min="0.5"
              step="0.5"
              className="input w-full"
              placeholder="Target in hours (optional)"
              aria-label="Target in hours"
              value={form.hours}
              onChange={set("hours")}
            />
            {error && (
              <p role="alert" className="text-error text-sm">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <button className="btn btn-primary" disabled={busy}>
                {form.id ? "Save Area" : "Add Area"}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setForm(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </dialog>
      )}
      <BottomNavBar activeTab="areas" />
    </div>
  );
}
