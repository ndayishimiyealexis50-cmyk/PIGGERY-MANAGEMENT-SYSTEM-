import React, { useState } from "react";
import { C, S } from "../styles/theme";
import { uid } from "../utils/helpers";
import {
  getWAConfig,
  getWorkerWAContacts,
  sendWhatsAppToNumber,
  setWAConfig,
  setWorkerWAContacts,
} from "../utils/whatsapp";
import { safeSubmit } from "../utils/safeSubmit";

const toDay = () => new Date().toISOString().slice(0,10);
function Settings({ pigs = [], isAdmin = false, setPage }){
  const saved=getWAConfig();
  const [phone,setPhone]=useState(saved.phone||"");
  const [apikey,setApikey]=useState(saved.apikey||"");
  const [enabled,setEnabled]=useState(!!saved.enabled);
  const [prefs,setPrefs]=useState({
    onSickPig:    saved.onSickPig    !==false,
    onDeath:      saved.onDeath      !==false,
    onSale:       saved.onSale       !==false,
    onLowStock:   saved.onLowStock   !==false,
    onFarrowingSoon: saved.onFarrowingSoon!==false,
    onLoss:       saved.onLoss       !==false,
  });
  const [saving,setSaving]=useState(false);
  const [testStatus,setTestStatus]=useState("");
  const [testing,setTesting]=useState(false);

  async function save(){
    const config={phone:phone.trim(),apikey:apikey.trim(),enabled,...prefs};
    await safeSubmit(()=>setWAConfig(config),{
      requestKey:`settings:${JSON.stringify(config)}`,
      onSavingChange:setSaving,
    });
  }

  async function test(){
    setTesting(true);setTestStatus("");
    const phone2=phone.trim();const apikey2=apikey.trim();
    if(!phone2||!apikey2){setTestStatus("❌ Enter phone and API key first.");setTesting(false);return;}
    const msg=`🐷 FarmIQ Test Alert!\nFarm: ${pigs.filter(p=>p.status==="active").length} active pigs\nDate: ${toDay()}\nWhatsApp alerts are working!`;
    const url=`https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone2)}&text=${encodeURIComponent(msg)}&apikey=${encodeURIComponent(apikey2)}`;
    try{
      await fetch(url,{method:"GET",mode:"no-cors"});
      setTestStatus("📨 Test message sent! Check your WhatsApp. (If it doesn't arrive, verify your phone number and API key.)");
    }catch(e){
      setTestStatus("❌ Failed: "+e.message);
    }
    setTesting(false);
  }

  const alertOptions=[
    {key:"onSickPig",    icon:"🏥", label:"Sick pig reported in daily log"},
    {key:"onDeath",      icon:"💀", label:"Pig death recorded"},
    {key:"onSale",       icon:"💰", label:"Pig sale completed"},
    {key:"onLowStock",   icon:"📦", label:"Feed/stock falls below minimum"},
    {key:"onFarrowingSoon",icon:"🐖",label:"Sow due to farrow within 7 days"},
    {key:"onLoss",       icon:"📉", label:"Farm running at a financial loss"},
  ];

  return(<div className="fade-in">
    {isAdmin && (
      <div style={{display:"flex",justifyContent:"flex-end",marginBottom:12}}>
        <button type="button" onClick={() => setPage?.('migrate')} style={S.btn(C.accent)}>
          🔄 Migrate Data
        </button>
      </div>
    )}
    <div style={S.h1}>📱 WhatsApp Alerts</div>
    <div style={S.sub}>Get real-time farm alerts on WhatsApp via CallMeBot (free service)</div>

    {/* Setup guide */}
    <div style={{...S.card,background:C.surface,border:"1px solid " + C.border,marginBottom:14}}>
      <div style={{fontSize:13,fontWeight:700,color:"#128C7E",marginBottom:8}}>📋 How to Set Up (One-time)</div>
      <div style={{fontSize:12,color:C.muted,lineHeight:1.8}}>
        <b>1.</b> Open WhatsApp and send this message to <b>+34 644 65 00 63</b>:<br/>
        <span style={{fontFamily:"monospace",background:C.elevated,padding:"2px 7px",borderRadius:4,display:"inline-block",margin:"4px 0",color:C.text}}>I allow callmebot to send me messages</span><br/>
        <b>2.</b> You will receive a reply with your personal <b>API key</b>.<br/>
        <b>3.</b> Enter your WhatsApp phone number (with country code, e.g. <b>+250788123456</b>) and the API key below.<br/>
        <b>4.</b> Click "Save" then "Send Test Message" to verify.
      </div>
      <a href="https://www.callmebot.com/blog/free-api-whatsapp-messages/" target="_blank" rel="noreferrer"
        style={{fontSize:11,color:"#128C7E",display:"inline-block",marginTop:8,textDecoration:"underline"}}>
        📖 Full CallMeBot documentation →
      </a>
    </div>

    {/* Config form */}
    <div style={S.card}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
        <div style={{fontSize:13,fontWeight:700,color:C.text}}>⚙️ Configuration</div>
        <label style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer"}}>
          <span style={{fontSize:12,color:enabled?C.accent:C.muted,fontWeight:600}}>{enabled?"🟢 Enabled":"⚪ Disabled"}</span>
          <div onClick={()=>setEnabled(p=>!p)} style={{width:40,height:22,borderRadius:11,background:enabled?C.accent:"#cbd5e1",position:"relative",cursor:"pointer",transition:"background .2s",flexShrink:0}}>
            <div style={{position:"absolute",top:3,left:enabled?21:3,width:16,height:16,borderRadius:"50%",background:"#fff",transition:"left .2s",boxShadow:"0 1px 4px rgba(0,0,0,.2)"}}/>
          </div>
        </label>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12,marginBottom:14}}>
        <div>
          <label style={S.lbl}>📞 WhatsApp Phone (with country code)</label>
          <input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+250788123456" style={S.inp}/>
        </div>
        <div>
          <label style={S.lbl}>🔑 CallMeBot API Key</label>
          <input value={apikey} onChange={e=>setApikey(e.target.value)} placeholder="1234567" type="password" style={S.inp}/>
        </div>
      </div>
      <div style={{display:"flex",gap:9}}>
        <button onClick={save} disabled={saving} style={{...S.btn(C.accent),flex:1}}>{saving?"Saving...":"💾 Save Settings"}</button>
        <button onClick={test} disabled={testing} style={{...S.btn("#128C7E")}}>
          {testing?<><span className="spin" style={{...S.loader,borderTopColor:"#fff"}}/>Testing…</>:"📨 Send Test Message"}
        </button>
      </div>
      {testStatus&&<div style={{marginTop:10,padding:"8px 12px",background:"var(--primary-soft)",border:"1px solid var(--primary-soft)",borderRadius:7,fontSize:12,color:C.muted,lineHeight:1.6}}>{testStatus}</div>}
    </div>

    {/* Alert preferences */}
    <div style={S.card}>
      <div style={{fontSize:13,fontWeight:700,color:C.text,marginBottom:12}}>🔔 Alert Preferences</div>
      <div style={{fontSize:11,color:C.faint,marginBottom:12}}>Choose which events trigger a WhatsApp message:</div>
      {alertOptions.map(({key,icon,label})=>(
        <div key={key} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"9px 12px",background:prefs[key]?"var(--primary-soft)":C.elevated,borderRadius:8,marginBottom:7,border:"1px solid "+(prefs[key]?"rgba(22,163,74,.2)":C.border)}}>
          <span style={{fontSize:13,color:C.text}}>{icon} {label}</span>
          <div onClick={()=>setPrefs(p=>({...p,[key]:!p[key]}))} style={{width:36,height:20,borderRadius:10,background:prefs[key]?C.accent:"#cbd5e1",position:"relative",cursor:"pointer",transition:"background .2s",flexShrink:0}}>
            <div style={{position:"absolute",top:2,left:prefs[key]?18:2,width:16,height:16,borderRadius:"50%",background:"#fff",transition:"left .2s",boxShadow:"0 1px 3px rgba(0,0,0,.2)"}}/>
          </div>
        </div>
      ))}
      <button onClick={save} disabled={saving} style={{...S.btn(C.accent),marginTop:4,width:"100%"}}>{saving?"Saving...":"💾 Save Preferences"}</button>
    </div>

    {/* Status */}
    <div style={{...S.card,background:enabled&&phone&&apikey?"var(--primary-soft)":"rgba(245,158,11,.04)",border:"1px solid "+(enabled&&phone&&apikey?"rgba(22,163,74,.25)":"rgba(245,158,11,.3)")}}>
      <div style={{fontSize:12,color:C.muted}}>
        <b>Status:</b> {enabled&&phone&&apikey?"✅ WhatsApp alerts are active. FarmIQ will send you messages for selected events.":"⚠️ WhatsApp alerts are inactive. "+(!phone?"Enter your phone number. ":"")+(!apikey?"Enter your API key. ":"")+(!enabled?"Toggle 'Enabled' above. ":"")}
      </div>
    </div>

    {/* Worker WhatsApp Contacts */}
    <WorkerWAContacts/>
  </div>);
}

