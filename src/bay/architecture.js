// Thimble Bay's ferry company uses the same winged drop on its tide gate,
// clocks and shopfronts. Everything except the moving gate lives in city LODs.
import { BufferAttribute, BufferGeometry } from '../lib.js';
import { Mesher, C, dim, glow, tone, starPts } from './kit.js';

const { PI, sin, cos, abs } = Math;
const lacquer = tone(C.navy, [0.012, 0.064, 0.094]);
const jade = tone(C.aqua, [0.023, 0.23, 0.235]);
const oxblood = tone(C.red, [0.32, 0.023, 0.028]);
const goldLight = glow(C.namber, 0.75), ice = glow(C.ncyan, 0.86);
const sides = [-1, 1];
const circle = (r, n = 24, x = 0, y = 0) => Array.from({ length: n }, (_, i) => {
  const a = i * 2 * PI / n;
  return [x + r * cos(a), y + r * sin(a)];
});
function mirror(M, points, z, depth, T) {
  M.plate(points, z, depth, T);
  M.plate(points.map(([x,y]) => [-x, y]).reverse(), z, depth, T);
}
function drop(M, z) {
  M.plate([[0, -0.43], [0.24,-0.37], [0.4,-0.18], [0.42,0.04], [0.31,0.26],
    [0,0.81], [-0.31,0.26], [-0.42,0.04], [-0.4,-0.18], [-0.24,-0.37]], z, 0.027, ice);
  M.plate([[-0.31,-0.08], [-0.2,0.08], [-0.14,0.31], [-0.28,0.16]], z+0.031, 0, C.nwhite);
}

// The entire relief retracts with the shutter. Keep the existing squeeze gap,
// top height, and footprint. The liquid symbol points to the passable strip.
export function harborGate(w, h, clear, thick) {
  const M = new Mesher().at(0, 0, 0);
  const k = thick / 1.2, r = w / 2, y = (h + clear) / 2;
  M.box(0, clear, 0, w, h-clear, 0.34*k, lacquer, 'lrbftu');
  const pitch = (h-clear-0.42)/8;
  for (let i = 0; i < 8; i++) {
    M.box(0, clear+0.2+i*pitch, 0, w-0.2, pitch-0.026, 0.4*k, i%2 ? jade : dim(jade, 0.78), 'fbtu');
  }
  for (const u of [clear,h-0.19]) M.box(0, u, 0, w, 0.19, 0.61*k, C.brass, 'lrbftu');
  for (const s of sides) {
    const x = s*(r-0.26);
    M.box(x, clear, 0, 0.49, h-clear, 0.68*k, oxblood, 'lrbftu');
    M.box(x, clear, 0, 0.27, h-clear, 0.72*k, C.gold, 'lrbftu');
    for (let i=0; i<5; i++) M.plate(circle(0.074, 8, x, clear+0.28+i*0.85), 0.36, 0.03, C.bronze);
    M.in(0,y,0,s<0 ? PI : 0);
    M.box(0, clear-y+0.06, 0.31, w-1, 0.075, 0.02, ice, 'f');
    M.box(0, h-y-0.32, 0.22, w-1, 0.075, 0.02, goldLight, 'f');
    // Stepped gold wing feathers, trailing into two downward chevrons.
    for (let i=0; i<3; i++) {
      const a = 1.11 - i*0.47, x1 = 5.05 - 0.62*i;
      mirror(M, [[0.8,a-0.45], [x1-0.5,a-0.24], [x1,a+0.07], [0.8,a-0.09]], 0.207, 0.065, C.gold);
      mirror(M, [[1.44,a-0.27], [x1-0.45,a-0.12], [x1-0.29,a-0.035], [1.44,a-0.18]], 0.28, 0, i===0 ? goldLight : C.ivory);
    }
    for (const e of sides) {
      const v = e*5.57;
      M.box(v,-1.55,0.225,1.18,2.98,0.044,lacquer,'f');
      for (const a of [0, -0.62]) M.tube([[v-0.43,a,0.28], [v,a-0.35,0.28], [v+0.43,a,0.28]], 0.074, ice, 5);
      M.plate(starPts(0.37,0.4,4).map(([x,y])=>[x+v,y+0.79]), 0.26,0.035,goldLight);
    }
    mirror(M, [[1.08,-0.93], [4.73,-0.88], [4.73,-0.8], [2.41,-0.72], [1.31,-0.57]], 0.222,0.015, C.brass);
    M.plate(circle(1.51,32),0.212,0.12,C.bronze);
    M.plate(circle(1.39,32),0.34,0.025,lacquer);
    M.ring(0,0,0.365,1.423,0.074,C.gold,32,5);
    M.ring(0,0,0.37,1.224,0.028,goldLight,28,4);
    drop(M,0.405);
    M.tube(circle(0.72,20).map(([x,y])=>[x,-0.59+y*0.21,0.403]), 0.041,ice,4,true);
    M.back();
  }
  // relics.join merges raw floats, while the static city packs normals/colour.
  const g = new BufferGeometry();
  for (const [name,data] of [['position',M.P],['normal',M.N],['color',M.C],['finish',M.F]]) {
    g.setAttribute(name, new BufferAttribute(new Float32Array(data), 3));
  }
  g.setIndex(M.I);
  return g;
}

