'use client';
import {useEffect,useState} from 'react';
import {sb} from '@/lib/db';
export default function Reset(){
  const [ready,setReady]=useState(false),[pw,setPw]=useState(''),[msg,setMsg]=useState('');
  useEffect(()=>{
    const {data:l}=sb.auth.onAuthStateChange(e=>{if(e==='PASSWORD_RECOVERY')setReady(true)});
    sb.auth.getSession().then(({data})=>{if(data.session)setReady(true)});
    return()=>l.subscription.unsubscribe();
  },[]);
  const save=async()=>{
    if(pw.length<6)return setMsg('Use at least 6 characters.');
    const {error}=await sb.auth.updateUser({password:pw});
    setMsg(error?error.message:'Password updated. Go back and log in.');
  };
  return(<div className="card"><h1>Reset password</h1>
    {!ready?<p className="mu">Open this page from the link in your reset email.</p>:<>
      <input type="password" placeholder="New password" value={pw} onChange={e=>setPw(e.target.value)}/>
      <button className="p" onClick={save}>Save new password</button></>}
    <p className="mu">{msg}</p><a href="/">Back to login</a></div>);
}