function WorkerWAContacts(){
  const [contacts,setContacts]=useState(()=>getWorkerWAContacts());
  const [newName,setNewName]=useState("");
  const [newPhone,setNewPhone]=useState("");
  const [newApiKey,setNewApiKey]=useState("");
  const [broadcastMsg,setBroadcastMsg]=useState("");
  const [sending,setSending]=useState(false);
  const [sendStatus,setSendStatus]=useState("");
  const [showAdd,setShowAdd]=useState(false);

  function addContact(){
    if(!newName.trim()||!newPhone.trim()||!newApiKey.trim())return;
    const updated=[...contacts,{id:uid(),name:newName.trim(),phone:newPhone.trim(),apikey:newApiKey.trim()}];
    setContacts(updated);setWorkerWAContacts(updated);
    setNewName("");setNewPhone("");setNewApiKey("");setShowAdd(false);
  }
  function removeContact(id){
    const updated=contacts.filter(c=>c.id!==id);
    setContacts(updated);setWorkerWAContacts(updated);
  }

  async function broadcast(){
    if(!broadcastMsg.trim()||contacts.length===0)return;
    setSending(true);setSendStatus("");
    const msg=`📢 FarmIQ — ${toDay()}\n${broadcastMsg.trim()}`;
    let sent=0;
    for(const c of contacts){
      const ok=await sendWhatsAppToNumber(c.phone,c.apikey,msg);
      if(ok)sent++;
      await new Promise(r=>setTimeout(r,300));
    }
    setSendStatus(`✅ Message sent to ${sent}/${contacts.length} worker(s). Check their WhatsApp.`);
    setBroadcastMsg("");
    setSending(false);
    setTimeout(()=>setSendStatus(""),6000);
  }

  return(<>
    <div style={S.card}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
        <div style={{fontSize:13,fontWeight:700,color:C.text}}>👷 Worker WhatsApp Contacts</div>
        <button onClick={()=>setShowAdd(p=>!p)} style={{...S.btn(C.accent),padding:"5px 12px",fontSize:11}}>
          {showAdd?"✕ Cancel":"➕ Add Worker"}
        </button>
      </div>
      <div style={{fontSize:11,color:C.faint,marginBottom:10}}>
        Each worker must activate CallMeBot once (send <span style={{fontFamily:"monospace",background:C.elevated,padding:"1px 5px",borderRadius:3}}>I allow callmebot to send me messages</span> to <b>+34 644 65 00 63</b>) to get their API key.
      </div>

      {showAdd&&<div style={{background:C.accentSoft,border:"1px solid "+C.border,borderRadius:9,padding:12,marginBottom:12}}>
        <div style={{fontSize:12,fontWeight:700,color:C.accent,marginBottom:10}}>➕ Add Worker Contact</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:9,marginBottom:9}}>
          <div>
            <label style={S.lbl}>Worker Name</label>
            <input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="e.g. Jean Pierre" style={S.inp}/>
          </div>
          <div>
            <label style={S.lbl}>📞 WhatsApp Phone</label>
            <input value={newPhone} onChange={e=>setNewPhone(e.target.value)} placeholder="+250788123456" style={S.inp}/>
          </div>
        </div>
        <div style={{marginBottom:9}}>
          <label style={S.lbl}>🔑 Worker's CallMeBot API Key</label>
          <input value={newApiKey} onChange={e=>setNewApiKey(e.target.value)} placeholder="Worker's personal API key from CallMeBot" style={S.inp}/>
        </div>
        <button onClick={addContact} disabled={!newName||!newPhone||!newApiKey} style={{...S.btn(C.accent),width:"100%"}}>
          💾 Save Worker Contact
        </button>
      </div>}

      {contacts.length===0&&!showAdd&&<div style={{color:C.faint,fontSize:13,textAlign:"center",padding:"10px 0"}}>No worker contacts yet. Add workers above.</div>}
      {contacts.map(c=>(
        <div key={c.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"9px 12px",background:C.elevated,borderRadius:8,marginBottom:7,border:"1px solid "+C.border}}>
          <div>
            <div style={{fontWeight:600,fontSize:13,color:C.text}}>👤 {c.name}</div>
            <div style={{fontSize:11,color:C.faint}}>{c.phone}</div>
          </div>
          <button onClick={()=>removeContact(c.id)} style={{...S.btn(C.red),padding:"4px 10px",fontSize:11}}>Remove</button>
        </div>
      ))}
    </div>

    <div style={{...S.card,background:C.accentSoft}}>
      <div style={{fontSize:13,fontWeight:700,color:C.accent,marginBottom:6}}>📢 Send Message to Workers</div>
      <div style={{fontSize:11,color:C.faint,marginBottom:12}}>
        Type a message and send it directly to all {contacts.length} worker(s) via WhatsApp.
      </div>
      <textarea
        value={broadcastMsg}
        onChange={e=>setBroadcastMsg(e.target.value)}
        placeholder="Type your message to workers here…\ne.g. Please check pigs in pen 3 today. Make sure feeding is done by 8am."
        rows={4}
        style={{...S.inp,resize:"vertical",lineHeight:1.6,marginBottom:10}}
      />
      <button
        onClick={broadcast}
        disabled={sending||!broadcastMsg.trim()||contacts.length===0}
        style={{...S.btn("#128C7E"),width:"100%",opacity:(sending||!broadcastMsg.trim()||contacts.length===0)?0.6:1}}
      >
        {sending
          ?<><span className="spin" style={{...S.loader,borderTopColor:"#fff"}}/>Sending to {contacts.length} worker(s)…</>
          :`📱 Send to ${contacts.length} Worker(s)`
        }
      </button>
      {contacts.length===0&&<div style={{marginTop:8,fontSize:11,color:C.amber,textAlign:"center"}}>⚠️ Add worker contacts above first.</div>}
      {sendStatus&&<div style={{marginTop:10,padding:"8px 12px",background:C.accentSoft,border:"1px solid "+C.border,borderRadius:7,fontSize:12,color:C.accent}}>{sendStatus}</div>}
    </div>
  </>);
}

export default Settings;
