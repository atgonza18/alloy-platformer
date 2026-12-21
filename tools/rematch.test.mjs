import assert from 'node:assert/strict';
import {Controller,PAD} from '../src/gamepad.mjs';
import {rematchPad,readRematch,startRematch,wiredController} from '../src/rematch.mjs';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';

const pad=rematchPad(), c=new Controller();
const packet=new DataView(new ArrayBuffer(36));
packet.setUint8(0,32);packet.setUint8(3,32);
const standard=[PAD.MENU,PAD.VIEW,PAD.A,PAD.B,PAD.X,PAD.Y,PAD.UP,PAD.DOWN,PAD.LEFT,PAD.RIGHT,PAD.LB,PAD.RB,PAD.LS,PAD.RS];
for(const [n,id] of standard.entries()){
  packet.setUint16(4,4<<n,true);
  assert.ok(readRematch(pad,packet));c.read([pad]);assert.equal(c.held,id);
}
packet.setUint16(4,0,true);
packet.setUint16(6,1023,true);packet.setUint16(8,400,true);
packet.setInt16(10,32767,true);packet.setInt16(12,32767,true);
packet.setInt16(14,-32768,true);packet.setInt16(16,-32768,true);
assert.ok(readRematch(pad,packet));c.read([pad]);
assert.equal(c.held,PAD.LT);
assert.ok(c.move.x>0 && c.move.y>0 && c.look.x<0 && c.look.y<0);
packet.setUint16(8,1023,true);
assert.ok(readRematch(pad,packet));c.read([pad]);
assert.equal(c.held,PAD.LT|PAD.RT);
assert.ok(!readRematch(pad,new DataView(new ArrayBuffer(8))));
packet.setUint8(0,2);assert.ok(!readRematch(pad,packet));
packet.setUint8(0,32);packet.setUint8(1,1);assert.ok(!readRematch(pad,packet));
packet.setUint8(1,0);packet.setUint8(3,42);assert.ok(!readRematch(pad,packet));
packet.setUint8(3,32);
const calls=[];
let input,pull,disconnect;
const device={
  vendorId:0x0e6f,productId:0x0304,
  async open(){this.opened=true},
  async selectConfiguration(n){
    assert.equal(n,1);
    this.configuration={interfaces:[{interfaceNumber:0,alternate:{alternateSetting:0,
      interfaceClass:255,interfaceSubclass:71,interfaceProtocol:208,
      endpoints:[{direction:'in',endpointNumber:1,type:'interrupt',packetSize:64},
        {direction:'out',endpointNumber:2,type:'interrupt',packetSize:64}]}}]};
  },
  async claimInterface(i){assert.equal(i,0);calls.push('claim')},
  async transferOut(i,bytes){assert.equal(i,2);calls.push([...bytes]);return {status:'ok',bytesWritten:bytes.length}},
  async transferIn(i,n){assert.equal(i,1);assert.equal(n,64);
    if(!input){input=true;return {status:'ok',data:packet}}
    return new Promise(resolve=>{pull=resolve});
  },
  async close(){this.opened=false;pull?.({status:'ok',data:packet});calls.push('close')}
};
const usb={
  addEventListener(type,cb){assert.equal(type,'disconnect');disconnect=cb},
  async requestDevice({filters}){assert.deepEqual(filters,[{vendorId:0xe6f,productId:0x304}]);return device}
};
const states=[];
let count=0;
const link=wiredController(usb,s=>states.push(s),()=>count++);
assert.equal(link.active,false);assert.deepEqual(calls,[]);
const session=link.connect();
await link.connect(); // Two clicks should only start one session
for(let i=0;i<60 && !pull;i++)await new Promise(resolve=>setTimeout(resolve,5));
assert.ok(link.pads && pull);
assert.equal(count,1);
assert.deepEqual(calls,['claim',[5,32,1,1,0],[10,32,2,3,0,1,20],[6,32,3,2,1,0]]);
disconnect({device:{}});assert.ok(link.active);
disconnect({device});await session;
assert.equal(link.active,false);assert.equal(link.pads,null);assert.equal(count,1);
assert.deepEqual(states,['select','starting','waiting','ready','lost']);assert.equal(calls.at(-1),'close');
await assert.rejects(startRematch({...device,productId:0},()=>true),/model/);
await assert.rejects(startRematch({...device,configuration:{interfaces:[]}},()=>true),/interface/);
usb.requestDevice=async()=>{throw Object.assign(Error('cancel'),{name:'NotFoundError'})};
await link.connect();assert.equal(states.at(-1),'cancelled');assert.equal(link.active,false);
for(const file of ['dist/index.html','dist/Alloy.html']){
  const page=readFileSync(file,'utf8');
  assert.ok(page.includes('window.alloyWire.gate'));
  const script=page.match(/<script id="alloy-wire">([\s\S]*?)<\/script>/)[1];
  new Script(script);
  assert.ok(script.includes('requestDevice'));
}
console.log('Rematch input, USB selection, startup, unplug, cancellation and both launchers passed.');
