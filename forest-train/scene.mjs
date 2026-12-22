import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildSteamLocomotive} from './steam-locomotive.mjs';

export function createForestScene(host){
 const scene=new T.Scene(),fogColor=0x365458;scene.background=new T.Color(fogColor);scene.fog=new T.FogExp2(fogColor,.019);
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;host.append(renderer.domElement);renderer.domElement.setAttribute('aria-label','由程式建立的金屬火車、林間鐵道與山林');
 const camera=new T.PerspectiveCamera(40,1,.1,220);
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.04).texture;room.dispose();pmrem.dispose();
 scene.add(new T.HemisphereLight(0xd5e7e1,0x253b28,2.1));
 const sun=new T.DirectionalLight(0xffedc6,3.6);sun.position.set(-4,10,9);scene.add(sun);
 const rim=new T.DirectionalLight(0xb0e2d6,2);rim.position.set(5,5,-6);scene.add(rim);
 const mat=(color,roughness=.85,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const add=(geo,material,parent,pos=[0,0,0])=>{const n=new T.Mesh(geo,material);n.position.set(...pos);parent.add(n);return n;};
 const ground=add(new T.PlaneGeometry(220,160,70,40),mat(0x30462e),scene,[0,-.29,0]);ground.rotation.x=-Math.PI/2;
 const pp=ground.geometry.attributes.position;for(let i=0;i<pp.count;i++){const x=pp.getX(i),z=pp.getY(i);pp.setZ(i,Math.abs(z)<2?0:Math.sin(x*.21)*Math.sin(z*.24)*.65);}ground.geometry.computeVertexNormals();
 const rail=mat(0xc0c9c1,.19,.93),railSide=mat(0x64776f,.37,.82),wood=mat(0x4c3b2a,.9),gravel=mat(0x5d6251,.98);
 add(new T.BoxGeometry(150,.09,3),gravel,scene,[0,-.24,0]);
 for(const z of [-.93,.93]){add(new T.BoxGeometry(150,.09,.15),rail,scene,[0,-.035,z]);add(new T.BoxGeometry(150,.04,.28),railSide,scene,[0,-.095,z]);}
 const ties=new T.Group();scene.add(ties);const tiePositions=Array.from({length:151},(_,i)=>-60+i*.8),tieMesh=new T.InstancedMesh(new T.BoxGeometry(.24,.14,2.65),wood,tiePositions.length),bolts=new T.InstancedMesh(new T.BoxGeometry(.12,.025,.12),railSide,tiePositions.length*2),tieMatrix=new T.Object3D();ties.add(tieMesh,bolts);tiePositions.forEach((x,i)=>{tieMatrix.position.set(x,-.14,0);tieMatrix.updateMatrix();tieMesh.setMatrixAt(i,tieMatrix.matrix);[-1.12,1.12].forEach((z,j)=>{tieMatrix.position.set(x,-.052,z);tieMatrix.updateMatrix();bolts.setMatrixAt(i*2+j,tieMatrix.matrix);});});
 const cart=new T.Group();scene.add(cart);const locomotive=buildSteamLocomotive(cart);cart.traverse(n=>{if(!n.material||Array.isArray(n.material)||!n.material.isMeshStandardMaterial)return;if(n.material.metalness>.35){n.material.roughness=Math.min(n.material.roughness,.25);n.material.envMapIntensity=1.6;}if(n.material.color.getHex()===0x254b39)n.material.color.setHex(0x285d43);});
 // Original small timber station, behind the track and the train's viewing corridor.
 const station=new T.Group();scene.add(station);const stationWood=mat(0x695138),stationWall=mat(0x718176),roofMat=mat(0x293e3b,.5,.25);
 add(new T.BoxGeometry(13,.3,2.8),stationWood,station,[-1,-.02,-3.2]);
 add(new T.BoxGeometry(3.3,2.4,1.7),stationWall,station,[-3,1.32,-4.3]);
 const roof=add(new T.ConeGeometry(2.7,.95,4),roofMat,station,[-3,3,-4.3]);roof.rotation.y=Math.PI/4;roof.scale.z=.75;
 for(const x of[-6,-.6,3.9])add(new T.BoxGeometry(.13,2.6,.13),stationWood,station,[x,1.35,-2.6]);
 add(new T.BoxGeometry(10.8,.14,2),roofMat,station,[-1,2.7,-3.1]);
 for(const x of[-4,-2])add(new T.BoxGeometry(.72,.86,.03),mat(0x91b9af,.3,.3),station,[x,1.68,-3.435]);
 add(new T.BoxGeometry(.7,1.75,.04),stationWood,station,[-3,.99,-3.43]);
 const signCanvas=document.createElement('canvas');signCanvas.width=512;signCanvas.height=180;const signContext=signCanvas.getContext('2d');signContext.fillStyle='#e9e3bd';signContext.fillRect(0,0,512,180);signContext.strokeStyle='#3a5243';signContext.lineWidth=10;signContext.strokeRect(7,7,498,166);signContext.font='700 94px "Microsoft JhengHei",sans-serif';signContext.textAlign='center';signContext.fillStyle='#263d31';signContext.fillText('山林站',256,122);
 add(new T.PlaneGeometry(1.8,.63),new T.MeshBasicMaterial({map:new T.CanvasTexture(signCanvas),side:T.DoubleSide}),station,[2.8,2.03,-2.49]);
 // Subtle contact shadow, not a glow or an engine-thrust effect.
 const shade=add(new T.CircleGeometry(2.7,48),new T.MeshBasicMaterial({color:0x06120c,transparent:true,opacity:.22,depthWrite:false}),scene,[0,-.018,0]);shade.rotation.x=-Math.PI/2;shade.scale.y=.45;
 let seed=1817;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 // Keep tall foliage behind the observation corridor, so scenery never hides the train.
 const trees=Array.from({length:112},(_,i)=>({x:(random()-.5)*150,z:-(5+random()*31),height:4+random()*7,scale:.7+random()*.65,angle:random()*6.28,color:new T.Color().setHSL(.27+random()*.1,.25+random()*.18,.12+random()*.12)}));
 const trunks=new T.InstancedMesh(new T.CylinderGeometry(.12,.21,1,7),mat(0x4a3c2d),trees.length);scene.add(trunks);
 const crowns=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),mat(0x426747,.93),trees.length*3);scene.add(crowns);
 const needle=new T.InstancedMesh(new T.ConeGeometry(1,1,9),mat(0x28503b),trees.length*2);scene.add(needle);
 const dummy=new T.Object3D();
 function forest(distance){
  trees.forEach((tree,i)=>{const x=T.MathUtils.euclideanModulo(tree.x-distance+75,150)-75;dummy.rotation.set(0,tree.angle,0);dummy.position.set(x,tree.height*.38-.2,tree.z);dummy.scale.set(tree.scale,tree.height*.76,tree.scale);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
   for(let j=0;j<3;j++){dummy.position.set(x+Math.sin(tree.angle+j*2)*tree.scale*.35,tree.height*(.58+j*.13),tree.z+Math.cos(tree.angle+j*2)*tree.scale*.4);dummy.scale.set(tree.scale*(1.8-j*.22),tree.height*.20,tree.scale*(1.5-j*.2));dummy.updateMatrix();crowns.setMatrixAt(i*3+j,dummy.matrix);crowns.setColorAt(i*3+j,tree.color);}
   for(let j=0;j<2;j++){dummy.position.set(x,tree.height*(.58+j*.17),tree.z);dummy.scale.set(tree.scale*(1.9-j*.3),tree.height*.48,tree.scale*(1.9-j*.3));dummy.updateMatrix();needle.setMatrixAt(i*2+j,dummy.matrix);needle.setColorAt(i*2+j,tree.color);}
  });trunks.instanceMatrix.needsUpdate=crowns.instanceMatrix.needsUpdate=needle.instanceMatrix.needsUpdate=true;
 }
 forest(0);
 const rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1,1),mat(0x61705e),90);scene.add(rocks);const stones=Array.from({length:90},()=>({x:(random()-.5)*130,z:(random()>.5?1:-1)*(1.7+random()*3.8),scale:.08+random()*.35,angle:random()*6}));
 function rockPositions(distance){stones.forEach((r,i)=>{dummy.position.set(T.MathUtils.euclideanModulo(r.x-distance+65,130)-65,r.scale*.3-.24,r.z);dummy.rotation.set(r.angle,r.angle*.4,0);dummy.scale.set(r.scale*1.5,r.scale,r.scale);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);});rocks.instanceMatrix.needsUpdate=true;}
 const mountainMaterial=mat(0x3e6665);for(let i=0;i<7;i++){const m=add(new T.SphereGeometry(1,24,12),mountainMaterial,scene,[-65+i*22,0,-65-Math.abs(i-3)*3]);m.scale.set(22,13+random()*12,10);}
 const projection=v=>{const p=v.clone().project(camera);return{x:(p.x*.5+.5)*host.clientWidth,y:(-.5*p.y+.5)*host.clientHeight};};
 let lastX=NaN,fps=0,frames=0,windowAt=performance.now(),simple=false,geometry=null,lastLayout='';
 const target=new T.Vector3(0,1.15,0);
 function fit(layout){
  const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
  const key=[w,h,layout.cx,layout.cy,layout.bodyHeight,layout.bodyWidth].join('/');if(key===lastLayout)return;lastLayout=key;
  camera.aspect=w/h;const halfTan=Math.tan(T.MathUtils.degToRad(20));
  const d=Math.max(4.8/(layout.bodyWidth/w*2*halfTan*camera.aspect),2.8/(layout.bodyHeight/h*2*halfTan));
  camera.position.copy(target).add(new T.Vector3(1.8,2.1,12).normalize().multiplyScalar(d));camera.lookAt(target);camera.setViewOffset(w,h,w/2-layout.cx,h/2-layout.cy,w,h);camera.updateProjectionMatrix();camera.updateMatrixWorld();renderer.setSize(w,h,false);
 }
 return {
  render(state,layout,now,opening=null){fit(layout);const cartX=opening?.x??0,worldX=opening?0:state.x;cart.position.x=cartX;shade.position.x=cartX;station.position.x=-worldX;locomotive.update(opening?cartX+6:6+state.x);ties.position.x=-T.MathUtils.euclideanModulo(worldX,.8);if(worldX!==lastX){forest(worldX);rockPositions(worldX);lastX=worldX;}
   renderer.render(scene,camera);const corners=[];for(const x of[-2.2,2.45])for(const y of[0,2.6])for(const z of[-1,1])corners.push(projection(new T.Vector3(x+cartX,y,z)));geometry={left:Math.min(...corners.map(p=>p.x)),right:Math.max(...corners.map(p=>p.x)),top:Math.min(...corners.map(p=>p.y)),bottom:Math.max(...corners.map(p=>p.y)),chimney:projection(new T.Vector3(.9+cartX,2.48,0))};frames++;if(now-windowAt>1000){fps=frames*1000/(now-windowAt);frames=0;windowAt=now;}return geometry;
  },quality(value){simple=!!value;renderer.setPixelRatio(Math.min(devicePixelRatio,simple?1:1.5));crowns.count=simple?trees.length*2:trees.length*3;needle.visible=!simple;rocks.count=simple?40:90;lastLayout='';},get fps(){return fps},get geometry(){return geometry},get wheelAngle(){return locomotive.wheels[0].rotation.z},get simple(){return simple}
 };
}
