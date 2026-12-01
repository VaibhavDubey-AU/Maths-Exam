'use client';
import {useEffect,useState} from 'react';
import {sb} from '@/lib/db';
const D={A:[2,.5],B:[3.5,.875],C:[5,0]};
export default function Admin(){
  const [ok,setOk]=useState(null),[title,setTitle]=useState(''),[mins,setMins]=useState(180),[pub,setPub]=useState(true),[js,setJs]=useState(''),[msg,setMsg]=useState(''),[tests,setTests]=useState([]);
  const load=()=>sb.from('tests').select('id,title,published').order('id',{ascending:false}).then(({data})=>setTests(data||[]));
  useEffect(()=>{sb.auth.getUser().then(({data})=>data.user?sb.from('profiles').select('role').eq('id',data.user.id).single().then(({data})=>{setOk(data?.role==='admin');load()}):setOk(false))},[]);
  const imp=async()=>{
    try{
      const arr=JSON.parse(js);
      const {data:t,error}=await sb.from('tests').insert({title,minutes:+mins,published:pub}).select().single();if(error)throw error;
      const {data:qs,error:e2}=await sb.from('questions').insert(arr.map((x,k)=>{const p=(x.part||'A').toUpperCase(),d=D[p]||[1,0];
        return{test_id:t.id,n:k+1,part:p,topic:x.topic||null,q:x.q,options:x.options,multi:x.answer.length>1,marks:x.marks??d[0],neg:x.neg??d[1]}})).select('id,n');if(e2)throw e2;
      const {error:e3}=await sb.from('answer_keys').insert(qs.map(r=>({question_id:r.id,answer:arr[r.n-1].answer,sol:arr[r.n-1].sol||null})));if(e3)throw e3;
      setMsg('Imported '+qs.length+' questions.');load();
    }catch(e){setMsg('Error: '+(e.message||e))}
  };
  const toggle=async t=>{await sb.from('tests').update({published:!t.published}).eq('id',t.id);load()};
  const del=async t=>{if(confirm('Delete "'+t.title+'"?')){await sb.from('tests').delete().eq('id',t.id);load()}};
  if(ok===null)return <p>Loading…</p>;if(!ok)return <p>Admins only. <a href="/">Back</a></p>;
  return(<div><h1>Admin</h1>
    <div className="card"><h2>Import a test</h2>
      <input placeholder="Test title" value={title} onChange={e=>setTitle(e.target.value)}/>
      <input type="number" value={mins} onChange={e=>setMins(e.target.value)}/>
      <label><input type="checkbox" style={{width:'auto'}} checked={pub} onChange={e=>setPub(e.target.checked)}/> Publish immediately</label>
      <textarea placeholder="Paste questions JSON" value={js} onChange={e=>setJs(e.target.value)}/>
      <input type="file" accept=".json" onChange={e=>e.target.files[0]?.text().then(setJs)}/>
      <button className="p" onClick={imp}>Import</button><p className="mu">{msg}</p></div>
    {tests.map(t=><div className="card row" key={t.id}><b>{t.title}</b><span className="sp"/><button onClick={()=>toggle(t)}>{t.published?'Unpublish':'Publish'}</button><button onClick={()=>del(t)}>Delete</button></div>)}
    <a href="/">Back</a></div>);
}
