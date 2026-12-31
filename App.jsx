import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

const KEY = "lunacycle-v1";
const today = () => new Date().toISOString().slice(0, 10);
const dateText = value => value ? new Date(value + "T12:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Not recorded";
const plusDays = (value, days) => {
  const date = new Date(value + "T12:00:00");
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};
const defaults = { periods: [], logs: [], cycleLength: 28, periodLength: 5 };
const moods = ["Happy", "Calm", "Okay", "Sad", "Irritated", "Anxious", "Emotional", "Overwhelmed", "Lonely", "Tired", "Energetic"];
const flows = ["None", "Spotting", "Light", "Medium", "Heavy"];
const symptomsList = ["Cramps", "Headache", "Bloating", "Acne", "Fatigue", "Backache", "Nausea", "Tender breasts", "Food cravings", "Sleep changes"];

function loadData() {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
  catch { return defaults; }
}

export default function App() {
  const [data, setData] = useState(loadData);
  const [page, setPage] = useState("Home");
  const [showPeriod, setShowPeriod] = useState(false);
  const [start, setStart] = useState(today());
  const [end, setEnd] = useState("");
  const [periodNote, setPeriodNote] = useState("");
  const [entryDate, setEntryDate] = useState(today());
  const [mood, setMood] = useState("Okay");
  const [flow, setFlow] = useState("None");
  const [symptoms, setSymptoms] = useState([]);
  const [overwhelmed, setOverwhelmed] = useState(false);
  const [overwhelmLevel, setOverwhelmLevel] = useState("Moderate");
  const [note, setNote] = useState("");
  const [month, setMonth] = useState(today().slice(0, 7));
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([{ role: "ai", text: "Hi, I'm Luna 💗 I can help you understand cycle information and reflect on your tracking. I can't diagnose a condition or identify the exact cause of a cycle change." }]);

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(data)); }, [data]);

  const periods = useMemo(() => [...data.periods].sort((a, b) => a.start.localeCompare(b.start)), [data.periods]);
  const logs = useMemo(() => [...data.logs].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time)), [data.logs]);
  const last = periods[periods.length - 1];
  const next = last ? plusDays(last.start, Number(data.cycleLength) || 28) : "";
  const daysLeft = next ? Math.round((new Date(next + "T12:00:00") - new Date(today() + "T12:00:00")) / 86400000) : null;
  const cycleDay = last ? Math.floor((new Date(today() + "T12:00:00") - new Date(last.start + "T12:00:00")) / 86400000) + 1 : null;

  function savePeriod(e) {
    e.preventDefault();
    if (end && end < start) return alert("End date cannot be before start date.");
    const record = { id: String(Date.now()), start, end, note: periodNote.trim() };
    setData(d => ({ ...d, periods: [...d.periods.filter(p => p.start !== start), record] }));
    setShowPeriod(false); setPeriodNote(""); setEnd("");
  }

  function saveLog(e) {
    e.preventDefault();
    const record = {
      id: String(Date.now()), date: entryDate,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      mood, flow, symptoms, overwhelmed,
      overwhelmLevel: overwhelmed ? overwhelmLevel : "",
      note: note.trim()
    };
    setData(d => ({ ...d, logs: [...d.logs, record] }));
    setSymptoms([]); setNote(""); setOverwhelmed(false);
    alert("Daily check-in saved on this device.");
  }

  function toggleSymptom(item) {
    setSymptoms(old => old.includes(item) ? old.filter(x => x !== item) : [...old, item]);
  }

  function sendMessage(e) {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    setMessages(old => [...old, { role: "user", text: q }, {
      role: "ai",
      text: "Thanks for sharing. 💗 Period timing can vary. Possible contributors to an early or late period include stress, illness, sleep changes, exercise or weight changes, medicines, hormonal conditions, and pregnancy when possible. I can't determine which cause applies to you. If pregnancy is possible, consider a pregnancy test. Seek urgent medical care for severe pain, fainting or very heavy bleeding. For persistent cycle changes, speak with a healthcare professional."
    }]);
    setQuestion("");
  }

  function deletePeriod(id) {
    if (window.confirm("Delete this period record?")) setData(d => ({ ...d, periods: d.periods.filter(p => p.id !== id) }));
  }
  function deleteLog(id) {
    if (window.confirm("Delete this entry?")) setData(d => ({ ...d, logs: d.logs.filter(x => x.id !== id) }));
  }

  function calendar() {
    const [year, monthNo] = month.split("-").map(Number);
    const first = new Date(year, monthNo - 1, 1);
    const count = new Date(year, monthNo, 0).getDate();
    const offset = (first.getDay() + 6) % 7;
    const cells = [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
    return <section className="lc-card">
      <div className="lc-calendar-head">
        <button className="lc-icon-btn" onClick={() => setMonth(plusDays(month + "-01", -1).slice(0, 7))}>‹</button>
        <b>{first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</b>
        <button className="lc-icon-btn" onClick={() => setMonth(plusDays(month + "-01", 32).slice(0, 7))}>›</button>
      </div>
      <div className="lc-calendar-grid">
        {["M", "T", "W", "T", "F", "S", "S"].map((x, i) => <span className="lc-weekday" key={i}>{x}</span>)}
        {cells.map((n, i) => {
          if (!n) return <span key={"blank" + i} />;
          const date = month + "-" + String(n).padStart(2, "0");
          const isPeriod = periods.some(p => date >= p.start && date <= (p.end || p.start));
          const isPredicted = date === next;
          return <span key={date} className={`lc-day ${isPeriod ? "lc-period-day" : ""} ${isPredicted ? "lc-predicted-day" : ""} ${date === today() ? "lc-today" : ""}`}>{n}</span>;
        })}
      </div>
      <p className="lc-muted">Pink: logged period · Dashed: estimated next start</p>
    </section>;
  }

  const moodSummary = moods.map(m => ({ mood: m, count: logs.filter(x => x.mood === m).length })).filter(x => x.count);

  return <div className="lc-app">
    <header className="lc-header">
      <div className="lc-brand"><span>✿</span><div><b>LunaCycle</b><small>Your cycle companion</small></div></div>
      <button className="lc-icon-btn" onClick={() => setPage("Settings")}>⚙</button>
    </header>

    <main className="lc-main">
      {page === "Home" && <>
        <p className="lc-eyebrow">YOUR PERSONAL WELLNESS SPACE</p>
        <h1>Hello, beautiful ♡</h1>
        <p className="lc-muted">Understand your cycle. Understand yourself.</p>
        <section className="lc-hero">
          <p className="lc-eyebrow">YOUR CYCLE OVERVIEW</p>
          <div className="lc-stats">
            <div><strong>{cycleDay && cycleDay > 0 ? cycleDay : "—"}</strong><small>Cycle day</small></div>
            <div><strong>{daysLeft === null ? "—" : daysLeft < 0 ? `${Math.abs(daysLeft)} days late` : daysLeft === 0 ? "Today" : `${daysLeft} days`}</strong><small>Until estimated period</small></div>
          </div>
          <div className="lc-progress"><span style={{ width: `${cycleDay ? Math.min(100, Math.max(0, cycleDay / data.cycleLength * 100)) : 0}%` }} /></div>
          <small>Predictions are estimates, not guarantees.</small>
        </section>
        <div className="lc-heading"><h2>Your wellness space</h2><button onClick={() => setShowPeriod(true)}>＋ Log period</button></div>
        <div className="lc-tiles">
          {[["▦", "Calendar"], ["♡", "Daily check-in"], ["✧", "Luna AI"], ["◷", "History"], ["☼", "Emotional journal"], ["⌁", "Insights"]].map(([icon, name]) =>
            <button key={name} onClick={() => setPage(name === "Daily check-in" ? "Track" : name === "Emotional journal" ? "Journal" : name)}>
              <span>{icon}</span><b>{name}</b><small>Open {name.toLowerCase()}</small>
            </button>)}
        </div>
        <section className="lc-soft"><b>🌷 A gentle reminder</b><p>One early or late period does not automatically mean something is wrong.</p></section>
      </>}

      {page === "Calendar" && <>
        <p className="lc-eyebrow">YOUR MONTH AT A GLANCE</p><h1>Cycle calendar</h1>{calendar()}
        <button className="lc-primary lc-wide" onClick={() => setShowPeriod(true)}>＋ Log period</button>
      </>}

      {page === "Track" && <>
        <p className="lc-eyebrow">YOUR DAILY WELLNESS JOURNAL</p><h1>Daily check-in</h1>
        <form className="lc-card" onSubmit={saveLog}>
          <label>Date<input type="date" value={entryDate} onChange={e => setEntryDate(e.target.value)} /></label>
          <label>Mood</label>
          <div className="lc-choices">{moods.map(x => <button type="button" key={x} className={mood === x ? "lc-selected" : ""} onClick={() => setMood(x)}>{x}</button>)}</div>
          <label>Flow today</label>
          <div className="lc-choices">{flows.map(x => <button type="button" key={x} className={flow === x ? "lc-selected" : ""} onClick={() => setFlow(x)}>{x}</button>)}</div>
          <label>Symptoms</label>
          <div className="lc-choices">{symptomsList.map(x => <button type="button" key={x} className={symptoms.includes(x) ? "lc-selected" : ""} onClick={() => toggleSymptom(x)}>{x}</button>)}</div>
          <label className="lc-check"><input type="checkbox" checked={overwhelmed} onChange={e => setOverwhelmed(e.target.checked)} /> I felt emotionally overwhelmed</label>
          {overwhelmed && <label>Intensity<select value={overwhelmLevel} onChange={e => setOverwhelmLevel(e.target.value)}><option>A little</option><option>Moderate</option><option>A lot</option><option>Very intense</option></select></label>}
          <label>Notes<textarea rows="3" value={note} onChange={e => setNote(e.target.value)} placeholder="Write anything you want to remember..." /></label>
          <button className="lc-primary lc-wide" type="submit">Save check-in</button>
          <p className="lc-disclaimer">Saved locally in this browser on this device.</p>
        </form>
      </>}

      {page === "History" && <>
        <p className="lc-eyebrow">YOUR MENSTRUAL RECORD</p><h1>Period history</h1>
        <button className="lc-primary" onClick={() => setShowPeriod(true)}>＋ Add period</button>
        {!periods.length && <section className="lc-card">No period records yet. Add your first period.</section>}
        {[...periods].reverse().map((p, i, arr) => {
          const older = [...periods].reverse()[i + 1];
          const duration = p.end ? Math.floor((new Date(p.end + "T12:00:00") - new Date(p.start + "T12:00:00")) / 86400000) + 1 : null;
          const interval = older ? Math.floor((new Date(p.start + "T12:00:00") - new Date(older.start + "T12:00:00")) / 86400000) : null;
          return <section className="lc-card" key={p.id}><b>{dateText(p.start)}</b><p className="lc-muted">End: {dateText(p.end)}{duration ? ` · ${duration} days` : ""}</p>{interval && <p>Cycle interval from previous start: {interval} days</p>}{p.note && <p>{p.note}</p>}<button className="lc-delete" onClick={() => deletePeriod(p.id)}>Delete record</button></section>;
        })}
      </>}

      {page === "Journal" && <>
        <p className="lc-eyebrow">YOUR FEELINGS MATTER</p><h1>Emotional journal</h1>
        <p className="lc-muted">Mood and emotional check-ins across your cycle.</p>
        {!logs.length && <section className="lc-card">Your entries will appear here after a daily check-in.</section>}
        {logs.map(log => <section className="lc-card" key={log.id}><b>{dateText(log.date)} · {log.time}</b><p>Mood: {log.mood}</p><p>Flow: {log.flow}</p>{log.symptoms.length > 0 && <p>Symptoms: {log.symptoms.join(", ")}</p>}{log.overwhelmed && <p>Overwhelmed: {log.overwhelmLevel}</p>}{log.note && <p>{log.note}</p>}<button className="lc-delete" onClick={() => deleteLog(log.id)}>Delete entry</button></section>)}
      </>}

      {page === "Luna AI" && <>
        <p className="lc-eyebrow">YOUR WELLNESS COMPANION</p><h1>Meet Luna AI ✨</h1>
        <p className="lc-muted">A supportive menstrual-health information companion.</p>
        <div className="lc-chat">{messages.map((m, i) => <div className={`lc-bubble ${m.role}`} key={i}>{m.text}</div>)}</div>
        <form className="lc-chat-input" onSubmit={sendMessage}><input value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask Luna a question..." /><button type="submit">➤</button></form>
        <p className="lc-disclaimer">Demo replies only. Not a live AI service or medical diagnosis.</p>
      </>}

      {page === "Insights" && <>
        <p className="lc-eyebrow">YOUR PERSONAL PATTERNS</p><h1>Cycle insights</h1>
        <section className="lc-card"><h3>Tracking summary</h3><p>Period records: <b>{periods.length}</b></p><p>Daily check-ins: <b>{logs.length}</b></p><p>Usual cycle length: <b>{data.cycleLength} days</b></p><p>Usual period length: <b>{data.periodLength} days</b></p></section>
        <section className="lc-card"><h3>Mood history</h3>{moodSummary.length ? moodSummary.map(x => <p key={x.mood}>{x.mood}: {x.count} entries</p>) : <p className="lc-muted">Log moods to see patterns.</p>}</section>
        <section className="lc-card"><h3>Daily flow history</h3>{flows.map(x => <p key={x}>{x}: {logs.filter(log => log.flow === x).length} entries</p>)}</section>
        <section className="lc-soft"><b>Understanding patterns</b><p>These summaries describe your entries; they do not establish a medical cause.</p></section>
      </>}

      {page === "Settings" && <>
        <p className="lc-eyebrow">YOUR PREFERENCES</p><h1>Settings</h1>
        <section className="lc-card">
          <label>Usual cycle length (days)<input type="number" min="15" max="60" value={data.cycleLength} onChange={e => setData(d => ({ ...d, cycleLength: Math.min(60, Math.max(15, Number(e.target.value) || 28)) }))} /></label>
          <label>Usual period length (days)<input type="number" min="1" max="10" value={data.periodLength} onChange={e => setData(d => ({ ...d, periodLength: Math.min(10, Math.max(1, Number(e.target.value) || 5)) }))} /></label>
          <p className="lc-disclaimer">Cycle length is counted from the first day of one period to the first day of the next.</p>
          <button className="lc-delete" onClick={() => { if (window.confirm("Delete all local demo records?")) { localStorage.removeItem(KEY); setData(defaults); } }}>Delete all local demo data</button>
        </section>
        <section className="lc-soft"><b>Privacy note</b><p>This prototype stores data in this browser on this device. It is not encrypted cloud storage.</p></section>
      </>}
    </main>

    <nav className="lc-nav">
      {[["Home", "⌂"], ["Calendar", "▦"], ["Track", "♡"], ["Luna AI", "✧"], ["Insights", "◷"]].map(([name, icon]) =>
        <button key={name} className={page === name ? "lc-active" : ""} onClick={() => setPage(name)}><span>{icon}</span>{name}</button>)}
    </nav>

    {showPeriod && <div className="lc-backdrop" onClick={() => setShowPeriod(false)}>
      <form className="lc-modal" onSubmit={savePeriod} onClick={e => e.stopPropagation()}>
        <div className="lc-modal-head"><h2>Log a period</h2><button type="button" onClick={() => setShowPeriod(false)}>✕</button></div>
        <label>Period start<input required type="date" value={start} onChange={e => setStart(e.target.value)} /></label>
        <label>Period end (optional)<input type="date" min={start} value={end} onChange={e => setEnd(e.target.value)} /></label>
        <label>Note (optional)<textarea rows="2" value={periodNote} onChange={e => setPeriodNote(e.target.value)} /></label>
        <button className="lc-primary lc-wide" type="submit">Save period</button>
      </form>
    </div>}
  </div>;
}
