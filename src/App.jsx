import React, { useState, useEffect, useCallback } from "react";

// ⚙️ АДРЕС ТВОЕГО СЕРВЕРА — если задеплоишь на другой, поменяй тут
const API = "https://flowdesk-server.onrender.com";

const T = {
  bg: "#0B0E13", panel: "#13171F", panel2: "#1A1F29", line: "#242B38", line2: "#323B4C",
  txt: "#EAEDF2", txt2: "#959DAC", txt3: "#5C6470",
  accent: "#4F9DF0", accent2: "#7B5CF0", danger: "#F0584F", warn: "#F0A93C", ok: "#3FBF8F",
  dangerBg: "#22151A", warnBg: "#221C13", okBg: "#10211C",
};
const mono = "'JetBrains Mono','SF Mono',ui-monospace,monospace";
const sans = "'Inter',-apple-system,system-ui,sans-serif";
const COLS = [
  { id: "backlog", name: "Backlog" }, { id: "todo", name: "To Do" },
  { id: "inprogress", name: "In Progress" }, { id: "review", name: "Code Review" },
  { id: "testing", name: "QA / Testing" }, { id: "done", name: "Done" },
];
const colColor = (i) => ["#39414F", "#4C5870", "#4F9DF0", "#F0A93C", "#F0584F", "#3FBF8F"][i] || T.line;

export default function App() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(true);
  const [waking, setWaking] = useState(false);

  const load = useCallback(async () => {
    try {
      setErr(null);
      const res = await fetch(`${API}/api/metrics`);
      if (!res.ok) throw new Error(`Сервер ответил ${res.status}`);
      const json = await res.json();
      setData(json);
      setWaking(false);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // first load: server may be asleep (Render free), show waking hint after 3s
    const t = setTimeout(() => { if (loading) setWaking(true); }, 3000);
    load();
    const iv = setInterval(load, 120000); // refresh every 2 min
    return () => { clearTimeout(t); clearInterval(iv); };
  }, [load, loading]);

  if (loading) return <Center>{waking ? "Сервер просыпается (Render free), ~30 сек…" : "Загрузка живых данных из Jira…"}</Center>;
  if (err) return <Center><span style={{ color: T.danger }}>Ошибка связи с сервером: {err}</span><br /><button onClick={load} style={btnStyle}>Повторить</button></Center>;

  const m = data.metrics;
  const lastSync = data.lastSync ? new Date(data.lastSync).toLocaleString("ru") : "—";

  return (
    <div style={{ fontFamily: sans, background: T.bg, color: T.txt, minHeight: "100vh", padding: "20px 24px" }}>
      <Header lastSync={lastSync} issueCount={data.issueCount} onRefresh={load} />
      <KpiRow m={m} />
      <Grid2>
        <Panel title="Flow efficiency — работа против ожидания">
          <FlowEff pct={m.flowEff} />
          <Note>Только {m.flowEff}% времени задача реально дорабатывается, {100 - m.flowEff}% — ждёт в очереди. Здоровая норма 40%+.</Note>
        </Panel>
        <Panel title="Время по этапам (ср. для завершённых)">
          <StageBreak stageAvg={m.stageAvg} />
        </Panel>
      </Grid2>
      <Grid2>
        <Panel title="Задачи по колонкам"><Columns columns={m.columns} /></Panel>
        <Panel title="Нагрузка по людям"><Load load={m.load} /></Panel>
      </Grid2>
      <Panel title={`Залежавшиеся задачи (${m.stuck} шт. ≥7 дней)`}>
        <Stuck aging={m.aging} />
      </Panel>
      <div style={{ textAlign: "center", color: T.txt3, fontSize: 12, marginTop: 20, fontFamily: mono }}>
        FlowDesk · данные из Jira DMS · обновляется каждые 2 минуты
      </div>
    </div>
  );
}

function Header({ lastSync, issueCount, onRefresh }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ width: 26, height: 26, borderRadius: 7, background: `linear-gradient(135deg,${T.accent},${T.accent2})`, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>◆</span>
        <span style={{ fontSize: 18, fontWeight: 700 }}>FlowDesk <span style={{ color: T.txt3, fontWeight: 500 }}>· DMS</span></span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 12, color: T.txt3, fontFamily: mono }}>
        <span>{issueCount} задач</span>
        <span>обновлено: {lastSync}</span>
        <button onClick={onRefresh} style={btnStyle}>↻ Обновить</button>
      </div>
    </div>
  );
}