function beacons(X) {
  for (const s of sides) {
    const x = s*7.04, {B,D} = X.chunk(x, -35);
    B.at(x, 0, 35);
    D.at(x, 0, 35);
    B.box(0,-0.6,0,0.74,5.3,1.05,lacquer,'lrbft');
    for (const y of [0.12,0.48,3.95,4.41]) B.box(0,y,0,0.85,0.14,1.14,C.gold,'lrbftu');
    B.box(0,0.65,0,0.48,3.26,1.08,oxblood,'fb');
    B.box(0,1.04,0,0.098,2.55,1.12,goldLight,'fb');
    B.turn(0,4.54,0,[[0.4,0],[0.79,0.18],[0.57,0.4],[0.51,0.52]],C.brass,8);
    B.cyl(0,5.04,0,0.47,0.57,1.26,C.lgold,8);
    B.turn(0,6.28,0,[[0.64,0],[0.85,0.15],[0.5,0.28],[0.2,0.7],[0.05,1.04]],C.copper,8);
    B.ball(0,7.35,0,0.16,C.gold,7);
    for (let i=0; i<6; i++) {
      const a = i*PI/3;
      D.line([0.47*cos(a),5,0.47*sin(a)],[0.61*cos(a),6.4,0.61*sin(a)],0.045,C.bronze);
    }
    X.lamp(x,5.58,-35,[1,0.45,0.12],10,1.18,1.4);
    // Recessed guide lights in the brass rails painted on the deck.
    B.at(4.62*s,0,0);
    for (let z=27; z<43; z+=2) {
      B.box(0,0.022,z,0.225,0.017,0.43,C.brass,'t');
      B.box(0,0.039,z,0.16,0.015,0.31,ice,'t');
    }
  }
}

