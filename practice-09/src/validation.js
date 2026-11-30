import {ApiError} from './errors.js';
export function parsePositiveId(raw){ if(typeof raw!=='string'|| !/^[1-9]\d*$/.test(raw))return null;const n=Number(raw);return Number.isSafeInteger(n)?n:null; }
export function parseFilters(params){
 const f={completed:null,priority:null,categoryId:null,q:''};const seen=new Set();
 const fail=()=>{throw new ApiError(400,'INVALID_QUERY','Некорректные параметры запроса.');};
 for(const [k,v] of params){if(!Object.hasOwn(f,k)||seen.has(k))fail();seen.add(k);
 if(k==='completed'){if(!['true','false'].includes(v))fail();f[k]=v==='true';}
 if(k==='priority'){if(!['low','medium','high'].includes(v))fail();f[k]=v;}
 if(k==='categoryId'){f[k]=parsePositiveId(v);if(f[k]===null)fail();}
 if(k==='q'){f.q=v.trim();if(f.q.length>100)fail();}
 } return f;
}
