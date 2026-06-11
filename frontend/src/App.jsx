import { useState, useEffect, useRef } from "react";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
         BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell } from "recharts";

const C = {
  bg:"#0A0E1A", panel:"#111827", panel2:"#0d1120", border:"#1F2937",
  acc:"#6366F1", acc2:"#818CF8", green:"#10B981", yellow:"#F59E0B",
  red:"#EF4444", text:"#F1F5F9", sub:"#94A3B8", muted:"#475569",
};
const API = "/api";

// ── Helpers ───────────────────────────────────────────────────────────────────
function scoreColor(s) { return s>=80?C.green:s>=60?C.acc:s>=40?C.yellow:C.red; }
function scoreLabel(s) { return s>=80?"Excellent":s>=60?"Good":s>=40?"Average":"Poor"; }
function Badge({text,color=C.acc,size=11}){
  return <span style={{background:color+"22",color,border:`1px solid ${color}44`,borderRadius:20,padding:"2px 9px",fontSize:size,fontWeight:700,whiteSpace:"nowrap"}}>{text}</span>;
}
function Panel({title,children,style={}}){
  return <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:14,padding:"20px 22px",...style}}>
    {title&&<div style={{fontSize:11,fontWeight:700,color:C.sub,marginBottom:14,letterSpacing:"0.07em",textTransform:"uppercase"}}>{title}</div>}
    {children}
  </div>;
}
function ScoreRing({score,size=100}){
  const r=40, circ=2*Math.PI*r, pct=score/100;
  const col=scoreColor(score);
  return <svg width={size} height={size} viewBox="0 0 100 100">
    <circle cx="50" cy="50" r={r} fill="none" stroke={C.border} strokeWidth="8"/>
    <circle cx="50" cy="50" r={r} fill="none" stroke={col} strokeWidth="8"
      strokeDasharray={`${circ*pct} ${circ*(1-pct)}`}
      strokeLinecap="round" transform="rotate(-90 50 50)" style={{transition:"stroke-dasharray 0.8s ease"}}/>
    <text x="50" y="46" textAnchor="middle" fill={col} fontSize="18" fontWeight="800" fontFamily="monospace">{score}</text>
    <text x="50" y="60" textAnchor="middle" fill={C.muted} fontSize="9">{scoreLabel(score)}</text>
  </svg>;
}

