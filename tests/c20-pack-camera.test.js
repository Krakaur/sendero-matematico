import test from 'node:test';
import assert from 'node:assert/strict';
import {CircuitView,courseGeometry,coursePoint} from '../web/circuit.js';

// C20: in the solo race every rival stays in frame (reference arcade behaviour).
function bare(id){
  return Object.assign(Object.create(CircuitView.prototype),{
    course:courseGeometry(id),roomScene:false,markerLayer:null,markerSeats:[],projectedMarkers:[]
  });
}
let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
const sizes=[{w:1150,h:286,boat:96},{w:1150,h:180,boat:84},{w:336,h:170,boat:64},{w:420,h:150,boat:58}];

test('C20: the pack camera keeps all four boats visible on every course and size',()=>{
  for(const id of ['bosque','islas','cascada'])for(const size of sizes)for(let k=0;k<400;k++){
    const v=bare(id),player=rnd(),positions=[player,...[0,1,2].map(()=>Math.min(1,Math.max(0,player+(rnd()-.5)*.7)))];
    const cam=v.camera(player,size.w,size.h,false,0,{positions,dt:0,boatWidth:size.boat});
    positions.forEach((p,i)=>{
      const pt=v.project(p,i,cam,size.w,size.h,size.boat);
      assert.equal(pt.edge,'',JSON.stringify({id,size,positions,i,pt,cam}));
    });
    assert.equal(cam.followSeat,0);assert.equal(cam.angle,undefined);
  }
});

test('C20: the frame changes continuously while the pack moves (no jumps)',()=>{
  for(const id of ['bosque','islas','cascada']){
    const v=bare(id);let prev=null;
    for(let f=0;f<=600;f++){
      const t=f/600,positions=[t,Math.min(1,t*1.15),t*.9,Math.min(1,t*1.05)];
      const cam=v.camera(t,1150,286,false,0,{positions,dt:1/60});
      if(prev){
        assert.ok(Math.abs(cam.scale-prev.scale)<.02,`${id} scale jump at ${f}`);
        assert.ok(Math.abs(cam.x-prev.x)*cam.scale<40&&Math.abs(cam.y-prev.y)*cam.scale<40,`${id} pan jump at ${f}`);
      }
      prev=cam;
    }
  }
});

test('C20: an off-frame boat keeps its own height at the edge instead of a fixed top slot',()=>{
  const v=bare('bosque'),cam=v.camera(.1,400,200,false,0);
  const far=v.project(.95,1,cam,400,200,64),raw=(coursePoint('bosque',.95,1).y-cam.y)*cam.scale;
  assert.equal(far.edge,'ahead');
  assert.equal(far.y,Math.max(40,Math.min(165,raw)));
});

test('C20: reduced motion and shared rooms keep their established cameras',()=>{
  const v=bare('islas'),pack={positions:[.2,.5,.6,.9],dt:0};
  assert.deepEqual(v.camera(.2,500,250,true,0,pack),v.camera(.2,500,250,true,0));
  assert.deepEqual(v.camera(.2,500,250,false,null,pack),v.camera(.2,500,250,false,null));
});
