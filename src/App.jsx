import { useState, useEffect, useRef, useCallback } from "react";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://rlxgakfkxgezwripbekz.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJseGdha2ZreGdlendyaXBiZWt6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg3NzcwMDMsImV4cCI6MjA5NDM1MzAwM30.2uAImXfRrUlUpoWy3LajeNcSTje4vfyenKDx3Y0ICP0";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const CLAUDE_MODEL = "claude-sonnet-4-20250514";

const fmtCurrency = (n, cur = "USD") => n == null || n === 0 ? "—" : new Intl.NumberFormat("en-US", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n);
const fmtNum = (n) => !n ? "—" : n > 999 ? `${(n / 1000).toFixed(1)}K` : String(n);
const BLUE = "#4285F4"; const BLUE_BG = "#E8F0FE"; const BLUE_TEXT = "#1557B0";

function Btn({ onClick, children, variant = "primary", disabled, style = {}, size = "md" }) {
  const pad = size === "sm" ? "6px 14px" : "10px 22px";
  const variants = {
    primary: { background: BLUE, color: "#fff", border: "none" },
    success: { background: "#1D9E75", color: "#fff", border: "none" },
    ghost: { background: "var(--color-background-secondary)", color: "var(--color-text-primary)", border: "0.5px solid var(--color-border-secondary)" },
    danger: { background: "var(--color-background-danger)", color: "var(--color-text-danger)", border: "0.5px solid var(--color-border-danger)" },
  };
  return <button onClick={disabled ? undefined : onClick} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: pad, borderRadius: "var(--border-radius-md)", fontSize: size === "sm" ? 12 : 14, fontWeight: 400, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.4 : 1, fontFamily: "var(--font-sans)", ...variants[variant], ...style }}>{children}</button>;
}

function Input({ label, ...props }) {
  return (
    <div>
      {label && <label style={{ fontSize: 13, color: "var(--color-text-secondary)", display: "block", marginBottom: 6 }}>{label}</label>}
      <input style={{ width: "100%", padding: "10px 12px", borderRadius: "var(--border-radius-md)", border: "0.5px solid var(--color-border-secondary)", background: "var(--color-background-primary)", color: "var(--color-text-primary)", fontSize: 14, boxSizing: "border-box", fontFamily: "var(--font-sans)" }} {...props} />
    </div>
  );
}

function Card({ children, style = {} }) {
  return <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "1.25rem", ...style }}>{children}</div>;
}

function StatusBadge({ status }) {
  const map = { active: ["var(--color-background-success)", "var(--color-text-success)", "Active"], paused: ["var(--color-background-warning)", "var(--color-text-warning)", "Paused"], draft: ["var(--color-background-secondary)", "var(--color-text-secondary)", "Draft"], completed: ["var(--color-background-info)", "var(--color-text-info)", "Completed"] };
  const [bg, color, label] = map[status] || map.draft;
  return <span style={{ background: bg, color, fontSize: 11, padding: "3px 10px", borderRadius: 20, fontWeight: 500 }}>{label}</span>;
}

function Spinner() { return <i className="ti ti-loader" style={{ animation: "spin 1s linear infinite", fontSize: 16 }} />; }

// ── AUTH ──────────────────────────────────────────────────────
function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "", full_name: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(""); const [success, setSuccess] = useState("");
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async () => {
    setError(""); setSuccess(""); setLoading(true);
    try {
      if (mode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password });
        if (error) throw error; onAuth(data.user);
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email: form.email, password: form.password, options: { data: { full_name: form.full_name } } });
        if (error) throw error;
        setSuccess("Account created! Check your email to confirm, then log in."); setMode("login");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(form.email);
        if (error) throw error; setSuccess("Password reset email sent.");
      }
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--color-background-tertiary)", padding: "2rem" }}>
      <div style={{ width: "100%", maxWidth: 420 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "2rem", justifyContent: "center" }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: BLUE, display: "flex", alignItems: "center", justifyContent: "center" }}><i className="ti ti-speakerphone" style={{ color: "#fff", fontSize: 18 }} /></div>
          <span style={{ fontSize: 20, fontWeight: 500, color: "var(--color-text-primary)" }}>AdGenius AI</span>
        </div>
        <Card>
          <h2 style={{ fontSize: 18, fontWeight: 500, marginBottom: "1.5rem", textAlign: "center", color: "var(--color-text-primary)" }}>{mode === "login" ? "Welcome back" : mode === "signup" ? "Create account" : "Reset password"}</h2>
          {error && <div style={{ background: "var(--color-background-danger)", color: "var(--color-text-danger)", padding: "10px 14px", borderRadius: "var(--border-radius-md)", fontSize: 13, marginBottom: 16 }}>{error}</div>}
          {success && <div style={{ background: "var(--color-background-success)", color: "var(--color-text-success)", padding: "10px 14px", borderRadius: "var(--border-radius-md)", fontSize: 13, marginBottom: 16 }}>{success}</div>}
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {mode === "signup" && <Input label="Full name" placeholder="Jane Smith" value={form.full_name} onChange={set("full_name")} />}
            <Input label="Email" type="email" placeholder="you@company.com" value={form.email} onChange={set("email")} onKeyDown={e => e.key === "Enter" && submit()} />
            {mode !== "reset" && <Input label="Password" type="password" placeholder="••••••••" value={form.password} onChange={set("password")} onKeyDown={e => e.key === "Enter" && submit()} />}
            <Btn onClick={submit} disabled={loading} style={{ width: "100%", justifyContent: "center" }}>{loading ? <><Spinner /> Processing...</> : mode === "login" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}</Btn>
          </div>
          <div style={{ marginTop: "1.5rem", textAlign: "center", fontSize: 13, color: "var(--color-text-secondary)" }}>
            {mode === "login" && <><span>No account? </span><button onClick={() => { setMode("signup"); setError(""); }} style={{ color: BLUE, background: "none", border: "none", cursor: "pointer", fontSize: 13 }}>Sign up</button><span style={{ margin: "0 8px" }}>·</span><button onClick={() => { setMode("reset"); setError(""); }} style={{ color: BLUE, background: "none", border: "none", cursor: "pointer", fontSize: 13 }}>Forgot password?</button></>}
            {mode !== "login" && <button onClick={() => { setMode("login"); setError(""); }} style={{ color: BLUE, background: "none", border: "none", cursor: "pointer", fontSize: 13 }}>← Back to sign in</button>}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ── DASHBOARD ─────────────────────────────────────────────────