// A real shop on the square, with its working oven intake down at tiny scale.
// Keep the shop's original panes, front door, cake shelves and hanging blade.
function bakery(X) {
  const q = X.bays.find(v => v.block === 'w6' && v.side === 0 && v.theme === 0);
  if (!q) return;
  const {B,D} = X.chunk(q.x,q.s);
  B.at(q.x,0,-q.s);
  D.at(q.x,0,-q.s);
  const crust = tone(C.orange,[0.58,0.155,0.028]);
  const butter = tone(C.ivory,[1,0.45,0.09]);
  const canopy = tone(C.red,[0.53,0.049,0.037]);
  // Deep, curved, two-tone valance. The support bars matter seen from below.
  const top = [[0.02,3.73],[0.61,3.66],[1.02,3.45],[1.22,3.13]];
  for (let i=0;i<11;i++) {
    const a = (i-5.5)*0.429, b = a+0.429, T = i%2 ? C.ivory : canopy;
    for (let j=1; j<top.length; j++) {
      const [z,y] = top[j], [z0,y0] = top[j-1];
      B.quad([a,y,z],[b,y,z],[b,y0,z0],[a,y0,z0],T);
      D.quad([a,y0-0.016,z0],[b,y0-0.016,z0],[b,y-0.016,z],[a,y-0.016,z],dim(T,0.52));
    }
    B.plate([[a,3.04],[a+0.09,2.92],[b-0.09,2.92],[b,3.04],[b,3.13],[a,3.13]],1.216,0.02,T,{back:true});
    D.ball((a+b)/2,2.948,1.254,0.024,C.bulb,5);
  }
  B.box(0,3.12,1.22,4.8,0.047,0.05,C.gold,'lrbftu');
  for (const e of sides) {
    D.tube([[e*2.31,2.78,0],[e*2.31,3.12,1.19],[e*2.31,3.14,0]],0.035,C.brass);
    D.box(e*2.4,0.08,0.04,0.13,3.93,0.11,oxblood,'lrft');
    D.box(e*2.4,0.38,0.11,0.033,3.11,0.035,C.gold,'f');
  }

  // Curved glazed croissant in a halo of little marquee lights.
  B.in(-0.35,4.97,0.3);
  D.in(-0.35,4.97,0.3);
  const oval = circle(1,26).map(([x,y])=>[x*1.64,y*1.06]);
  B.plate(oval,-0.31,0.52,oxblood,{back:true});
  B.plate(oval.map(([x,y])=>[x*0.93,y*0.9]),0.222,0.035,lacquer);
  B.tube(oval.map(([x,y])=>[x,y,0.22]),0.055,C.gold,6,true);
  const crumb = a => [1.06*sin(a),-0.6+0.81*cos(a),0.52];
  const bend = (a,b,n) => Array.from({length:n+1},(_,i)=>crumb(a+(b-a)*i/n));
  B.tube(bend(-1.53,1.53,16),t=>0.053+0.32*sin(PI*t),crust,9);
  for (let i=-2;i<=2;i++) {
    const a = i*0.52, r = 0.061+0.33*cos(a);
    D.tube(bend(a-0.245,a+0.245,5),t=>r*(0.87+0.17*sin(PI*t)),i%2 ? butter : crust,10);
    D.line([1.09*sin(a)-0.053,-0.52+0.82*cos(a),0.51+r],[1.09*sin(a)+0.051,-0.49+0.82*cos(a),0.51+r],0.02,C.ivory);
  }
  // Lamination lines follow the changing radius of the crescent.
  for (const a of [-0.78,-0.26,0.26,0.78]) {
    const [x,y,z] = crumb(a), r = 0.087+0.347*cos(a);
    const seam = Array.from({length:7},(_,j)=>{
      const t = j*0.37-1.11, q = r*sin(t);
      return [x+q*sin(a),y+q*cos(a),z+r*cos(t)];
    });
    D.tube(seam,0.018,oxblood,5);
  }
  mirror(D, [[0.081,-0.739],[0.51,-0.635],[0.43,-0.594],[0.081,-0.66]],0.293,0.016,C.gold);
  D.plate(starPts(0.138,0.48,4).map(([x,y])=>[x,y-0.696]),0.296,0.025,goldLight);
  for (let i=0;i<20;i++) {
    const a = i*PI/10;
    D.ball(1.49*cos(a),0.924*sin(a),0.278,0.048,goldLight,6);
  }
  B.back();
  D.back();
  X.lamp(q.x-0.35,4.98,q.s-1.8,[1,0.48,0.16],6.1,0.91,0.32);

  // Cast furnace plate at x -18, s 114.85. Leave its central boss open for
  // the dynamic switch and keep the edge below the cake display.
  D.at(-18,0.45,-115);
  D.plate([[-0.57,-0.21],[0.57,-0.21],[0.67,-0.1],[0.67,0.09],[0.54,0.188],[-0.54,0.188],[-0.67,0.09],[-0.67,-0.1]],0,0.088,oxblood);
  for (const e of sides) {
    for (let i=0; i<4; i++) D.box(e*0.392,i*0.067-0.14,0.097,0.237,0.041,0.011,lacquer,'f');
    D.plate(circle(0.034,7,0.57*e,0),0.088,0.03,C.gold);
  }
  D.plate(circle(0.201,20),0.089,0.025,lacquer);
  for (let i=0;i<6;i++) {
    const a = i*PI/3;
    D.line([0.072*cos(a),0.072*sin(a),0.136],[0.194*cos(a),0.194*sin(a),0.148],0.017,C.brass);
  }
  D.ring(0,0,0.15,0.19,0.028,C.gold,24,6);
  D.ring(0,0,0.15,0.072,0.013,C.brass,14,4);
  // Both flues feed one copper cowl. Use the same prop root as the chimney
  // so the whole assembly bends together under giant Kiln's footsteps.
  const p = X.props.find(v => v.block === 'w6' && v.kind === 'chimney' && v.s<120);
  if (p) {
    const M = X.chunk(p.x,p.s).F;
    M.at(p.x,p.y,-p.s);
    M.turn(0,1.53,0,[[0.38,0],[0.38,0.34],[0.29,0.42],[0.29,0.62],[0.41,0.66],[0.41,0.72],[0.29,0.72]],C.copper,12);
    M.cyl(0,2.12,0,0.31,0.34,0.07,C.gold,12,0);
    M.disc(0,2.21,0,0.31,oxblood,12);
  }
}

