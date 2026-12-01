'use client';
import katex from 'katex';
import 'katex/dist/katex.min.css';
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
export default function M({t}){
  const h=String(t).split(/(\$\$[^$]+\$\$|\$[^$]+\$)/g).map(p=>p[0]==='$'
    ?katex.renderToString(p.replace(/^\$\$?|\$\$?$/g,''),{displayMode:p.startsWith('$$'),throwOnError:false}):esc(p)).join('');
  return <span dangerouslySetInnerHTML={{__html:h}}/>;
}
