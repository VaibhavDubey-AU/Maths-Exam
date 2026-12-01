'use client';
import {useEffect,useState} from 'react';
import {useParams} from 'next/navigation';
import {sb} from '@/lib/db';
export default function LB(){
  const {id}=useParams();const [t,setT]=useState(),[rows,setRows]=useState(null);
  useEffect(()=>{
    sb.from('tests').select('title').eq('id',id).single().then(({data})=>setT(data));
    sb.rpc('leaderboard',{p_test:+id}).then(({data})=>setRows(data||[]));
  },[id]);
  if(!rows)return <p>Loading…</p>;
  return(<div><h1>Leaderboard</h1><p className="mu">{t?.title} · best on-time attempt per student · top 50</p>
    {!rows.length&&<p>No attempts yet.</p>}
    {rows.map(r=><div className="card row" key={r.rank+r.name} style={r.me?{borderColor:'var(--ac)'}:{}}><b>#{r.rank}</b><span>{r.name}{r.me&&' (you)'}</span><span className="sp"/><b>{r.score} / {r.max_score}</b></div>)}
    <a href="/">Back</a></div>);
}
