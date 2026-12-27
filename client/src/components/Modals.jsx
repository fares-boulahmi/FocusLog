import { useState } from "react";
import api from "../api/client.js";
import { clock, fromInput, toInput } from "../utils/time.js";

const COLOR = {
  focus: "bg-primary-container",
  waste: "bg-error",
  neutral: "bg-secondary",
};
const mins = (from, to) => Math.max(0, Math.round((to - from) / 60_000));

export function AssignGapModal({ gap, areas, run, onClose }) {
  const total = mins(Date.parse(gap.from), Date.parse(gap.to));
  const [rows, setRows] = useState([
    { id: 1, areaId: "", mins: total, rest: false },
  ]);
  const set = (id, patch) =>
    setRows(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  let cursor = Date.parse(gap.from);
  const view = rows.map((r) => {
    const start = cursor;
    cursor += r.mins * 60_000;
    const type = areas.find((a) => a._id === r.areaId)?.type;
    return {
      ...r,
      start,
      end: cursor,
      type,
      color: COLOR[type] ?? "bg-outline",
      range: `${clock(start)}–${clock(cursor)}`,
      pct: (r.mins / total) * 100,
    };
  });
  const valid =
    view.every((r) => r.areaId && r.mins > 0) && cursor <= Date.parse(gap.to);
  const handleToggleRest = (id) =>
    set(id, { rest: !rows.find((r) => r.id === id).rest });
  const handleDelete = (id) =>
    rows.length > 1 && setRows(rows.filter((r) => r.id !== id));
  const handleSplit = () => {
    const last = rows.at(-1);
    if (last.mins < 2) return;
    const half = Math.floor(last.mins / 2);
    setRows([
      ...rows.slice(0, -1),
      { ...last, mins: last.mins - half },
      { id: Date.now(), areaId: "", mins: half, rest: false },
    ]);
  };
  const save = async () => {
    const ok = await run(async () => {
      for (const r of view) {
        await api.post("/sessions", {
          dayId: gap.dayId,
          areaId: r.areaId,
          rest: r.type === "waste" && r.rest,
          startedAt: new Date(r.start).toISOString(),
          endedAt: new Date(r.end).toISOString(),
        });
      }
    });
    if (ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-surface-container-lowest/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-surface-container border border-outline-variant rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-6 pt-6 pb-4 flex items-start justify-between border-b border-outline-variant/60">
          <div>
            <h2 className="text-headline-sm font-headline-sm text-on-surface">
              Assign Gap
            </h2>
            <p className="text-body-sm font-body-sm text-on-surface-variant mt-1">
              {clock(gap.from)} – {clock(gap.to)} · {total}m untracked
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-label-md font-label-md text-on-surface-variant">
                Allocation Preview
              </span>
              <span className="text-label-md font-label-md text-on-surface">
                {total}m total
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-surface-container-lowest overflow-hidden flex gap-0.5">
              {view.map((r) => (
                <div
                  key={r.id}
                  className={`${r.color} h-full`}
                  style={{ width: `${r.pct}%` }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-3 max-h-60 overflow-y-auto">
            {view.map((row) => (
              <div
                key={row.id}
                className="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5 flex-1 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${row.color} shrink-0`}
                    ></span>
                    <select
                      aria-label="Area"
                      className="select select-sm w-full"
                      value={row.areaId}
                      onChange={(e) => set(row.id, { areaId: e.target.value })}
                    >
                      <option value="">Choose an Area</option>
                      {areas.map((x) => (
                        <option key={x._id} value={x._id}>
                          {x.label}
                        </option>
                      ))}
                    </select>
                  </span>
                  <div className="text-right shrink-0">
                    <div className="text-label-md font-label-md text-on-surface">
                      <input
                        type="number"
                        min="1"
                        aria-label="Minutes"
                        className="input input-sm w-20 text-right"
                        value={row.mins || ""}
                        onChange={(e) =>
                          set(row.id, {
                            mins: Math.floor(Number(e.target.value)),
                          })
                        }
                      />{" "}
                      min
                    </div>
                    <div className="text-label-sm font-label-sm text-on-surface-variant">
                      {row.range}
                    </div>
                  </div>
                </div>
                {(row.type === "waste" || rows.length > 1) && (
                  <div className="flex items-center justify-between pt-2 border-t border-outline-variant/50">
                    {row.type === "waste" ? (
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={row.rest}
                          onClick={() => handleToggleRest(row.id)}
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-outline-variant transition-colors ${
                            row.rest
                              ? "bg-primary-container"
                              : "bg-surface-container-highest"
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 rounded-full transition-transform ${
                              row.rest
                                ? "translate-x-4 bg-on-primary-container"
                                : "translate-x-0.5 bg-on-surface-variant"
                            }`}
                          ></span>
                        </button>
                        <span className="text-body-sm font-body-sm text-on-surface-variant">
                          Rest
                        </span>
                      </label>
                    ) : (
                      <span />
                    )}
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDelete(row.id)}
                        aria-label="Delete split row"
                        className="p-1 rounded-lg text-on-surface-variant hover:text-error hover:bg-surface-container-high transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          delete
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSplit}
            className="w-full py-2.5 px-4 rounded-lg border border-dashed border-outline-variant hover:border-outline hover:bg-surface-container-high/50 text-on-surface-variant hover:text-on-surface text-label-lg font-label-lg flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>+ Split Gap</span>
          </button>
        </div>

        <div className="px-6 py-4 bg-surface-container-low border-t border-outline-variant/60 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-surface-container border border-outline-variant hover:bg-surface-container-high text-on-surface text-label-lg font-label-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={!valid}
            className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary-container text-label-lg font-label-lg transition-colors"
          >
            Save Assignment
          </button>
        </div>
      </div>
    </div>
  );
}

export function EditCutSessionModal({
  initialMode,
  session,
  areas,
  run,
  onClose,
}) {
  const [a] = useState(() => Date.parse(session.startedAt));
  const [b] = useState(() =>
    session.endedAt
      ? Date.parse(session.endedAt)
      : Math.floor(Date.now() / 60_000) * 60_000,
  );
  const third = Math.floor((b - a) / 180_000) * 60_000;
  const values = (m) =>
    m === "cut"
      ? [toInput(a + third), toInput(b - third)]
      : [toInput(a), session.endedAt ? toInput(b) : ""];
  const [mode, setMode] = useState(initialMode);
  const [cutStart, setCutStart] = useState(() => values(initialMode)[0]);
  const [cutEnd, setCutEnd] = useState(() => values(initialMode)[1]);
  const [areaId, setAreaId] = useState(session.areaId);
  const [rest, setRest] = useState(Boolean(session.rest));
  const area = areas.find((x) => x._id === areaId);
  const f = cutStart ? Date.parse(fromInput(cutStart)) : a;
  const t = cutEnd ? Date.parse(fromInput(cutEnd)) : b;
  const share = (from, to) =>
    `${Math.max(0, ((to - from) / Math.max(1, b - a)) * 100)}%`;
  const switchTo = (m) => {
    const [s, e] = values(m);
    setMode(m);
    setCutStart(s);
    setCutEnd(e);
  };
  const close = async (action) => {
    if (await run(action)) onClose();
  };
  const apply = () =>
    close(() =>
      mode === "cut"
        ? api.post(`/sessions/${session._id}/cut`, {
            from: fromInput(cutStart),
            to: fromInput(cutEnd),
          })
        : api.patch(`/sessions/${session._id}`, {
            areaId,
            startedAt: fromInput(cutStart),
            endedAt: fromInput(cutEnd),
          }),
    );
  const remove = () =>
    window.confirm("Delete this Session? It becomes a Gap.") &&
    close(() => api.delete(`/sessions/${session._id}`));
  const toggleRest = () => {
    setRest(!rest);
    run(() => api.patch(`/sessions/${session._id}`, { rest: !rest }));
  };

  return (
    <div
      className="fixed inset-0 bg-surface-container-lowest/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl bg-surface-container border border-outline-variant rounded-xl shadow-2xl overflow-hidden flex flex-col">
        <div className="px-6 pt-6 pb-4 flex items-start justify-between border-b border-outline-variant">
          <div>
            <h2 className="font-headline-md text-headline-md text-on-surface">
              Edit / Cut Session
            </h2>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              {area?.label} ·{" "}
              {area?.type.replace(/^./, (ch) => ch.toUpperCase())} · {clock(a)}{" "}
              – {session.running ? "now" : clock(b)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high active:scale-95 transition-all duration-150"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 p-1 rounded-lg bg-surface-container-lowest border border-outline-variant">
            <button
              type="button"
              onClick={() => switchTo("edit")}
              className={`py-2 px-4 rounded-md font-label-lg text-label-lg transition-colors ${
                mode === "edit"
                  ? "bg-surface-container-high text-on-surface border border-outline-variant shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Edit Times
            </button>
            <button
              type="button"
              onClick={() => switchTo("cut")}
              className={`py-2 px-4 rounded-md font-label-lg text-label-lg flex items-center justify-center gap-2 transition-colors ${
                mode === "cut"
                  ? "bg-surface-container-high text-on-surface border border-outline-variant shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-primary text-[18px]">
                content_cut
              </span>
              Cut Out Period
            </button>
          </div>

          {mode === "cut" && (
            <div className="space-y-2">
              <div className="flex justify-between font-label-md text-label-md text-on-surface-variant">
                <span>{clock(a)}</span>
                <span>{clock(f)}</span>
                <span>{clock(t)}</span>
                <span>{clock(b)}</span>
              </div>
              <div className="flex h-3 rounded-full overflow-hidden bg-surface-container-highest">
                <div
                  className="bg-primary-container"
                  style={{ width: share(a, f) }}
                />
                <div className="bg-error/60" style={{ width: share(f, t) }} />
                <div
                  className="bg-primary-container"
                  style={{ width: share(t, b) }}
                />
              </div>
            </div>
          )}

          {mode === "edit" && (
            <select
              aria-label="Area"
              className="select w-full"
              value={areaId}
              onChange={(e) => setAreaId(e.target.value)}
            >
              {areas.map((x) => (
                <option key={x._id} value={x._id}>
                  {x.label}
                </option>
              ))}
            </select>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                className="block font-label-md text-label-md text-on-surface-variant"
                htmlFor="cut-start"
              >
                {mode === "cut" ? "Cut Start" : "Session Start"}
              </label>
              <div className="relative">
                <input
                  id="cut-start"
                  type="datetime-local"
                  value={cutStart}
                  onChange={(e) => setCutStart(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3.5 py-2.5 font-label-md text-label-md text-on-surface focus:outline-none focus:border-primary transition-colors"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label
                className="block font-label-md text-label-md text-on-surface-variant"
                htmlFor="cut-end"
              >
                {mode === "cut" ? "Cut End" : "Session End"}
              </label>
              <div className="relative">
                <input
                  id="cut-end"
                  type="datetime-local"
                  value={cutEnd}
                  onChange={(e) => setCutEnd(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3.5 py-2.5 font-label-md text-label-md text-on-surface focus:outline-none focus:border-primary transition-colors"
                />
              </div>
            </div>
          </div>

          {mode === "cut" && (
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 space-y-2.5">
              <p className="font-label-sm text-label-sm text-on-surface-variant uppercase">
                Resulting Timeline Preview
              </p>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-primary-container"></span>
                    <span className="font-body-md text-body-md text-on-surface">
                      {area?.name} ({clock(a)} – {clock(f)})
                    </span>
                  </div>
                  <span className="font-label-md text-label-md text-on-surface-variant">
                    {mins(a, f)}m
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full border border-dashed border-error bg-error/20"></span>
                    <span className="font-body-md text-body-md text-error">
                      Gap ({clock(f)} – {clock(t)})
                    </span>
                  </div>
                  <span className="font-label-md text-label-md text-on-surface-variant">
                    {mins(f, t)}m (untracked)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-primary-container"></span>
                    <span className="font-body-md text-body-md text-on-surface">
                      {area?.name} ({clock(t)} –{" "}
                      {session.running ? "now" : clock(b)})
                    </span>
                  </div>
                  <span className="font-label-md text-label-md text-on-surface-variant">
                    {mins(t, b)}m
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={remove}
              className="inline-flex items-center gap-1.5 font-label-lg text-label-lg text-error hover:text-on-error-container transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">
                delete
              </span>
              Delete Session
            </button>
            {area?.type === "waste" ? (
              <label className="flex items-center gap-2 font-label-md text-label-md text-on-surface-variant">
                <input
                  type="checkbox"
                  className="toggle toggle-primary toggle-sm"
                  checked={rest}
                  onChange={toggleRest}
                />
                Rest
              </label>
            ) : (
              <span />
            )}
          </div>
        </div>

        <div className="px-6 py-4 bg-surface-container-low border-t border-outline-variant flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg bg-surface-container border border-outline-variant font-label-lg text-label-lg text-on-surface hover:bg-surface-container-high active:scale-95 transition-all duration-150"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={apply}
            className="px-5 py-2.5 rounded-lg bg-primary-container text-on-primary-container font-label-lg text-label-lg hover:bg-primary active:scale-95 transition-all duration-150"
          >
            {mode === "cut" ? "Apply Cut" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
