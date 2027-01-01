import { useEffect, useState } from "react";
import api, { errMsg } from "../api/client.js";

const TZ = "Africa/Tunis";
const TYPES = [
  ["focus", "Focus", "bg-primary-container"],
  ["waste", "Waste", "bg-error"],
  ["neutral", "Neutral", "bg-secondary"],
  ["unknown", "Unknown", "bg-outline"],
];
const color = (type) => TYPES.find((t) => t[0] === type)?.[2] ?? "bg-outline";

const DAY = 86_400_000;
const addDays = (d, n) =>
  new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
const dayOf = (date) => date.toLocaleDateString("en-CA", { timeZone: TZ });
const clock = (date) =>
  date.toLocaleTimeString("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const hm = (m) => {
  const a = Math.abs(Math.round(m));
  return `${m < 0 ? "−" : ""}${Math.floor(a / 60)}:${String(a % 60).padStart(2, "0")}`;
};
const totals = (from, to) =>
  api.get("/totals", { params: { from, to } }).then((r) => r.data);
const minutesOf = (res, id) =>
  res.perArea.find((x) => x.areaId === id)?.minutes ?? 0;

// ASSUMPTION: field names of the export are guessed. Adjust here if needed.
const readEntries = (json) =>
  (json.entries ?? json.sessions ?? json.blocks ?? json.logs ?? [])
    .map((e) => ({
      areaId: e.areaId?._id ?? e.areaId ?? e.area?._id ?? e.area,
      start: new Date(e.startAt ?? e.startedAt ?? e.startTime ?? e.start),
      end: new Date(e.endAt ?? e.endedAt ?? e.endTime ?? e.end),
    }))
    .filter((e) => e.end > e.start);

function Card({ title, note, children }) {
  return (
    <div className="p-5 rounded-xl bg-surface-container-low border border-outline-variant space-y-4">
      <div>
        <h2 className="text-headline-sm font-headline-sm text-on-surface">{title}</h2>
        {note && <p className="text-body-sm text-on-surface-variant">{note}</p>}
      </div>
      {children}
    </div>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap gap-4 text-body-sm text-on-surface-variant">
      {TYPES.map(([key, label, bg]) => (
        <span key={key} className="flex items-center gap-1.5">
          <span className={`w-2.5 h-2.5 rounded-full ${bg}`} />
          {label}
        </span>
      ))}
    </div>
  );
}