// A chamfered advancing bay, with a roof that drains back into the cornice.
// The shallow returns and secondary glazing bars are culled independently.
function oriel(B,D,x,base,h,floors,paint,tint,wide=1) {
  B.in(x,base,0);
  D.in(x,base,0);
  const w = 1.29*wide, r = 0.86*wide, d = 0.86;
  const edge = [[-w,0],[-r,d],[r,d],[w,0]];
  const span = (M,y,t,out,T) => {
    const z = d + out;
    M.quad([-w,y,0],[w,y,0],[r,y,z],[-r,y,z],T);
    M.quad([-r,y+t,z],[r,y+t,z],[w,y+t,0],[-w,y+t,0],T);
    M.quad([-r,y,z],[r,y,z],[r,y+t,z],[-r,y+t,z],T);
    M.quad([-w,y,0],[-r,y,z],[-r,y+t,z],[-w,y+t,0],T);
    M.quad([r,y,z],[w,y,0],[w,y+t,0],[r,y+t,z],T);
  };
  span(B,-0.04,0.48,0.08,paint);
  span(B,0.37,0.11,0.11,C.brass);
  for (let i=0; i<floors; i++) {
    const y = i*h, crown = y+h-0.41;
    for (let j=1; j<edge.length; j++) {
      const [x0,z0] = edge[j-1], [x1,z1] = edge[j];
      const T = glow(tint, j===2 ? (i%2 ? 0.68 : 0.51) : 0.27);
      B.quad([x0,y+0.44,z0],[x1,y+0.44,z1],[x1,crown,z1],[x0,crown,z0],T);
    }
    // The long front of each bay carries a fanlight cut out in three pieces.
    // A flat cross survives the far LOD, dividing each large pool of light.
    B.quad([-0.066,y+0.4,d+0.08],[0.066,y+0.4,d+0.08],[0.066,crown,d+0.08],[-0.066,crown,d+0.08],paint);
    B.quad([-r,crown-0.59,d+0.067],[r,crown-0.59,d+0.067],[r,crown-0.48,d+0.067],[-r,crown-0.48,d+0.067],paint);
    for (const e of sides) {
      D.box(e*r*0.61,y+0.4,d+0.038,0.04,h-0.75,0.08,C.brass,'lrf');
      D.line([e*r,crown-0.55,d+0.058],[e*r*0.36,crown,d+0.058],0.023,paint);
    }
    span(B,crown,0.86,0.035,paint);
    B.box(0,crown+0.12,d+0.052,2*r,0.079,0.064,C.gold,'f');
    D.plate(starPts(0.245,0.36,4).map(([u,v])=>[u,v+crown+0.434]),d+0.075,0.032,C.gold);
    if (i+1<floors) span(B,crown+0.71,0.15,0.082,C.brass);
  }
  const y = h*floors;
  for (const e of sides) {
    B.box(e*r,0.01,d+0.006,0.13,y+0.3,0.15,paint,'lrf');
    D.box(e*r,0.07,d+0.095,0.051,y+0.21,0.029,C.brass,'lrf');
    D.line([e*0.74,-0.53,0],[e*0.74,0.01,d],0.065,C.brass,5);
  }
  span(B,y+0.28,0.14,0.14,C.brass);
  B.quad([-r,y+0.42,d+0.14],[r,y+0.42,d+0.14],[w,y+1,0],[-w,y+1,0],C.copper);
  B.back();
  D.back();
}

