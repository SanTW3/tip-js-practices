import {useState,useEffect,useRef} from 'react';
export function useTaskData({api,filters}) {
 const [snapshot,setSnapshot]=useState({tasks:[],categories:[],meta:{total:0}});
 const [status,setStatus]=useState('loading'), [error,setError]=useState(null);
 const [mutationError,setMutationError]=useState(null), [pending,setPending]=useState(false);
 const [revision,setRevision]=useState(0), write=useRef(null);
 const refresh=()=>setRevision(n=>n+1);
 useEffect(()=>()=>{write.current?.abort();},[]);
 useEffect(()=>{
  const controller=new AbortController(); let active=true;
  setStatus('loading');setError(null);
  Promise.resolve().then(()=>api.loadInitialData(filters,{signal:controller.signal})).then(value=>{if(active){setSnapshot(value);setStatus('ready');}},e=>{if(active){setError(e);setStatus('error');}});
  return ()=>{active=false;controller.abort();};
 },[api,filters.q,filters.completed,filters.priority,filters.categoryId,revision]);
 async function mutate(method,...args){
  if(write.current) return false;
  const controller=new AbortController();write.current=controller;setPending(true);setMutationError(null);
  try {await api[method](...args,{signal:controller.signal}); if(controller.signal.aborted)return false;refresh();return true;}
  catch(e){if(!controller.signal.aborted)setMutationError(e);return false;}
  finally{if(write.current===controller)write.current=null;if(!controller.signal.aborted)setPending(false);}
 }
 return {snapshot,status,error,mutationError,pending,refresh,saveTask:(id,value)=>id===null?mutate('createTask',value):mutate('updateTask',id,value),toggleTask:task=>mutate('setTaskCompleted',task.id,!task.completed),deleteTask:id=>mutate('deleteTask',id),resetData:()=>mutate('resetDemoData')};
}
