'use client';
import {useEffect,useRef,useState} from 'react';
import {useParams} from 'next/navigation';
import {sb} from '@/lib/db';
import M from '@/components/M';
export default function T(){
  const {id}=useParams();
  const [t,setT]=useState(),[qs,setQs]=useState([]),[att,setAtt]=useState(null),[a,setA]=useState({}),[i,setI]=useState(0),[left,setLeft]=useState(null),[res,setRes]=useState(null),[err,setErr]=useState('');
  const aRef=useRef(a);aRef.current=a;
  const endRef=useRef(0);
  const submit=async()=>{
    if(res)return;
    const {data,error}=await sb.rpc('finish_attempt',{p_attempt:att,p_ans:aRef.current});
    if(error)alert(error.message);else{setRes(data);try{localStorage.removeItem('ans_'+att)}catch{}}
  };
  useEffect(()=>{(async()=>{
    const {data:t}=await sb.from('tests').select('*').eq('id',id).single();
    const {data:q}=await sb.from('questions').select('*').eq('test_id',id).order('n');
    const {data:s,error}=await sb.rpc('start_attempt',{p_test:+id});
    if(error){setErr(error.message);return}
    endRef.current=Date.now()+s.seconds_left*1000;   // deadline comes from the server clock
    setT(t);setQs(q||[]);setAtt(s.attempt_id);setLeft(s.seconds_left);
    try{setA(JSON.parse(localStorage.getItem('ans_'+s.attempt_id)||'{}'))}catch{}
  })()},[id]);
  useEffect(()=>{if(att)try{localStorage.setItem('ans_'+att,JSON.stringify(a))}catch{}},[a,att]);
  useEffect(()=>{if(!att||res)return;const h=setInterval(()=>setLeft(Math.max(0,Math.round((endRef.current-Date.now())/1000))),1000);return()=>clearInterval(h)},[att,res]);
  useEffect(()=>{if(left===0&&att&&!res)submit()},[left]);
  if(err)return <p>{err} <a href="/">Back</a></p>;
  if(!t||left===null)return <p>Loading…</p>;
  if(res){
    const tp={};res.result.forEach(r=>{const k=r.topic||'Untagged';tp[k]=tp[k]||[0,0,0];tp[k][r.status==='correct'?0:r.status==='wrong'?1:2]++});
    return(<div><h1>{t.title}</h1><h2>Score: {res.score} / {res.max}</h2>
    {res.late&&<p className="mu">Submitted after the time limit, so this attempt is not counted on the leaderboard.</p>}
    <div className="card"><b>By topic</b>{Object.keys(tp).sort().map(k=><div className="row" key={k}><span>{k}</span><span className="sp"/><span>✓ {tp[k][0]} · ✗ {tp[k][1]} · – {tp[k][2]}</span></div>)}</div>
    {qs.map((q,k)=>{const r=res.result[k];return(<div className="card" key={q.id}>
      <b>Q{k+1} · {r.status}</b> <span className="mu">{q.topic}</span><p><M t={q.q}/></p>
      {q.options.map((o,j)=>{const ok=r.answer.includes(j),me=(a[q.id]||[]).includes(j);
        return <div key={j} className={'opt '+(ok?'ok':me?'bad':'')}><M t={o}/>{me&&<span className="mu"> (your answer)</span>}</div>})}
      {r.sol&&<p><b>Solution:</b> <M t={r.sol}/></p>}</div>)})}
    <a href={'/leaderboard/'+id}>Leaderboard</a> · <a href="/">Back to tests</a></div>);
  }
  const q=qs[i];if(!q)return <p>This test has no questions.</p>;
  const cur=a[q.id]||[];
  const pick=j=>setA({...a,[q.id]:q.multi?(cur.includes(j)?cur.filter(x=>x!==j):[...cur,j]):(cur[0]===j?[]:[j])});
  return(<div>
    <div className="row"><b>{t.title}</b><span className="sp"/><b>{Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</b>
      <button className="p" onClick={()=>confirm('Submit the test?')&&submit()}>Submit</button></div>
    <div className="card"><div className="mu">Q{i+1}/{qs.length} · Part {q.part} · {q.multi?'multiple correct':'single correct'}</div>
      <p><M t={q.q}/></p>
      {q.options.map((o,j)=><div key={j} className={'opt'+(cur.includes(j)?' sel':'')} onClick={()=>pick(j)}><b>{String.fromCharCode(65+j)}.</b> <M t={o}/></div>)}</div>
    <div className="row"><button disabled={!i} onClick={()=>setI(i-1)}>Previous</button><button onClick={()=>setA({...a,[q.id]:[]})}>Clear</button><span className="sp"/>
      <button className="p" disabled={i===qs.length-1} onClick={()=>setI(i+1)}>Next</button></div>
    <div className="card pal">{qs.map((x,k)=><button key={x.id} className={(a[x.id]?.length?'ans ':'')+(k===i?'cur':'')} onClick={()=>setI(k)}>{k+1}</button>)}</div>
  </div>);
}