// Tide House: broad horizontal fins at the shoulder, a copper clock above.
// Anchor this entirely outboard of the deck. The rooftop run remains open.
function tideHouse(X, b) {
  const s = b.s-b.d/2, {B,D} = X.chunk(b.x,b.s);
  B.at(b.x,0,-s);
  D.at(b.x,0,-s);
  for (const x of [-37.7,-27.3,-19.5]) oriel(B,D,x-b.x,7.96,3.6,2,lacquer,C.warm);
  for (const x of [-39.56,-33.80,-31.2,-23.4,-20.8,-15.55]) {
    const u = x-b.x;
    B.box(u,4.47,0.12,0.47,b.h-4.7,0.32,jade,'lrfu');
    B.box(u,5.45,0.31,0.084,b.h-6.25,0.09,C.brass,'lrf');
    B.box(u,15.87,0.26,0.57,1.41,0.21,dim(C.copper,0.84),'lrfu');
    D.box(u,16.23,0.4,0.15,0.84,0.06,goldLight,'f');
  }
  B.at(b.x,b.h,-s);
  const clockX = -5.68; // keep the centre clear on the giant approach
  B.box(0,-0.42,0.36,b.w,0.38,0.38,lacquer,'lrftu');
  B.box(0,-0.36,0.569,b.w-0.3,0.096,0.039,ice,'f');
  for (const e of sides) {
    const span = 8.6-e*clockX, mid = clockX+e*(3.04+span/2);
    B.box(mid,-0.15,0.41,span,0.43,0.58,jade,'lrbftu');
    B.box(mid,0.28,0.41,span+0.08,0.12,0.64,C.gold,'lrbftu');
    for (let i=0;i<3;i++) {
      const h = 3.31-0.92*i, x = clockX+e*(3.03+i*0.81);
      B.box(x,-1.41,0.6,0.79,h+1.41,0.93,i%2 ? jade : lacquer,'lrbftu');
      B.box(x,h-0.34,0.62,0.9,0.21,1.04,C.gold,'lrbftu');
      B.box(x,-1.15,1.07,0.16,h+0.57,0.036,ice,'f');
      B.box(x,-1.58,0.59,0.62,0.17,0.82,C.brass,'lrbftu');
    }
    for (let i=e<0 ? 1 : 0;i<2;i++) {
      const h = 1.37+0.83*i, x = e*(10.49+0.82*i);
      B.box(x,-0.12,0.43,0.81,h,0.66,lacquer,'lrbftu');
      B.box(x,h-0.36,0.45,0.92,0.24,0.79,C.brass,'lrbftu');
      B.box(x,0.32,0.8,0.25,h-0.82,0.08,goldLight,'f');
    }
  }
  B.at(b.x+clockX,b.h,-s);
  B.box(0,-0.7,0.57,5.37,3.57,0.86,lacquer,'lrbftu');
  B.in(0,1.51,0);
  B.plate(circle(2.73,28),0.17,0.92,C.copper,{back:true});
  B.plate(circle(2.46,28),1.1,0.091,C.brass);
  B.plate(circle(2.14,28),1.2,0.09,lacquer);
  B.plate(circle(1.91,28),1.3,0.008,glow(C.bulb,0.44));
  B.ring(0,0,1.28,2.29,0.061,goldLight,30,5);
  for (let j=0;j<12;j++) {
    const a = j*PI/6, l = j%3 ? 1.55 : 1.4;
    B.line([l*cos(a),l*sin(a),1.35],[1.85*cos(a),1.85*sin(a),1.35],j%3 ? 0.062 : 0.098,lacquer);
  }
  B.tube([[-0.87,0.63,1.39],[0,0,1.39],[1.22,0.66,1.39]],0.127,lacquer,5);
  B.plate(circle(0.17,9),1.47,0.065,oxblood);
  B.back();
  B.turn(0,4.04,0.59,[[0.41,0],[0.31,0.23],[0.22,0.5],[0.1,1.04]],C.brass,8);
  B.ball(0,5.19,0.59,0.24,C.bulb,8);
  X.lamp(b.x+clockX,b.h+1.2,s-3.4,[1,0.57,0.21],10,1.4,1.9);
}

