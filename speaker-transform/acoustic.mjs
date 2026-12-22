export const SLOW=200,DISPLAY_SPEED=3.6,MODEL_SPEED=340,PARCEL_AMPLITUDE=.12;
export class AcousticField{
 constructor(frequency=440,amplitude=.45){this.reset(frequency,amplitude);}
 reset(frequency,amplitude){this.t=0;this.phase=0;this.frequency=frequency;this.amplitude=amplitude;this.history=[{t:0,phase:0,freq:frequency,amp:amplitude}];this.rings=amplitude>0?[{time:0,amp:amplitude}]:[];}
 advance(dt,frequency,amplitude){
  const old=this.phase,start=this.t;this.t+=dt;this.phase+=2*Math.PI*frequency/SLOW*dt;this.frequency=frequency;this.amplitude=amplitude;
  for(let n=Math.floor(old/(2*Math.PI))+1;n<=Math.floor(this.phase/(2*Math.PI));n++){const time=start+(n*2*Math.PI-old)/(this.phase-old)*dt;if(amplitude>0)this.rings.push({time,amp:amplitude});}
  this.history.push({t:this.t,phase:this.phase,freq:frequency,amp:amplitude});while(this.history.length>2&&this.history[1].t<this.t-7)this.history.shift();while(this.rings.length&&this.rings[0].time<this.t-4)this.rings.shift();
 }
 sample(distance){const time=this.t-distance/DISPLAY_SPEED;if(time<0)return null;const h=this.history;if(time<=h[0].t)return h[0];let lo=0,hi=h.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(h[m].t<=time)lo=m;else hi=m;}const a=h[lo],b=h[hi],r=Math.min(1,Math.max(0,(time-a.t)/(b.t-a.t||1)));return {t:time,phase:a.phase+(b.phase-a.phase)*r,amp:a.amp+(b.amp-a.amp)*r,freq:a.freq+(b.freq-a.freq)*r};}
 displacement(distance){const s=this.sample(distance);return s?PARCEL_AMPLITUDE*s.amp*Math.sin(s.phase):0;}
 get wavelength(){return MODEL_SPEED/this.frequency;}
}
