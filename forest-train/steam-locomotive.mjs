import * as T from 'three';

// Original geometry for a tabletop locomotive model; no engine force is added.
export function buildSteamLocomotive(parent){
 parent.name='蒸汽火車頭模型';parent.userData.vehicle='steam-locomotive-model';
 const material=(color,metalness=.55,roughness=.48)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const iron=material(0x25312e,.65,.5),green=material(0x254b39,.55,.44),brass=material(0xa6874b,.72,.34),edge=material(0x6b7876,.72,.42),tire=material(0x202626,.38,.65),red=material(0x7b3429,.5,.48),coal=material(0x151b1b,.05,.95);
 const glass=new T.MeshStandardMaterial({color:0x74b6af,transparent:true,opacity:.28,roughness:.2,metalness:.12,side:T.DoubleSide});
 function mesh(g,m,pos,root=parent){const n=new T.Mesh(g,m);n.position.set(...pos);root.add(n);return n;}
 const box=(w,h,d,m,pos,root)=>mesh(new T.BoxGeometry(w,h,d),m,pos,root);
 const cyl=(r,h,m,pos,root,n=24)=>mesh(new T.CylinderGeometry(r,r,h,n),m,pos,root);
 const axleCylinder=(r,length,m,pos)=>{const n=cyl(r,length,m,pos);n.rotation.z=Math.PI/2;return n;};
 box(3.9,.24,1.66,iron,[.05,.78,0]);
 for(const z of [-.86,.86]){box(3.9,.07,.13,edge,[.05,.89,z]);box(2.4,.12,.08,red,[-.1,.57,z]);}
 // Long rounded boiler, darker smokebox, riveted circular door and brass bands.
 axleCylinder(.49,2.1,green,[.23,1.39,0]);axleCylinder(.51,.46,iron,[1.33,1.39,0]);axleCylinder(.48,.065,iron,[1.58,1.39,0]);
 const doorRim=mesh(new T.TorusGeometry(.43,.028,8,40),brass,[1.622,1.39,0]);doorRim.rotation.y=Math.PI/2;
 box(.065,.05,.5,edge,[1.66,1.39,0]);box(.065,.5,.05,edge,[1.66,1.39,0]);
 for(let i=0;i<10;i++){const a=i*Math.PI/5;mesh(new T.SphereGeometry(.025,7,5),edge,[1.665,1.39+.38*Math.cos(a),.38*Math.sin(a)]);}
 for(const x of [-.55,.18,.9]){const band=mesh(new T.TorusGeometry(.501,.022,7,40),brass,[x,1.39,0]);band.rotation.y=Math.PI/2;}
 for(const z of [-.53,.53]){const pipe=cyl(.028,1.85,brass,[.17,1.61,z],undefined,12);pipe.rotation.z=Math.PI/2;}
 // Flared chimney, steam dome and a small front lamp, all non-emissive.
 mesh(new T.CylinderGeometry(.19,.12,.61,20),iron,[.9,2.06,0]);cyl(.235,.1,iron,[.9,2.405,0]);cyl(.145,.022,coal,[.9,2.462,0]);
 mesh(new T.SphereGeometry(.22,20,12),brass,[-.05,1.92,0]).scale.y=.8;cyl(.16,.14,brass,[-.05,1.86,0]);
 axleCylinder(.13,.16,brass,[1.72,1.9,0]);axleCylinder(.09,.025,material(0xe2d3a0,.18,.6),[1.815,1.9,0]);
 // Cab constructed as walls and posts with framed windows, rather than a solid cube.
 box(1.04,.44,1.5,green,[-1.32,1.13,0]);
 for(const x of [-1.83,-.81])for(const z of [-.75,.75])box(.065,1.28,.065,brass,[x,1.64,z]);
 for(const z of [-.754,.754]){
  box(.94,.65,.022,glass,[-1.32,1.82,z]);
  for(const y of [1.48,2.15])box(1.05,.045,.045,brass,[-1.32,y,z]);
  box(.045,.65,.045,brass,[-1.32,1.82,z]);
 }
 box(.045,.65,1.43,glass,[-.8,1.82,0]);
 box(1.27,.11,1.83,iron,[-1.32,2.27,0]);
 const roof=mesh(new T.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI/2),green,[-1.32,2.325,0]);roof.scale.set(.68,.19,.94);
 box(.2,.8,.5,iron,[-1.89,1.31,0]);
 // Front buffer beam, pilot slats and a coupling hook make the rail silhouette clear.
 box(.17,.2,1.8,red,[1.99,.78,0]);
 for(const z of [-.6,.6]){axleCylinder(.105,.28,iron,[2.17,.8,z]);}
 for(let i=-3;i<=3;i++){const slat=box(.38,.055,.06,edge,[2.09,.43,i*.22]);slat.rotation.z=.55;}
 const hook=mesh(new T.TorusGeometry(.105,.025,7,18,Math.PI*1.4),iron,[2.34,.66,0]);hook.rotation.y=Math.PI/2;
 const wheels=[],wheelRadii=[];
 function wheel(x,r,z){
  const group=new T.Group();group.position.set(x,.14+r,z);parent.add(group);wheels.push(group);wheelRadii.push(r);
  const rim=cyl(r,.16,tire,[0,0,0],group,32);rim.rotation.x=Math.PI/2;
  const disc=cyl(r*.83,.175,red,[0,0,0],group,24);disc.rotation.x=Math.PI/2;
  const hub=cyl(r*.19,.205,brass,[0,0,0],group,16);hub.rotation.x=Math.PI/2;
  for(let j=0;j<8;j++){const a=j*Math.PI/4;const spoke=box(r*1.48,.035,.185,edge,[0,0,0],group);spoke.rotation.z=a;}
 }
 for(const z of [-.94,.94]){for(const x of [-1.08,-.12,.84])wheel(x,.47,z);wheel(1.65,.25,z);}
 const rods=[];
 for(const z of [-1.055,1.055]){const rod=box(2.05,.07,.065,edge,[-.12,.61,z]);rods.push(rod);for(const x of [-1.08,-.12,.84]){const pin=cyl(.062,.08,brass,[x,.61,z]);pin.rotation.x=Math.PI/2;rod.userData.pins??=[];rod.userData.pins.push({pin,x});}}
 const weights=[];for(let i=0;i<6;i++){const lump=mesh(new T.IcosahedronGeometry(.08,0),coal,[-1.6+(i%3)*.13,1.39,-.14+Math.floor(i/3)*.24]);weights.push(lump);}
 return {wheels,weights,update(distance){wheels.forEach((w,i)=>w.rotation.z=-distance/wheelRadii[i]);const a=-distance/.47,dx=.15*Math.cos(a),dy=.15*Math.sin(a);for(const rod of rods){rod.position.x=-.12+dx;rod.position.y=.61+dy;for(const {pin,x}of rod.userData.pins){pin.position.x=x+dx;pin.position.y=.61+dy;}}}};
}