// Dutch trading houses, crowned by steep glazed gables. Their double eaves
// project past the facade in profile, leaving all playable roof area intact.
function guildRow(X,b,palette) {
  const s = b.s-b.d/2, count = Math.round(b.w/5.7), w = b.w/count;
  const {B,D} = X.chunk(b.x,b.s);
  B.at(b.x,0,-s);
  D.at(b.x,0,-s);
  for (let i=0; i<count; i++) {
    const x = (i-(count-1)/2)*w, h = 2.14 + (i%2 ? 1.43 : (i%3)*0.28), T = palette[i%palette.length];
    B.in(x,b.h,0);
    // Leave an opening for the giant's approach to the centre of the roof.
    if (abs(x)<1) {
      B.box(0,-0.41,0.3,w,0.51,0.62,T,'lrbftu');
      B.box(0,-0.07,0.63,w,0.13,0.08,C.brass,'lrf');
      B.back();
      continue;
    }
    const sill = w*0.47;
    const front = [[-sill,-0.33],[sill,-0.33],[sill,0.25],[w*0.28,h*0.47],
      [w*0.22,h*0.84],[0,h],[-w*0.22,h*0.84],[-w*0.28,h*0.47],[-sill,0.25]];
    B.plate(front,0.12,0.42,T,{back:true});
    B.tube(front.slice(2).map(([x,y])=>[x,y,0.56]),0.114,C.copper,5);
    B.tube(front.slice(2).map(([x,y])=>[x,y,0.69]),0.043,goldLight,4);
    B.box(0,-0.21,0.65,w*0.99,0.23,0.29,C.brass,'lrftu');
    B.plate(circle(0.69,16,0,0.45*h),0.54,0.15,lacquer);
    B.plate(circle(0.51,16,0,0.45*h),0.69,0.024,C.warm);
    B.box(0,0.45*h-0.59,0.732,0.09,1.18,0.06,lacquer,'f');
    B.box(0,0.45*h-0.031,0.735,1.1,0.092,0.063,lacquer,'f');
    if (i%2) {
      B.cyl(0,h-0.15,0.44,0.17,0.055,1.14,C.brass,7);
      B.ball(0,h+0.93,0.44,0.154,C.gold,6);
    }
    B.back();
  }
  if (b.id==='w1') oriel(B,D,-58.5-b.x,4.57,2.63,2,oxblood,C.warm);
  if (b.id==='w5') {
    for (const x of [-49.5,-37.5]) oriel(B,D,x-b.x,4.66,3.13,2,jade,C.warm);
  }
  if (b.id==='e5') {
    for (const x of [37.8,52.2]) oriel(B,D,x-b.x,4.34,3.46,2,oxblood,glow(C.cool,0.45),1.14);
  }
}