function KpiRow({ m }) {
  const items = [
    ["Cycle time", m.avgCycle, "дн", false], ["p85", m.p85, "дн", true],
    ["Lead time", m.avgLead, "дн", false], ["Flow eff", m.flowEff, "%", m.flowEff < 40],
    ["Throughput", m.throughput, "/нед", false], ["WIP", m.wip, "", false],
    ["Застряло", m.stuck, "", m.stuck > 0], ["Прогноз", m.forecast ?? "—", "дн", false],
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 10, marginBottom: 16 }}>
      {items.map(([label, val, unit, warn]) => (
        <div key={label} style={{ background: T.panel, border: `1px solid ${T.line}`, borderRadius: 10, padding: "12px 14px" }}>
          <div style={{ fontSize: 10, color: T.txt3, textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 6 }}>{label}</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
            <span style={{ fontSize: 24, fontWeight: 700, fontFamily: mono, color: warn ? T.danger : T.txt }}>{val}</span>
            <span style={{ fontSize: 12, color: T.txt3, fontFamily: mono }}>{unit}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function FlowEff({ pct }) {
  return (
    <div style={{ display: "flex", height: 32, borderRadius: 8, overflow: "hidden", background: T.bg }}>
      <div style={{ width: `${pct}%`, background: pct < 40 ? T.danger : T.ok, display: "flex", alignItems: "center", justifyContent: "center", minWidth: 50 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: "#fff", fontFamily: mono }}>{pct}% работа</span>
      </div>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: T.txt2, fontFamily: mono }}>{100 - pct}% ожидание</span>
      </div>
    </div>
  );
}

function StageBreak({ stageAvg }) {
  const stages = [["inprogress", "In Progress", T.accent], ["review", "Code Review", T.warn], ["testing", "Testing", T.danger]];
  const total = stages.reduce((s, [k]) => s + (stageAvg[k] || 0), 0) || 1;
  return (
    <div>
      <div style={{ display: "flex", height: 32, borderRadius: 8, overflow: "hidden", marginBottom: 10 }}>
        {stages.map(([k, , c]) => {
          const v = stageAvg[k] || 0;
          return <div key={k} title={`${v}д`} style={{ width: `${(v / total) * 100}%`, background: c, display: "flex", alignItems: "center", justifyContent: "center", minWidth: v ? 36 : 0 }}>
            {v > 0 && <span style={{ fontSize: 11, fontWeight: 700, color: "#fff", fontFamily: mono }}>{v}д</span>}
          </div>;
        })}
      </div>
      <div style={{ display: "flex", gap: 14 }}>
        {stages.map(([k, name, c]) => <span key={k} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, color: T.txt2 }}><span style={{ width: 9, height: 9, borderRadius: 2, background: c }} />{name}</span>)}
      </div>
    </div>
  );
}

function Columns({ columns }) {
  const max = Math.max(1, ...COLS.map((c) => columns[c.id] || 0));
  return (
    <div>
      {COLS.map((c, i) => {
        const n = columns[c.id] || 0;
        return (
          <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 7 }}>
            <span style={{ width: 100, fontSize: 12, color: T.txt2, textAlign: "right" }}>{c.name}</span>
            <div style={{ flex: 1, background: T.bg, borderRadius: 5, height: 22 }}>
              <div style={{ width: `${(n / max) * 100}%`, height: "100%", background: colColor(i), borderRadius: 5, display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 8, minWidth: 26 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#fff", fontFamily: mono }}>{n}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Load({ load }) {
  const arr = Object.entries(load).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...arr.map((x) => x[1]));
  return (
    <div>
      {arr.map(([name, n]) => {
        const heavy = n >= 6;
        return (
          <div key={name} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 7 }}>
            <span style={{ width: 130, fontSize: 12, color: T.txt2, textAlign: "right", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
            <div style={{ flex: 1, background: T.bg, borderRadius: 5, height: 22 }}>
              <div style={{ width: `${(n / max) * 100}%`, height: "100%", background: heavy ? T.danger : T.accent, borderRadius: 5, display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 8, minWidth: 26 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#fff", fontFamily: mono }}>{n}</span>
              </div>
            </div>
            {heavy && <span style={{ fontSize: 10.5, color: T.danger, fontWeight: 600, width: 76 }}>перегружен</span>}
            {!heavy && <span style={{ width: 76 }} />}
          </div>
        );
      })}
    </div>
  );
}

function Stuck({ aging }) {
  const stuck = aging.filter((a) => a.age >= 7);
  if (!stuck.length) return <Note>Нет задач, висящих ≥7 дней. Хорошо.</Note>;
  return (
    <div>
      {stuck.map((a) => (
        <div key={a.key} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 0", borderBottom: `1px solid ${T.line}` }}>
          <span style={{ fontFamily: mono, fontSize: 11, color: T.txt3, width: 64 }}>{a.key}</span>
          <span style={{ flex: 1, fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.title}</span>
          <span style={{ fontSize: 11, color: T.txt2, width: 100 }}>{a.assignee || "не назначен"}</span>
          <span style={{ fontSize: 11, color: T.txt2, width: 90 }}>{COLS.find((c) => c.id === a.stage)?.name}</span>
          <span style={{ fontFamily: mono, fontSize: 12, fontWeight: 700, color: a.age >= 20 ? T.danger : T.warn, width: 40, textAlign: "right" }}>{a.age}д</span>
        </div>
      ))}
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <div style={{ background: T.panel, border: `1px solid ${T.line}`, borderRadius: 10, padding: 14, marginBottom: 14 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: T.txt2, textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 12 }}>{title}</div>
      {children}
    </div>
  );
}
function Grid2({ children }) {
  return <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>{children}</div>;
}
function Note({ children }) {
  return <p style={{ fontSize: 11.5, color: T.txt3, marginTop: 10, lineHeight: 1.55, marginBottom: 0 }}>{children}</p>;
}
function Center({ children }) {
  return <div style={{ fontFamily: sans, background: T.bg, color: T.txt2, minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 20 }}>{children}</div>;
}
const btnStyle = { padding: "5px 12px", borderRadius: 7, border: `1px solid ${T.line2}`, background: "transparent", color: T.txt2, cursor: "pointer", fontSize: 12, fontFamily: sans };
