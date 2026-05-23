import { useState, useEffect, useRef, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";

const SB = "https://rlxgakfkxgezwripbekz.supabase.co";
const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJseGdha2ZreGdlendyaXBiZWt6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg3NzcwMDMsImV4cCI6MjA5NDM1MzAwM30.2uAImXfRrUlUpoWy3LajeNcSTje4vfyenKDx3Y0ICP0";
const supabase = createClient(SB, SB_KEY);
const META_API = SB + "/functions/v1/meta-api";
const META_OAUTH_FN = SB + "/functions/v1/meta-oauth";
const STRIPE_FN = SB + "/functions/v1/stripe-checkout";

async function metaCall(userId, action, payload = {}) {
  const r = await fetch(META_API, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ user_id:userId, action, payload }) });
  return r.json();
}

async function aiCall(messages, system = "", apiKey = "") {
  const key = apiKey || localStorage.getItem("claude_key") || "";
  if (!key) return "⚠️ No Claude API key found. Please add your key in Settings.";
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method:"POST",
    headers:{ "Content-Type":"application/json", "x-api-key": key, "anthropic-version":"2023-06-01" },
    body:JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1000, system, messages })
  });
  const d = await r.json();
  if (d.error) return `⚠️ Claude API error: ${d.error.message}`;
  return d.content?.filter(b=>b.type==="text").map(b=>b.text).join("") || "";
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;1,400&family=Inter:wght@300;400;500&display=swap');
@import url('https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.31.0/tabler-icons.min.css');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#08080f;--bg2:#0d0d1a;--bg3:#131322;--bg4:#1a1a2e;
  --glass:rgba(255,255,255,0.03);--glass2:rgba(255,255,255,0.055);
  --b:rgba(255,255,255,0.07);--b2:rgba(255,255,255,0.12);
  --t:#ededf5;--t2:#8888a8;--t3:#4a4a68;
  --gold:#c8a84b;--gold2:#e6c76a;--gb:rgba(200,168,75,0.07);
  --gr:#2dd4a4;--grb:rgba(45,212,164,0.07);
  --rd:#f06292;--rdb:rgba(240,98,146,0.07);
  --bl:#5b8ef8;--blb:rgba(91,142,248,0.08);
  --r:10px;--r2:16px;
}
body{font-family:'Inter',sans-serif;background:var(--bg);color:var(--t);min-height:100vh;-webkit-font-smoothing:antialiased}
input,textarea,select,button{font-family:inherit}
::-webkit-scrollbar{width:3px;height:3px}::-webkit-scrollbar-thumb{background:var(--bg4);border-radius:2px}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.2}}
@keyframes shimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}
.up{animation:up 0.35s ease both}
.spin{animation:spin 1s linear infinite}
`;

// ── Atoms ─────────────────────────────────────────────────────
const Btn = ({ children, onClick, v="primary", disabled, size="md", style={} }) => {
  const base = { display:"inline-flex",alignItems:"center",gap:7,cursor:disabled?"not-allowed":"pointer",borderRadius:"var(--r)",fontWeight:500,transition:"all 0.15s",border:"none",outline:"none",opacity:disabled?0.4:1,fontSize:size==="sm"?12:14,padding:size==="sm"?"6px 14px":"11px 22px" };
  const vs = {
    primary:{ background:"linear-gradient(135deg,var(--gold),var(--gold2))",color:"#08080f",boxShadow:"0 2px 18px rgba(200,168,75,0.2)" },
    ghost:{ background:"var(--glass2)",color:"var(--t)",border:"1px solid var(--b2)" },
    danger:{ background:"var(--rdb)",color:"var(--rd)",border:"1px solid rgba(240,98,146,0.22)" },
    success:{ background:"var(--grb)",color:"var(--gr)",border:"1px solid rgba(45,212,164,0.22)" },
    stripe:{ background:"linear-gradient(135deg,#635bff,#7c73ff)",color:"#fff",boxShadow:"0 2px 20px rgba(99,91,255,0.3)" },
  };
  return <button onClick={disabled?undefined:onClick} style={{...base,...vs[v]||vs.primary,...style}}>{children}</button>;
};

const Inp = ({ label, hint, ...p }) => (
  <div style={{display:"flex",flexDirection:"column",gap:5}}>
    {label&&<label style={{fontSize:11,fontWeight:500,color:"var(--t3)",letterSpacing:"0.07em",textTransform:"uppercase"}}>{label}</label>}
    <input {...p} style={{background:"var(--glass)",border:"1px solid var(--b)",borderRadius:"var(--r)",padding:"11px 14px",color:"var(--t)",fontSize:14,outline:"none",...p.style}} onFocus={e=>e.target.style.border="1px solid var(--b2)"} onBlur={e=>e.target.style.border="1px solid var(--b)"} />
    {hint&&<span style={{fontSize:11,color:"var(--t3)"}}>{hint}</span>}
  </div>
);

const Sel = ({ label, children, ...p }) => (
  <div style={{display:"flex",flexDirection:"column",gap:5}}>
    {label&&<label style={{fontSize:11,fontWeight:500,color:"var(--t3)",letterSpacing:"0.07em",textTransform:"uppercase"}}>{label}</label>}
    <select {...p} style={{background:"var(--bg3)",border:"1px solid var(--b)",borderRadius:"var(--r)",padding:"11px 14px",color:"var(--t)",fontSize:14,outline:"none",...p.style}}>{children}</select>
  </div>
);

const Box = ({ children, style={}, gold, glow }) => (
  <div style={{background:gold?"linear-gradient(135deg,rgba(200,168,75,0.04),var(--glass))":"var(--glass)",border:`1px solid ${gold?"rgba(200,168,75,0.16)":"var(--b)"}`,borderRadius:"var(--r2)",padding:"1.25rem",...(glow?{boxShadow:`0 0 30px ${glow}`}:{}),...style}}>{children}</div>
);

const Tag = ({ children, color="default", style={} }) => {
  const cs = {default:{bg:"var(--glass)",c:"var(--t2)",bd:"var(--b)"},green:{bg:"var(--grb)",c:"var(--gr)",bd:"rgba(45,212,164,0.16)"},gold:{bg:"var(--gb)",c:"var(--gold2)",bd:"rgba(200,168,75,0.16)"},red:{bg:"var(--rdb)",c:"var(--rd)",bd:"rgba(240,98,146,0.16)"},blue:{bg:"var(--blb)",c:"var(--bl)",bd:"rgba(91,142,248,0.16)"},purple:{bg:"rgba(99,91,255,0.08)",c:"#a5a0ff",bd:"rgba(99,91,255,0.2)"}};
  const s = cs[color]||cs.default;
  return <span style={{display:"inline-flex",alignItems:"center",gap:4,padding:"3px 9px",borderRadius:20,fontSize:11,fontWeight:500,background:s.bg,color:s.c,border:`1px solid ${s.bd}`,...style}}>{children}</span>;
};

const Dot = ({ color="var(--gr)" }) => <span style={{display:"inline-block",width:6,height:6,borderRadius:"50%",background:color,animation:"pulse 2s ease infinite",flexShrink:0}} />;
const Spin = ({ sz=14 }) => <i className="ti ti-loader spin" style={{fontSize:sz}} />;

const Stat = ({ label, value, sub, trend, icon }) => (
  <Box style={{display:"flex",flexDirection:"column",gap:10}}>
    <div style={{display:"flex",justifyContent:"space-between"}}><span style={{fontSize:11,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em"}}>{label}</span>{icon&&<i className={`ti ${icon}`} style={{fontSize:16,color:"var(--t3)"}} />}</div>
    <div style={{fontSize:26,fontWeight:300,fontFamily:"'Playfair Display',serif",color:"var(--t)",letterSpacing:"-0.02em"}}>{value}</div>
    {(sub||trend!=null)&&<div style={{fontSize:12,color:trend>0?"var(--gr)":trend<0?"var(--rd)":"var(--t3)"}}>{trend!=null&&<span>{trend>0?"↑":"↓"} {Math.abs(trend)}% </span>}{sub&&<span style={{color:"var(--t3)"}}>{sub}</span>}</div>}
  </Box>
);

// ── Trial helpers ─────────────────────────────────────────────
function getTrialStatus(sub) {
  if (!sub) return { status:"loading" };
  if (sub.status === "active") return { status:"paid" };
  if (sub.status === "cancelled") return { status:"expired" };
  if (sub.status === "trial") {
    const ends = new Date(sub.trial_ends_at);
    const now = new Date();
    const daysLeft = Math.ceil((ends - now) / (1000 * 60 * 60 * 24));
    if (daysLeft <= 0) return { status:"expired" };
    return { status:"trial", daysLeft };
  }
  return { status:"expired" };
}

// ── Trial Banner ──────────────────────────────────────────────
function TrialBanner({ trial, onUpgrade }) {
  if (trial.status !== "trial") return null;
  const urgent = trial.daysLeft <= 2;
  return (
    <div style={{background:urgent?"linear-gradient(135deg,rgba(240,98,146,0.12),rgba(240,98,146,0.06))":"linear-gradient(135deg,rgba(200,168,75,0.1),rgba(200,168,75,0.04))",borderBottom:`1px solid ${urgent?"rgba(240,98,146,0.2)":"rgba(200,168,75,0.15)"}`,padding:"10px 24px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,flexWrap:"wrap"}}>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        <i className={`ti ${urgent?"ti-clock-exclamation":"ti-clock"}`} style={{fontSize:16,color:urgent?"var(--rd)":"var(--gold)"}} />
        <span style={{fontSize:13,color:urgent?"var(--rd)":"var(--gold2)"}}>
          {urgent ? `⚡ Your free trial ends in ${trial.daysLeft} day${trial.daysLeft===1?"":"s"} — upgrade to keep access` : `Free trial · ${trial.daysLeft} days remaining`}
        </span>
      </div>
      <Btn onClick={onUpgrade} size="sm" v={urgent?"danger":"primary"}>Upgrade to Pro · $20/mo</Btn>
    </div>
  );
}

// ── Paywall ───────────────────────────────────────────────────
function Paywall({ user, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const checkout = async () => {
    setLoading(true); setErr("");
    try {
      const r = await fetch(STRIPE_FN, {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({ user_id:user.id, email:user.email })
      });
      const { url, error, mock } = await r.json();
      if (error) { setErr(error); setLoading(false); return; }
      if (mock) {
        // Dev mode: simulate successful payment
        await supabase.from("subscriptions").update({ status:"active", current_period_end: new Date(Date.now()+30*24*60*60*1000).toISOString() }).eq("user_id", user.id);
        onSuccess(); return;
      }
      window.location.href = url;
    } catch(e) { setErr(e.message); setLoading(false); }
  };

  return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"radial-gradient(ellipse 60% 40% at 50% 0%,rgba(99,91,255,0.08) 0%,transparent 70%),var(--bg)",padding:"2rem"}}>
      <div style={{width:"100%",maxWidth:480}} className="up">
        <div style={{textAlign:"center",marginBottom:"2.5rem"}}>
          <div style={{display:"inline-flex",width:60,height:60,borderRadius:18,background:"linear-gradient(135deg,#635bff,#7c73ff)",alignItems:"center",justifyContent:"center",marginBottom:18,boxShadow:"0 4px 30px rgba(99,91,255,0.3)"}}>
            <i className="ti ti-lock-open" style={{fontSize:26,color:"#fff"}} />
          </div>
          <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:32,fontWeight:400,color:"var(--t)",marginBottom:10}}>Your trial has ended</h1>
          <p style={{color:"var(--t2)",fontSize:15,lineHeight:1.65,maxWidth:380,margin:"0 auto"}}>Subscribe to continue growing your business with your AI Chief of Staff.</p>
        </div>

        <Box style={{background:"var(--bg2)",border:"1px solid var(--b2)",marginBottom:16}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:20}}>
            <div>
              <div style={{fontSize:13,color:"var(--t3)",marginBottom:4}}>AdGenius AI Pro</div>
              <div style={{fontFamily:"'Playfair Display',serif",fontSize:36,fontWeight:400,color:"var(--t)"}}><span style={{fontSize:20,verticalAlign:"top",marginTop:6,display:"inline-block"}}>$</span>20<span style={{fontSize:16,color:"var(--t3)",fontFamily:"Inter"}}>/month</span></div>
            </div>
            <Tag color="purple"><i className="ti ti-sparkles" style={{fontSize:11}} />Pro Plan</Tag>
          </div>

          <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:20}}>
            {["AI Chief of Staff — daily briefings & strategy","Real-time Meta Ads dashboard & insights","AI-powered campaign creation wizard","Conversion event targeting from your pixel","Unlimited campaigns & chat history"].map(f=>(
              <div key={f} style={{display:"flex",alignItems:"center",gap:10,fontSize:13,color:"var(--t2)"}}>
                <i className="ti ti-check" style={{color:"var(--gr)",fontSize:14,flexShrink:0}} />{f}
              </div>
            ))}
          </div>

          {err&&<div style={{background:"var(--rdb)",border:"1px solid rgba(240,98,146,0.2)",borderRadius:"var(--r)",padding:"10px 14px",fontSize:13,color:"var(--rd)",marginBottom:14}}>{err}</div>}
          <Btn onClick={checkout} disabled={loading} v="stripe" style={{width:"100%",justifyContent:"center",fontSize:15,padding:"13px 22px"}}>
            {loading?<><Spin/>Redirecting to Stripe...</>:<><i className="ti ti-credit-card" />Subscribe · $20/month</>}
          </Btn>
          <p style={{fontSize:11,color:"var(--t3)",textAlign:"center",marginTop:10}}>Secure payment via Stripe · Cancel anytime</p>
        </Box>
      </div>
    </div>
  );
}

// ── Onboarding ────────────────────────────────────────────────
function Onboarding({ user, onComplete }) {
  const [step, setStep] = useState(1);
  const [claudeKey, setClaudeKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [keyValid, setKeyValid] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testMsg, setTestMsg] = useState("");

  const testKey = async () => {
    if (!claudeKey.startsWith("sk-ant-")) { setTestMsg("❌ Key must start with sk-ant-"); return; }
    setTesting(true); setTestMsg("");
    const reply = await aiCall([{role:"user",content:"Reply with exactly: KEY_VALID"}], "", claudeKey);
    if (reply.includes("KEY_VALID")) { setKeyValid(true); setTestMsg("✅ Key verified successfully"); }
    else { setTestMsg("❌ Could not verify key — check it's correct"); }
    setTesting(false);
  };

  const saveKeyAndContinue = async () => {
    setSaving(true);
    localStorage.setItem("claude_key", claudeKey);
    await supabase.from("profiles").update({ claude_api_key: claudeKey, onboarding_step: 3 }).eq("id", user.id);
    setSaving(false);
    setStep(3);
  };

  const complete = async () => {
    await supabase.from("profiles").update({ onboarding_completed: true }).eq("id", user.id);
    onComplete();
  };

  const STEPS = ["Welcome","Claude API","Connect Meta"];

  return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"radial-gradient(ellipse 70% 50% at 50% -5%,rgba(200,168,75,0.07) 0%,transparent 65%),var(--bg)",padding:"2rem"}}>
      <div style={{width:"100%",maxWidth:520}} className="up">
        {/* Steps */}
        <div style={{display:"flex",alignItems:"center",marginBottom:"2.5rem",justifyContent:"center",gap:0}}>
          {STEPS.map((s,i)=>{const n=i+1,done=step>n,active=step===n;return(
            <div key={s} style={{display:"flex",alignItems:"center",flex:i<STEPS.length-1?1:0,maxWidth:i<STEPS.length-1?160:undefined}}>
              <div style={{display:"flex",alignItems:"center",gap:6,flexShrink:0}}>
                <div style={{width:28,height:28,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:500,background:done?"var(--grb)":active?"var(--gb)":"var(--glass)",border:done?"1px solid rgba(45,212,164,0.32)":active?"1px solid rgba(200,168,75,0.32)":"1px solid var(--b)",color:done?"var(--gr)":active?"var(--gold)":"var(--t3)"}}>
                  {done?<i className="ti ti-check" style={{fontSize:12}} />:n}
                </div>
                <span style={{fontSize:12,color:active?"var(--t)":"var(--t3)",whiteSpace:"nowrap"}}>{s}</span>
              </div>
              {i<STEPS.length-1&&<div style={{flex:1,height:1,background:"var(--b)",margin:"0 12px"}} />}
            </div>
          );})}
        </div>

        {/* Step 1: Welcome */}
        {step===1&&(
          <Box style={{background:"var(--bg2)",border:"1px solid var(--b2)"}}>
            <div style={{textAlign:"center",marginBottom:"2rem"}}>
              <div style={{display:"inline-flex",width:56,height:56,borderRadius:16,background:"linear-gradient(135deg,var(--gold),var(--gold2))",alignItems:"center",justifyContent:"center",marginBottom:16}}>
                <i className="ti ti-brain" style={{fontSize:26,color:"#08080f"}} />
              </div>
              <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:26,fontWeight:400,color:"var(--t)",marginBottom:8}}>Welcome to AdGenius</h2>
              <p style={{color:"var(--t2)",fontSize:14,lineHeight:1.7}}>Your AI Chief of Staff for digital advertising. Before we begin, here's what you'll need:</p>
            </div>

            <div style={{display:"flex",flexDirection:"column",gap:12,marginBottom:"2rem"}}>
              {[
                {icon:"ti-brand-meta",color:"#1877F2",title:"Meta Business Ad Account",desc:"An active Meta Ads account to connect. We'll pull your real data — spend, ROAS, campaigns, pixel events.",bg:"rgba(24,119,242,0.08)"},
                {icon:"ti-robot",color:"var(--gold)",title:"Claude API Key (Anthropic)",desc:"Powers your AI Chief of Staff. Create one free at console.anthropic.com — typical usage is $2–5/month.",bg:"var(--gb)"},
                {icon:"ti-credit-card",color:"#635bff",title:"$20/month after 7-day free trial",desc:"Full access during your trial. Subscribe to continue after 7 days — cancel anytime.",bg:"rgba(99,91,255,0.08)"},
              ].map(item=>(
                <div key={item.title} style={{display:"flex",gap:14,padding:"14px 16px",background:item.bg,borderRadius:"var(--r)",border:"1px solid var(--b)"}}>
                  <div style={{width:36,height:36,borderRadius:10,background:"rgba(0,0,0,0.2)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><i className={`ti ${item.icon}`} style={{fontSize:18,color:item.color}} /></div>
                  <div>
                    <div style={{fontSize:13,fontWeight:500,color:"var(--t)",marginBottom:3}}>{item.title}</div>
                    <div style={{fontSize:12,color:"var(--t3)",lineHeight:1.55}}>{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <Btn onClick={()=>setStep(2)} style={{width:"100%",justifyContent:"center",fontSize:15,padding:"13px 22px"}}>
              I'm ready — let's go <i className="ti ti-arrow-right" />
            </Btn>
          </Box>
        )}

        {/* Step 2: Claude API Key */}
        {step===2&&(
          <Box style={{background:"var(--bg2)",border:"1px solid var(--b2)"}}>
            <div style={{marginBottom:"1.75rem"}}>
              <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:22,fontWeight:400,color:"var(--t)",marginBottom:6}}>Add your Claude API key</h2>
              <p style={{color:"var(--t3)",fontSize:13,lineHeight:1.6}}>This powers your AI Chief of Staff. Your key is stored securely and only used to process your requests.</p>
            </div>

            <div style={{padding:"14px 16px",background:"var(--gb)",borderRadius:"var(--r)",border:"1px solid rgba(200,168,75,0.15)",marginBottom:20,fontSize:12,color:"var(--t2)",lineHeight:1.6}}>
              <strong style={{color:"var(--gold)"}}>Don't have a key?</strong> Go to{" "}
              <a href="https://console.anthropic.com/keys" target="_blank" rel="noreferrer" style={{color:"var(--gold2)"}}>console.anthropic.com/keys</a>
              {" "}→ Create new key. Choose the <strong style={{color:"var(--gold2)"}}>claude-sonnet-4</strong> model. Typical usage: $2–5/month.
            </div>

            <div style={{display:"flex",flexDirection:"column",gap:14}}>
              <Inp
                label="Claude API Key"
                type="password"
                placeholder="sk-ant-api03-..."
                value={claudeKey}
                onChange={e=>{setClaudeKey(e.target.value);setKeyValid(false);setTestMsg("");}}
              />

              {testMsg&&<div style={{fontSize:12,color:testMsg.startsWith("✅")?"var(--gr)":"var(--rd)",padding:"8px 12px",background:testMsg.startsWith("✅")?"var(--grb)":"var(--rdb)",borderRadius:"var(--r)"}}>{testMsg}</div>}

              <div style={{display:"flex",gap:10}}>
                <Btn onClick={testKey} disabled={testing||!claudeKey} v="ghost" style={{flex:1,justifyContent:"center"}}>
                  {testing?<><Spin/>Testing...</>:"Test key"}
                </Btn>
                <Btn onClick={saveKeyAndContinue} disabled={saving||!claudeKey} style={{flex:2,justifyContent:"center"}}>
                  {saving?<><Spin/>Saving...</>:keyValid?"Save & continue →":"Save & continue →"}
                </Btn>
              </div>

              <button onClick={()=>setStep(3)} style={{background:"none",border:"none",color:"var(--t3)",fontSize:12,cursor:"pointer",textDecoration:"underline"}}>Skip for now — I'll add it later in Settings</button>
            </div>
          </Box>
        )}

        {/* Step 3: Connect Meta */}
        {step===3&&(
          <Box style={{background:"var(--bg2)",border:"1px solid var(--b2)"}}>
            <div style={{marginBottom:"1.75rem"}}>
              <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:22,fontWeight:400,color:"var(--t)",marginBottom:6}}>Connect your Meta Ads account</h2>
              <p style={{color:"var(--t3)",fontSize:13,lineHeight:1.6}}>Link your ad account to pull live metrics, real campaigns, and pixel conversion events directly into AdGenius.</p>
            </div>

            <div style={{display:"flex",flexDirection:"column",gap:12,marginBottom:20}}>
              {[
                "Live ROAS, spend & impression data",
                "Real conversion events from your Pixel",
                "AI analysis based on your actual performance",
                "One-click campaign creation in your ad account",
              ].map(f=><div key={f} style={{display:"flex",alignItems:"center",gap:10,fontSize:13,color:"var(--t2)"}}><i className="ti ti-check" style={{color:"var(--gr)",fontSize:14,flexShrink:0}} />{f}</div>)}
            </div>

            <div style={{padding:"12px 16px",background:"rgba(24,119,242,0.06)",borderRadius:"var(--r)",border:"1px solid rgba(24,119,242,0.15)",marginBottom:20,fontSize:12,color:"var(--t3)",lineHeight:1.6}}>
              <strong style={{color:"#5b9cf8"}}>One-time setup needed:</strong> You or your admin must first create a Meta App at developers.facebook.com with Marketing API access. Contact support if you need help.
            </div>

            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              <Btn onClick={complete} v="ghost" style={{width:"100%",justifyContent:"center"}}>Skip — I'll connect later</Btn>
              <Btn onClick={complete} style={{width:"100%",justifyContent:"center",fontSize:15,padding:"13px 22px"}}>
                <i className="ti ti-brand-meta" />Enter Dashboard
              </Btn>
            </div>
          </Box>
        )}
      </div>
    </div>
  );
}

// ── AUTH ──────────────────────────────────────────────────────
function Auth({ onAuth }) {
  const [mode,setMode]=useState("login");
  const [f,setF]=useState({email:"",password:"",name:""});
  const [loading,setLoading]=useState(false);
  const [err,setErr]=useState(""); const [ok,setOk]=useState("");
  const set=k=>e=>setF(p=>({...p,[k]:e.target.value}));
  const submit=async()=>{
    setErr("");setOk("");setLoading(true);
    try{
      if(mode==="login"){const{data,error}=await supabase.auth.signInWithPassword({email:f.email,password:f.password});if(error)throw error;onAuth(data.user);}
      else if(mode==="signup"){const{error}=await supabase.auth.signUp({email:f.email,password:f.password,options:{data:{full_name:f.name}}});if(error)throw error;setOk("Account created — check your email to verify, then sign in.");setMode("login");}
      else{const{error}=await supabase.auth.resetPasswordForEmail(f.email);if(error)throw error;setOk("Reset link sent.");}
    }catch(e){setErr(e.message);}finally{setLoading(false);}
  };
  return(
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"radial-gradient(ellipse 70% 50% at 50% -5%,rgba(200,168,75,0.07) 0%,transparent 65%),var(--bg)"}}>
      <div style={{width:"100%",maxWidth:400,padding:"0 20px"}} className="up">
        <div style={{textAlign:"center",marginBottom:"2.5rem"}}>
          <div style={{display:"inline-flex",width:52,height:52,borderRadius:15,background:"linear-gradient(135deg,var(--gold),var(--gold2))",alignItems:"center",justifyContent:"center",marginBottom:16}}>
            <i className="ti ti-speakerphone" style={{fontSize:24,color:"#08080f"}} />
          </div>
          <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:32,fontWeight:400,color:"var(--t)",marginBottom:6}}>AdGenius</h1>
          <p style={{color:"var(--t3)",fontSize:13}}>Sit back. I'll grow your business.</p>
        </div>
        <Box style={{background:"var(--bg2)",border:"1px solid var(--b2)"}}>
          <h2 style={{fontSize:15,fontWeight:500,marginBottom:20,color:"var(--t)"}}>{mode==="login"?"Sign in":mode==="signup"?"Create account":"Reset password"}</h2>
          {err&&<div style={{background:"var(--rdb)",border:"1px solid rgba(240,98,146,0.2)",borderRadius:"var(--r)",padding:"10px 14px",fontSize:13,color:"var(--rd)",marginBottom:14}}>{err}</div>}
          {ok&&<div style={{background:"var(--grb)",border:"1px solid rgba(45,212,164,0.2)",borderRadius:"var(--r)",padding:"10px 14px",fontSize:13,color:"var(--gr)",marginBottom:14}}>{ok}</div>}
          <div style={{display:"flex",flexDirection:"column",gap:13}}>
            {mode==="signup"&&<Inp label="Full name" placeholder="Mohamad" value={f.name} onChange={set("name")} />}
            <Inp label="Email" type="email" placeholder="you@company.com" value={f.email} onChange={set("email")} onKeyDown={e=>e.key==="Enter"&&submit()} />
            {mode!=="reset"&&<Inp label="Password" type="password" placeholder="••••••••" value={f.password} onChange={set("password")} onKeyDown={e=>e.key==="Enter"&&submit()} />}
            {mode==="signup"&&<div style={{fontSize:12,color:"var(--t3)",lineHeight:1.55,padding:"10px 14px",background:"var(--glass)",borderRadius:"var(--r)",border:"1px solid var(--b)"}}>
              <i className="ti ti-info-circle" style={{marginRight:6,color:"var(--gold)"}} />
              7-day free trial · No credit card required to start
            </div>}
            <Btn onClick={submit} disabled={loading} style={{width:"100%",justifyContent:"center"}}>{loading?<><Spin/>Processing...</>:mode==="login"?"Sign in":mode==="signup"?"Start free trial":"Send reset link"}</Btn>
          </div>
          <div style={{marginTop:18,textAlign:"center",fontSize:12,color:"var(--t3)"}}>
            {mode==="login"&&<><span>No account? </span><button onClick={()=>{setMode("signup");setErr("")}} style={{color:"var(--gold2)",background:"none",border:"none",cursor:"pointer",fontSize:12}}>Start free trial</button><span style={{margin:"0 8px"}}>·</span><button onClick={()=>{setMode("reset");setErr("")}} style={{color:"var(--gold2)",background:"none",border:"none",cursor:"pointer",fontSize:12}}>Forgot?</button></>}
            {mode!=="login"&&<button onClick={()=>{setMode("login");setErr("")}} style={{color:"var(--gold2)",background:"none",border:"none",cursor:"pointer",fontSize:12}}>← Sign in</button>}
          </div>
        </Box>
      </div>
    </div>
  );
}

// ── AI CHIEF OF STAFF ─────────────────────────────────────────
function AICenter({ user, meta, campaigns, claudeKey }) {
  const [msgs,setMsgs]=useState([]);
  const [input,setInput]=useState("");
  const [loading,setLoading]=useState(false);
  const [briefLoading,setBriefLoading]=useState(true);
  const bottomRef=useRef(); const inputRef=useRef();
  useEffect(()=>{bottomRef.current?.scrollIntoView({behavior:"smooth"});},[msgs]);

  const buildCtx=()=>{
    const ins=meta?.insights?.data?.[0]||{};
    const spend=parseFloat(ins.spend||0);
    const roas=parseFloat(ins.website_purchase_roas?.[0]?.value||0);
    const active=campaigns.filter(c=>c.status==="ACTIVE").length;
    return `You are the user's AI Chief of Staff for digital advertising. Formal, precise, data-driven. Senior CMO advisor tone. Direct sentences only. No filler.\n\nMeta Ads: ${meta?.connected?"CONNECTED":"NOT CONNECTED"}\n${meta?.connected?`Account: ${meta.accountName||"connected"} | Accounts: ${(meta.adAccounts||[]).map(a=>a.name).join(", ")||"none"}\nLast 30d spend: $${spend.toLocaleString()} | ROAS: ${roas>0?roas.toFixed(2)+"x":"N/A"}`:"Not connected."}\nCampaigns: ${campaigns.length} total, ${active} active\n${campaigns.slice(0,5).map(c=>`- ${c.name} (${c.status}, $${c.budget||0}/${c.budget_type||""})`).join("\n")||"None."}\n\nAnalyse performance, identify risks, recommend precise actions. When asked to create a campaign, gather brief then confirm.`;
  };

  useEffect(()=>{
    const brief=async()=>{
      setBriefLoading(true);
      const text=await aiCall([{role:"user",content:"Write a 2-3 sentence executive briefing: performance status with numbers, one key action for today. No greeting. Begin directly."}],buildCtx(),claudeKey);
      setMsgs([{role:"assistant",content:text}]);
      setBriefLoading(false);
    };
    brief();
  },[meta?.connected,claudeKey]);

  const send=async()=>{
    if(!input.trim()||loading)return;
    const msg=input.trim();setInput("");
    const updated=[...msgs,{role:"user",content:msg}];
    setMsgs(updated);setLoading(true);
    const reply=await aiCall(updated.map(m=>({role:m.role,content:m.content})),buildCtx(),claudeKey);
    setMsgs([...updated,{role:"assistant",content:reply}]);
    setLoading(false);
    await supabase.from("chat_messages").insert([{user_id:user.id,role:"user",content:msg},{user_id:user.id,role:"assistant",content:reply}]);
  };

  const QUICK=["What's my biggest opportunity?","Analyse my Meta performance","What should I scale or pause?","Draft a new campaign brief"];

  return(
    <div style={{display:"flex",flexDirection:"column",height:"calc(100vh - 150px)",maxHeight:820}}>
      <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:"1.75rem"}}>
        <div style={{position:"relative"}}>
          <div style={{width:44,height:44,borderRadius:13,background:"linear-gradient(135deg,var(--gold),var(--gold2))",display:"flex",alignItems:"center",justifyContent:"center"}}><i className="ti ti-brain" style={{fontSize:20,color:"#08080f"}} /></div>
          <span style={{position:"absolute",bottom:1,right:1,width:9,height:9,borderRadius:"50%",background:"var(--gr)",border:"2px solid var(--bg2)"}} />
        </div>
        <div>
          <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:22,fontWeight:400,color:"var(--t)"}}>AI Chief of Staff</h2>
          <div style={{display:"flex",alignItems:"center",gap:6,marginTop:3}}><Dot /><span style={{fontSize:11,color:"var(--t3)"}}>Active · Monitoring your accounts</span></div>
        </div>
      </div>
      <div style={{display:"flex",gap:7,flexWrap:"wrap",marginBottom:14}}>
        {QUICK.map(q=><button key={q} onClick={()=>{setInput(q);inputRef.current?.focus();}} style={{padding:"6px 12px",borderRadius:20,border:"1px solid var(--b)",background:"var(--glass)",color:"var(--t2)",fontSize:12,cursor:"pointer",transition:"all 0.15s"}} onMouseEnter={e=>e.target.style.borderColor="var(--b2)"} onMouseLeave={e=>e.target.style.borderColor="var(--b)"}>{q}</button>)}
      </div>
      <div style={{flex:1,overflow:"auto",display:"flex",flexDirection:"column",gap:14,paddingRight:4}}>
        {briefLoading&&<div style={{display:"flex",gap:12,alignItems:"center"}}><div style={{width:34,height:34,borderRadius:10,background:"linear-gradient(135deg,var(--gold),var(--gold2))",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><i className="ti ti-brain" style={{fontSize:15,color:"#08080f"}} /></div><div style={{background:"var(--glass)",border:"1px solid var(--b)",borderRadius:"var(--r2)",padding:"12px 16px",display:"flex",alignItems:"center",gap:8,color:"var(--t3)",fontSize:13}}><Spin/>Preparing briefing...</div></div>}
        {msgs.map((m,i)=>(
          <div key={i} className="up" style={{display:"flex",gap:12,alignItems:"flex-start",flexDirection:m.role==="user"?"row-reverse":"row"}}>
            {m.role==="assistant"&&<div style={{width:34,height:34,borderRadius:10,background:"linear-gradient(135deg,var(--gold),var(--gold2))",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><i className="ti ti-brain" style={{fontSize:15,color:"#08080f"}} /></div>}
            <div style={{maxWidth:"75%",background:m.role==="user"?"var(--bg3)":"var(--glass)",border:"1px solid var(--b)",borderRadius:"var(--r2)",padding:"13px 17px",fontSize:14,lineHeight:1.75,color:m.role==="user"?"var(--t2)":"var(--t)",whiteSpace:"pre-wrap"}}>
              {i===0&&m.role==="assistant"&&<div style={{fontSize:10,fontWeight:500,color:"var(--gold)",letterSpacing:"0.1em",textTransform:"uppercase",marginBottom:8}}>Daily Briefing · {new Date().toLocaleDateString("en-US",{month:"short",day:"numeric"})}</div>}
              {m.content}
            </div>
          </div>
        ))}
        {loading&&<div style={{display:"flex",gap:12}}><div style={{width:34,height:34,borderRadius:10,background:"linear-gradient(135deg,var(--gold),var(--gold2))",display:"flex",alignItems:"center",justifyContent:"center"}}><i className="ti ti-brain" style={{fontSize:15,color:"#08080f"}} /></div><div style={{background:"var(--glass)",border:"1px solid var(--b)",borderRadius:"var(--r2)",padding:"13px 17px",display:"flex",alignItems:"center",gap:8,color:"var(--t3)",fontSize:13}}><Spin/>Analysing...</div></div>}
        <div ref={bottomRef} />
      </div>
      <div style={{display:"flex",gap:10,marginTop:14}}>
        <input ref={inputRef} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&send()} placeholder="Ask anything — campaigns, performance, strategy..." style={{flex:1,background:"var(--bg3)",border:"1px solid var(--b2)",borderRadius:"var(--r)",padding:"12px 16px",color:"var(--t)",fontSize:14,outline:"none"}} />
        <Btn onClick={send} disabled={loading||!input.trim()} style={{flexShrink:0}}><i className="ti ti-send" /></Btn>
      </div>
    </div>
  );
}

// ── DASHBOARD ─────────────────────────────────────────────────
function Dashboard({ user, meta, campaigns, nav }) {
  const ins=meta?.insights?.data?.[0]||{};
  const spend=parseFloat(ins.spend||0);
  const roas=parseFloat(ins.website_purchase_roas?.[0]?.value||0);
  const impressions=parseInt(ins.impressions||0);
  const purchases=ins.actions?.find(a=>a.action_type==="purchase")?.value||0;
  const active=campaigns.filter(c=>c.status==="ACTIVE");
  const name=user?.user_metadata?.full_name?.split(" ")[0]||"";
  return(
    <div className="up">
      <div style={{marginBottom:"2.5rem"}}>
        <p style={{fontSize:11,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.09em",marginBottom:8}}>{new Date().toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})}</p>
        <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:32,fontWeight:400,color:"var(--t)",marginBottom:8}}>{name?`Good to see you, ${name}.`:"Welcome back."}</h1>
        <p style={{color:"var(--t2)",fontSize:15,maxWidth:500,lineHeight:1.65}}>{meta?.connected?`${active.length} campaign${active.length!==1?"s":""} running. I'm monitoring performance continuously.`:"Connect Meta Ads to unlock live monitoring and AI-driven campaign management."}</p>
      </div>
      {!meta?.connected&&<Box style={{background:"linear-gradient(135deg,rgba(200,168,75,0.05),var(--glass))",border:"1px solid rgba(200,168,75,0.18)",marginBottom:"2rem"}} gold>
        <div style={{display:"flex",alignItems:"center",gap:16,flexWrap:"wrap"}}>
          <div style={{width:46,height:46,borderRadius:13,background:"rgba(24,119,242,0.1)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><i className="ti ti-brand-meta" style={{fontSize:23,color:"#1877F2"}} /></div>
          <div style={{flex:1,minWidth:180}}><div style={{fontSize:15,fontWeight:500,color:"var(--t)",marginBottom:4}}>Connect Meta Ads to unlock everything</div><div style={{fontSize:13,color:"var(--t3)"}}>Live ROAS, real conversion events, AI campaign creation, automated insights.</div></div>
          <Btn onClick={()=>nav("integrations")}>Connect Meta Ads →</Btn>
        </div>
      </Box>}
      {meta?.connected&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:10,marginBottom:"2rem"}}>
        <Stat label="Ad Spend (30d)" value={`$${spend.toLocaleString()}`} trend={12} icon="ti-currency-dollar" />
        <Stat label="ROAS" value={roas>0?`${roas.toFixed(2)}×`:"—"} trend={8} icon="ti-trending-up" />
        <Stat label="Impressions" value={impressions>999?`${(impressions/1000).toFixed(0)}K`:impressions||"—"} icon="ti-eye" />
        <Stat label="Purchases" value={purchases||"—"} sub="conversions" icon="ti-shopping-cart" />
        <Stat label="Active" value={active.length||"—"} sub="campaigns" icon="ti-speakerphone" />
      </div>}
      {campaigns.length>0&&<>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
          <span style={{fontSize:11,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em"}}>Recent campaigns</span>
          <button onClick={()=>nav("campaigns")} style={{background:"none",border:"none",color:"var(--gold)",fontSize:12,cursor:"pointer"}}>View all →</button>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {campaigns.slice(0,5).map(c=>(
            <Box key={c.id} style={{display:"flex",alignItems:"center",gap:14,padding:"13px 16px"}}>
              <span style={{width:7,height:7,borderRadius:"50%",background:c.status==="ACTIVE"?"var(--gr)":c.status==="PAUSED"?"var(--gold)":"var(--t3)",flexShrink:0}} />
              <div style={{flex:1,minWidth:0}}><div style={{fontSize:14,fontWeight:500,color:"var(--t)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{c.name}</div><div style={{fontSize:11,color:"var(--t3)",marginTop:2}}>{c.platform} · {c.objective}</div></div>
              <span style={{fontSize:13,color:"var(--t)",flexShrink:0}}>{c.currency||"$"} {parseFloat(c.budget||0).toLocaleString()}</span>
              <Tag color={c.status==="ACTIVE"?"green":c.status==="PAUSED"?"gold":"default"}>{c.status?.toLowerCase()||"draft"}</Tag>
            </Box>
          ))}
        </div>
      </>}
      {campaigns.length===0&&meta?.connected&&<Box style={{textAlign:"center",padding:"3rem",border:"1px dashed var(--b2)"}}>
        <i className="ti ti-speakerphone" style={{fontSize:36,color:"var(--t3)",display:"block",marginBottom:12}} />
        <p style={{color:"var(--t2)",marginBottom:16}}>No campaigns yet. Let me build your first one.</p>
        <Btn onClick={()=>nav("create")}>Create campaign</Btn>
      </Box>}
    </div>
  );
}

// ── INTEGRATIONS ──────────────────────────────────────────────
function Integrations({ user, meta, onRefresh }) {
  const [connecting,setConnecting]=useState(false);
  const connectMeta=async()=>{setConnecting(true);const r=await fetch(`${META_OAUTH_FN}?user_id=${user.id}`);const{auth_url}=await r.json();if(auth_url)window.location.href=auth_url;else setConnecting(false);};
  const disconnect=async()=>{await supabase.from("integrations").delete().eq("user_id",user.id).eq("platform","meta");onRefresh();};
  const COMING=[{id:"google",name:"Google Ads",icon:"ti-brand-google",color:"#4285F4",desc:"Search, Display, YouTube, PMax"},{id:"tiktok",name:"TikTok Ads",icon:"ti-brand-tiktok",color:"#69C9D0",desc:"Short-form video"},{id:"snapchat",name:"Snapchat",icon:"ti-brand-snapchat",color:"#FFFC00",desc:"Stories & AR"},{id:"linkedin",name:"LinkedIn",icon:"ti-brand-linkedin",color:"#0A66C2",desc:"B2B targeting"},{id:"shopify",name:"Shopify",icon:"ti-shopping-bag",color:"#96BF48",desc:"Product catalog"}];
  return(
    <div className="up">
      <div style={{marginBottom:"2rem"}}><h1 style={{fontFamily:"'Playfair Display',serif",fontSize:26,fontWeight:400,color:"var(--t)",marginBottom:6}}>Integrations</h1><p style={{color:"var(--t3)",fontSize:13}}>Connect your platforms to enable real-time monitoring and AI campaign management.</p></div>
      <div style={{marginBottom:"2rem"}}>
        <div style={{fontSize:11,fontWeight:500,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em",marginBottom:12}}>Available Now</div>
        <Box style={{background:meta?.connected?"linear-gradient(135deg,rgba(24,119,242,0.04),var(--glass))":"var(--glass)",border:`1px solid ${meta?.connected?"rgba(24,119,242,0.22)":"var(--b2)"}`}}>
          <div style={{display:"flex",alignItems:"flex-start",gap:16,flexWrap:"wrap"}}>
            <div style={{width:48,height:48,borderRadius:13,background:"rgba(24,119,242,0.1)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><i className="ti ti-brand-meta" style={{fontSize:24,color:"#1877F2"}} /></div>
            <div style={{flex:1,minWidth:200}}>
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:5}}><span style={{fontSize:16,fontWeight:500,color:"var(--t)"}}>Meta Ads</span>{meta?.connected&&<Tag color="green"><Dot />Live</Tag>}</div>
              <p style={{fontSize:13,color:"var(--t3)",marginBottom:meta?.connected?12:0}}>Facebook & Instagram · Pixel events · Real-time metrics · AI campaign creation</p>
              {meta?.connected&&meta.adAccounts?.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:6}}>{meta.adAccounts.map(a=><Tag key={a.id} color="blue"><i className="ti ti-building" style={{fontSize:10}} />{a.name}</Tag>)}</div>}
            </div>
            <div style={{flexShrink:0}}>{meta?.connected?<Btn v="danger" onClick={disconnect} size="sm">Disconnect</Btn>:<Btn onClick={connectMeta} disabled={connecting}>{connecting?<><Spin/>Connecting...</>:<><i className="ti ti-plug" />Connect Meta Ads</>}</Btn>}</div>
          </div>
          {!meta?.connected&&<div style={{marginTop:16,padding:"12px 16px",background:"var(--gb)",border:"1px solid rgba(200,168,75,0.14)",borderRadius:"var(--r)",fontSize:12,color:"var(--t2)",lineHeight:1.65}}><strong style={{color:"var(--gold)"}}>Setup required:</strong> Create a Meta App at developers.facebook.com, enable Marketing API, add <code style={{color:"var(--gold2)",fontSize:11}}>{SB}/functions/v1/meta-oauth/callback</code> as redirect URI, then set <code style={{color:"var(--gold2)",fontSize:11}}>META_APP_ID</code> and <code style={{color:"var(--gold2)",fontSize:11}}>META_APP_SECRET</code> in your Supabase Edge Function secrets.</div>}
        </Box>
      </div>
      <div>
        <div style={{fontSize:11,fontWeight:500,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em",marginBottom:12}}>Coming Soon</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(255px,1fr))",gap:8}}>
          {COMING.map(p=><Box key={p.id} style={{opacity:0.4,display:"flex",alignItems:"center",gap:12,padding:"13px 15px"}}>
            <div style={{width:36,height:36,borderRadius:10,background:`${p.color}14`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><i className={`ti ${p.icon}`} style={{fontSize:18,color:p.color}} /></div>
            <div><div style={{fontSize:13,fontWeight:500,color:"var(--t)",marginBottom:2}}>{p.name}</div><div style={{fontSize:11,color:"var(--t3)"}}>{p.desc}</div></div>
            <Tag style={{marginLeft:"auto",flexShrink:0}}>Soon</Tag>
          </Box>)}
        </div>
      </div>
    </div>
  );
}

// ── CAMPAIGN CREATOR ──────────────────────────────────────────
const OBJECTIVES=[{id:"OUTCOME_AWARENESS",label:"Awareness",desc:"Reach the most people",icon:"ti-eye"},{id:"OUTCOME_TRAFFIC",label:"Traffic",desc:"Drive site visits",icon:"ti-click"},{id:"OUTCOME_ENGAGEMENT",label:"Engagement",desc:"More interactions",icon:"ti-heart"},{id:"OUTCOME_LEADS",label:"Leads",desc:"Collect contact info",icon:"ti-user-plus"},{id:"OUTCOME_APP_PROMOTION",label:"App Installs",desc:"Grow your app",icon:"ti-device-mobile"},{id:"OUTCOME_SALES",label:"Conversions",desc:"Drive purchases",icon:"ti-shopping-cart",cvr:true}];

function Creator({ user, meta, claudeKey, onDone }) {
  const [step,setStep]=useState(1);
  const [f,setF]=useState({platform:"",objId:"",objLabel:"",adAccId:"",pixelId:"",cvrEvent:"",name:"",ageMin:18,ageMax:55,gender:"ALL",locs:"",brief:"",budType:"DAILY",budget:"",currency:"USD",startDate:"",endDate:"",vis:"ai",file:null});
  const [pixels,setPixels]=useState([]); const [events,setEvents]=useState([]);
  const [loadPx,setLoadPx]=useState(false);
  const [strategy,setStrategy]=useState(""); const [generating,setGenerating]=useState(false);
  const [saving,setSaving]=useState(false); const [done,setDone]=useState(false);
  const fileRef=useRef();
  const set=k=>v=>setF(p=>({...p,[k]:v}));
  const setE=k=>e=>setF(p=>({...p,[k]:e.target.value}));
  const selObj=OBJECTIVES.find(o=>o.id===f.objId);
  const accounts=meta?.adAccounts||[];

  useEffect(()=>{ if(!f.adAccId||f.platform!=="meta")return; setLoadPx(true); metaCall(user.id,"get_pixels",{ad_account_id:f.adAccId}).then(d=>{setPixels(d?.data||[]);setLoadPx(false);}); },[f.adAccId]);
  useEffect(()=>{ if(!f.pixelId)return; metaCall(user.id,"get_pixel_events",{pixel_id:f.pixelId}).then(d=>{ const c=d?.data?.map(e=>e.event_name)||[]; const s=d?.standard_events||["Purchase","Lead","CompleteRegistration","AddToCart","InitiateCheckout","ViewContent","Search","Subscribe"]; setEvents([...new Set([...c,...s])]); }); },[f.pixelId]);

  const generate=async()=>{
    setGenerating(true);
    const acc=accounts.find(a=>a.id===f.adAccId)?.name||f.adAccId;
    const text=await aiCall([{role:"user",content:`Campaign strategy:\nPlatform: ${f.platform} | Objective: ${f.objLabel} | Account: ${acc}\nBudget: ${f.currency} ${f.budget} ${f.budType} | Age: ${f.ageMin}-${f.ageMax} | Gender: ${f.gender} | Locations: ${f.locs}\nConversion event: ${f.cvrEvent||"N/A"}\nBrief: ${f.brief}\n\nDeliver: 1) Objective & KPIs 2) Audience strategy 3) Creative direction 4) Bidding 5) Expected performance 6) Week-1 optimisation checklist`}],"You are a senior Meta Ads strategist. Be precise and direct.",claudeKey);
    setStrategy(text);setGenerating(false);setStep(5);
  };

  const launch=async()=>{
    setSaving(true);
    let extId=null;
    if(meta?.connected&&f.adAccId){const r=await metaCall(user.id,"create_campaign",{ad_account_id:f.adAccId,name:f.name,objective:f.objId,status:"PAUSED",...(f.budType==="DAILY"?{daily_budget:parseFloat(f.budget)}:{lifetime_budget:parseFloat(f.budget)}),start_time:f.startDate||undefined,end_time:f.endDate||undefined});if(r.id)extId=r.id;}
    await supabase.from("campaigns").insert({user_id:user.id,name:f.name,platform:f.platform,objective:f.objLabel,channels:[f.platform],budget:parseFloat(f.budget)||null,budget_type:f.budType.toLowerCase(),currency:f.currency,age_min:f.ageMin,age_max:f.ageMax,gender:f.gender.toLowerCase(),locations:f.locs,brief:f.brief,ai_strategy:strategy,visual_option:f.vis,start_date:f.startDate||null,end_date:f.endDate||null,status:"draft",external_ids:{meta_campaign_id:extId,ad_account_id:f.adAccId,pixel_id:f.pixelId}});
    setDone(true);setSaving(false);setTimeout(()=>onDone(),1500);
  };

  if(done)return(<div className="up" style={{textAlign:"center",padding:"4rem 0"}}><div style={{width:58,height:58,borderRadius:"50%",background:"var(--grb)",border:"1px solid rgba(45,212,164,0.22)",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px"}}><i className="ti ti-check" style={{fontSize:26,color:"var(--gr)"}} /></div><h2 style={{fontFamily:"'Playfair Display',serif",fontSize:24,fontWeight:400,color:"var(--t)",marginBottom:8}}>Campaign Created</h2><p style={{color:"var(--t3)"}}>{f.name} saved{meta?.connected&&f.adAccId?" and queued in Meta Ads.":"."}</p></div>);

  const STEPS=["Platform","Objective","Targeting","Budget & Brief","Review"];
  return(
    <div className="up">
      <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:26,fontWeight:400,color:"var(--t)",marginBottom:20}}>New Campaign</h1>
      <div style={{display:"flex",alignItems:"center",marginBottom:24}}>
        {STEPS.map((s,i)=>{const n=i+1,d=step>n,a=step===n;return(<div key={s} style={{display:"flex",alignItems:"center",flex:i<STEPS.length-1?1:0}}><div style={{display:"flex",alignItems:"center",gap:6}}><div style={{width:26,height:26,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:500,background:d?"var(--grb)":a?"var(--gb)":"var(--glass)",border:d?"1px solid rgba(45,212,164,0.32)":a?"1px solid rgba(200,168,75,0.32)":"1px solid var(--b)",color:d?"var(--gr)":a?"var(--gold)":"var(--t3)",flexShrink:0}}>{d?<i className="ti ti-check" style={{fontSize:11}} />:n}</div>{(i===0||a)&&<span style={{fontSize:12,color:a?"var(--t)":"var(--t3)",whiteSpace:"nowrap"}}>{s}</span>}</div>{i<STEPS.length-1&&<div style={{flex:1,height:1,background:"var(--b)",margin:"0 8px"}} />}</div>);})}
      </div>
      <Box style={{background:"var(--bg2)",border:"1px solid var(--b2)"}}>
        {step===1&&<div style={{display:"flex",flexDirection:"column",gap:20}}>
          <div style={{fontSize:11,fontWeight:500,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em"}}>Select one platform — each campaign runs on a single channel</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(165px,1fr))",gap:8}}>
            {[{id:"meta",name:"Meta Ads",icon:"ti-brand-meta",color:"#1877F2",avail:true,sub:"Facebook & Instagram"},{id:"google",name:"Google Ads",icon:"ti-brand-google",color:"#4285F4",avail:false,sub:"Search & Display"},{id:"tiktok",name:"TikTok",icon:"ti-brand-tiktok",color:"#69C9D0",avail:false,sub:"Short-form video"},{id:"snapchat",name:"Snapchat",icon:"ti-brand-snapchat",color:"#FFFC00",avail:false,sub:"Stories & AR"},{id:"linkedin",name:"LinkedIn",icon:"ti-brand-linkedin",color:"#0A66C2",avail:false,sub:"B2B targeting"},{id:"pinterest",name:"Pinterest",icon:"ti-brand-pinterest",color:"#E60023",avail:false,sub:"Visual discovery"}].map(p=>(
              <button key={p.id} onClick={()=>p.avail&&set("platform")(p.id)} disabled={!p.avail} style={{position:"relative",padding:14,borderRadius:"var(--r2)",border:`1.5px solid ${f.platform===p.id?"rgba(200,168,75,0.42)":"var(--b)"}`,background:f.platform===p.id?"var(--gb)":"var(--glass)",cursor:p.avail?"pointer":"not-allowed",textAlign:"left",opacity:p.avail?1:0.35,transition:"all 0.15s"}}>
                <i className={`ti ${p.icon}`} style={{fontSize:22,color:p.color,display:"block",marginBottom:8}} />
                <div style={{fontSize:13,fontWeight:500,color:"var(--t)",marginBottom:2}}>{p.name}</div>
                <div style={{fontSize:11,color:"var(--t3)"}}>{p.sub}</div>
                {!p.avail&&<Tag style={{position:"absolute",top:6,right:6,fontSize:10}}>Soon</Tag>}
                {p.avail&&meta?.connected&&p.id==="meta"&&<Tag color="green" style={{position:"absolute",top:6,right:6,fontSize:10}}><Dot />Live</Tag>}
              </button>
            ))}
          </div>
          {f.platform==="meta"&&meta?.connected&&accounts.length>0&&<Sel label="Ad Account" value={f.adAccId} onChange={setE("adAccId")}><option value="">Select ad account...</option>{accounts.map(a=><option key={a.id} value={a.id}>{a.name} ({a.id})</option>)}</Sel>}
          {f.platform==="meta"&&!meta?.connected&&<div style={{padding:"11px 14px",background:"var(--gb)",border:"1px solid rgba(200,168,75,0.14)",borderRadius:"var(--r)",fontSize:13,color:"var(--t2)"}}>Connect Meta Ads in Integrations to launch live campaigns.</div>}
          <div style={{display:"flex",justifyContent:"flex-end"}}><Btn onClick={()=>setStep(2)} disabled={!f.platform||(f.platform==="meta"&&meta?.connected&&!f.adAccId)}>Next: Objective →</Btn></div>
        </div>}

        {step===2&&<div style={{display:"flex",flexDirection:"column",gap:20}}>
          <div style={{fontSize:11,fontWeight:500,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em"}}>Campaign objective</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(185px,1fr))",gap:8}}>
            {OBJECTIVES.map(o=><button key={o.id} onClick={()=>{set("objId")(o.id);set("objLabel")(o.label);}} style={{padding:14,borderRadius:"var(--r2)",border:`1.5px solid ${f.objId===o.id?"rgba(200,168,75,0.42)":"var(--b)"}`,background:f.objId===o.id?"var(--gb)":"var(--glass)",cursor:"pointer",textAlign:"left",transition:"all 0.15s"}}>
              <i className={`ti ${o.icon}`} style={{fontSize:20,color:f.objId===o.id?"var(--gold)":"var(--t3)",display:"block",marginBottom:8}} />
              <div style={{fontSize:13,fontWeight:500,color:"var(--t)",marginBottom:3}}>{o.label}</div>
              <div style={{fontSize:11,color:"var(--t3)"}}>{o.desc}</div>
            </button>)}
          </div>
          {selObj?.cvr&&<Box style={{background:"var(--gb)",border:"1px solid rgba(200,168,75,0.14)"}}>
            <div style={{fontSize:12,fontWeight:500,color:"var(--gold)",marginBottom:12,display:"flex",alignItems:"center",gap:6}}><i className="ti ti-target" />Conversion Event — from your Meta Pixel</div>
            {loadPx?<div style={{color:"var(--t3)",fontSize:13,display:"flex",gap:8}}><Spin/>Loading pixels...</div>
            :pixels.length>0?<div style={{display:"flex",flexDirection:"column",gap:12}}>
              <Sel label="Pixel" value={f.pixelId} onChange={setE("pixelId")}><option value="">Select pixel...</option>{pixels.map(p=><option key={p.id} value={p.id}>{p.name} ({p.id})</option>)}</Sel>
              {f.pixelId&&events.length>0&&<Sel label="Conversion Event" value={f.cvrEvent} onChange={setE("cvrEvent")}><option value="">Select event...</option>{events.map(e=><option key={e} value={e}>{e}</option>)}</Sel>}
            </div>:<div style={{fontSize:13,color:"var(--t3)"}}>{f.adAccId?"No pixels found. Install Meta Pixel on your site first.":"Select an ad account in Step 1 to load pixels."}</div>}
          </Box>}
          <div style={{display:"flex",justifyContent:"space-between"}}><Btn v="ghost" onClick={()=>setStep(1)}>← Back</Btn><Btn onClick={()=>setStep(3)} disabled={!f.objId||(selObj?.cvr&&!f.cvrEvent&&pixels.length>0)}>Next: Targeting →</Btn></div>
        </div>}

        {step===3&&<div style={{display:"flex",flexDirection:"column",gap:20}}>
          <div style={{fontSize:11,fontWeight:500,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em"}}>Audience targeting</div>
          <div><div style={{fontSize:11,fontWeight:500,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em",marginBottom:10}}>Age range: {f.ageMin}–{f.ageMax}</div><div style={{display:"flex",gap:14,alignItems:"center"}}><span style={{fontSize:12,color:"var(--t3)",flexShrink:0}}>18</span><input type="range" min="18" max="65" value={f.ageMin} onChange={e=>set("ageMin")(+e.target.value)} style={{flex:1,accentColor:"var(--gold)"}} /><input type="range" min="18" max="65" value={f.ageMax} onChange={e=>set("ageMax")(+e.target.value)} style={{flex:1,accentColor:"var(--gold)"}} /><span style={{fontSize:12,color:"var(--t3)",flexShrink:0}}>65+</span></div></div>
          <div><div style={{fontSize:11,fontWeight:500,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em",marginBottom:10}}>Gender</div><div style={{display:"flex",gap:8}}>{[["ALL","All"],["MALE","Male"],["FEMALE","Female"]].map(([v,l])=><button key={v} onClick={()=>set("gender")(v)} style={{padding:"8px 18px",borderRadius:"var(--r)",border:`1px solid ${f.gender===v?"rgba(200,168,75,0.38)":"var(--b)"}`,background:f.gender===v?"var(--gb)":"var(--glass)",color:f.gender===v?"var(--gold)":"var(--t2)",cursor:"pointer",fontSize:13,transition:"all 0.15s"}}>{l}</button>)}</div></div>
          <div><label style={{fontSize:11,fontWeight:500,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em",display:"block",marginBottom:8}}>Locations</label><textarea value={f.locs} onChange={setE("locs")} placeholder="e.g. United Arab Emirates, Saudi Arabia — or cities: Dubai, Riyadh" rows={3} style={{width:"100%",background:"var(--glass)",border:"1px solid var(--b)",borderRadius:"var(--r)",padding:"11px 14px",color:"var(--t)",fontSize:14,resize:"vertical",outline:"none"}} /></div>
          <div style={{display:"flex",justifyContent:"space-between"}}><Btn v="ghost" onClick={()=>setStep(2)}>← Back</Btn><Btn onClick={()=>setStep(4)} disabled={!f.locs}>Next: Budget →</Btn></div>
        </div>}

        {step===4&&<div style={{display:"flex",flexDirection:"column",gap:18}}>
          <div style={{fontSize:11,fontWeight:500,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em"}}>Budget, brief & creatives</div>
          <Inp label="Campaign name" placeholder="e.g. Ramadan Sale 2025 — Meta" value={f.name} onChange={setE("name")} />
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12}}>
            <Inp label="Budget" type="number" placeholder="500" value={f.budget} onChange={setE("budget")} />
            <Sel label="Type" value={f.budType} onChange={setE("budType")}><option value="DAILY">Daily</option><option value="LIFETIME">Lifetime</option></Sel>
            <Sel label="Currency" value={f.currency} onChange={setE("currency")}>{["USD","EUR","GBP","AED","SAR","EGP","KWD"].map(c=><option key={c}>{c}</option>)}</Sel>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><Inp label="Start date" type="date" value={f.startDate} onChange={setE("startDate")} /><Inp label="End date" type="date" value={f.endDate} onChange={setE("endDate")} /></div>
          <div><label style={{fontSize:11,fontWeight:500,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em",display:"block",marginBottom:8}}>Marketing brief</label><textarea value={f.brief} onChange={setE("brief")} placeholder="Describe your product, key message, offer, tone of voice, and any specific requirements." rows={6} style={{width:"100%",background:"var(--glass)",border:"1px solid var(--b)",borderRadius:"var(--r)",padding:"11px 14px",color:"var(--t)",fontSize:14,resize:"vertical",outline:"none"}} /></div>
          <div><div style={{fontSize:11,fontWeight:500,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em",marginBottom:10}}>Creatives</div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>{[["ai","ti-sparkles","AI-directed","I generate creative briefs"],["upload","ti-upload","Upload your own","Attach ready assets"]].map(([v,icon,t,d])=><button key={v} onClick={()=>set("vis")(v)} style={{padding:14,borderRadius:"var(--r2)",border:`1.5px solid ${f.vis===v?"rgba(200,168,75,0.42)":"var(--b)"}`,background:f.vis===v?"var(--gb)":"var(--glass)",cursor:"pointer",textAlign:"left",transition:"all 0.15s"}}><i className={`ti ${icon}`} style={{fontSize:19,color:f.vis===v?"var(--gold)":"var(--t3)",display:"block",marginBottom:8}} /><div style={{fontSize:13,fontWeight:500,color:"var(--t)",marginBottom:3}}>{t}</div><div style={{fontSize:11,color:"var(--t3)"}}>{d}</div></button>)}</div></div>
          {f.vis==="upload"&&<div><div onClick={()=>fileRef.current?.click()} style={{border:"1.5px dashed var(--b2)",borderRadius:"var(--r2)",padding:"2rem",textAlign:"center",cursor:"pointer",color:"var(--t3)"}}><i className="ti ti-cloud-upload" style={{fontSize:28,display:"block",marginBottom:8}} /><div style={{fontSize:13}}>{f.file?`✓ ${f.file.name}`:"Click to upload"}</div></div><input ref={fileRef} type="file" accept="image/*,video/*" style={{display:"none"}} onChange={e=>set("file")(e.target.files[0]||null)} /></div>}
          <div style={{display:"flex",justifyContent:"space-between"}}><Btn v="ghost" onClick={()=>setStep(3)}>← Back</Btn><Btn onClick={generate} disabled={generating||!f.name||!f.budget||!f.brief}>{generating?<><Spin/>Building strategy...</>:<><i className="ti ti-brain" />Generate AI Strategy →</>}</Btn></div>
        </div>}

        {step===5&&<div style={{display:"flex",flexDirection:"column",gap:18}}>
          <div style={{fontSize:11,fontWeight:500,color:"var(--gold)",textTransform:"uppercase",letterSpacing:"0.07em",display:"flex",alignItems:"center",gap:6}}><i className="ti ti-brain" />AI Campaign Strategy</div>
          <Box style={{maxHeight:360,overflow:"auto"}}><pre style={{fontSize:13,color:"var(--t)",whiteSpace:"pre-wrap",fontFamily:"'Inter',sans-serif",lineHeight:1.8}}>{strategy}</pre></Box>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>{[["Platform",f.platform.toUpperCase()],["Objective",f.objLabel],["Budget",`${f.currency} ${f.budget}/${f.budType.toLowerCase()}`],["Age",`${f.ageMin}–${f.ageMax}`],["Locations",f.locs.substring(0,26)+(f.locs.length>26?"...":"")],["Conversion",f.cvrEvent||"N/A"]].map(([l,v])=><div key={l} style={{padding:"10px 12px",background:"var(--glass)",borderRadius:"var(--r)",border:"1px solid var(--b)"}}><div style={{fontSize:10,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em",marginBottom:3}}>{l}</div><div style={{fontSize:13,color:"var(--t)",fontWeight:500}}>{v}</div></div>)}</div>
          <div style={{display:"flex",justifyContent:"space-between"}}><Btn v="ghost" onClick={()=>{setStep(4);setStrategy("");}}>← Revise</Btn><Btn v="success" onClick={launch} disabled={saving}>{saving?<><Spin/>Saving...</>:<><i className="ti ti-rocket" />{meta?.connected&&f.adAccId?"Launch on Meta":"Save Campaign"}</>}</Btn></div>
        </div>}
      </Box>
    </div>
  );
}

// ── CAMPAIGNS LIST ────────────────────────────────────────────
function CampaignsList({ campaigns, onRefresh }) {
  const [filter,setFilter]=useState("all");
  const filtered=filter==="all"?campaigns:campaigns.filter(c=>c.status?.toLowerCase()===filter);
  const toggle=async c=>{const n=c.status==="ACTIVE"?"PAUSED":"ACTIVE";await supabase.from("campaigns").update({status:n}).eq("id",c.id);onRefresh();};
  const del=async id=>{if(!confirm("Delete?"))return;await supabase.from("campaigns").delete().eq("id",id);onRefresh();};
  return(
    <div className="up">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"2rem",flexWrap:"wrap",gap:12}}>
        <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:26,fontWeight:400,color:"var(--t)"}}>Campaigns</h1>
        <div style={{display:"flex",gap:6}}>{["all","active","paused","draft"].map(f=><button key={f} onClick={()=>setFilter(f)} style={{padding:"6px 13px",borderRadius:20,border:`1px solid ${filter===f?"rgba(200,168,75,0.35)":"var(--b)"}`,background:filter===f?"var(--gb)":"var(--glass)",color:filter===f?"var(--gold)":"var(--t3)",cursor:"pointer",fontSize:12,textTransform:"capitalize",transition:"all 0.15s"}}>{f}</button>)}</div>
      </div>
      {filtered.length===0?<Box style={{textAlign:"center",padding:"4rem",border:"1px dashed var(--b2)"}}><i className="ti ti-speakerphone" style={{fontSize:36,color:"var(--t3)",display:"block",marginBottom:12}} /><p style={{color:"var(--t3)"}}>No {filter==="all"?"":filter} campaigns.</p></Box>
      :<div style={{display:"flex",flexDirection:"column",gap:8}}>{filtered.map(c=><Box key={c.id} style={{padding:"16px 18px"}}><div style={{display:"flex",alignItems:"flex-start",gap:13,flexWrap:"wrap"}}><span style={{width:7,height:7,borderRadius:"50%",background:c.status==="ACTIVE"?"var(--gr)":c.status==="PAUSED"?"var(--gold)":"var(--t3)",marginTop:5,flexShrink:0}} /><div style={{flex:1,minWidth:0}}><div style={{fontSize:14,fontWeight:500,color:"var(--t)",marginBottom:5,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{c.name}</div><div style={{display:"flex",gap:6,flexWrap:"wrap"}}><Tag>{c.platform?.toUpperCase()||"META"}</Tag><Tag>{c.objective}</Tag><span style={{fontSize:12,color:"var(--t3)"}}>{c.currency||"USD"} {parseFloat(c.budget||0).toLocaleString()} / {c.budget_type}</span></div>{c.ai_strategy&&<details style={{marginTop:10}}><summary style={{fontSize:11,color:"var(--t3)",cursor:"pointer"}}>View AI strategy</summary><pre style={{marginTop:8,fontSize:12,whiteSpace:"pre-wrap",color:"var(--t2)",background:"var(--glass)",padding:12,borderRadius:"var(--r)",lineHeight:1.65,fontFamily:"'Inter',sans-serif"}}>{c.ai_strategy}</pre></details>}</div><div style={{display:"flex",alignItems:"center",gap:8,flexShrink:0}}><Tag color={c.status==="ACTIVE"?"green":c.status==="PAUSED"?"gold":"default"}>{c.status?.toLowerCase()||"draft"}</Tag>{(c.status==="ACTIVE"||c.status==="PAUSED")&&<Btn size="sm" v="ghost" onClick={()=>toggle(c)}><i className={`ti ${c.status==="ACTIVE"?"ti-player-pause":"ti-player-play"}`} style={{fontSize:12}} /></Btn>}<Btn size="sm" v="danger" onClick={()=>del(c.id)}><i className="ti ti-trash" style={{fontSize:12}} /></Btn></div></div></Box>)}</div>}
    </div>
  );
}

// ── SETTINGS ──────────────────────────────────────────────────
function Settings({ user, sub, onSignOut, onUpgrade }) {
  const [p,setP]=useState({full_name:"",business_name:"",website:"",industry:""});
  const [claudeKey,setClaudeKey]=useState(localStorage.getItem("claude_key")||"");
  const [saving,setSaving]=useState(false); const [saved,setSaved]=useState(false);
  const [keyMsg,setKeyMsg]=useState(""); const [testingKey,setTestingKey]=useState(false);
  const trial=getTrialStatus(sub);

  useEffect(()=>{ supabase.from("profiles").select("*").eq("id",user.id).single().then(({data})=>{ if(data){setP({full_name:data.full_name||"",business_name:data.business_name||"",website:data.website||"",industry:data.industry||""});if(data.claude_api_key)setClaudeKey(data.claude_api_key);} }); },[]);

  const save=async()=>{ setSaving(true); localStorage.setItem("claude_key",claudeKey); await supabase.from("profiles").upsert({id:user.id,...p,claude_api_key:claudeKey}); setSaving(false);setSaved(true);setTimeout(()=>setSaved(false),2000); };
  const testKey=async()=>{ setTestingKey(true);setKeyMsg(""); const r=await aiCall([{role:"user",content:"Reply with KEY_VALID only"}],"",claudeKey); if(r.includes("KEY_VALID"))setKeyMsg("✅ Key valid"); else setKeyMsg("❌ Invalid key or API error"); setTestingKey(false); };

  return(
    <div className="up">
      <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:26,fontWeight:400,color:"var(--t)",marginBottom:"2rem"}}>Settings</h1>

      {/* Subscription status */}
      <Box style={{background:"var(--bg2)",marginBottom:14}} gold={trial.status==="trial"}>
        <h3 style={{fontSize:11,fontWeight:500,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em",marginBottom:16}}>Subscription</h3>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            {trial.status==="paid"&&<><Tag color="green"><Dot />Pro Active</Tag><span style={{fontSize:13,color:"var(--t3)"}}>Renews {sub?.current_period_end?new Date(sub.current_period_end).toLocaleDateString("en-US",{month:"short",day:"numeric"}):"soon"}</span></>}
            {trial.status==="trial"&&<><Tag color="gold"><i className="ti ti-clock" style={{fontSize:11}} />Free Trial</Tag><span style={{fontSize:13,color:"var(--t3)"}}>{trial.daysLeft} day{trial.daysLeft!==1?"s":""} remaining</span></>}
            {trial.status==="expired"&&<><Tag color="red">Trial Expired</Tag><span style={{fontSize:13,color:"var(--t3)"}}>Subscribe to restore access</span></>}
          </div>
          {trial.status!=="paid"&&<Btn onClick={onUpgrade} v="stripe" size="sm"><i className="ti ti-credit-card" />Upgrade · $20/mo</Btn>}
        </div>
      </Box>

      {/* Claude API key */}
      <Box style={{background:"var(--bg2)",marginBottom:14}}>
        <h3 style={{fontSize:11,fontWeight:500,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em",marginBottom:16}}>Claude API Key</h3>
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          <Inp label="" type="password" placeholder="sk-ant-api03-..." value={claudeKey} onChange={e=>setClaudeKey(e.target.value)} hint="Get yours at console.anthropic.com/keys — typical usage $2-5/month" />
          {keyMsg&&<div style={{fontSize:12,color:keyMsg.startsWith("✅")?"var(--gr)":"var(--rd)"}}>{keyMsg}</div>}
          <Btn onClick={testKey} disabled={testingKey||!claudeKey} v="ghost" size="sm">{testingKey?<><Spin/>Testing...</>:"Test key"}</Btn>
        </div>
      </Box>

      {/* Profile */}
      <Box style={{background:"var(--bg2)",marginBottom:14}}>
        <h3 style={{fontSize:11,fontWeight:500,color:"var(--t3)",textTransform:"uppercase",letterSpacing:"0.07em",marginBottom:16}}>Business profile</h3>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:13}}>
          <Inp label="Full name" value={p.full_name} onChange={e=>setP(x=>({...x,full_name:e.target.value}))} />
          <Inp label="Business name" value={p.business_name} onChange={e=>setP(x=>({...x,business_name:e.target.value}))} />
          <Inp label="Website" value={p.website} onChange={e=>setP(x=>({...x,website:e.target.value}))} />
          <Inp label="Industry" value={p.industry} onChange={e=>setP(x=>({...x,industry:e.target.value}))} />
        </div>
        <div style={{marginTop:12,fontSize:13,color:"var(--t3)"}}>{user.email}</div>
      </Box>

      <div style={{display:"flex",justifyContent:"space-between"}}>
        <Btn v="danger" onClick={onSignOut}><i className="ti ti-logout" />Sign out</Btn>
        <Btn onClick={save} disabled={saving}>{saving?<><Spin/>Saving...</>:saved?<><i className="ti ti-check" />Saved!</>:"Save changes"}</Btn>
      </div>
    </div>
  );
}

// ── MAIN APP ──────────────────────────────────────────────────
const NAV=[{id:"home",label:"Command Center",icon:"ti-brain"},{id:"dashboard",label:"Dashboard",icon:"ti-layout-dashboard"},{id:"campaigns",label:"Campaigns",icon:"ti-speakerphone"},{id:"create",label:"New Campaign",icon:"ti-plus"},{id:"integrations",label:"Integrations",icon:"ti-plug"},{id:"settings",label:"Settings",icon:"ti-settings"}];

export default function App() {
  const [user,setUser]=useState(null); const [authLoading,setAuthLoading]=useState(true);
  const [page,setPage]=useState("home"); const [sidebarOpen,setSidebarOpen]=useState(true);
  const [campaigns,setCampaigns]=useState([]);
  const [meta,setMeta]=useState({connected:false,adAccounts:[],insights:null});
  const [sub,setSub]=useState(null);
  const [profile,setProfile]=useState(null);
  const [showPaywall,setShowPaywall]=useState(false);

  useEffect(()=>{
    supabase.auth.getSession().then(({data:{session}})=>{setUser(session?.user||null);setAuthLoading(false);});
    const{data:{subscription}}=supabase.auth.onAuthStateChange((_,session)=>setUser(session?.user||null));
    return()=>subscription.unsubscribe();
  },[]);

  useEffect(()=>{
    const p=new URLSearchParams(window.location.search);
    if(p.get("integration")==="meta_connected"){window.history.replaceState({},"",window.location.pathname);setPage("integrations");}
    if(p.get("subscription")==="success"){window.history.replaceState({},"",window.location.pathname);loadSub();}
  },[]);

  const loadCampaigns=useCallback(async()=>{ if(!user)return; const{data}=await supabase.from("campaigns").select("*").eq("user_id",user.id).order("created_at",{ascending:false}); setCampaigns(data||[]); },[user]);

  const loadMeta=useCallback(async()=>{ if(!user)return; const{data:integ}=await supabase.from("integrations").select("*").eq("user_id",user.id).eq("platform","meta").single().catch(()=>({data:null})); if(!integ){setMeta({connected:false,adAccounts:[],insights:null});return;} const accounts=integ.metadata?.ad_accounts||[]; let ins=null; if(accounts.length>0)ins=await metaCall(user.id,"get_account_insights",{ad_account_id:accounts[0].id,date_preset:"last_30d"}).catch(()=>null); setMeta({connected:true,adAccounts:accounts,insights:ins,accountName:integ.account_name}); },[user]);

  const loadSub=useCallback(async()=>{ if(!user)return; const{data}=await supabase.from("subscriptions").select("*").eq("user_id",user.id).single().catch(()=>({data:null})); setSub(data); },[user]);

  const loadProfile=useCallback(async()=>{ if(!user)return; const{data}=await supabase.from("profiles").select("*").eq("id",user.id).single().catch(()=>({data:null})); setProfile(data); if(data?.claude_api_key)localStorage.setItem("claude_key",data.claude_api_key); },[user]);

  useEffect(()=>{ loadCampaigns(); loadMeta(); loadSub(); loadProfile(); },[loadCampaigns,loadMeta,loadSub,loadProfile]);

  // Show paywall when trial expired and not paid
  useEffect(()=>{ if(!sub)return; const t=getTrialStatus(sub); setShowPaywall(t.status==="expired"); },[sub]);

  const signOut=async()=>{await supabase.auth.signOut();setUser(null);setCampaigns([]);setSub(null);localStorage.removeItem("claude_key");};
  const refresh=()=>{loadCampaigns();loadMeta();loadSub();};
  const handleUpgrade=()=>setShowPaywall(true);
  const claudeKey=localStorage.getItem("claude_key")||"";

  if(authLoading)return(<div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"var(--bg)"}}><style>{CSS}</style><div style={{textAlign:"center"}}><div style={{width:50,height:50,borderRadius:14,background:"linear-gradient(135deg,var(--gold),var(--gold2))",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 14px"}}><i className="ti ti-speakerphone" style={{fontSize:23,color:"#08080f"}} /></div><p style={{fontSize:13,color:"var(--t3)"}}>Loading AdGenius...</p></div></div>);

  if(!user)return <><style>{CSS}</style><Auth onAuth={setUser} /></>;

  // Show onboarding for new users
  if(profile&&!profile.onboarding_completed)return <><style>{CSS}</style><Onboarding user={user} onComplete={()=>{setProfile(p=>({...p,onboarding_completed:true}));}} /></>;

  // Show paywall if trial expired
  if(showPaywall&&sub)return <><style>{CSS}</style><Paywall user={user} onSuccess={()=>{setShowPaywall(false);loadSub();}} /></>;

  const trial=getTrialStatus(sub);

  const pages={
    home:<AICenter user={user} meta={meta} campaigns={campaigns} claudeKey={claudeKey} />,
    dashboard:<Dashboard user={user} meta={meta} campaigns={campaigns} nav={setPage} />,
    campaigns:<CampaignsList campaigns={campaigns} onRefresh={loadCampaigns} />,
    create:<Creator user={user} meta={meta} claudeKey={claudeKey} onDone={()=>{loadCampaigns();setPage("campaigns");}} />,
    integrations:<Integrations user={user} meta={meta} onRefresh={refresh} />,
    settings:<Settings user={user} sub={sub} onSignOut={signOut} onUpgrade={handleUpgrade} />,
  };

  return(
    <div style={{display:"flex",minHeight:"100vh",background:"var(--bg)",fontFamily:"'Inter',sans-serif"}}>
      <style>{CSS}</style>

      {/* Sidebar */}
      <div style={{width:sidebarOpen?220:58,background:"var(--bg2)",borderRight:"1px solid var(--b)",display:"flex",flexDirection:"column",transition:"width 0.2s ease",overflow:"hidden",flexShrink:0}}>
        <div style={{padding:"1.25rem",borderBottom:"1px solid var(--b)",display:"flex",alignItems:"center",gap:10,minHeight:62}}>
          <div style={{width:30,height:30,borderRadius:8,background:"linear-gradient(135deg,var(--gold),var(--gold2))",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><i className="ti ti-speakerphone" style={{fontSize:14,color:"#08080f"}} /></div>
          {sidebarOpen&&<span style={{fontFamily:"'Playfair Display',serif",fontSize:17,color:"var(--t)",whiteSpace:"nowrap"}}>AdGenius</span>}
        </div>

        {sidebarOpen&&<div style={{padding:"9px 12px",borderBottom:"1px solid var(--b)"}}>
          <div style={{display:"flex",alignItems:"center",gap:6,padding:"7px 10px",borderRadius:"var(--r)",background:meta.connected?"var(--grb)":"var(--glass)",border:`1px solid ${meta.connected?"rgba(45,212,164,0.16)":"var(--b)"}`}}>
            {meta.connected?<Dot />:<span style={{width:6,height:6,borderRadius:"50%",background:"var(--t3)",display:"inline-block",flexShrink:0}} />}
            <span style={{fontSize:11,color:meta.connected?"var(--gr)":"var(--t3)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{meta.connected?`Meta · ${meta.accountName||"Live"}`:"Meta not connected"}</span>
          </div>
        </div>}

        <nav style={{flex:1,padding:"0.6rem 0"}}>
          {NAV.map(item=><button key={item.id} onClick={()=>setPage(item.id)} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"10px 15px",background:page===item.id?"var(--gb)":"transparent",border:"none",cursor:"pointer",color:page===item.id?"var(--gold)":"var(--t3)",fontSize:13,textAlign:"left",borderLeft:`2px solid ${page===item.id?"var(--gold)":"transparent"}`,transition:"all 0.15s"}}>
            <i className={`ti ${item.icon}`} style={{fontSize:16,flexShrink:0}} />
            {sidebarOpen&&<span style={{whiteSpace:"nowrap"}}>{item.label}</span>}
          </button>)}
        </nav>

        {sidebarOpen&&trial.status==="trial"&&<div style={{padding:"10px 12px",borderTop:"1px solid var(--b)"}}>
          <div style={{padding:"10px 12px",background:"var(--gb)",borderRadius:"var(--r)",border:"1px solid rgba(200,168,75,0.15)"}}>
            <div style={{fontSize:11,color:"var(--gold2)",fontWeight:500,marginBottom:4}}>{trial.daysLeft} day{trial.daysLeft!==1?"s":""} left in trial</div>
            <button onClick={handleUpgrade} style={{fontSize:11,color:"var(--gold)",background:"none",border:"none",cursor:"pointer",padding:0,textDecoration:"underline"}}>Upgrade · $20/mo →</button>
          </div>
        </div>}

        <div style={{padding:"0.75rem",borderTop:"1px solid var(--b)"}}>
          <button onClick={()=>setSidebarOpen(o=>!o)} style={{width:"100%",display:"flex",alignItems:"center",justifyContent:sidebarOpen?"flex-end":"center",padding:7,background:"transparent",border:"none",cursor:"pointer",color:"var(--t3)"}}>
            <i className={`ti ${sidebarOpen?"ti-layout-sidebar-left-collapse":"ti-layout-sidebar-left-expand"}`} style={{fontSize:16}} />
          </button>
        </div>
      </div>

      {/* Main */}
      <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden",minWidth:0}}>
        <TrialBanner trial={trial} onUpgrade={handleUpgrade} />
        <header style={{background:"var(--bg2)",borderBottom:"1px solid var(--b)",padding:"0 1.5rem",height:62,display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0}}>
          <span style={{fontSize:13,color:"var(--t2)"}}>{NAV.find(n=>n.id===page)?.label}</span>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            {trial.status==="trial"&&<Tag color="gold"><i className="ti ti-clock" style={{fontSize:11}} />{trial.daysLeft}d trial</Tag>}
            {trial.status==="paid"&&<Tag color="green"><Dot />Pro</Tag>}
            <Btn size="sm" onClick={()=>setPage("create")}><i className="ti ti-plus" style={{fontSize:12}} />New Campaign</Btn>
            <div onClick={()=>setPage("settings")} style={{width:32,height:32,borderRadius:"50%",background:"linear-gradient(135deg,var(--gold),var(--gold2))",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}><i className="ti ti-user" style={{fontSize:14,color:"#08080f"}} /></div>
          </div>
        </header>
        <main style={{flex:1,overflow:"auto",padding:"2rem"}}>{pages[page]}</main>
      </div>
    </div>
  );
}