// The whale mural gets a shell-shaped proscenium. Put it to the right of
// the roof landing, but low enough to see the Ferris wheel beyond.
function pearlArcade(X,b) {
  const s = b.s-b.d/2, {B,D} = X.chunk(b.x,b.s);
  const violet = tone(C.violet,[0.144,0.042,0.211]);
  const rose = glow(C.ncoral,0.87), crestX = 5.48;
  B.at(b.x,b.h,-s);
  D.at(b.x,b.h,-s);
  B.box(0,-0.68,0.42,b.w,0.71,0.77,violet,'lrftu');
  B.box(0,-0.43,0.81,b.w,0.1,0.1,rose,'f');
  for (const e of sides) {
    B.box(e*(b.w/2-0.63),-9.69,0.18,0.69,10.07,0.44,lacquer,'lrftu');
    B.box(e*(b.w/2-0.63),-8.83,0.42,0.28,8.4,0.07,ice,'f');
    B.box(e*(b.w/2-0.63),-9.99,0.3,0.94,1.09,0.79,C.brass,'lrft');
    B.box(e*(b.w/2-0.63),-1.05,0.45,1.13,1.39,0.91,C.brass,'lrbftu');
    for (let i=0; i<2; i++) {
      const d = 8.47+i*1.74-e*crestX, mid = crestX+e*(3+d*0.5);
      B.box(mid,0.06+(1-i)*0.4,0.45,d,0.34,0.76,violet,'lrbftu');
      B.box(mid,0.16+(1-i)*0.4,0.85,d,0.11,0.07,i?ice:rose,'f');
      B.box(crestX+e*(2.88+d),-0.21,0.46,0.33,0.63+(1-i)*0.4,0.64,C.brass,'lrbftu');
    }
    for (let i=0;i<14;i++) D.ball(e*(0.51+i*1.02),-0.08,0.82,0.092,C.bulb,6);
  }
  B.at(b.x+crestX,b.h,-s);
  D.at(b.x+crestX,b.h,-s);
  for (let i=-4;i<=4;i++) {
    const a = i*PI/10, span = 0.18;
    const point = (angle,r) => [sin(angle)*r*1.12,cos(angle)*r-0.34];
    const petal = [point(a,0.27),point(a+span,3.25),point(a+0.122,3.85),
      point(a,4.18),point(a-0.122,3.85),point(a-span,3.25)];
    const z = 0.61-abs(i)*0.095;
    B.plate(petal,z,0.52,i%2 ? jade : violet,{back:true});
    B.tube(petal.slice(1).map(([x,y])=>[x,y,z+0.55]),0.081,i%2 ? rose : ice,5);
    B.line([...point(a,1.41),z+0.57],[...point(a,3.66),z+0.57],0.066,C.gold,5);
    D.ball(...point(a,3.48),z+0.6,0.124,C.bulb,6);
  }
  B.plate(circle(1.49,20,0,0.52),0.42,0.88,C.gold,{back:true});
  B.plate(circle(1.32,20,0,0.52),1.31,0.038,lacquer);
  B.plate(starPts(1.11,0.51,5).map(([x,y])=>[x,y+0.52]),1.36,0.101,goldLight);
  B.plate(starPts(0.71,0.47,5).map(([x,y])=>[x,y+0.52]),1.47,0.051,rose);
  X.lamp(b.x+crestX,b.h+0.52,s-3,[0.96,0.21,0.35],11,1.31,1.82);
}

