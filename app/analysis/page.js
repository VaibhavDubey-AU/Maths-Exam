'use client';
import {useEffect,useState} from 'react';
import {sb} from '@/lib/db';
export default function Analysis(){
  const [rows,setRows]=useState(null);
  useEffect(()=>{sb.rpc('my_topic_stats').then(({data})=>setRows((data||[]).map(r=>{
    const tried=+r.correct+ +r.wrong;return{...r,tried,acc:tried?Math.round(100*r.correct/tried):null}}).sort((x,y)=>(x.acc??101)-(y.acc??101))))},[]);
  if(!rows)return <p>Loading…</p>;
  return(<div><h1>My topic analysis</h1>
    <p className="mu">Based on all your submitted attempts. Accuracy = correct ÷ attempted. Topics under 50% (with at least 3 attempted) are flagged weak.</p>
    {!rows.length&&<p>Take a test first.</p>}
    {rows.map(r=>{const weak=r.acc!==null&&r.acc<50&&r.tried>=3;return(<div className="card" key={r.topic}>
      <div className="row"><b>{r.topic}</b>{weak&&<span style={{color:'var(--no)'}}>Weak area</span>}<span className="sp"/><span>{r.acc===null?'–':r.acc+'%'}</span></div>
      <div style={{height:8,borderRadius:4,background:'var(--bd)',margin:'6px 0'}}><div style={{width:(r.acc||0)+'%',height:8,borderRadius:4,background:weak?'var(--no)':'var(--ok)'}}/></div>
      <span className="mu">✓ {r.correct} · ✗ {r.wrong} · skipped {r.skipped}</span></div>)})}
    <a href="/">Back</a></div>);
}