// ── Upload Form ───────────────────────────────────────────────────────────────
function UploadForm({onResult,onSwitch}){
  const [form,setF]=useState({name:"",email:"",phone:"",position:"Data Scientist"});
  const [file,setFile]=useState(null);
  const [loading,setL]=useState(false);
  const [error,setE]=useState("");
  const [dragOver,setDO]=useState(false);
  const inp=useRef();
  const F=(k,v)=>setF(p=>({...p,[k]:v}));
  const inputS={background:C.panel2,border:`1px solid ${C.border}`,borderRadius:8,padding:"9px 12px",color:C.text,fontSize:13,width:"100%",outline:"none",boxSizing:"border-box"};
  const lblS={fontSize:11,color:C.sub,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.06em",marginBottom:4,display:"block"};

  async function submit(){
    if(!form.name||!form.email||!file){setE("Name, email and resume file are required.");return;}
    setL(true);setE("");
    const fd=new FormData();
    fd.append("name",form.name);fd.append("email",form.email);
    fd.append("phone",form.phone);fd.append("position",form.position);
    fd.append("file",file);
    try{
      const r=await fetch(`${API}/candidates/upload`,{method:"POST",body:fd});
      if(!r.ok){const e=await r.json();throw new Error(e.detail||"Upload failed");}
      const data=await r.json();
      onResult(data);
    }catch(e){setE(e.message);}
    finally{setL(false);}
  }

  return <div style={{display:"flex",flexDirection:"column",gap:14}}>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
      {[["Full Name","name","text","e.g. Abhishek Singh"],
        ["Email","email","email","e.g. abc@gmail.com"],
        ["Phone (optional)","phone","text","e.g. +91 9876543210"],
        ["Applying For","position","text","Data Scientist"]
      ].map(([lbl,key,type,ph])=>(
        <div key={key}><label style={lblS}>{lbl}</label>
          <input type={type} placeholder={ph} value={form[key]} onChange={e=>F(key,e.target.value)} style={inputS}/>
        </div>
      ))}
    </div>
    {/* Drop zone */}
    <div onDragOver={e=>{e.preventDefault();setDO(true);}} onDragLeave={()=>setDO(false)}
      onDrop={e=>{e.preventDefault();setDO(false);const f=e.dataTransfer.files[0];if(f)setFile(f);}}
      onClick={()=>inp.current.click()}
      style={{border:`2px dashed ${dragOver?C.acc:file?C.green:C.border}`,borderRadius:12,padding:"28px",
        textAlign:"center",cursor:"pointer",background:dragOver?C.acc+"11":C.panel2,transition:"all 0.2s"}}>
      <input ref={inp} type="file" accept=".pdf,.txt" style={{display:"none"}} onChange={e=>setFile(e.target.files[0])}/>
      <div style={{fontSize:28,marginBottom:8}}>{file?"📄":"📂"}</div>
      <div style={{fontSize:13,color:file?C.green:C.sub,fontWeight:600}}>
        {file?file.name:"Drop resume here or click to upload"}
      </div>
      <div style={{fontSize:11,color:C.muted,marginTop:4}}>PDF or TXT • Max 5MB</div>
    </div>
    {error&&<div style={{padding:"8px 12px",background:C.red+"22",border:`1px solid ${C.red}44`,borderRadius:8,fontSize:12,color:C.red}}>{error}</div>}
    <button onClick={submit} disabled={loading}
      style={{padding:"12px",background:loading?C.muted:`linear-gradient(135deg,${C.acc},${C.acc2})`,
        border:"none",borderRadius:9,color:"#fff",fontSize:14,fontWeight:700,cursor:loading?"not-allowed":"pointer"}}>
      {loading?"⏳ Analyzing Resume…":"🚀 Analyze & Score Resume"}
    </button>
    <div style={{textAlign:"center"}}>
      <span style={{fontSize:12,color:C.muted}}>Just want to paste text? </span>
      <button onClick={onSwitch} style={{background:"none",border:"none",color:C.acc2,fontSize:12,cursor:"pointer",fontWeight:600}}>
        Use Text Mode →
      </button>
    </div>
  </div>;
}

// ── Text Paste Form ───────────────────────────────────────────────────────────
function TextForm({onResult,onSwitch}){
  const [text,setText]=useState("");
  const [loading,setL]=useState(false);
  const [error,setE]=useState("");

  async function submit(){
    if(text.trim().length<50){setE("Please paste at least 50 characters of resume text.");return;}
    setL(true);setE("");
    try{
      const r=await fetch(`${API}/candidates/review-text`,{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({text})
      });
      if(!r.ok)throw new Error("Analysis failed");
      onResult(await r.json());
    }catch(e){setE(e.message);}
    finally{setL(false);}
  }

  return <div style={{display:"flex",flexDirection:"column",gap:12}}>
    <textarea value={text} onChange={e=>setText(e.target.value)} rows={12}
      placeholder="Paste your entire resume text here...&#10;&#10;Include: Summary, Skills, Experience, Education, Projects, Certifications..."
      style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:10,padding:"12px 14px",
        color:C.text,fontSize:13,resize:"vertical",outline:"none",fontFamily:"inherit",lineHeight:1.6}}/>
    <div style={{fontSize:11,color:C.muted,textAlign:"right"}}>{text.length} characters</div>
    {error&&<div style={{padding:"8px 12px",background:C.red+"22",border:`1px solid ${C.red}44`,borderRadius:8,fontSize:12,color:C.red}}>{error}</div>}
    <button onClick={submit} disabled={loading||text.length<50}
      style={{padding:"12px",background:loading?C.muted:`linear-gradient(135deg,${C.acc},${C.acc2})`,
        border:"none",borderRadius:9,color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer"}}>
      {loading?"⏳ Analyzing…":"⚡ Analyze ATS Score"}
    </button>
    <button onClick={onSwitch} style={{background:"none",border:"none",color:C.acc2,fontSize:12,cursor:"pointer"}}>
      ← Upload File Instead
    </button>
  </div>;
}

// ── Result View ───────────────────────────────────────────────────────────────
function ResultView({result,onBack,onSave}){
  const radarData=[
    {subject:"Skills",   value:result.skill_score||0},
    {subject:"Experience",value:result.experience_score||0},
    {subject:"Education",value:result.education_score||0},
    {subject:"Complete", value:result.completeness_score||0},
    {subject:"ATS Fit",  value:result.ats_score||0},
  ];
  const sc=result.ats_score||0;
  const col=scoreColor(sc);

  return <div style={{display:"flex",flexDirection:"column",gap:18}}>
    {/* Top bar */}
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10}}>
      <div>
        <div style={{fontSize:20,fontWeight:800,color:C.text}}>{result.name||"Resume Analysis"}</div>
        <div style={{fontSize:12,color:C.muted}}>{result.email||""}</div>
      </div>
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
        <Badge text={`📚 ${result.education_level||"N/A"}`} color={C.acc}/>
        <Badge text={`💼 ${result.years_experience||0} yrs exp`} color={C.yellow}/>
        {result.has_github&&<Badge text="🔗 GitHub" color={C.green}/>}
        {result.has_linkedin&&<Badge text="💼 LinkedIn" color={C.acc2}/>}
        <button onClick={onBack} style={{padding:"6px 14px",background:"transparent",border:`1px solid ${C.border}`,borderRadius:8,color:C.sub,fontSize:12,cursor:"pointer"}}>← Back</button>
      </div>
    </div>

    {/* Score cards */}
    <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10}}>
      {[
        ["ATS Score",     sc,                         "Overall"],
        ["Skills",        result.skill_score||0,       `${(result.skills_found||[]).length} found`],
        ["Experience",    result.experience_score||0,  `${result.years_experience||0} years`],
        ["Education",     result.education_score||0,   result.education_level||"N/A"],
        ["Completeness",  result.completeness_score||0,"Sections"],
      ].map(([lbl,val,sub])=>(
        <Panel key={lbl} style={{textAlign:"center",padding:"14px 10px"}}>
          <div style={{fontSize:10,color:C.muted,marginBottom:6,textTransform:"uppercase",letterSpacing:"0.06em"}}>{lbl}</div>
          <div style={{fontSize:28,fontWeight:900,fontFamily:"monospace",color:scoreColor(val)}}>{Math.round(val)}</div>
          <div style={{fontSize:10,color:C.muted,marginTop:2}}>{sub}</div>
        </Panel>
      ))}
    </div>

    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18}}>
      {/* Radar */}
      <Panel title="Score Breakdown">
        <ResponsiveContainer width="100%" height={200}>
          <RadarChart data={radarData}>
            <PolarGrid stroke={C.border}/>
            <PolarAngleAxis dataKey="subject" tick={{fill:C.sub,fontSize:11}}/>
            <Radar dataKey="value" stroke={C.acc} fill={C.acc} fillOpacity={0.25} strokeWidth={2}/>
          </RadarChart>
        </ResponsiveContainer>
      </Panel>

      {/* Skills found */}
      <Panel title={`Skills Found (${(result.skills_found||[]).length})`}>
        <div style={{display:"flex",flexWrap:"wrap",gap:5,maxHeight:200,overflowY:"auto"}}>
          {(result.skills_found||[]).map(s=>(
            <span key={s} style={{background:C.acc+"22",color:C.acc2,border:`1px solid ${C.acc}33`,
              borderRadius:16,padding:"3px 10px",fontSize:11,fontWeight:600}}>{s}</span>
          ))}
          {(result.missing_keywords||[]).map(s=>(
            <span key={s} style={{background:C.red+"11",color:C.muted,border:`1px solid ${C.red}22`,
              borderRadius:16,padding:"3px 10px",fontSize:11,textDecoration:"line-through"}}>{s}</span>
          ))}
        </div>
      </Panel>
    </div>

    {/* Strengths & Weaknesses */}
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18}}>
      <Panel title="✅ Strengths">
        {(result.strengths||[]).length===0?<div style={{color:C.muted,fontSize:12}}>No strengths detected.</div>:
          (result.strengths||[]).map((s,i)=>(
          <div key={i} style={{display:"flex",gap:8,padding:"7px 0",borderBottom:`1px solid ${C.border}`,fontSize:13,color:C.text,lineHeight:1.5}}>
            <span style={{color:C.green,flexShrink:0}}>✓</span>{s}
          </div>
        ))}
      </Panel>
      <Panel title="⚠ Weaknesses">
        {(result.weaknesses||[]).length===0?<div style={{color:C.muted,fontSize:12}}>No major weaknesses found!</div>:
          (result.weaknesses||[]).map((w,i)=>(
          <div key={i} style={{display:"flex",gap:8,padding:"7px 0",borderBottom:`1px solid ${C.border}`,fontSize:13,color:C.text,lineHeight:1.5}}>
            <span style={{color:C.red,flexShrink:0}}>✗</span>{w}
          </div>
        ))}
      </Panel>
    </div>

    {/* Suggestions */}
    <Panel title="💡 How to Improve Your ATS Score">
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
        {(result.suggestions||[]).map((s,i)=>(
          <div key={i} style={{display:"flex",gap:10,padding:"10px 12px",background:C.panel2,borderRadius:9,border:`1px solid ${C.border}`,fontSize:12,color:C.text,lineHeight:1.55,alignItems:"flex-start"}}>
            <span style={{color:C.yellow,fontSize:14,flexShrink:0,marginTop:1}}>→</span>{s}
          </div>
        ))}
      </div>
    </Panel>

    {onSave&&<button onClick={()=>onSave(result)} style={{padding:"12px",background:`linear-gradient(135deg,${C.green},#059669)`,border:"none",borderRadius:9,color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer"}}>
      💾 Save to HR Dashboard
    </button>}
  </div>;
}

// ── HR Dashboard ──────────────────────────────────────────────────────────────
function Dashboard(){
  const [candidates,setCandidates]=useState([]);
  const [stats,setStats]=useState(null);
  const [loading,setL]=useState(true);
  const [selected,setSelected]=useState(null);
  const [filter,setFilter]=useState({status:"",minScore:""});

  async function load(){
    setL(true);
    try{
      const params=new URLSearchParams();
      if(filter.status) params.append("status",filter.status);
      if(filter.minScore) params.append("min_score",filter.minScore);
      const [cr,sr]=await Promise.all([
        fetch(`${API}/candidates/?${params}`).then(r=>r.json()),
        fetch(`${API}/candidates/stats`).then(r=>r.json())
      ]);
      setCandidates(cr.candidates||[]);
      setStats(sr);
    }catch(e){console.error(e);}
    finally{setL(false);}
  }

  useEffect(()=>{load();},[filter]);

  async function updateStatus(id,status){
    await fetch(`${API}/candidates/${id}/status`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status})});
    load();
  }
  async function deleteCandidate(id){
    if(!confirm("Delete this candidate?"))return;
    await fetch(`${API}/candidates/${id}`,{method:"DELETE"});
    load(); if(selected?.id===id)setSelected(null);
  }

  if(selected) return <div style={{display:"flex",flexDirection:"column",gap:0}}>
    <button onClick={()=>setSelected(null)} style={{alignSelf:"flex-start",marginBottom:16,padding:"7px 14px",background:"transparent",border:`1px solid ${C.border}`,borderRadius:8,color:C.sub,fontSize:12,cursor:"pointer"}}>← Back to Dashboard</button>
    <ResultView result={selected} onBack={()=>setSelected(null)}/>
  </div>;

  const scoreDistData=stats?[
    {name:"Excellent 80+",value:stats.score_distribution.excellent,fill:C.green},
    {name:"Good 60-80",   value:stats.score_distribution.good,     fill:C.acc},
    {name:"Average 40-60",value:stats.score_distribution.average,  fill:C.yellow},
    {name:"Poor <40",     value:stats.score_distribution.poor,      fill:C.red},
  ]:[];

  return <div style={{display:"flex",flexDirection:"column",gap:20}}>
    {/* Stats */}
    {stats&&<div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
      {[["Total Candidates",stats.total,C.acc],["Shortlisted",stats.shortlisted,C.green],
        ["Rejected",stats.rejected,C.red],["Avg ATS Score",stats.avg_score+"%",C.yellow]
      ].map(([l,v,col])=>(
        <Panel key={l} style={{textAlign:"center"}}>
          <div style={{fontSize:10,color:C.muted,textTransform:"uppercase",letterSpacing:"0.06em",marginBottom:6}}>{l}</div>
          <div style={{fontSize:28,fontWeight:800,fontFamily:"monospace",color:col}}>{v}</div>
        </Panel>
      ))}
    </div>}

    {/* Score dist chart */}
    {stats&&stats.total>0&&<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18}}>
      <Panel title="Score Distribution">
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={scoreDistData} barCategoryGap="30%">
            <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
            <XAxis dataKey="name" stroke={C.muted} tick={{fontSize:9}}/>
            <YAxis stroke={C.muted} tick={{fontSize:10}}/>
            <Tooltip contentStyle={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:8,fontSize:12}}/>
            <Bar dataKey="value" name="Candidates" radius={[4,4,0,0]}>
              {scoreDistData.map((e,i)=><Cell key={i} fill={e.fill}/>)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Panel>
      <Panel title="Top 5 Candidates">
        {(stats.top_candidates||[]).map((c,i)=>(
          <div key={c.id} onClick={()=>setSelected(c)} style={{display:"flex",alignItems:"center",gap:10,padding:"7px 10px",background:C.panel2,borderRadius:8,marginBottom:6,cursor:"pointer",border:`1px solid ${C.border}`}}>
            <span style={{fontSize:11,color:C.muted,width:16}}>{i+1}</span>
            <div style={{flex:1}}>
              <div style={{fontSize:13,fontWeight:600,color:C.text}}>{c.name}</div>
              <div style={{fontSize:10,color:C.muted}}>{c.position}</div>
            </div>
            <div style={{fontFamily:"monospace",fontWeight:700,color:scoreColor(c.ats_score)}}>{c.ats_score}</div>
          </div>
        ))}
      </Panel>
    </div>}

    {/* Filters */}
    <div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}>
      <select value={filter.status} onChange={e=>setFilter(p=>({...p,status:e.target.value}))}
        style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:8,padding:"7px 12px",color:C.text,fontSize:13,outline:"none"}}>
        <option value="">All Status</option>
        <option value="reviewed">Reviewed</option>
        <option value="shortlisted">Shortlisted</option>
        <option value="rejected">Rejected</option>
      </select>
      <select value={filter.minScore} onChange={e=>setFilter(p=>({...p,minScore:e.target.value}))}
        style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:8,padding:"7px 12px",color:C.text,fontSize:13,outline:"none"}}>
        <option value="">All Scores</option>
        <option value="80">80+ Excellent</option>
        <option value="60">60+ Good</option>
        <option value="40">40+ Average</option>
      </select>
      <button onClick={load} style={{padding:"7px 14px",background:C.acc+"33",border:`1px solid ${C.acc}44`,borderRadius:8,color:C.acc2,fontSize:12,cursor:"pointer",fontWeight:600}}>🔄 Refresh</button>
      <span style={{fontSize:12,color:C.muted,marginLeft:"auto"}}>{candidates.length} candidates</span>
    </div>

    {/* Table */}
    {loading?<div style={{textAlign:"center",padding:"40px",color:C.muted}}>Loading candidates…</div>:
    candidates.length===0?<div style={{textAlign:"center",padding:"60px",color:C.muted}}>
      <div style={{fontSize:32,marginBottom:12}}>📭</div>
      <div>No candidates yet. Upload resumes to get started.</div>
    </div>:
    <Panel>
      <div style={{overflowX:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
          <thead>
            <tr style={{borderBottom:`1px solid ${C.border}`}}>
              {["Rank","Name","Position","ATS Score","Skills","Exp","Education","Status","Actions"].map(h=>(
                <th key={h} style={{padding:"8px 12px",textAlign:"left",fontSize:10,color:C.muted,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.06em",whiteSpace:"nowrap"}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {candidates.map((c,i)=>(
              <tr key={c.id} style={{borderBottom:`1px solid ${C.border}22`,cursor:"pointer"}}
                onMouseEnter={e=>e.currentTarget.style.background=C.panel2}
                onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                <td style={{padding:"10px 12px",color:C.muted,fontFamily:"monospace"}}>{i+1}</td>
                <td style={{padding:"10px 12px"}} onClick={()=>setSelected(c)}>
                  <div style={{fontWeight:600,color:C.text}}>{c.name}</div>
                  <div style={{fontSize:11,color:C.muted}}>{c.email}</div>
                </td>
                <td style={{padding:"10px 12px",color:C.sub,fontSize:12}}>{c.position}</td>
                <td style={{padding:"10px 12px"}}>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <div style={{width:36,height:36,borderRadius:"50%",background:scoreColor(c.ats_score)+"22",border:`2px solid ${scoreColor(c.ats_score)}`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:12,color:scoreColor(c.ats_score),fontFamily:"monospace"}}>{Math.round(c.ats_score)}</div>
                    <Badge text={scoreLabel(c.ats_score)} color={scoreColor(c.ats_score)}/>
                  </div>
                </td>
                <td style={{padding:"10px 12px",color:C.acc2,fontFamily:"monospace",fontSize:12}}>{c.skills_found?.length||0} skills</td>
                <td style={{padding:"10px 12px",color:C.sub,fontSize:12}}>{c.years_experience||0} yrs</td>
                <td style={{padding:"10px 12px",fontSize:12,color:C.sub}}>{c.education_level}</td>
                <td style={{padding:"10px 12px"}}>
                  <select value={c.status} onChange={e=>{e.stopPropagation();updateStatus(c.id,e.target.value);}}
                    style={{background:C.panel2,border:`1px solid ${c.status==="shortlisted"?C.green:c.status==="rejected"?C.red:C.border}`,borderRadius:6,padding:"4px 8px",color:c.status==="shortlisted"?C.green:c.status==="rejected"?C.red:C.sub,fontSize:11,outline:"none",cursor:"pointer"}}>
                    <option value="reviewed">Reviewed</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </td>
                <td style={{padding:"10px 12px"}}>
                  <div style={{display:"flex",gap:6}}>
                    <button onClick={()=>setSelected(c)} style={{padding:"4px 10px",background:C.acc+"22",border:`1px solid ${C.acc}44`,borderRadius:6,color:C.acc2,fontSize:11,cursor:"pointer"}}>View</button>
                    <button onClick={()=>deleteCandidate(c.id)} style={{padding:"4px 10px",background:C.red+"22",border:`1px solid ${C.red}44`,borderRadius:6,color:C.red,fontSize:11,cursor:"pointer"}}>Del</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>}
  </div>;
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App(){
  const [tab,setTab]=useState("upload");
  const [mode,setMode]=useState("file"); // file | text
  const [result,setResult]=useState(null);
  const [apiOk,setApiOk]=useState(false);

  useEffect(()=>{
    fetch(`${API}/health`).then(r=>r.json()).then(()=>setApiOk(true)).catch(()=>{});
  },[]);

  const tabs=[
    {id:"upload",label:"📄 Analyze Resume"},
    {id:"dashboard",label:"👥 HR Dashboard"},
  ];

  function handleResult(r){setResult(r);setTab("result");}

  const tabS=id=>({padding:"9px 18px",border:"none",borderRadius:8,cursor:"pointer",fontSize:13,fontWeight:700,
    background:tab===id?`linear-gradient(135deg,${C.acc},${C.acc2})`:"transparent",
    color:tab===id?"#fff":C.sub,transition:"all 0.2s"});

  return <div style={{minHeight:"100vh",background:C.bg,color:C.text,fontFamily:"'Inter',system-ui,sans-serif",fontSize:14}}>
    {/* Header */}
    <div style={{borderBottom:`1px solid ${C.border}`,padding:"14px 28px",display:"flex",alignItems:"center",justifyContent:"space-between",background:C.panel2,position:"sticky",top:0,zIndex:50}}>
      <div style={{display:"flex",alignItems:"center",gap:12}}>
        <div style={{width:38,height:38,borderRadius:10,background:`linear-gradient(135deg,${C.acc},${C.green})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>🎯</div>
        <div>
          <div style={{fontWeight:800,fontSize:17,letterSpacing:"-0.02em"}}>CVFilter</div>
          <div style={{fontSize:11,color:C.muted}}>Data Science ATS Scorer & Resume Reviewer</div>
        </div>
      </div>
      <div style={{display:"flex",gap:6,alignItems:"center"}}>
        <Badge text="GBM Model" color={C.acc}/>
        <Badge text="ATS Optimized" color={C.green}/>
        <Badge text={apiOk?"🟢 Live":"🔴 Offline"} color={apiOk?C.green:C.red}/>
      </div>
    </div>

    {/* Tabs */}
    <div style={{padding:"10px 28px 0",display:"flex",gap:4,borderBottom:`1px solid ${C.border}`,background:C.panel2}}>
      {tabs.map(t=><button key={t.id} style={tabS(t.id)} onClick={()=>{setTab(t.id);setResult(null);}}>{t.label}</button>)}
      {result&&<button style={tabS("result")} onClick={()=>setTab("result")}>📊 Last Result</button>}
    </div>

    <div style={{padding:"24px 28px",maxWidth:1100,margin:"0 auto"}}>
      {tab==="upload"&&<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:24,alignItems:"start"}}>
        {/* Left: form */}
        <Panel title={mode==="file"?"Upload Resume PDF":"Paste Resume Text"}>
          {mode==="file"
            ?<UploadForm onResult={handleResult} onSwitch={()=>setMode("text")}/>
            :<TextForm  onResult={handleResult} onSwitch={()=>setMode("file")}/>}
        </Panel>
        {/* Right: info */}
        <div style={{display:"flex",flexDirection:"column",gap:16}}>
          <Panel title="What We Analyze">
            {[["🔍 ATS Keyword Match","Check if your resume has the right Data Science keywords that ATS systems look for"],
              ["💼 Skills Detection","Identify 40+ DS skills: Python, SQL, TensorFlow, NLP, MLOps and more"],
              ["📊 Score Breakdown","Get separate scores for Skills, Experience, Education, and Completeness"],
              ["✅ Strengths","Know what's already working well in your resume"],
              ["⚠ Weaknesses","Identify gaps that are hurting your ATS score"],
              ["💡 Improvement Tips","Get specific, actionable suggestions to boost your score"],
            ].map(([t,d])=>(
              <div key={t} style={{display:"flex",gap:10,padding:"8px 0",borderBottom:`1px solid ${C.border}22`,fontSize:13}}>
                <span style={{flexShrink:0}}>{t.split(" ")[0]}</span>
                <div><b style={{color:C.text}}>{t.slice(2)}</b><div style={{fontSize:11,color:C.muted,marginTop:2}}>{d}</div></div>
              </div>
            ))}
          </Panel>
          <Panel title="ATS Score Guide">
            {[[C.green,"80-100","Excellent — Ready to apply!"],
              [C.acc,  "60-79", "Good — Minor improvements needed"],
              [C.yellow,"40-59","Average — Several gaps to fill"],
              [C.red,  "0-39",  "Poor — Needs major work"],
            ].map(([col,range,lbl])=>(
              <div key={range} style={{display:"flex",alignItems:"center",gap:10,padding:"6px 0"}}>
                <div style={{width:10,height:10,borderRadius:"50%",background:col,flexShrink:0}}/>
                <span style={{fontFamily:"monospace",fontSize:12,color:col,width:50,fontWeight:700}}>{range}</span>
                <span style={{fontSize:12,color:C.sub}}>{lbl}</span>
              </div>
            ))}
          </Panel>
        </div>
      </div>}

      {tab==="result"&&result&&<ResultView result={result} onBack={()=>setTab("upload")}
        onSave={result.id?null:async(r)=>{
          // Text mode result — show message
          alert("Upload via file mode to save to HR Dashboard!");
        }}/>}

      {tab==="dashboard"&&<Dashboard/>}
    </div>

    <div style={{borderTop:`1px solid ${C.border}`,padding:"14px 28px",display:"flex",justifyContent:"space-between",fontSize:11,color:C.muted,marginTop:16}}>
      <span>CVFilter · Data Science ATS Scorer · Abhishek Singh, NIT Patna</span>
      <span>GradientBoosting · FastAPI · React · PostgreSQL · Render</span>
    </div>
  </div>;
}
