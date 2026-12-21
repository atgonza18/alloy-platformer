// Wired PDP Rematch (0e6f:0304). Only use the game input interface.
// Xbox GIP packet layout and PC startup match SDL and Linux xpad.
// https://github.com/libsdl-org/SDL/blob/main/src/joystick/hidapi/SDL_hidapi_xboxone.c
// https://github.com/torvalds/linux/blob/v6.12/drivers/input/joystick/xpad.c
const vendorId=0x0e6f, productId=0x0304;
const masks=[0x10,0x20,0x40,0x80,0x1000,0x2000,0,0,8,4,0x4000,0x8000,0x100,0x200,0x400,0x800];
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export function rematchPad() {
  return {mapping:'standard',connected:true,axes:[0,0,0,0],
    buttons:masks.map(()=>({value:0,pressed:false}))};
}

export function readRematch(pad,data) {
  // Ignore announcements, status and accessory reports. Never read a
  // device serial or any audio, and reject incomplete input reports.
  if (!data || data.byteLength < 18 || data.getUint8(0)!==32 ||
      (data.getUint8(1)&15)!==0 || data.getUint8(3)<14 ||
      data.getUint8(3)+4>data.byteLength) return false;
  const bits=data.getUint16(4,true);
  for(let i=0;i<16;i++) {
    const b=pad.buttons[i];
    const trigger=i===6 || i===7;
    b.value=trigger ? Math.min(1,data.getUint16(6+2*(i-6),true)/1023) : Number(!!(bits&masks[i]));
    b.pressed=b.value>=.5;
  }
  for(let i=0;i<4;i++) {
    const v=data.getInt16(10+2*i,true);
    pad.axes[i]=(i%2 ? -v : v)/(v<0?32768:32767);
  }
  return true;
}

export async function startRematch(device,active) {
  if(device.vendorId!==vendorId || device.productId!==productId) throw Error('model');
  await device.open();
  if(!active()) { await device.close(); return; }
  if(!device.configuration) await device.selectConfiguration(1);
  const iface=device.configuration?.interfaces.find(i=>i.interfaceNumber===0);
  const a=iface?.alternate;
  if(!a || a.alternateSetting!==0 || a.interfaceClass!==255 ||
     a.interfaceSubclass!==0x47 || a.interfaceProtocol!==0xd0) throw Error('interface');
  const endpoint=(direction,id)=>a.endpoints.some(e=>e.type==='interrupt' &&
      e.direction===direction && e.endpointNumber===id && e.packetSize===64);
  if(!endpoint('in',1) || !endpoint('out',2)) throw Error('interface');
  await device.claimInterface(0);
  const boot=[
    [5,32,1,1,0],       // Power on
    [10,32,2,3,0,1,20], // Player light
    [6,32,3,2,1,0]      // Finish the PDP input handshake
  ];
  for(const bytes of boot) {
    if(!active()) return;
    const out=await device.transferOut(2,new Uint8Array(bytes));
    if(out.status!=='ok' || out.bytesWritten!==bytes.length) throw Error('startup');
    await delay(20);
  }
}

// One pending IN transfer, resolved by the controller when its state
// changes. No interval, network, permission prompt on load or driver.
export function wiredController(usb,changed,input) {
  let session=null;
  const pads=[rematchPad()];
  async function stop(reason='off') {
    const current=session;
    if(!current) return;
    session=null;
    changed(reason);
    if(current.device?.opened) {
      // close() cancels the pending IN transfer and releases interface 0.
      try { await current.device.close(); } catch { /* physically unplugged */ }
    }
  }
  async function connect() {
    if(session || !usb) return;
    const attempt=session={device:null,live:false};
    const active=()=>session===attempt;
    changed('select');
    try {
      const d=await usb.requestDevice({filters:[{vendorId,productId}]});
      if(!active()) return;
      attempt.device=d;
      changed('starting');
      await startRematch(d,active);
      if(!active()) return;
      changed('waiting');
      while(active()) {
        const report=await d.transferIn(1,64);
        if(!active()) return;
        if(report.status!=='ok') throw Error('read');
        if(!readRematch(pads[0],report.data)) continue;
        if(!attempt.live) { attempt.live=true; changed('ready'); }
        input(pads[0]);
      }
    } catch(e) {
      if(!active()) return;
      const message=e.name==='NotFoundError' && !attempt.device ? 'cancelled'
        : !attempt.device ? 'denied' : attempt.live ? 'lost'
        : e.message==='interface' || e.message==='model' ? 'unsupported' : 'busy';
      await stop(message);
    }
  }
  usb?.addEventListener('disconnect',e=>{
    if(session?.device===e.device) stop('lost');
  });
  return {connect,stop,get pads(){return session?.live ? pads : null},
    get active(){return !!session}};
}
