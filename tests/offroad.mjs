// Run from the project root with node tests/offroad.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const read = (name) => readFileSync("src/" + name + ".js", "utf8");
runInNewContext(
  read("map") +
    "\n" +
    read("drivetrain") +
    `
let world={rain:0,season:1,wet:0,elapsed:0,ruts:{},rutQueue:[]},player={wet:0};
let stack=()=>null,items={},floorAt=elevation,chunks=new Map(),walls=[],C=32;
function vehicle(opts={}){
  return Object.assign(makeNiva(),{run:true,key:true,inside:true,rpm:900,park:false,clutch:1},opts);
}
function advance(c,hz,seconds,gas=1,brake=0,steer=0){
  for(let i=0;i<hz*seconds;i++){
    world.elapsed+=1/hz;
    driveStep(c,{clutch:0,gas,brake,steer},1/hz);
    serviceTick(c,1/hz);
    assert([c.rpm,c.v,c.y,c.lateral,c.roll,c.pitch,c.yawRate].every(Number.isFinite));
  }
}
for(let hz of [60,90,120,180]){
  let c=vehicle({manual:true,gear:1});
  advance(c,hz,1,0);
  assert(!c.run,"stall");
  c=vehicle({manual:true,gear:1});
  advance(c,hz,2);
  assert(c.run&&c.v>3&&c.fuel<32&&c.odo>0);
  let low=vehicle({manual:true,gear:1,low:true,lock:true});
  advance(low,hz,2);
  assert(low.run&&low.rpm>c.rpm);
  c=vehicle({gear:-1});
  advance(c,hz,2);
  assert(c.v< -3);
  c=vehicle();advance(c,hz,2,1,0,1);
  assert(c.a>2.15&&c.roll!==0);
  c=vehicle();advance(c,hz,6);
  assert(c.gear>=2&&c.v>9,"upshift");
  advance(c,hz,5,0,1);
  assert(abs(c.v)<.1,"stop on hill");
  let hit=vehicle({v:8});let tree=carPoint(hit,0,-2.3);
  tree.r=.34;chunks.set(floor(tree.x/C)+"_"+floor(tree.z/C),{trunks:[tree]});
  advance(hit,hz,.1,0);chunks.clear();
  assert(hit.damage>0&&hit.wheels.some(w=>w.health<1),"impact");
}
let sampleRoad=()=>contact(985,207,elevation(985,207));
let dry=sampleRoad();
world.rain=world.wet=1;
let wet=sampleRoad();
assert(wet.grip<dry.grip&&wet.drag>dry.drag);
assert.equal(contact(1013,189,13).type,0);
let c=vehicle({x:985,z:207,y:elevation(985,207),a:4.16});
advance(c,120,2);
assert(c.dirt>0&&world.rutQueue.length&&c.wheels.some(w=>w.slip>.1));
let [k]=world.rutQueue;let x=k%8192/4,z=floor(k/8192)/4;
let fresh=contact(x,z,13);world.elapsed+=400;
assert(contact(x,z,13).cut<fresh.cut);
c=vehicle({run:false,lights:3,fan:0});
let b=c.battery;serviceTick(c,20);
assert(c.fog>0&&c.battery<b);
c.temp=80;c.fan=3;c.heat=3;let fog=c.fog;serviceTick(c,1);assert(c.fog<fog);
console.log("Offroad physics passed at 60, 90, 120 and 180 Hz");
`,
  { assert, console },
);
