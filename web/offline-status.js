// Current workers confirm the snapshot they serve. Older workers announce only
// the semantic version and used an atomic addAll with index.html as their marker.
export function watchOfflineStatus(workers, report, {cacheStorage, pageURL} = {}) {
  let revision = 0;
  const request = () => workers.controller?.postMessage({type:'GET_VERSION'});
  function controllerChanged() {
    revision++;
    report({ready:false, version:null});
    request();
  }
  workers.addEventListener('controllerchange',controllerChanged);
  workers.addEventListener('message',async event=>{
    const controller=workers.controller, data=event.data;
    if(!controller || event.source!==controller || data?.type!=='SENDER_VERSION' || !/^\d+\.\d+\.\d+$/.test(data.version))return;
    const observed=++revision, prefix='sendero-'+data.version+'-';
    let ready=false;
    if(Object.hasOwn(data,'cacheName')){
      ready=typeof data.cacheName==='string' && data.cacheName.startsWith(prefix);
    }else{
      try{
        const storage=cacheStorage??globalThis.caches;
        const entry=new URL('./index.html',pageURL??globalThis.location.href);
        for(const name of await storage.keys()){
          if(name.startsWith(prefix) && await storage.match(entry,{cacheName:name})){ready=true;break;}
        }
      }catch{ /* Storage permissions can be unavailable to the page. */ }
    }
    if(revision===observed && workers.controller===controller)report({ready,version:data.version});
  });
  controllerChanged();
  return request;
}