function Dashboard({ campaigns, user }) {
  const totalSpend = campaigns.reduce((s, c) => s + (parseFloat(c.spend) || 0), 0);
  const totalRevenue = campaigns.reduce((s, c) => s + (parseFloat(c.revenue) || 0), 0);
  const totalConv = campaigns.reduce((s, c) => s + (c.conversions || 0), 0);
  const avgRoas = totalSpend > 0 ? (totalRevenue / totalSpend).toFixed(2) : null;
  const firstName = user?.user_metadata?.full_name?.split(" ")[0];

  return (
    <div>
      <div style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ fontSize: 22, fontWeight: 500, color: "var(--color-text-primary)", marginBottom: 4 }}>Good to see you{firstName ? `, ${firstName}` : ""} 👋</h2>
        <p style={{ color: "var(--color-text-secondary)", fontSize: 14 }}>Here's your advertising performance at a glance.</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12, marginBottom: "2rem" }}>
        {[["Total ad spend", fmtCurrency(totalSpend), "ti-currency-dollar", BLUE], ["Total revenue", fmtCurrency(totalRevenue), "ti-trending-up", "#1D9E75"], ["Avg ROAS", avgRoas ? `${avgRoas}x` : "—", "ti-chart-line", "#7F77DD"], ["Conversions", totalConv || "—", "ti-target", "#D4537E"], ["Campaigns", campaigns.length || "—", "ti-speakerphone", "#E37400"]].map(([label, value, icon, color]) => (
          <Card key={label} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>{label}</span><i className={`ti ${icon}`} style={{ fontSize: 18, color }} /></div>
            <div style={{ fontSize: 26, fontWeight: 500, color: "var(--color-text-primary)", lineHeight: 1.2 }}>{value}</div>
          </Card>
        ))}
      </div>
      {campaigns.length === 0 ? (
        <Card style={{ textAlign: "center", padding: "3rem" }}>
          <i className="ti ti-speakerphone" style={{ fontSize: 40, color: "var(--color-text-secondary)", display: "block", marginBottom: 12 }} />
          <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 8, color: "var(--color-text-primary)" }}>No campaigns yet</h3>
          <p style={{ color: "var(--color-text-secondary)", fontSize: 14 }}>Create your first AI-powered campaign to get started.</p>
        </Card>
      ) : (
        <>
          <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: "1rem", color: "var(--color-text-primary)" }}>Recent campaigns</h3>
          <Card style={{ padding: 0, overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead><tr style={{ background: "var(--color-background-secondary)" }}>{["Campaign", "Channels", "Status", "Budget", "Spent", "ROAS", "Conv."].map(h => <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontWeight: 500, color: "var(--color-text-secondary)", borderBottom: "0.5px solid var(--color-border-tertiary)" }}>{h}</th>)}</tr></thead>
              <tbody>{campaigns.slice(0, 8).map((c, i) => <tr key={c.id} style={{ borderBottom: i < Math.min(campaigns.length, 8) - 1 ? "0.5px solid var(--color-border-tertiary)" : "none" }}><td style={{ padding: "10px 14px", fontWeight: 500, color: "var(--color-text-primary)", maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</td><td style={{ padding: "10px 14px", color: "var(--color-text-secondary)" }}>{(c.channels || []).slice(0, 2).join(", ") || "—"}</td><td style={{ padding: "10px 14px" }}><StatusBadge status={c.status} /></td><td style={{ padding: "10px 14px" }}>{fmtCurrency(c.budget, c.currency)}</td><td style={{ padding: "10px 14px" }}>{fmtCurrency(c.spend, c.currency)}</td><td style={{ padding: "10px 14px", color: c.roas > 3 ? "var(--color-text-success)" : "var(--color-text-primary)" }}>{c.roas > 0 ? `${c.roas}x` : "—"}</td><td style={{ padding: "10px 14px" }}>{c.conversions || "—"}</td></tr>)}</tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}

// ── CAMPAIGNS LIST ────────────────────────────────────────────
function CampaignsList({ campaigns, onRefresh }) {
  const [filter, setFilter] = useState("all");
  const [deleting, setDeleting] = useState(null);
  const filtered = filter === "all" ? campaigns : campaigns.filter(c => c.status === filter);

  const handleDelete = async id => {
    if (!confirm("Delete this campaign?")) return;
    setDeleting(id); await supabase.from("campaigns").delete().eq("id", id); onRefresh(); setDeleting(null);
  };
  const toggleStatus = async c => {
    await supabase.from("campaigns").update({ status: c.status === "active" ? "paused" : "active" }).eq("id", c.id); onRefresh();
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: 10 }}>
        <h2 style={{ fontSize: 22, fontWeight: 500, color: "var(--color-text-primary)" }}>Campaigns</h2>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {["all", "active", "paused", "draft", "completed"].map(f => <button key={f} onClick={() => setFilter(f)} style={{ padding: "6px 14px", borderRadius: 20, border: `0.5px solid ${filter === f ? BLUE : "var(--color-border-secondary)"}`, background: filter === f ? BLUE_BG : "var(--color-background-primary)", color: filter === f ? BLUE_TEXT : "var(--color-text-secondary)", cursor: "pointer", fontSize: 12, textTransform: "capitalize" }}>{f}</button>)}
        </div>
      </div>
      {filtered.length === 0 ? <Card style={{ textAlign: "center", padding: "3rem" }}><p style={{ color: "var(--color-text-secondary)" }}>No {filter === "all" ? "" : filter} campaigns yet.</p></Card> : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map(c => (
            <Card key={c.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12, gap: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 500, color: "var(--color-text-primary)", marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</div>
                  <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{(c.channels || []).join(" · ") || "No channels"}{c.objective ? ` · ${c.objective}` : ""}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                  <StatusBadge status={c.status} />
                  {(c.status === "active" || c.status === "paused") && <Btn size="sm" variant="ghost" onClick={() => toggleStatus(c)}><i className={`ti ${c.status === "active" ? "ti-player-pause" : "ti-player-play"}`} /></Btn>}
                  <Btn size="sm" variant="danger" onClick={() => handleDelete(c.id)} disabled={deleting === c.id}>{deleting === c.id ? <Spinner /> : <i className="ti ti-trash" />}</Btn>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: 8 }}>
                {[["Budget", fmtCurrency(c.budget, c.currency)], ["Spent", fmtCurrency(c.spend, c.currency)], ["ROAS", c.roas > 0 ? `${c.roas}x` : "—"], ["Impressions", fmtNum(c.impressions)], ["Clicks", fmtNum(c.clicks)], ["Conv.", c.conversions || "—"]].map(([l, v]) => (
                  <div key={l} style={{ background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-md)", padding: "8px 10px" }}>
                    <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginBottom: 2 }}>{l}</div>
                    <div style={{ fontSize: 14, fontWeight: 500, color: "var(--color-text-primary)" }}>{v}</div>
                  </div>
                ))}
              </div>
              {c.ai_strategy && <details style={{ marginTop: 12 }}><summary style={{ fontSize: 12, color: "var(--color-text-secondary)", cursor: "pointer" }}>View AI strategy</summary><pre style={{ marginTop: 8, fontSize: 12, whiteSpace: "pre-wrap", color: "var(--color-text-primary)", background: "var(--color-background-secondary)", padding: 12, borderRadius: "var(--border-radius-md)", lineHeight: 1.6, fontFamily: "var(--font-sans)" }}>{c.ai_strategy}</pre></details>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ── CAMPAIGN CREATOR ──────────────────────────────────────────
function CampaignCreator({ user, onRefresh, onNavigate }) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false); const [generating, setGenerating] = useState(false); const [launched, setLaunched] = useState(false);
  const fileRef = useRef();
  const [form, setForm] = useState({ name: "", objective: "", channels: [], budget: "", budget_type: "daily", currency: "USD", age_min: 18, age_max: 55, gender: "all", locations: "", brief: "", target_roas: "", cost_per_goal: "", start_date: "", end_date: "", visual_option: "ai", uploadedFile: null, ai_strategy: "" });
  const set = k => v => setForm(f => ({ ...f, [k]: v }));
  const setE = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  const toggleCh = ch => setForm(f => ({ ...f, channels: f.channels.includes(ch) ? f.channels.filter(c => c !== ch) : [...f.channels, ch] }));

  const OBJECTIVES = ["Brand Awareness", "Traffic", "Lead Generation", "App Installs", "Conversions", "Catalog Sales", "Video Views", "Reach"];
  const CHANNELS = ["Meta (Facebook & Instagram)", "Google Search", "Google Display", "YouTube", "TikTok", "Snapchat", "LinkedIn", "Pinterest"];

  const generateStrategy = async () => {
    setGenerating(true);
    try {
      const resp = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: CLAUDE_MODEL, max_tokens: 1000, messages: [{ role: "user", content: `You are an expert digital marketing strategist. Create a comprehensive campaign strategy.\n\nCampaign: ${form.name}\nObjective: ${form.objective}\nChannels: ${form.channels.join(", ")}\nBudget: ${form.currency} ${form.budget} (${form.budget_type})\nAge: ${form.age_min}–${form.age_max} | Gender: ${form.gender}\nLocations: ${form.locations}\nTarget ROAS: ${form.target_roas || "N/A"} | Cost/Goal: ${form.cost_per_goal || "N/A"}\nDates: ${form.start_date} – ${form.end_date}\nCreatives: ${form.visual_option === "ai" ? "AI-generated" : "Client-provided"}\n\nBrief: ${form.brief}\n\nProvide:\n1. Campaign Strategy Summary\n2. Ad Copy per Channel (headline + description)\n3. Audience Targeting Recommendations\n4. Budget Allocation Breakdown\n5. Performance Projections\n6. Creative Direction\n7. A/B Testing Suggestions\n8. Key KPIs to Monitor` }] }) });
      const data = await resp.json();
      const text = data.content?.filter(b => b.type === "text").map(b => b.text).join("\n") || "Could not generate strategy.";
      setForm(f => ({ ...f, ai_strategy: text })); setStep(4);
    } catch { setForm(f => ({ ...f, ai_strategy: "Error generating strategy. Please try again." })); setStep(4); }
    finally { setGenerating(false); }
  };

  const launch = async () => {
    setSaving(true);
    const payload = { user_id: user.id, name: form.name, objective: form.objective, channels: form.channels, budget: parseFloat(form.budget) || null, budget_type: form.budget_type, currency: form.currency, age_min: form.age_min, age_max: form.age_max, gender: form.gender, locations: form.locations, brief: form.brief, ai_strategy: form.ai_strategy, visual_option: form.visual_option, target_roas: parseFloat(form.target_roas) || null, cost_per_goal: parseFloat(form.cost_per_goal) || null, start_date: form.start_date || null, end_date: form.end_date || null, status: "active" };
    if (form.uploadedFile) {
      const path = `${user.id}/${Date.now()}_${form.uploadedFile.name}`;
      const { data: up } = await supabase.storage.from("creatives").upload(path, form.uploadedFile);
      if (up) { const { data: { publicUrl } } = supabase.storage.from("creatives").getPublicUrl(path); payload.external_ids = { creative_url: publicUrl }; }
    }
    await supabase.from("campaigns").insert(payload);
    setLaunched(true); onRefresh(); setSaving(false);
  };

  const resetForm = () => { setLaunched(false); setStep(1); setForm({ name: "", objective: "", channels: [], budget: "", budget_type: "daily", currency: "USD", age_min: 18, age_max: 55, gender: "all", locations: "", brief: "", target_roas: "", cost_per_goal: "", start_date: "", end_date: "", visual_option: "ai", uploadedFile: null, ai_strategy: "" }); };

  if (launched) return (
    <div style={{ textAlign: "center", padding: "4rem 2rem" }}>
      <i className="ti ti-rocket" style={{ fontSize: 48, color: "#1D9E75", display: "block", marginBottom: 16 }} />
      <h2 style={{ fontSize: 22, fontWeight: 500, marginBottom: 8 }}>Campaign launched!</h2>
      <p style={{ color: "var(--color-text-secondary)", marginBottom: 24 }}><strong>{form.name}</strong> is live and saved to your dashboard.</p>
      <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
        <Btn variant="ghost" onClick={() => onNavigate("campaigns")}>View campaigns</Btn>
        <Btn onClick={resetForm}>New campaign</Btn>
      </div>
    </div>
  );

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 500, marginBottom: "1rem" }}>Create campaign</h2>
      <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: "2rem", flexWrap: "wrap" }}>
        {["Brief", "Targeting", "Creatives", "Strategy"].map((l, i) => {
          const s = i + 1;
          return <div key={s} style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: step >= s ? BLUE : "var(--color-background-secondary)", border: `0.5px solid ${step >= s ? BLUE : "var(--color-border-secondary)"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: step >= s ? "#fff" : "var(--color-text-secondary)", flexShrink: 0 }}>{s}</div>
            <span style={{ fontSize: 13, color: step >= s ? "var(--color-text-primary)" : "var(--color-text-secondary)" }}>{l}</span>
            {s < 4 && <div style={{ width: 20, height: 1, background: "var(--color-border-tertiary)", margin: "0 4px" }} />}
          </div>;
        })}
      </div>
      <Card>
        {step === 1 && <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Input label="Campaign name" placeholder="e.g. Summer Sale 2025" value={form.name} onChange={setE("name")} />
          <div><label style={{ fontSize: 13, color: "var(--color-text-secondary)", display: "block", marginBottom: 8 }}>Objective</label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 8 }}>
              {OBJECTIVES.map(obj => <button key={obj} onClick={() => set("objective")(obj)} style={{ padding: "9px 12px", borderRadius: "var(--border-radius-md)", border: `0.5px solid ${form.objective === obj ? BLUE : "var(--color-border-secondary)"}`, background: form.objective === obj ? BLUE_BG : "var(--color-background-primary)", color: form.objective === obj ? BLUE_TEXT : "var(--color-text-primary)", cursor: "pointer", fontSize: 13, textAlign: "left" }}>{obj}</button>)}
            </div>
          </div>
          <div><label style={{ fontSize: 13, color: "var(--color-text-secondary)", display: "block", marginBottom: 8 }}>Channels</label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 8 }}>
              {CHANNELS.map(ch => <label key={ch} style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 12px", borderRadius: "var(--border-radius-md)", border: `0.5px solid ${form.channels.includes(ch) ? BLUE : "var(--color-border-secondary)"}`, background: form.channels.includes(ch) ? BLUE_BG : "var(--color-background-primary)", cursor: "pointer", fontSize: 13, color: form.channels.includes(ch) ? BLUE_TEXT : "var(--color-text-primary)" }}><input type="checkbox" checked={form.channels.includes(ch)} onChange={() => toggleCh(ch)} style={{ accentColor: BLUE }} />{ch}</label>)}
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <Input label="Budget" type="number" placeholder="0.00" value={form.budget} onChange={setE("budget")} />
            <div><label style={{ fontSize: 13, color: "var(--color-text-secondary)", display: "block", marginBottom: 6 }}>Type</label><select value={form.budget_type} onChange={setE("budget_type")} style={{ width: "100%", padding: "10px 12px", borderRadius: "var(--border-radius-md)", border: "0.5px solid var(--color-border-secondary)", background: "var(--color-background-primary)", color: "var(--color-text-primary)", fontSize: 14, fontFamily: "var(--font-sans)" }}><option value="daily">Daily</option><option value="lifetime">Lifetime</option></select></div>
            <div><label style={{ fontSize: 13, color: "var(--color-text-secondary)", display: "block", marginBottom: 6 }}>Currency</label><select value={form.currency} onChange={setE("currency")} style={{ width: "100%", padding: "10px 12px", borderRadius: "var(--border-radius-md)", border: "0.5px solid var(--color-border-secondary)", background: "var(--color-background-primary)", color: "var(--color-text-primary)", fontSize: 14, fontFamily: "var(--font-sans)" }}>{["USD","EUR","GBP","AED","SAR","EGP"].map(c => <option key={c}>{c}</option>)}</select></div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 12 }}>
            <Input label="Target ROAS (optional)" type="number" step="0.1" placeholder="e.g. 4.0" value={form.target_roas} onChange={setE("target_roas")} />
            <Input label="Cost per goal (optional)" type="number" placeholder="e.g. 25" value={form.cost_per_goal} onChange={setE("cost_per_goal")} />
            <Input label="Start date" type="date" value={form.start_date} onChange={setE("start_date")} />
            <Input label="End date" type="date" value={form.end_date} onChange={setE("end_date")} />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}><Btn onClick={() => setStep(2)} disabled={!form.name || !form.objective || !form.channels.length}>Next: Targeting →</Btn></div>
        </div>}

        {step === 2 && <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div><label style={{ fontSize: 13, color: "var(--color-text-secondary)", display: "block", marginBottom: 10 }}>Age range: {form.age_min}–{form.age_max}</label>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}><span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>13</span><input type="range" min="13" max="65" step="1" value={form.age_min} onChange={e => set("age_min")(+e.target.value)} style={{ flex: 1 }} /><input type="range" min="13" max="65" step="1" value={form.age_max} onChange={e => set("age_max")(+e.target.value)} style={{ flex: 1 }} /><span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>65+</span></div>
          </div>
          <div><label style={{ fontSize: 13, color: "var(--color-text-secondary)", display: "block", marginBottom: 8 }}>Gender</label><div style={{ display: "flex", gap: 8 }}>{[["all","All genders"],["male","Male"],["female","Female"]].map(([v,l]) => <button key={v} onClick={() => set("gender")(v)} style={{ padding: "8px 16px", borderRadius: "var(--border-radius-md)", border: `0.5px solid ${form.gender===v?BLUE:"var(--color-border-secondary)"}`, background: form.gender===v?BLUE_BG:"var(--color-background-primary)", color: form.gender===v?BLUE_TEXT:"var(--color-text-primary)", cursor: "pointer", fontSize: 13 }}>{l}</button>)}</div></div>
          <div><label style={{ fontSize: 13, color: "var(--color-text-secondary)", display: "block", marginBottom: 6 }}>Target locations</label><textarea value={form.locations} onChange={setE("locations")} placeholder="e.g. United Arab Emirates, Saudi Arabia — or Dubai, Riyadh, Cairo" rows={3} style={{ width: "100%", padding: "10px 12px", borderRadius: "var(--border-radius-md)", border: "0.5px solid var(--color-border-secondary)", background: "var(--color-background-primary)", color: "var(--color-text-primary)", fontSize: 14, boxSizing: "border-box", resize: "vertical", fontFamily: "var(--font-sans)" }} /></div>
          <div><label style={{ fontSize: 13, color: "var(--color-text-secondary)", display: "block", marginBottom: 6 }}>Marketing brief</label><textarea value={form.brief} onChange={setE("brief")} placeholder="Describe your product/service, campaign goals, key messages, tone of voice, offers..." rows={7} style={{ width: "100%", padding: "10px 12px", borderRadius: "var(--border-radius-md)", border: "0.5px solid var(--color-border-secondary)", background: "var(--color-background-primary)", color: "var(--color-text-primary)", fontSize: 14, boxSizing: "border-box", resize: "vertical", fontFamily: "var(--font-sans)" }} /></div>
          <div style={{ display: "flex", justifyContent: "space-between" }}><Btn variant="ghost" onClick={() => setStep(1)}>← Back</Btn><Btn onClick={() => setStep(3)} disabled={!form.locations || !form.brief}>Next: Creatives →</Btn></div>
        </div>}

        {step === 3 && <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div><label style={{ fontSize: 13, color: "var(--color-text-secondary)", display: "block", marginBottom: 10 }}>Visual approach</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {[["ai","ti-sparkles","AI-generated visuals","Claude creates concepts & copy from your brief"],["upload","ti-upload","Upload your creatives","Upload images/videos — Claude writes the copy"]].map(([val,icon,title,desc]) => <button key={val} onClick={() => set("visual_option")(val)} style={{ padding: 20, borderRadius: "var(--border-radius-lg)", border: `1.5px solid ${form.visual_option===val?BLUE:"var(--color-border-secondary)"}`, background: form.visual_option===val?BLUE_BG:"var(--color-background-primary)", cursor: "pointer", textAlign: "left" }}><i className={`ti ${icon}`} style={{ fontSize: 24, color: form.visual_option===val?BLUE_TEXT:"var(--color-text-secondary)", display: "block", marginBottom: 8 }} /><div style={{ fontSize: 14, fontWeight: 500, color: form.visual_option===val?BLUE_TEXT:"var(--color-text-primary)", marginBottom: 4 }}>{title}</div><div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{desc}</div></button>)}
            </div>
          </div>
          {form.visual_option === "upload" && <div>
            <div onClick={() => fileRef.current?.click()} style={{ border: "1.5px dashed var(--color-border-secondary)", borderRadius: "var(--border-radius-lg)", padding: "2rem", textAlign: "center", cursor: "pointer", color: "var(--color-text-secondary)" }}>
              <i className="ti ti-cloud-upload" style={{ fontSize: 32, display: "block", marginBottom: 8 }} />
              <div style={{ fontSize: 14 }}>{form.uploadedFile ? `✓ ${form.uploadedFile.name}` : "Click to upload images or videos"}</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>PNG, JPG, GIF, MP4 · max 50MB</div>
            </div>
            <input ref={fileRef} type="file" accept="image/*,video/*" style={{ display: "none" }} onChange={e => set("uploadedFile")(e.target.files[0] || null)} />
          </div>}
          <div style={{ display: "flex", justifyContent: "space-between" }}><Btn variant="ghost" onClick={() => setStep(2)}>← Back</Btn><Btn onClick={generateStrategy} disabled={generating}>{generating ? <><Spinner /> Generating...</> : <><i className="ti ti-sparkles" /> Generate AI strategy →</>}</Btn></div>
        </div>}

        {step === 4 && <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}><i className="ti ti-sparkles" style={{ color: BLUE, fontSize: 18 }} /><span style={{ fontSize: 15, fontWeight: 500, color: "var(--color-text-primary)" }}>AI campaign strategy</span></div>
          <div style={{ background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-lg)", padding: "1.25rem", border: "0.5px solid var(--color-border-tertiary)", maxHeight: 380, overflow: "auto" }}>
            <pre style={{ fontSize: 13, color: "var(--color-text-primary)", whiteSpace: "pre-wrap", fontFamily: "var(--font-sans)", lineHeight: 1.7, margin: 0 }}>{form.ai_strategy}</pre>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <Btn variant="ghost" onClick={() => { setStep(3); set("ai_strategy")(""); }}>← Regenerate</Btn>
            <Btn variant="success" onClick={launch} disabled={saving}>{saving ? <><Spinner /> Saving...</> : <><i className="ti ti-rocket" /> Launch &amp; save campaign</>}</Btn>
          </div>
        </div>}
      </Card>
    </div>
  );
}

// ── AI REPORTS ────────────────────────────────────────────────
function AIReports({ campaigns, user }) {
  const [messages, setMessages] = useState([{ role: "assistant", content: "Hello! I'm your AI marketing analyst with live access to your campaign data.\n\nAsk me anything — \"What's my best performing campaign?\", \"How can I improve my ROAS?\", \"Give me a full performance summary.\"" }]);
  const [query, setQuery] = useState(""); const [loading, setLoading] = useState(false);
  const bottomRef = useRef();
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async () => {
    if (!query.trim() || loading) return;
    const userMsg = query.trim(); setQuery("");
    const updated = [...messages, { role: "user", content: userMsg }]; setMessages(updated); setLoading(true);
    const summary = campaigns.length ? campaigns.map(c => `- ${c.name} (${c.status}): Budget ${c.currency} ${c.budget}, Spent ${c.spend}, ROAS ${c.roas}x, Conv: ${c.conversions}, Channels: ${(c.channels||[]).join(", ")}`).join("\n") : "No campaigns created yet.";
    const sys = `You are an expert digital marketing analyst for AdGenius AI. Provide specific, data-driven insights.\n\nLIVE CAMPAIGN DATA:\n${summary}\n\nTotal: ${campaigns.length} campaigns | Active: ${campaigns.filter(c=>c.status==="active").length} | Total spend: ${campaigns.reduce((s,c)=>s+(parseFloat(c.spend)||0),0).toFixed(2)} | Total conv: ${campaigns.reduce((s,c)=>s+(c.conversions||0),0)}`;
    try {
      const resp = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: CLAUDE_MODEL, max_tokens: 1000, system: sys, messages: updated.map(m => ({ role: m.role, content: m.content })) }) });
      const data = await resp.json();
      const text = data.content?.filter(b => b.type === "text").map(b => b.text).join("\n") || "Unable to generate analysis.";
      const final = [...updated, { role: "assistant", content: text }]; setMessages(final);
      await supabase.from("chat_messages").insert([{ user_id: user.id, role: "user", content: userMsg }, { user_id: user.id, role: "assistant", content: text }]);
    } catch { setMessages(m => [...m, { role: "assistant", content: "Error connecting to AI. Please try again." }]); }
    finally { setLoading(false); }
  };

  const saveReport = async () => {
    const summary = messages.filter(m => m.role === "assistant").pop()?.content || "";
    await supabase.from("reports").insert({ user_id: user.id, title: `AI Report — ${new Date().toLocaleDateString()}`, ai_summary: summary, report_type: "performance" });
    alert("Report saved!");
  };

  const QUICK = ["Full performance summary", "Best performing campaign?", "Budget optimization tips", "Where should I increase spend?"];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 180px)", maxHeight: 720 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <h2 style={{ fontSize: 22, fontWeight: 500, color: "var(--color-text-primary)" }}>AI reports</h2>
        {messages.length > 2 && <Btn size="sm" variant="ghost" onClick={saveReport}><i className="ti ti-download" /> Save report</Btn>}
      </div>
      <div style={{ display: "flex", gap: 6, marginBottom: "1rem", flexWrap: "wrap" }}>
        {QUICK.map(q => <button key={q} onClick={() => setQuery(q)} style={{ padding: "5px 12px", borderRadius: 20, border: "0.5px solid var(--color-border-secondary)", background: "var(--color-background-secondary)", color: "var(--color-text-secondary)", cursor: "pointer", fontSize: 12 }}>{q}</button>)}
      </div>
      <div style={{ flex: 1, overflow: "auto", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "1rem", display: "flex", flexDirection: "column", gap: 12, background: "var(--color-background-primary)" }}>
        {messages.map((m, i) => <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", flexDirection: m.role === "user" ? "row-reverse" : "row" }}>
          <div style={{ width: 30, height: 30, borderRadius: "50%", background: m.role === "user" ? BLUE : "var(--color-background-secondary)", border: "0.5px solid var(--color-border-tertiary)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><i className={`ti ${m.role==="user"?"ti-user":"ti-sparkles"}`} style={{ fontSize: 13, color: m.role==="user"?"#fff":"var(--color-text-secondary)" }} /></div>
          <div style={{ maxWidth: "78%", background: m.role==="user"?BLUE_BG:"var(--color-background-secondary)", borderRadius: "var(--border-radius-lg)", padding: "10px 14px", fontSize: 13, color: "var(--color-text-primary)", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{m.content}</div>
        </div>)}
        {loading && <div style={{ display: "flex", gap: 10 }}><div style={{ width: 30, height: 30, borderRadius: "50%", background: "var(--color-background-secondary)", border: "0.5px solid var(--color-border-tertiary)", display: "flex", alignItems: "center", justifyContent: "center" }}><i className="ti ti-sparkles" style={{ fontSize: 13, color: "var(--color-text-secondary)" }} /></div><div style={{ background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-lg)", padding: "10px 14px", fontSize: 13, color: "var(--color-text-secondary)" }}>Analyzing your data...</div></div>}
        <div ref={bottomRef} />
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === "Enter" && send()} placeholder="Ask about your campaigns, performance, budget..." style={{ flex: 1, padding: "10px 14px", borderRadius: "var(--border-radius-md)", border: "0.5px solid var(--color-border-secondary)", background: "var(--color-background-primary)", color: "var(--color-text-primary)", fontSize: 14, fontFamily: "var(--font-sans)" }} />
        <Btn onClick={send} disabled={loading || !query.trim()} style={{ flexShrink: 0 }}><i className="ti ti-send" /></Btn>
      </div>
    </div>
  );
}

// ── INTEGRATIONS ──────────────────────────────────────────────
function Integrations({ user }) {
  const PLATFORMS = [
    { id: "meta", name: "Meta Ads", icon: "ti-brand-meta", color: "#1877F2", desc: "Facebook & Instagram campaigns" },
    { id: "google_ads", name: "Google Ads", icon: "ti-brand-google", color: "#4285F4", desc: "Search, Display & YouTube" },
    { id: "tiktok", name: "TikTok Ads", icon: "ti-brand-tiktok", color: "#555", desc: "Short-form video ads" },
    { id: "ga4", name: "Google Analytics 4", icon: "ti-chart-line", color: "#E37400", desc: "Website & conversion tracking" },
    { id: "shopify", name: "Shopify", icon: "ti-shopping-bag", color: "#96BF48", desc: "Ecommerce & product catalog" },
    { id: "magento", name: "Magento", icon: "ti-brand-open-source", color: "#EE672F", desc: "Enterprise ecommerce" },
    { id: "snapchat", name: "Snapchat Ads", icon: "ti-brand-snapchat", color: "#CC9900", desc: "Snap & Story ads" },
    { id: "linkedin", name: "LinkedIn Ads", icon: "ti-brand-linkedin", color: "#0A66C2", desc: "B2B & professional targeting" },
  ];
  const [integrations, setIntegrations] = useState([]);
  const [loading, setLoading] = useState(true); const [toggling, setToggling] = useState(null);
  useEffect(() => { supabase.from("integrations").select("*").eq("user_id", user.id).then(({ data }) => { setIntegrations(data || []); setLoading(false); }); }, [user.id]);
  const connected = id => integrations.some(i => i.platform === id);
  const toggle = async p => {
    setToggling(p.id);
    if (connected(p.id)) { await supabase.from("integrations").delete().eq("user_id", user.id).eq("platform", p.id); setIntegrations(i => i.filter(x => x.platform !== p.id)); }
    else { const { data } = await supabase.from("integrations").insert({ user_id: user.id, platform: p.id, account_name: `${p.name} Account` }).select().single(); if (data) setIntegrations(i => [...i, data]); }
    setToggling(null);
  };

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 500, marginBottom: "0.5rem" }}>Integrations</h2>
      <p style={{ color: "var(--color-text-secondary)", fontSize: 14, marginBottom: "1.5rem" }}>Connect your ad accounts, analytics, and ecommerce platforms.</p>
      {loading ? <div style={{ color: "var(--color-text-secondary)", fontSize: 14 }}>Loading...</div> : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 12 }}>
          {PLATFORMS.map(p => <Card key={p.id} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: `${p.color}20`, display: "flex", alignItems: "center", justifyContent: "center" }}><i className={`ti ${p.icon}`} style={{ fontSize: 18, color: p.color }} /></div>
                <div><div style={{ fontSize: 14, fontWeight: 500, color: "var(--color-text-primary)" }}>{p.name}</div><div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>{p.desc}</div></div>
              </div>
              {connected(p.id) && <span style={{ fontSize: 11, background: "var(--color-background-success)", color: "var(--color-text-success)", padding: "3px 8px", borderRadius: 20, flexShrink: 0 }}>Connected</span>}
            </div>
            <Btn size="sm" variant={connected(p.id) ? "ghost" : "primary"} onClick={() => toggle(p)} disabled={toggling === p.id} style={{ justifyContent: "center" }}>{toggling === p.id ? <Spinner /> : connected(p.id) ? "Disconnect" : "Connect account"}</Btn>
          </Card>)}
        </div>
      )}
    </div>
  );
}

// ── SETTINGS ──────────────────────────────────────────────────
function Settings({ user, onSignOut }) {
  const [profile, setProfile] = useState({ full_name: "", business_name: "", website: "", industry: "" });
  const [prefs, setPrefs] = useState({ campaign_alerts: true, budget_warnings: true, weekly_reports: true, new_features: false });
  const [saving, setSaving] = useState(false); const [saved, setSaved] = useState(false);

  useEffect(() => {
    supabase.from("profiles").select("*").eq("id", user.id).single().then(({ data }) => { if (data) setProfile({ full_name: data.full_name || "", business_name: data.business_name || "", website: data.website || "", industry: data.industry || "" }); });
    supabase.from("notification_preferences").select("*").eq("user_id", user.id).single().then(({ data }) => { if (data) setPrefs({ campaign_alerts: data.campaign_alerts, budget_warnings: data.budget_warnings, weekly_reports: data.weekly_reports, new_features: data.new_features }); });
  }, [user.id]);

  const save = async () => {
    setSaving(true);
    await supabase.from("profiles").upsert({ id: user.id, ...profile });
    await supabase.from("notification_preferences").upsert({ user_id: user.id, ...prefs });
    setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 500, marginBottom: "1.5rem" }}>Settings</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <Card>
          <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 16, color: "var(--color-text-primary)" }}>Business profile</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Input label="Full name" value={profile.full_name} onChange={e => setProfile(p=>({...p,full_name:e.target.value}))} placeholder="Jane Smith" />
            <Input label="Business name" value={profile.business_name} onChange={e => setProfile(p=>({...p,business_name:e.target.value}))} placeholder="Your Agency" />
            <Input label="Website" value={profile.website} onChange={e => setProfile(p=>({...p,website:e.target.value}))} placeholder="https://..." />
            <Input label="Industry" value={profile.industry} onChange={e => setProfile(p=>({...p,industry:e.target.value}))} placeholder="Retail / Ecommerce" />
          </div>
          <div style={{ marginTop: 12 }}><label style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>Email</label><div style={{ fontSize: 14, color: "var(--color-text-primary)", marginTop: 4 }}>{user.email}</div></div>
        </Card>
        <Card>
          <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 16, color: "var(--color-text-primary)" }}>Notifications</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[["campaign_alerts","Campaign performance alerts"],["budget_warnings","Budget threshold warnings"],["weekly_reports","Weekly AI reports"],["new_features","New feature announcements"]].map(([k,l]) => <label key={k} style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", fontSize: 14, color: "var(--color-text-primary)" }}><input type="checkbox" checked={prefs[k]} onChange={e => setPrefs(p=>({...p,[k]:e.target.checked}))} style={{ accentColor: BLUE }} />{l}</label>)}
          </div>
        </Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Btn variant="danger" onClick={onSignOut}><i className="ti ti-logout" /> Sign out</Btn>
          <Btn onClick={save} disabled={saving}>{saving ? <><Spinner /> Saving...</> : saved ? <><i className="ti ti-check" /> Saved!</> : "Save changes"}</Btn>
        </div>
      </div>
    </div>
  );
}

// ── MAIN APP ──────────────────────────────────────────────────
const NAV = [
  { id: "dashboard", label: "Dashboard", icon: "ti-layout-dashboard" },
  { id: "campaigns", label: "Campaigns", icon: "ti-speakerphone" },
  { id: "create", label: "New campaign", icon: "ti-plus" },
  { id: "reports", label: "AI reports", icon: "ti-chart-bar" },
  { id: "integrations", label: "Integrations", icon: "ti-plug" },
  { id: "settings", label: "Settings", icon: "ti-settings" },
];

export default function App() {
  const [user, setUser] = useState(null); const [authLoading, setAuthLoading] = useState(true);
  const [page, setPage] = useState("dashboard"); const [sidebarOpen, setSidebarOpen] = useState(true);
  const [campaigns, setCampaigns] = useState([]); const [campaignsLoading, setCampaignsLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => { setUser(session?.user || null); setAuthLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_ev, session) => { setUser(session?.user || null); });
    return () => subscription.unsubscribe();
  }, []);

  const fetchCampaigns = useCallback(async () => {
    if (!user) return; setCampaignsLoading(true);
    const { data } = await supabase.from("campaigns").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setCampaigns(data || []); setCampaignsLoading(false);
  }, [user]);

  useEffect(() => { fetchCampaigns(); }, [fetchCampaigns]);

  const signOut = async () => { await supabase.auth.signOut(); setUser(null); setCampaigns([]); };

  if (authLoading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--color-background-tertiary)" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: BLUE, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}><i className="ti ti-speakerphone" style={{ color: "#fff", fontSize: 18 }} /></div>
        <p style={{ fontSize: 14, color: "var(--color-text-secondary)" }}>Loading AdGenius AI...</p>
      </div>
    </div>
  );

  if (!user) return <AuthScreen onAuth={setUser} />;

  const pages = { dashboard: <Dashboard campaigns={campaigns} user={user} />, campaigns: <CampaignsList campaigns={campaigns} onRefresh={fetchCampaigns} />, create: <CampaignCreator user={user} onRefresh={fetchCampaigns} onNavigate={setPage} />, reports: <AIReports campaigns={campaigns} user={user} />, integrations: <Integrations user={user} />, settings: <Settings user={user} onSignOut={signOut} /> };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--color-background-tertiary)", fontFamily: "var(--font-sans)" }}>
      <div style={{ width: sidebarOpen ? 220 : 60, background: "var(--color-background-primary)", borderRight: "0.5px solid var(--color-border-tertiary)", display: "flex", flexDirection: "column", transition: "width .2s ease", overflow: "hidden", flexShrink: 0 }}>
        <div style={{ padding: "1.25rem", borderBottom: "0.5px solid var(--color-border-tertiary)", display: "flex", alignItems: "center", gap: 10, minHeight: 60 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, background: BLUE, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><i className="ti ti-speakerphone" style={{ fontSize: 14, color: "#fff" }} /></div>
          {sidebarOpen && <span style={{ fontSize: 15, fontWeight: 500, color: "var(--color-text-primary)", whiteSpace: "nowrap" }}>AdGenius AI</span>}
        </div>
        <nav style={{ flex: 1, padding: "0.75rem 0" }}>
          {NAV.map(item => <button key={item.id} onClick={() => setPage(item.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", background: page===item.id?BLUE_BG:"transparent", border: "none", cursor: "pointer", color: page===item.id?BLUE_TEXT:"var(--color-text-secondary)", fontSize: 14, textAlign: "left", borderLeft: `2px solid ${page===item.id?BLUE:"transparent"}` }}>
            <i className={`ti ${item.icon}`} style={{ fontSize: 18, flexShrink: 0 }} />
            {sidebarOpen && <span style={{ whiteSpace: "nowrap" }}>{item.label}</span>}
          </button>)}
        </nav>
        <div style={{ padding: "0.75rem", borderTop: "0.5px solid var(--color-border-tertiary)" }}>
          <button onClick={() => setSidebarOpen(o => !o)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: sidebarOpen?"flex-end":"center", padding: 8, background: "transparent", border: "none", cursor: "pointer", color: "var(--color-text-secondary)" }}>
            <i className={`ti ${sidebarOpen?"ti-layout-sidebar-left-collapse":"ti-layout-sidebar-left-expand"}`} style={{ fontSize: 18 }} />
          </button>
        </div>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
        <header style={{ background: "var(--color-background-primary)", borderBottom: "0.5px solid var(--color-border-tertiary)", padding: "0 1.5rem", height: 60, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <span style={{ fontSize: 15, fontWeight: 500, color: "var(--color-text-primary)" }}>{NAV.find(n=>n.id===page)?.label}</span>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Btn size="sm" onClick={() => setPage("create")}><i className="ti ti-plus" /> New campaign</Btn>
            <div onClick={() => setPage("settings")} style={{ width: 30, height: 30, borderRadius: "50%", background: BLUE, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><i className="ti ti-user" style={{ fontSize: 13, color: "#fff" }} /></div>
          </div>
        </header>
        <main style={{ flex: 1, overflow: "auto", padding: "1.5rem" }}>
          {campaignsLoading && page === "dashboard" ? <div style={{ color: "var(--color-text-secondary)", fontSize: 14 }}>Loading your data...</div> : pages[page]}
        </main>
      </div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