// Look both ways on Lantern Street: the west block is mulberry and apricot,
// the east block peacock blue and ice. Bands wrap onto the avenue returns.
function lanternHouse(X,b) {
  const west = b.id==='w6', side = west ? 1 : -1, s = b.s-b.d/2;
  const {B,D} = X.chunk(b.x,b.s);
  const paint = west ? tone(C.red,[0.24,0.035,0.091]) : lacquer;
  const tint = west ? goldLight : ice;
  B.at(b.x,0,-s);
  D.at(b.x,0,-s);
  for (const u of [-24.7,-19.5]) oriel(B,D,side*u-b.x,8,3.57,west?3:2,paint,C.warm);
  for (const u of [-27.38,-22.1,-16.88]) {
    const x = side*u-b.x;
    B.box(x,4.46,0.109,0.48,b.h-3.83,0.44,paint,'lrbftu');
    B.box(x,7.82,0.36,0.13,b.h-7.87,0.081,C.gold,'lrf');
    B.box(x,b.h-1.12,0.421,0.37,1.7,0.123,tint,'f');
  }
  B.in(0,b.h,0);
  B.box(0,-0.47,0.27,b.w,0.49,0.66,paint,'lrftu');
  B.box(0,-0.39,0.605,b.w-0.22,0.084,0.06,tint,'f');
  // Put the finial over the end shop, well clear of the bakery steam
  // approach, and leave the chase-camera view over the sill unobstructed.
  for (let i=-1;i<=1;i++) {
    const x = (i*1.18-3.67)*side, y = (west ? 2.64 : 2.08)-abs(i)*0.81;
    B.plate([[x-0.55,-0.17],[x+0.55,-0.17],[x+0.55,y-0.62],[x,y],[x-0.55,y-0.62]],0.115,0.67,paint,{back:true});
    B.tube([[x-0.55,y-0.62,0.81],[x,y,0.81],[x+0.55,y-0.62,0.81]],0.071,C.gold);
    if (y>1.25) B.box(x,0.19,0.81,0.175,y-0.91,0.053,tint,'f');
  }
  B.back();
  // The avenue's first two bays are visible in the landing camera.
  const v = b.x + side*b.w/2;
  B.at(v,0,-b.s,side*PI/2);
  D.at(v,0,-b.s,side*PI/2);
  for (const u of [118.3,128.7,136.5]) {
    oriel(B,D,side*(u-b.s),7.92,3.6,2,paint,C.warm);
  }
  for (const u of [115.58,122.2,132.6,141.34]) {
    const x = side*(u-b.s);
    B.box(x,4.38,0.15,0.5,b.h-4.54,0.41,paint,'lrftu');
    B.box(x,4.68,0.39,0.09,b.h-5.5,0.055,C.brass,'lrf');
    D.plate(starPts(0.39,0.41,4).map(([a,c])=>[x+a,5.23+c]),0.43,0.049,tint);
  }
  B.box(0,b.h-0.4,0.39,b.d,0.47,0.45,paint,'lrftu');
  B.box(0,b.h-0.34,0.66,b.d,0.079,0.094,tint,'f');
}

export function dressHarbour(X) {
  beacons(X);
  bakery(X);
  for (const block of X.L.blocks) {
    switch (block.id) {
      case 'w1': guildRow(X, block, [oxblood,C.copper,C.ochre]); break;
      case 'w2': tideHouse(X, block); break;
      case 'arcade': pearlArcade(X, block); break;
      case 'w5': guildRow(X, block, [jade,C.ochre,C.sage,C.copper]); break;
      case 'e5': guildRow(X, block, [C.brick,C.clay,C.copper,oxblood]); break;
      case 'w6':
      case 'e6': lanternHouse(X, block); break;
    }
  }
}

// The climb in Noodle Row shows the plain ends of the packing cases.
// Print the local fishmonger's seal directly on the same bendable geometry.
export function shippingSeal(M, y, w, h, yaw, seed, top) {
  if (h<1) return;
  M.in(0,y,0,yaw+PI/2);
  const z = w*0.48, T = seed%2 ? lacquer : oxblood;
  for (const e of sides) {
    M.box(e*w*0.32,0.025,z+0.009,0.093,h-0.045,0.01,T,'f');
    M.box(e*w*0.32,h-0.19,w*0.5+0.004,0.128,0.139,0.014,C.brass,'f');
  }
  // Die-cut carrying handle at the top and a paper band under it.
  M.box(0,h-0.447,z+0.009,0.62,0.142,0.013,C.dwood,'f');
  M.box(0,h-0.427,z+0.02,0.53,0.097,0.013,C.black,'f');
  if (top || seed%3!==1) {
    M.in(0,h*0.403,z+0.019);
    M.box(0,-0.287,0,1.18,0.574,0.02,top?C.ivory:C.paper,'f');
    M.plate([[-0.436,0],[-0.31,-0.139],[-0.123,-0.195],[0.079,-0.185],[0.298,0],
      [0.079,0.175],[-0.13,0.186],[-0.31,0.122]],0.016,0,T);
    M.plate([[0.222,0],[0.467,-0.17],[0.467,0.17]],0.016,0,T);
    M.plate(circle(0.043,6,-0.255,0.035),0.021,0,C.ivory);
    for (const k of sides) M.box(0,k*0.246-0.009,0.023,1.108,0.018,0.017,T,'f');
    M.back();
  }
  M.back();
}