function Split({ data }) {
  const sum = TYPES.reduce((s, [k]) => s + (data[k] ?? 0), 0) || 1;
  return (
    <Card title="Time split">
      <div className="flex h-4 rounded-full overflow-hidden bg-surface-container-highest">
        {TYPES.map(([k, label, bg]) => (
          <div
            key={k}
            className={bg}
            title={`${label} ${hm(data[k] ?? 0)}`}
            style={{ width: `${((data[k] ?? 0) / sum) * 100}%` }}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-4 text-body-sm text-on-surface">
        {TYPES.map(([k, label]) => (
          <span key={k}>
            {label} {Math.round(((data[k] ?? 0) / sum) * 100)}%
          </span>
        ))}
      </div>
    </Card>
  );
}

function Node({ item, data, areas, parentMinutes }) {
  const kids = areas
    .filter((a) => a.parentId === item.areaId)
    .map((a) => data.perArea.find((x) => x.areaId === a._id))
    .filter(Boolean)
    .sort((a, b) => b.minutes - a.minutes);
  const direct = item.minutes - kids.reduce((s, k) => s + k.minutes, 0);
  const row = (
    <div className="inline-block w-[calc(100%-1.5rem)] align-middle">
      <div className="flex justify-between text-body-sm text-on-surface">
        <span>{item.label.split(" · ")[0]}</span>
        <span>{hm(item.minutes)}</span>
      </div>
      <div className="h-2 rounded-full bg-surface-container-highest">
        <div
          className={`h-full rounded-full ${color(item.type)}`}
          style={{ width: `${Math.min(100, (item.minutes / parentMinutes) * 100)}%` }}
        />
      </div>
    </div>
  );
  if (!kids.length) return <div className="pl-4">{row}</div>;
  return (
    <details>
      <summary className="cursor-pointer">{row}</summary>
      <div className="pl-5 pt-2 space-y-2">
        {kids.map((k) => (
          <Node key={k.areaId} item={k} data={data} areas={areas} parentMinutes={item.minutes} />
        ))}
        {direct > 0 && (
          <Node
            item={{ areaId: "direct", label: "No sub-area", type: item.type, minutes: direct }}
            data={data}
            areas={[]}
            parentMinutes={item.minutes}
          />
        )}
      </div>
    </details>
  );
}

function Daily({ days, studyId }) {
  const studied = days.map((d) => minutesOf(d, studyId) > 0);
  // today without study does not break the streak yet
  let i = days.length - 1;
  if (!studied[i] && days[i]?.from === dayOf(new Date())) i--;
  let streak = 0;
  while (i >= 0 && studied[i]) {
    streak++;
    i--;
  }
  const max = Math.max(1, ...days.map((d) => d.focus + d.waste + d.neutral));

  return (
    <Card
      title="Day by day"
      note={`German studied on ${studied.filter(Boolean).length} of ${days.length} days. Streak in this range: ${streak}.`}
    >
      <div className="overflow-x-auto">
        <div className="flex gap-2 min-w-max">
          {days.map((d, n) => (
            <div key={d.from} className="w-11 text-center text-body-sm text-on-surface-variant">
              <div className="h-40 flex flex-col-reverse">
                {TYPES.slice(0, 3).map(([k, label, bg]) => (
                  <div
                    key={k}
                    className={bg}
                    title={`${d.from} ${label} ${hm(d[k])}`}
                    style={{ height: `${(d[k] / max) * 100}%` }}
                  />
                ))}
              </div>
              <div>{d.from.slice(8)}.{d.from.slice(5, 7)}.</div>
              <div
                title={`German: ${hm(minutesOf(d, studyId))}`}
                className={studied[n] ? "text-primary" : "text-error"}
              >
                {studied[n] ? "✓" : "✗"}
              </div>
            </div>
          ))}
        </div>
      </div>
      <Legend />
    </Card>
  );
}

function Compare({ now, before, studyId }) {
  const rows = [
    ["Focus", now.focus, before.focus, true],
    ["Waste", now.waste, before.waste, false],
    ["German", minutesOf(now, studyId), minutesOf(before, studyId), true],
  ];
  return (
    <Card title="Compared with the period before" note={`${before.from} to ${before.to}`}>
      {rows.map(([label, a, b, moreIsGood]) => (
        <div key={label} className="flex justify-between text-body-md text-on-surface">
          <span>{label}</span>
          <span>
            {hm(b)} to {hm(a)}{" "}
            <span className={a === b ? "" : a > b === moreIsGood ? "text-primary" : "text-error"}>
              ({a >= b ? "+" : ""}{hm(a - b)})
            </span>
          </span>
        </div>
      ))}
    </Card>
  );
}

function Pace({ target, done, since }) {
  const elapsed = Math.round((Date.parse(dayOf(new Date())) - Date.parse(since)) / DAY) + 1;
  const perDay = done / Math.max(1, elapsed);
  const left = Math.max(0, target.target - done);
  const finish = perDay ? addDays(dayOf(new Date()), Math.ceil(left / perDay)) : "unknown";
  return (
    <Card title={`${target.label} pace`} note={`Since ${since}`}>
      <p className="text-body-md text-on-surface">
        {hm(done)} of {target.target / 60} h, {hm(perDay)} per day.
      </p>
      <p className="text-body-md text-on-surface">
        Estimated finish at this pace: {finish}
      </p>
    </Card>
  );
}

function Timeline({ entries, areas, from, to }) {
  const days = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  const rows = days.map((day) => ({
    day,
    blocks: entries.flatMap((e) => {
      const first = dayOf(e.start);
      const last = dayOf(e.end);
      if (day < first || day > last) return [];
      const a = day === first ? toMin(clock(e.start)) : 0;
      const b = day === last ? toMin(clock(e.end)) : 1440;
      const area = areas.find((x) => x._id === e.areaId);
      return b > a ? [{ a, b, area }] : [];
    }),
  }));

  return (
    <Card title="Daily timeline" note="When each day starts and ends. Gaps are untracked time.">
      {!entries.length && (
        <p className="text-body-sm text-error">
          No entries could be read. Check the field names in readEntries.
        </p>
      )}
      <div className="flex justify-between pl-16 pr-28 text-body-sm text-on-surface-variant">
        {["00", "06", "12", "18", "24"].map((h) => (
          <span key={h}>{h}</span>
        ))}
      </div>
      {rows.map(({ day, blocks }) => (
        <div key={day} className="flex items-center gap-2 text-body-sm text-on-surface-variant">
          <span className="w-14">{day.slice(8)}.{day.slice(5, 7)}.</span>
          <div className="relative flex-1 h-5 rounded bg-surface-container-highest overflow-hidden">
            {blocks.map(({ a, b, area }, n) => (
              <div
                key={n}
                className={`absolute inset-y-0 ${color(area?.type)}`}
                title={`${area?.label ?? "Unknown"} ${hm(a)}–${hm(b)}`}
                style={{ left: `${a / 14.4}%`, width: `${(b - a) / 14.4}%` }}
              />
            ))}
          </div>
          <span className="w-24 text-right">
            {blocks.length
              ? `${hm(Math.min(...blocks.map((x) => x.a)))}–${hm(Math.max(...blocks.map((x) => x.b)))}`
              : "no data"}
          </span>
        </div>
      ))}
      <Legend />
    </Card>
  );
}

export default function TotalsCharts({ data, areas }) {
  const [extra, setExtra] = useState(null);
  const [error, setError] = useState("");
  const { from, to } = data;
  const target = data.targets[0];
  const studyId = target?.areaId ?? areas.find((a) => a.name === "Germany")?._id;
  const since = areas.find((a) => a._id === studyId)?.createdAt.slice(0, 10);

  useEffect(() => {
    let live = true;
    setExtra(null);
    setError("");
    const length = Math.round((Date.parse(to) - Date.parse(from)) / DAY) + 1;
    const dates = [];
    // at most the last 31 days, never future days
    const end = to < dayOf(new Date()) ? to : dayOf(new Date());
    for (let d = end; d >= from && dates.length < 31; d = addDays(d, -1)) dates.unshift(d);

    async function load() {
      const days = [];
      for (let i = 0; i < dates.length; i += 7) {
        days.push(...(await Promise.all(dates.slice(i, i + 7).map((d) => totals(d, d)))));
      }
      const [before, all, exported] = await Promise.all([
        totals(addDays(from, -length), addDays(from, -1)),
        since ? totals(since, dayOf(new Date())) : null,
        api.get("/export").then((r) => r.data),
      ]);
      if (live) setExtra({ days, before, all, entries: readEntries(exported), dates });
    }
    load().catch((err) => live && setError(errMsg(err)));
    return () => {
      live = false;
    };
  }, [from, to, since]);

  const roots = data.perArea
    .filter((x) => !areas.find((a) => a._id === x.areaId)?.parentId)
    .sort((a, b) => b.minutes - a.minutes);
  const max = Math.max(1, ...roots.map((x) => x.minutes));

  return (
    <section className="space-y-6">
      <Split data={data} />
      <Card title="Sub-areas" note="Open an area to see what is inside it.">
        {roots.map((r) => (
          <Node key={r.areaId} item={r} data={data} areas={areas} parentMinutes={max} />
        ))}
      </Card>
      {error && <p role="alert" className="alert alert-error alert-soft">{error}</p>}
      {!extra && !error && <p className="text-on-surface-variant">Loading charts…</p>}
      {extra && (
        <>
          <Daily days={extra.days} studyId={studyId} />
          <div className="grid lg:grid-cols-2 gap-6">
            <Compare now={data} before={extra.before} studyId={studyId} />
            {target && extra.all && (
              <Pace target={target} done={minutesOf(extra.all, studyId)} since={since} />
            )}
          </div>
          {extra.dates.length > 0 && (
            <Timeline
              entries={extra.entries}
              areas={areas}
              from={extra.dates[0]}
              to={extra.dates.at(-1)}
            />
          )}
        </>
      )}
    </section>
  );
}
