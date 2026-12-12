import test from 'node:test';
import assert from 'node:assert/strict';
import {createClassroomSyncQueue} from '../web/classroom.js';

const context = () => ({profile:'student-a', classId:'group-a', endpoint:'https://school.example',
  role:'student', token:'synthetic-invitation', available:true});
const manual = (kind, id) => ({manual:true, target:{kind,id}});
const reto = manual('retos','id-a'), tarea = manual('sessions','id-b');
function blocked() {
  let release;
  const wait = new Promise(resolve => { release = resolve; });
  return {wait, release};
}

test('two delivery clicks during an exchange survive repeated clicks, a general manual sync and interval wakes', async () => {
  const initial=blocked(), observed=[], current=context();
  const queue=createClassroomSyncQueue(() => current, async options => {
    observed.push(options);
    if (observed.length===1) await initial.wait;
  });
  const running=queue.request();
  queue.request(reto);
  queue.request(tarea);
  queue.request(reto);
  queue.request({manual:true});
  queue.request({manual:true});
  queue.request();
  queue.request();
  assert.ok(queue.has('retos','id-a') && queue.has('sessions','id-b'));
  initial.release();
  await running;
  assert.deepEqual(observed,[{manual:false,target:null},reto,tarea,{manual:true,target:null},{manual:false,target:null}]);
  assert.equal(queue.has('retos','id-a'),false);
});

test('rotating any link attribute or profile drops old clicks, while new clicks use the active link', async () => {
  for (const replacement of [{profile:'other'}, {classId:'other'}, {endpoint:'https://new.example'},
    {role:'teacher'}, {token:'rotated'}]) {
    const initial=blocked(), observed=[];
    let current=context();
    const queue=createClassroomSyncQueue(() => current, async options => {
      observed.push({profile:current.profile, target:options.target});
      if (observed.length===1) await initial.wait;
    });
    const running=queue.request();
    queue.request(reto);
    current={...current,...replacement};
    queue.request(tarea);
    initial.release();
    await running;
    assert.deepEqual(observed,[{profile:'student-a',target:null},{profile:current.profile,target:tarea.target}]);
  }
});

test('unlink and return to the identical classroom before the first request resolves does not restore canceled clicks', async () => {
  const initial=blocked(), observed=[], current=context();
  const queue=createClassroomSyncQueue(() => current, async options=>{
    observed.push(options);
    if (observed.length===1) await initial.wait;
  });
  const running=queue.request(reto);
  queue.request(tarea);
  queue.clear();
  queue.request(reto);
  initial.release();
  await running;
  assert.deepEqual(observed,[reto,reto]);
});

test('a server backoff preserves both targets until an allowed wake and sends nothing while access is unavailable', async () => {
  const current=context(), observed=[];
  let throttle=true;
  const queue=createClassroomSyncQueue(() => current, async options=>{
    observed.push(options);
    if (throttle) { throttle=false; current.serverRetryAt=Date.now()+60000; }
  });
  const running=queue.request(reto);
  queue.request(tarea);
  await running;
  await queue.request();
  assert.deepEqual(observed,[reto]);
  current.available=false;
  current.serverRetryAt=0;
  await queue.request();
  assert.deepEqual(observed,[reto]);
  current.available=true;
  await queue.request();
  assert.deepEqual(observed,[reto,reto,tarea,{manual:false,target:null}]);
});
