import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {DISPLAY_SPEED,PARCEL_AMPLITUDE,SLOW} from './acoustic.mjs';

export function createSpeakerScene(host){
 const scene=new T.Scene();scene.background=new T.Color(0x0b100d);scene.fog=new T.FogExp2(0x0b100d,.025);
 const camera=new T.PerspectiveCamera(39,1,.1,120);camera.position.set(5,3.1,7.3);
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.outputColorSpace=T.SRGBColorSpace;host.prepend(renderer.domElement);renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','喇叭喇叭振膜與空氣疏密的立體示意，可拖曳觀察視角');
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(.1,1.25,0);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=4;controls.maxDistance=24;controls.minPolarAngle=.15;controls.maxPolarAngle=Math.PI*.85;controls.update();
 const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));composer.addPass(new UnrealBloomPass(new T.Vector2(900,450),.28,.22,1.05));composer.addPass(new OutputPass());
 scene.add(new T.HemisphereLight(0xd6f1db,0x1a241b,2.2));const light=new T.DirectionalLight(0xffe9cc,3.2);light.position.set(5,8,8);scene.add(light);const rim=new T.DirectionalLight(0x6fe9cf,1);rim.position.set(-3,3,-5);scene.add(rim);
 const material=(color,metalness=.2,roughness=.6)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const wood=material(0x584638,.08,.85),black=material(0x171d1c,.08,.76),paper=material(0x303a34,.15,.75),iron=material(0x293930,.68,.48),brass=material(0x907448,.65,.45),rust=material(0x69523d,.3,.77);
 const glow=new T.MeshBasicMaterial({color:new T.Color(0x89efd1).multiplyScalar(1.4),transparent:true,opacity:1}),goldGlow=new T.MeshBasicMaterial({color:new T.Color(0xf6d078).multiplyScalar(1.4)});
 const mesh=(geometry,mat,parent,pos=[0,0,0])=>{const n=new T.Mesh(geometry,mat);n.position.set(...pos);parent.add(n);return n;};
 const box=(w,h,d,m,parent,pos)=>mesh(new T.BoxGeometry(w,h,d),m,parent,pos);
 const cyl=(r,h,m,parent,pos,segments=40)=>mesh(new T.CylinderGeometry(r,r,h,segments),m,parent,pos);
 const faceCylinder=(r,h,m,parent,pos)=>{const n=cyl(r,h,m,parent,pos);n.rotation.z=-Math.PI/2;return n;};
 const object=new T.Group();object.name='普通喇叭與共鳴改造';scene.add(object);
 const cabinet=box(1.0,2.7,1.85,wood,object,[-.58,1.4,0]);box(.055,2.54,1.7,black,object,[-.048,1.4,0]);
 for(const y of [.22,2.56])for(const z of [-.75,.75]){faceCylinder(.032,.025,brass,object,[-.003,y,z]);}
 for(const z of [-.62,.62])box(.7,.12,.3,black,object,[-.6,.07,z]);
 const rimMesh=faceCylinder(.78,.1,black,object,[.03,1.25,0]);faceCylinder(.215,.045,black,object,[.03,2.2,0]);
 const tweeter=mesh(new T.SphereGeometry(.145,24,12),paper,object,[.09,2.2,0]);tweeter.scale.x=.36;
 const cone=new T.Group();cone.name='喇叭振膜';cone.position.set(.12,1.25,0);object.add(cone);
 const membrane=mesh(new T.CylinderGeometry(.66,.14,.24,48,1,true),paper,cone,[0,0,0]);membrane.rotation.z=-Math.PI/2;
 const cap=mesh(new T.SphereGeometry(.21,28,16),paper,cone,[.015,0,0]);cap.scale.x=.5;
 const surround=mesh(new T.TorusGeometry(.7,.046,9,64),black,object,[.14,1.25,0]);surround.rotation.y=Math.PI/2;
 // The second form is original geometry: hinged armor, radial locks and rebuilt frame.
 const armor=new T.Group();armor.name='共鳴改造外殼';object.add(armor);const wings=[];
 for(const sign of [-1,1]){
  const g=new T.Group();g.position.set(-.4,1.35,sign*.95);armor.add(g);wings.push({g,sign});
  const shape=new T.Shape();shape.moveTo(-.35,-1.12);shape.lineTo(.1,-1.35);shape.lineTo(.55,-.73);shape.lineTo(.55,.65);shape.lineTo(.15,1.35);shape.lineTo(-.35,1.1);shape.closePath();
  const plate=mesh(new T.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.035,bevelThickness:.035}),iron,g);plate.rotation.y=Math.PI/2;
  box(.075,1.85,.065,glow,g,[.24,0,.1]);for(const y of [-.7,.7])box(.11,.08,.38,rust,g,[.1,y,.02]);
 }
 for(const y of [.06,2.74]){box(1.35,.18,2.1,iron,armor,[-.5,y,0]);box(.04,.06,1.5,goldGlow,armor,[.2,y+.04,0]);}
 for(const z of [-.98,.98])for(const y of [.24,2.5]){box(.4,.3,.26,rust,armor,[-.02,y,z]);}
 const crown=mesh(new T.TorusGeometry(.86,.026,8,64),glow,armor,[.25,1.25,0]);crown.rotation.y=Math.PI/2;
 for(let i=0;i<12;i++){const a=i*Math.PI/6,lock=box(.17,.12,.22,i%3===0?brass:iron,armor,[.2,1.25+.85*Math.sin(a),.85*Math.cos(a)]);lock.rotation.x=-a;}
 for(let i=0;i<7;i++){const scratch=box(.008,.25,.016,brass,armor,[.16,2.15-i*.065,-.55+i*.06]);scratch.rotation.x=.7;}
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128;const sc=shadowCanvas.getContext('2d'),sg=sc.createRadialGradient(64,64,8,64,64,64);sg.addColorStop(0,'rgba(0,0,0,.7)');sg.addColorStop(1,'rgba(0,0,0,0)');sc.fillStyle=sg;sc.fillRect(0,0,128,128);const shadow=mesh(new T.PlaneGeometry(5,4),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}),scene,[-.5,.004,0]);shadow.rotation.x=-Math.PI/2;
 const floor=mesh(new T.PlaneGeometry(100,60),material(0x101911,.12,.9),scene,[0,-.06,0]);floor.rotation.x=-Math.PI/2;
 // Air parcels keep fixed equilibrium positions; only their coherent x displacement changes.
 const cols=73,rows=5,layers=3,count=cols*rows*layers,positions=[],particleMaterial=new T.MeshBasicMaterial({color:0x70d8c4,transparent:true,opacity:.67});
 const particles=new T.InstancedMesh(new T.SphereGeometry(.025,7,5),particleMaterial,count);particles.frustumCulled=false;particles.name='原位附近往返的空氣微團';scene.add(particles);const dummy=new T.Object3D(),color=new T.Color();
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)for(let k=0;k<layers;k++)positions.push({q:.75+i*.145,y:1.25+(j-2)*.31,z:(k-1)*.43,column:i});
 const tracked=mesh(new T.SphereGeometry(.055,16,12),goldGlow,scene,[4.52,1.25,.43]);
 const restGuide=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(4.4,1.25,.43),new T.Vector3(4.64,1.25,.43)]),new T.LineDashedMaterial({color:0xb59463,dashSize:.035,gapSize:.028}));restGuide.computeLineDistances();scene.add(restGuide);
 const rings=[],ringGeo=new T.TorusGeometry(1,.012,6,80);for(let i=0;i<26;i++){const n=mesh(ringGeo,new T.MeshBasicMaterial({color:new T.Color(0x68eed4).multiplyScalar(1.5),transparent:true,opacity:0,depthWrite:false}),scene);n.rotation.y=Math.PI/2;rings.push(n);}
 const fx=new T.Group();scene.add(fx);const shock=mesh(new T.TorusGeometry(1,.018,6,64),new T.MeshBasicMaterial({color:new T.Color(0xffd48d).multiplyScalar(2),transparent:true,depthWrite:false}),fx,[.3,1.25,0]);shock.rotation.y=Math.PI/2;
 const flashCanvas=document.createElement('canvas');flashCanvas.width=128;flashCanvas.height=128;const fc=flashCanvas.getContext('2d'),fg=fc.createRadialGradient(64,64,1,64,64,64);fg.addColorStop(0,'rgba(255,241,196,1)');fg.addColorStop(.25,'rgba(255,190,78,.55)');fg.addColorStop(1,'rgba(255,165,60,0)');fc.fillStyle=fg;fc.fillRect(0,0,128,128);const flash=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(flashCanvas),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));flash.position.set(.3,1.4,0);flash.scale.set(4.2,4.2,1);fx.add(flash);
 const shards=[];for(let i=0;i<14;i++){const a=i*2.39996,n=box(.05,.05,.22,i%3?goldGlow:glow,fx);shards.push({n,a});}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,plainCam=new T.Vector3(5,3.1,7.3),activeCam=new T.Vector3(9,4.5,10),plainTarget=new T.Vector3(.1,1.25,0),activeTarget=new T.Vector3(4.0,1.3,0);if(innerWidth<=600){plainCam.set(6,3.6,9);activeCam.set(6,3.5,8);activeTarget.set(1.6,1.3,0);}let camTransition=true,lastAwake=false,width=1,height=1;
 const resize=()=>{width=host.clientWidth;height=host.clientHeight;camera.aspect=width/height;if(width/height<1.25){activeCam.set(6,3.5,8);activeTarget.set(1.6,1.3,0);}else{activeCam.set(9,4.5,10);activeTarget.set(4,1.3,0);}if(lastAwake&&!camTransition){camera.position.copy(activeCam);controls.target.copy(activeTarget);controls.update();}camera.updateProjectionMatrix();renderer.setSize(width,height,false);composer.setSize(width,height);};new ResizeObserver(resize).observe(host);resize();
 const smooth=n=>{const x=Math.max(0,Math.min(1,n));return x*x*(3-2*x);};
 const label=(id,point)=>{const v=point.clone().project(camera),e=document.getElementById(id),half=e.offsetWidth/2;e.style.left=Math.max(half+12,Math.min(width-half-12,(v.x*.5+.5)*width))+'px';e.style.top=Math.max(30,Math.min(height-45,(-v.y*.5+.5)*height))+'px';};
 function render(field,awake){
  const age=field.t,p=awake?smooth(age/(reduced?.24:.85)):0;
  if(!awake&&lastAwake){camTransition=true;camera.position.copy(plainCam);controls.target.copy(plainTarget);}if(awake&&!lastAwake)camTransition=true;
  if(awake&&camTransition){camera.position.lerpVectors(plainCam,activeCam,p);controls.target.lerpVectors(plainTarget,activeTarget,p);if(p===1)camTransition=false;}
  lastAwake=awake;armor.visible=awake;armor.scale.setScalar(.84+.16*p);armor.rotation.x=(1-p)*.12;wings.forEach(({g,sign})=>{g.position.z=sign*(.95+.45*p);g.rotation.y=-sign*p*.38;});cabinet.material.color.lerpColors(new T.Color(0x584638),new T.Color(0x26352b),p);
  cone.position.x=.12+(awake?.21*field.amplitude*Math.sin(field.phase):0);particles.visible=tracked.visible=restGuide.visible=awake&&age>.12;
  if(particles.visible){let i=0;const samples=Array.from({length:cols},(_,column)=>field.sample(.75+column*.145));for(const base of positions){const sample=samples[base.column],u=sample?PARCEL_AMPLITUDE*sample.amp*Math.sin(sample.phase):0,compression=sample?Math.max(0,Math.cos(sample.phase))*sample.amp:0;dummy.position.set(base.q+u,base.y,base.z);dummy.updateMatrix();particles.setMatrixAt(i,dummy.matrix);color.setRGB(.12+.28*compression,.38+.55*compression,.32+.46*compression);particles.setColorAt(i,color);i++;}particles.instanceMatrix.needsUpdate=true;particles.instanceColor.needsUpdate=true;tracked.position.x=4.52+field.displacement(4.52);}
  rings.forEach((ring,i)=>{const event=field.rings[i],distance=event?(field.t-event.time)*DISPLAY_SPEED:-1;ring.visible=awake&&distance>=.2&&distance<11.3;if(ring.visible){ring.position.set(distance,1.25,0);const radius=.73+distance*.055;ring.scale.set(radius,radius,1);ring.material.opacity=event.amp*.76*Math.min(1,(11.3-distance)/1.3);}});
  fx.visible=awake&&age<.9;shock.scale.setScalar(.2+age*5);shock.material.opacity=Math.max(0,1-age/.65)*(reduced?.35:.9);flash.material.opacity=reduced?0:Math.max(0,.55*(1-age/.16));for(const{n,a}of shards){n.position.set(.3+age*(.6+Math.sin(a)*.6),1.4+Math.sin(a)*age*3.5,Math.cos(a)*age*3.5);n.scale.setScalar(Math.max(0,(1-age/.8))*1.5);n.rotation.set(a+age*5,a*.7,age*4);}
  controls.update();composer.render();
  if(awake){label('cone-label',new T.Vector3(-.3,2.98,0));label('parcel-label',new T.Vector3(4.52,1.8,.43));label('wave-label',new T.Vector3(8.8,2.9,0));}
 }
 return {render,resetView(awake){camera.position.copy(awake?activeCam:plainCam);controls.target.copy(awake?activeTarget:plainTarget);camTransition=false;controls.update();},get metrics(){const box3=new T.Box3().setFromObject(object),points=[];for(const x of[box3.min.x,box3.max.x])for(const y of[box3.min.y,box3.max.y])for(const z of[box3.min.z,box3.max.z]){const v=new T.Vector3(x,y,z).project(camera);points.push({x:(v.x+1)*width/2,y:(1-v.y)*height/2});}const speakerBounds={left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))};const projected=cone.getWorldPosition(new T.Vector3()).project(camera),ahead=new T.Vector3(3,1.25,0).project(camera);return{speakerBounds,sourceScreen:{x:(projected.x+1)*width/2,y:(1-projected.y)*height/2,dx:(ahead.x-projected.x)*width/2,dy:(projected.y-ahead.y)*height/2},coneX:cone.position.x,particleCount:count,particlesVisible:particles.visible,ringsVisible:rings.filter(r=>r.visible).length,ringPositions:rings.filter(r=>r.visible).map(r=>r.position.x),ringOpacity:rings.filter(r=>r.visible).map(r=>r.material.opacity),transformed:armor.visible,burstVisible:fx.visible,reducedMotion:reduced,camera:camera.position.toArray(),webgl2:renderer.getContext() instanceof WebGL2RenderingContext};}};
}

