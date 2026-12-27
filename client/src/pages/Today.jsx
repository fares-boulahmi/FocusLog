import { Fragment, useEffect, useState } from "react";
import api, { errMsg } from "../api/client.js";
import { AssignGapModal, EditCutSessionModal } from "../components/Modals.jsx";
import { BottomNavBar, TopNavBar } from "../components/Nav.jsx";
import { clock, fromInput } from "../utils/time.js";

const DOT = { Focus: "bg-primary", Waste: "bg-error", Neutral: "bg-tertiary" };
const TONE = {
  Focus: "bg-primary-container/20 border-primary/30 text-primary",
  Waste: "bg-error-container/40 border-error/30 text-error",
  Neutral: "bg-secondary-container/30 border-secondary/30 text-secondary",
};
const hm = (ms) => {
  const m = Math.floor(ms / 60_000);
  return m < 60
    ? `${m}m`
    : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
};

export default function Today() {
  const [s, setS] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [form, setForm] = useState(null);
  const [toastMsg, setToastMsg] = useState("");

  const load = async () => {
    const [t, a, c] = await Promise.all(
      ["/today", "/areas", "/counters"].map((url) => api.get(url)),
    );
    setS({ ...t.data, areas: a.data.areas, counters: c.data.counters });
  };
  const toast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3000);
  };
  const run = async (action) => {
    try {
      await action();
      await load();
      return true;
    } catch (err) {
      toast(errMsg(err));
      load().catch(() => {});
      return false;
    }
  };
  useEffect(() => {
    const refresh = () => load().catch((err) => toast(errMsg(err)));
    refresh();
    window.addEventListener("focus", refresh);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.removeEventListener("focus", refresh);
      clearInterval(tick);
    };
  }, []);
  if (!s)
    return (
      <p className="p-6 text-on-surface-variant">{toastMsg || "Loading…"}</p>
    );

  const byId = Object.fromEntries(s.areas.map((a) => [a._id, a]));
  const active = s.areas.filter((a) => !a.archived);
  const cat = (id) => {
    const t = byId[id]?.type ?? "neutral";
    return t[0].toUpperCase() + t.slice(1);
  };
  const span = (x) =>
    Math.max(
      0,
      (x.endedAt ? Date.parse(x.endedAt) : now) - Date.parse(x.startedAt),
    );
  const live = s.sessions.find((x) => x.running);
  const last = live ?? s.sessions.at(-1);
  const running = Boolean(live);
  const activeSession = last
    ? { title: byId[last.areaId]?.label, category: cat(last.areaId) }
    : { title: "Pick an Area to start", category: "Neutral" };
  const sec = last ? Math.floor(span(last) / 1000) : 0;
  const elapsed = [sec / 3600, (sec / 60) % 60, sec % 60]
    .map((n) => String(Math.floor(n)).padStart(2, "0"))
    .join(":");
  const toggle = () =>
    run(() =>
      live
        ? api.post("/timer/stop")
        : api.post("/timer/start", { areaId: last.areaId }),
    );
  const dayButton = () => {
    if (!s.day) return run(() => api.post("/days/start"));
    let body = {};
    if (s.forgotten) {
      const value = window.prompt(
        "When did your last Day end? YYYY-MM-DD HH:MM",
      );
      if (!value) return;
      body = { endedAt: fromInput(value.replace(" ", "T")) };
    }
    run(() => api.post("/days/end", body));
  };
  const rows = [
    ...s.sessions,
    ...s.gaps.map((g) => ({ gap: true, startedAt: g.from, endedAt: g.to })),
  ].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const tracked = s.sessions.reduce((n, x) => n + span(x), 0);
  const gapTime = s.gaps.reduce(
    (n, g) => n + Date.parse(g.to) - Date.parse(g.from),
    0,
  );
  const put = (item, d) =>
    run(() =>
      api.put(`/counters/${item.key}/value`, {
        value: Math.max(0, item.value + d),
      }),
    );
  const addCounter = () => {
    const name = window.prompt("Counter name");
    if (name) run(() => api.post("/counters", { name }));
  };

  return (
    <div className="min-h-screen pb-24 md:pb-10">
      <TopNavBar
        activeTab="today"
        dayLabel={s.day ? "End Day" : "Start Day"}
        onEndDay={dayButton}
      />

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-4 md:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6 items-start">
          {/* Left / Main Column */}
          <div className="lg:col-span-8 space-y-5 md:space-y-6">
            {/* Live Session Card */}
            <section className="bg-surface-container-low border border-outline-variant/60 rounded-xl p-4 md:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <span className="relative flex h-2.5 w-2.5">
                      {running && (
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                      )}
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary-container"></span>
                    </span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                      Live Session
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label-sm text-label-sm border ${
                        activeSession.category === "Waste"
                          ? "bg-error-container/30 border-error/30 text-error"
                          : activeSession.category === "Neutral"
                            ? "bg-secondary-container/30 border-secondary/30 text-secondary"
                            : "bg-primary-container/20 border-primary/30 text-primary"
                      }`}
                    >
                      {activeSession.category}
                    </span>
                  </div>
                  <h1 className="font-headline-sm md:font-headline-md text-headline-sm md:text-headline-md text-on-surface">
                    {activeSession.title}
                  </h1>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5">
                  <div className="font-label-md text-headline-lg-mobile md:text-headline-lg text-on-surface tabular-nums tracking-tight">
                    {elapsed}
                  </div>
                  <button
                    type="button"
                    onClick={toggle}
                    disabled={!last}
                    className={`inline-flex items-center gap-2 px-4 md:px-5 py-2 md:py-2.5 rounded-lg font-label-lg text-label-lg active:scale-95 transition-all duration-150 ${
                      running
                        ? "bg-error-container/80 border border-error/40 text-on-error-container hover:bg-error hover:text-on-error"
                        : "bg-primary-container text-on-primary-container hover:bg-primary"
                    }`}
                  >
                    <span
                      className="material-symbols-outlined text-[18px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      {running ? "stop" : "play_arrow"}
                    </span>
                    <span>{running ? "Stop" : "Resume"}</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Quick Start */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-label-md text-label-md text-on-surface-variant uppercase">
                  Quick Start
                </h2>
              </div>
              <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
                {active.map((a) => (
                  <button
                    key={a._id}
                    type="button"
                    onClick={() =>
                      run(() => api.post("/timer/start", { areaId: a._id }))
                    }
                    className="shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-surface-container-low border border-outline-variant/60 text-on-surface font-body-md text-body-md hover:bg-surface-container-high hover:border-primary/50 active:scale-95 transition-all duration-150"
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${DOT[cat(a._id)]}`}
                    ></span>
                    <span>{a.label}</span>
                    <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
                      play_arrow
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Timeline */}
            <section className="bg-surface-container-low border border-outline-variant/60 rounded-xl p-4 md:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Timeline
                </h2>
                <span className="px-2.5 py-1 rounded-lg bg-surface-container border border-outline-variant font-label-md text-label-md text-on-surface-variant">
                  {rows.length} entries
                </span>
              </div>

              <div className="space-y-3">
                {rows.map((x) => (
                  <Fragment key={x._id ?? x.startedAt}>
                    {x.gap ? (
                      <div className="flex items-center justify-between gap-3 p-3.5 md:p-4 rounded-xl bg-surface-container-lowest border border-dashed border-outline/50">
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full border border-outline mt-1.5 shrink-0"></span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-label-lg text-label-lg text-on-surface-variant">
                                Gap · {hm(span(x))}
                              </span>
                            </div>
                            <p className="font-label-md text-label-md text-outline mt-0.5">
                              {clock(x.startedAt)} – {clock(x.endedAt)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              mode: "gap",
                              from: x.startedAt,
                              to: x.endedAt,
                              dayId: s.day._id,
                            })
                          }
                          className="px-3.5 py-1.5 rounded-lg bg-primary-container text-on-primary-container font-label-md text-label-md hover:bg-primary active:scale-95 transition-all duration-150 shrink-0"
                        >
                          Assign
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3 p-3.5 md:p-4 rounded-xl bg-surface-container border border-outline-variant/60">
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={`w-2.5 h-2.5 rounded-full ${DOT[cat(x.areaId)]} mt-1.5 shrink-0`}
                          ></span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-label-lg text-label-lg text-on-surface truncate">
                                {byId[x.areaId]?.label}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded border font-label-sm text-label-sm ${TONE[cat(x.areaId)]}`}
                              >
                                {cat(x.areaId)}
                              </span>
                            </div>
                            <p className="font-label-md text-label-md text-on-surface-variant mt-0.5">
                              {clock(x.startedAt)} –{" "}
                              {x.running ? "now" : clock(x.endedAt)} ·{" "}
                              {hm(span(x))}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {cat(x.areaId) === "Waste" && (
                            <>
                              <span className="font-label-sm text-label-sm text-on-surface-variant">
                                Rest
                              </span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={x.rest}
                                onClick={() =>
                                  run(() =>
                                    api.patch(`/sessions/${x._id}`, {
                                      rest: !x.rest,
                                    }),
                                  )
                                }
                                className={`w-10 h-6 rounded-full border border-outline-variant p-0.5 transition-colors duration-200 flex items-center ${
                                  x.rest
                                    ? "bg-primary-container"
                                    : "bg-surface-container-highest"
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 rounded-full transition-transform duration-200 ${
                                    x.rest
                                      ? "translate-x-4 bg-on-primary-container"
                                      : "translate-x-0 bg-on-surface-variant"
                                  }`}
                                ></span>
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setForm({
                                mode: "edit",
                                session: x,
                                from: x.startedAt,
                                to: x.endedAt,
                              })
                            }
                            aria-label="Edit session"
                            className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high active:scale-95 transition-all"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              edit
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setForm({ mode: "cut", session: x })}
                            aria-label="Cut session"
                            className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high active:scale-95 transition-all"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              content_cut
                            </span>
                          </button>
                        </div>
                      </div>
                    )}
                  </Fragment>
                ))}
              </div>
            </section>
          </div>

          {/* Right / Sidebar Column */}
          <aside className="lg:col-span-4 space-y-5 md:space-y-6">
            {/* Daily Counters */}
            <section className="bg-surface-container-low border border-outline-variant/60 rounded-xl p-4 md:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Daily Counters
                </h2>
                <button
                  type="button"
                  aria-label="Add Counter"
                  onClick={addCounter}
                  className="material-symbols-outlined text-on-surface-variant"
                >
                  add
                </button>
              </div>
              <div className="grid grid-cols-3 lg:grid-cols-1 gap-2 lg:gap-0 lg:divide-y lg:divide-outline-variant">
                {s.counters
                  .map((c) => ({
                    key: c._id,
                    label: c.name,
                    color: "text-primary",
                    value: c.value ?? 0,
                  }))
                  .map((item) => (
                    <div
                      key={item.key}
                      className="bg-surface-container lg:bg-transparent border border-outline-variant/40 lg:border-0 rounded-xl lg:rounded-none p-2.5 lg:py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-body-sm lg:font-label-lg text-body-sm lg:text-label-lg text-on-surface truncate">
                          {item.label}
                        </span>
                        <span
                          className={`lg:hidden font-label-md text-label-md ${item.color}`}
                        >
                          {item.value}
                        </span>
                      </div>
                      <div className="flex items-center justify-between lg:justify-end gap-1.5 lg:gap-3">
                        <button
                          type="button"
                          onClick={() => put(item, -0.25)}
                          className="flex-1 lg:flex-none lg:w-8 lg:h-8 rounded-lg bg-surface-container-high lg:bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high active:scale-95 transition-all flex items-center justify-center py-1 lg:py-0"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            remove
                          </span>
                        </button>
                        <span className="hidden lg:inline-block w-6 text-center font-label-md text-label-md text-on-surface tabular-nums">
                          {item.value}
                        </span>
                        <button
                          type="button"
                          onClick={() => put(item, 0.25)}
                          className="flex-1 lg:flex-none lg:w-8 lg:h-8 rounded-lg bg-surface-container-high lg:bg-surface-container border border-outline-variant text-on-surface hover:bg-surface-container-high active:scale-95 transition-all flex items-center justify-center py-1 lg:py-0"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            add
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </section>

            {/* Day Summary */}
            <section className="hidden lg:block bg-surface-container-low border border-outline-variant/60 rounded-xl p-6 space-y-4">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                Day Summary
              </h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-body-md text-body-md text-on-surface-variant">
                    Started
                  </span>
                  <span className="font-label-md text-label-md text-on-surface tabular-nums">
                    {s.day ? clock(s.day.startedAt) : "–"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-body-md text-body-md text-on-surface-variant">
                    Tracked
                  </span>
                  <span className="font-label-md text-label-md text-primary tabular-nums">
                    {hm(tracked)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-body-md text-body-md text-on-surface-variant">
                    Gap
                  </span>
                  <span className="font-label-md text-label-md text-on-surface-variant tabular-nums">
                    {hm(gapTime)}
                  </span>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </main>

      {form?.mode === "gap" && (
        <AssignGapModal
          gap={form}
          areas={active}
          run={run}
          onClose={() => setForm(null)}
        />
      )}
      {form && form.mode !== "gap" && (
        <EditCutSessionModal
          initialMode={form.mode}
          session={form.session}
          areas={active}
          run={run}
          onClose={() => setForm(null)}
        />
      )}
      {toastMsg && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-surface-container-high border border-outline-variant text-on-surface font-label-md text-label-md shadow-lg z-50">
          {toastMsg}
        </div>
      )}

      <BottomNavBar activeTab="today" />
    </div>
  );
}
