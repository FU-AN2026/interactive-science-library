// One-dimensional teaching model. Render rate never determines integration step.
export const G=9.8,MU=.1;
export function forces(s){
 const applied=s.right*(s.rightDirection??1)+s.left*(s.leftDirection??-1),limit=s.friction?MU*s.mass*G:0;
 const friction=!limit?0:Math.abs(s.v)<1e-9?-Math.sign(applied)*Math.min(Math.abs(applied),limit):-Math.sign(s.v)*limit;
 const net=applied+friction;return {applied,friction,net,a:net/s.mass};
}
export function advance(s,dt){
 const f=forces(s),nv=s.v+f.a*dt;
 // Integrate to a stop first, then reevaluate static friction for the remaining time.
 if(s.friction&&Math.abs(s.v)>1e-9&&s.v*nv<0){const stop=-s.v/f.a;s.x+=s.v*stop+.5*f.a*stop*stop;s.t+=stop;s.v=0;advance(s,dt-stop);return;}
 s.x+=s.v*dt+.5*f.a*dt*dt;s.v=nv;s.t+=dt;
 if(Math.abs(s.v)<1e-9)s.v=0;
}
export function fresh(values={}){return {left:4,right:4,mass:2,friction:false,x:0,v:0,t:0,...values};}
