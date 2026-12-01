'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {sb} from '@/lib/db';
export default function Home(){
  const [u,setU]=useState(null),[tests,setTests]=useState([]),[hist,setHist]=useState([]),[admin,setAdmin]=useState(false);
  const [em,setEm]=useState(''),[pw,setPw]=useState(''),[nm,setNm]=useState(''),[msg,setMsg]=useState('');
  useEffect(()=>{
    sb.auth.getSession().then(({data})=>setU(data.session?.user??null));
    const {data:l}=sb.auth.onAuthStateChange((_,s)=>setU(s?.user??null));
    return()=>l.subscription.unsubscribe();
  },[]);
  useEffect(()=>{
    if(!u)return;
    sb.from('tests').select('id,title,minutes').eq('published',true).order('id',{ascending:false}).then(({data})=>setTests(data||[]));
    sb.from('attempts').select('id,score,max_score,created_at,late,tests(title)').eq('user_id',u.id).eq('submitted',true).order('created_at',{ascending:false}).then(({data})=>setHist(data||[]));
    sb.from('profiles').select('role').eq('id',u.id).single().then(({data})=>setAdmin(data?.role==='admin'));
  },[u]);
  const go=async up=>{
    if(up&&!nm.trim())return setMsg('Enter your name (shown on the leaderboard).');
    const {error}=await(up?sb.auth.signUp({email:em,password:pw,options:{data:{name:nm.trim()}}}):sb.auth.signInWithPassword({email:em,password:pw}));
    setMsg(error?error.message:up?'Account created. Confirm your email if asked, then log in.':'');
  };
  const forgot=async()=>{
    if(!em)return setMsg('Type your email first, then press Forgot password.');
    const {error}=await sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+'/reset'});
    setMsg(error?error.message:'Password reset link sent. Check your email.');
  };
  if(!u)return(<div className="card"><h1>Maths Mock Tests</h1>
    <input placeholder="Your name (for sign up)" value={nm} onChange={e=>setNm(e.target.value)}/>
    <input placeholder="Email" value={em} onChange={e=>setEm(e.target.value)}/>
    <input type="password" placeholder="Password (min 6 chars)" value={pw} onChange={e=>setPw(e.target.value)}/>
    <div className="row"><button className="p" onClick={()=>go(false)}>Log in</button><button onClick={()=>go(true)}>Sign up</button><button onClick={forgot}>Forgot password</button></div>
    <p className="mu">{msg}</p></div>);
  return(<div>
    <div className="row"><h1>Mock Tests</h1><span className="sp"/><Link href="/analysis">My analysis</Link>{admin&&<Link href="/admin">Admin</Link>}<button onClick={()=>sb.auth.signOut()}>Sign out</button></div>
    {tests.map(t=><div className="card row" key={t.id}><b>{t.title}</b><span className="mu">{t.minutes} min</span><span className="sp"/><Link href={'/leaderboard/'+t.id}>Leaderboard</Link><Link href={'/test/'+t.id}><button className="p">Start</button></Link></div>)}
    {!tests.length&&<p className="mu">No tests published yet.</p>}
    <h2>Your attempts</h2>
    {hist.map(h=><div className="card row" key={h.id}><b>{h.tests?.title}</b><span className="sp"/><span>{h.score} / {h.max_score}</span>{h.late&&<span className="mu">(late)</span>}<span className="mu">{new Date(h.created_at).toLocaleDateString()}</span></div>)}
  </div>);
}
