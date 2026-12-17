import {
  AdditiveBlending, BackSide, BufferGeometry, Float32BufferAttribute, Group,
  LineSegments, Matrix4, Mesh, NoColorSpace, OrthographicCamera, Points, Quaternion,
  Scene, ShaderMaterial, SphereGeometry, TextureLoader, Vector3, WebGLRenderer,
} from 'three';

const PI=Math.PI, deg=PI/180;
const axisX=new Vector3(1,0,0), axisY=new Vector3(0,1,0), geoNorth=new Vector3(0,0,1);
const locations=[
  [-74.01,40.71],[4.48,51.92],[-9.14,38.72],[-46.63,-23.55],[-17.44,14.72],
  [55.27,25.20],[18.42,-33.92],[-80.19,25.76],[103.82,1.35],[139.69,35.69],
  [151.21,-33.87],[-118.24,34.05],[72.88,19.08],[-70.66,-33.45],[121.47,31.23],
];
// Illustrations only, not an operational route network.
const links=[
  [0,1,.22],[7,2,.14],[1,5,.14],[2,3,.20],[4,6,.16],[3,6,.22],
  [5,12,.13],[12,8,.14],[8,14,.14],[14,9,.10],[8,10,.17],[9,11,.22],[11,0,.18],[13,3,.12],
];
const globeVertex=`
varying vec3 vGeo;
varying vec3 vNormal;
void main(){
  vGeo=position;
  vNormal=normalize(normalMatrix*normal);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`;
const globeFragment=`
uniform sampler2D dayMap;
uniform sampler2D nightMap;
varying vec3 vGeo;
varying vec3 vNormal;
void main(){
  vec3 p=normalize(vGeo), n=normalize(vNormal);
  float lon=atan(p.y,p.x), lat=asin(clamp(p.z,-1.0,1.0));
  vec2 uv=vec2(fract(lon/6.2831853+0.5),lat/3.14159265+0.5);
  vec3 day=texture2D(dayMap,uv).rgb, night=texture2D(nightMap,uv).rgb;
  float lit=dot(n,normalize(vec3(.72,.64,.25)));
  float phase=smoothstep(-.16,.47,lit), bright=.19+.81*max(lit,0.0);
  vec3 light=(vec3(.06,.12,.19)+day*vec3(.67,.87,1.10))*(.46+.54*bright);
  float cities=pow(smoothstep(.09,.76,max(night.r,night.g*.83)),.91);
  vec3 dark=vec3(.023,.061,.109)+day*vec3(.12,.25,.43)*.44+
    cities*vec3(.84,.59,.30)*(.28+.72*max(0.0,n.z));
  vec3 surface=mix(dark,light,phase);
  float cloud=sin(lon*9.0+2.7*sin(lat*9.0))*sin(lat*18.0+1.8*cos(lon*13.0));
  cloud+=.5*sin(lon*21.0+3.0*sin(lat*6.0))*cos(lat*27.0+3.0*cos(lon*7.0));
  cloud+=.2*sin(lon*44.0+cos(lat*41.0))*sin(lat*49.0+2.0*sin(lon*19.0));
  surface=mix(surface,vec3(.64,.81,.92),smoothstep(.56,1.37,cloud)*phase*(.25+.62*bright)*.26);
  float rim=pow(1.0-max(0.0,n.z),4.0)*(.14+.86*smoothstep(-.2,.58,lit));
  surface+=rim*vec3(.09,.31,.53);
  gl_FragColor=vec4(surface,1.0);
}`;
const shellFragment=`
varying vec3 vNormal;
void main(){
  vec3 n=normalize(vNormal);
  float rim=pow(clamp(1.0-abs(n.z),0.0,1.0),4.7);
  float key=.12+.88*smoothstep(-.44,.83,dot(n.xy,normalize(vec2(.72,.64))));
  gl_FragColor=vec4(.17,.53,.92,rim*key*.44);
}`;
const lineVertex=`
attribute float along;
attribute float phase;
varying float vAlong;
varying float vPhase;
varying float vFace;
void main(){
  vAlong=along; vPhase=phase;
  vFace=smoothstep(-.08,.32,(modelViewMatrix*vec4(position,0.0)).z);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`;
const lineFragment=`
uniform float time;
varying float vAlong;
varying float vPhase;
varying float vFace;
void main(){
  float d=abs(fract(vAlong-fract(time*.19+vPhase)+.5)-.5);
  float pulse=1.0-smoothstep(.0,.14,d);
  gl_FragColor=vec4(mix(vec3(.28,.64,.80),vec3(.62,.98,.88),pulse),vFace*(.33+.62*pulse));
}`;
const pointVertex=`
attribute float phase;
attribute float moving;
uniform float dpr;
varying float vPhase;
varying float vFace;
varying float vMoving;
void main(){
  float z=(modelViewMatrix*vec4(position,0.0)).z;
  vFace=smoothstep(.05,.66,z);
  vPhase=phase;vMoving=moving;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
  gl_PointSize=(moving>.5?8.0:15.0)*dpr;
}`;
const pointFragment=`
uniform float time;
varying float vPhase;
varying float vFace;
varying float vMoving;
void main(){
  float r=length(gl_PointCoord-.5)*2.0;
  float core=1.0-smoothstep(.09,.28,r);
  float halo=(1.0-smoothstep(.06,.97,r))*.43;
  float wink=.84+.16*sin(time*1.8+vPhase*6.28318);
  vec3 c=mix(vec3(.25,.84,.77),vec3(.80,1.0,.95),core);
  float i=vFace*(core+halo)*(vMoving>.5?.92:wink);
  gl_FragColor=vec4(c,clamp(i,0.0,1.0));
}`;

function unit(lon,lat){
  const a=lon*deg,b=lat*deg;
  return new Vector3(Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b));
}
function orientation(){
  const a=-23*deg,b=28*deg,r=-9*deg, f=unit(-23,28);
  const e=new Vector3(-Math.sin(a),Math.cos(a),0);
  const n=new Vector3(-Math.sin(b)*Math.cos(a),-Math.sin(b)*Math.sin(a),Math.cos(b));
  const er=e.clone().multiplyScalar(Math.cos(r)).addScaledVector(n,Math.sin(r));
  const nr=n.clone().multiplyScalar(Math.cos(r)).addScaledVector(e,-Math.sin(r));
  return new Quaternion().setFromRotationMatrix(new Matrix4().set(
    er.x,er.y,er.z,0,nr.x,nr.y,nr.z,0,f.x,f.y,f.z,0,0,0,0,1,
  ));
}
function arcPoint(a,b,t,height,out){
  const omega=Math.acos(Math.min(1,Math.max(-1,a.dot(b)))),denom=Math.sin(omega);
  return out.copy(a).multiplyScalar(Math.sin((1-t)*omega)/denom).addScaledVector(b,Math.sin(t*omega)/denom)
    .multiplyScalar(1+height*Math.sin(PI*t));
}
function createGeography(compact){
  const cities=locations.map(([lon,lat])=>unit(lon,lat));
  const routes=(compact?links.filter((_,i)=>i%3!==2):links).map(([a,b,h],i)=>({a:cities[a],b:cities[b],h,phase:(i*.61803398875)%1}));
  const seg=compact?32:52,positions=[],along=[],phase=[],scratch=new Vector3();
  for(const r of routes)for(let i=0;i<seg;i++)for(const f of [i/seg,(i+1)/seg]){
    arcPoint(r.a,r.b,f,r.h,scratch);positions.push(scratch.x,scratch.y,scratch.z);along.push(f);phase.push(r.phase);
  }
  const lines=new BufferGeometry();
  lines.setAttribute('position',new Float32BufferAttribute(positions,3));
  lines.setAttribute('along',new Float32BufferAttribute(along,1));
  lines.setAttribute('phase',new Float32BufferAttribute(phase,1));
  const pp=[],pf=[],moving=[];
  for(let i=0;i<cities.length;i++){
    const p=cities[i];pp.push(p.x*1.004,p.y*1.004,p.z*1.004);pf.push((i*.43)%1);moving.push(0);
  }
  for(const r of routes){arcPoint(r.a,r.b,r.phase,r.h,scratch);pp.push(scratch.x,scratch.y,scratch.z);pf.push(r.phase);moving.push(1);}
  const points=new BufferGeometry();
  points.setAttribute('position',new Float32BufferAttribute(pp,3));
  points.setAttribute('phase',new Float32BufferAttribute(pf,1));
  points.setAttribute('moving',new Float32BufferAttribute(moving,1));
  return {cities,routes,lines,points};
}

export function canUseInteractiveEarth(){
  if(typeof window==='undefined'||!('WebGL2RenderingContext' in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return false;
  if(navigator.connection?.saveData||(navigator.deviceMemory&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2))return false;
  return true;
}

export function mountInteractiveEarth(host,{onReady=()=>{},onFallback=()=>{},assets,signal}={}){
  const stage=host.closest('[data-cinematic-stage]');
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(!stage||!canUseInteractiveEarth()||signal?.aborted){onFallback('device preference or WebGL2 unavailable');return ()=>{};}
  const compact=window.matchMedia('(max-width: 700px), (pointer: coarse)').matches;
  const file=(k)=>'/melromin-v2/earth-'+k+'-'+(compact?'compact':'standard')+'.webp';
  let renderer;
  try{
    renderer=new WebGLRenderer({alpha:true,antialias:!compact,powerPreference:'low-power'});
  }catch{onFallback('WebGL2 context could not be created');return ()=>{};}
  const canvas=renderer.domElement;
  canvas.tabIndex=0;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Interactive Earth with illustrative freight routes. Drag or use arrow keys to rotate.');
  canvas.dataset.earthCanvas='';
  renderer.setClearColor(0,0);
  renderer.debug.onShaderError=()=>{throw new Error('Globe shader could not be compiled');};
  const scene=new Scene(), group=new Group(), camera=new OrthographicCamera(-1.208,1.208,1.208,-1.208,.1,10);
  camera.position.z=3.6;
  group.quaternion.copy(orientation());scene.add(group);
  const target=group.quaternion.clone(), turn=new Quaternion(), scratch=new Vector3();
  const clock={value:0}, pixelRatio={value:1};
  const geos=createGeography(compact);
  const lineMaterial=new ShaderMaterial({uniforms:{time:clock},vertexShader:lineVertex,fragmentShader:lineFragment,transparent:true,depthWrite:false,blending:AdditiveBlending});
  const pointMaterial=new ShaderMaterial({uniforms:{time:clock,dpr:pixelRatio},vertexShader:pointVertex,fragmentShader:pointFragment,transparent:true,depthWrite:false,blending:AdditiveBlending});
  const skin=new ShaderMaterial({uniforms:{dayMap:{value:null},nightMap:{value:null}},vertexShader:globeVertex,fragmentShader:globeFragment});
  const air=new ShaderMaterial({vertexShader:globeVertex,fragmentShader:shellFragment,side:BackSide,transparent:true,depthWrite:false,blending:AdditiveBlending});
  const earthGeo=new SphereGeometry(1,compact?48:64,compact?32:48);
  const airGeo=new SphereGeometry(1.029,48,32);
  const earth=new Mesh(earthGeo,skin), atmosphere=new Mesh(airGeo,air);
  const connectionLines=new LineSegments(geos.lines,lineMaterial), points=new Points(geos.points,pointMaterial);
  atmosphere.renderOrder=1;connectionLines.renderOrder=2;points.renderOrder=3;
  group.add(earth,atmosphere,connectionLines,points);
  const axis=geoNorth.clone(), textures=[];
  let raf=0, previous=0, elapsed=0, idle=0, rate=0, active=false, ready=false, visible=true, requestedPause=false, disposed=false;
  let pointer=null, renderOnce=true, lastInput=0, slowCount=0,lastCanvasFrame=0;
  const controller=new AbortController(), listen={signal:controller.signal};
  const pulseAttribute=geos.points.getAttribute('position');
  const button=stage.parentElement.querySelector('[data-earth-pause]');
  function togglePause(){
    requestedPause=!requestedPause;
    if(button){button.setAttribute('aria-pressed',String(requestedPause));button.setAttribute('aria-label',requestedPause?'Play globe motion':'Pause globe motion');}
    stage.dataset.earthMotion=requestedPause?'paused':'playing';stage.parentElement.dataset.earthMotion=stage.dataset.earthMotion;
    previous=0;lastCanvasFrame=0;idle=0;rate=0;renderOnce=true;ensure();
  }
  function size(){
    if(disposed)return;
    const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
    const dpi=Math.min(window.devicePixelRatio||1,compact?1.08:1.38,1050/Math.max(w,h));
    pixelRatio.value=dpi;renderer.setPixelRatio(dpi);renderer.setSize(w,h,false);
    const x=1.208*w/h;
    camera.left=-x;camera.right=x;camera.top=1.208;camera.bottom=-1.208;
    camera.updateProjectionMatrix();
    renderOnce=true;ensure();
  }
  function stop(){
    if(raf)cancelAnimationFrame(raf);
    raf=0;previous=0;lastCanvasFrame=0;
  }
  function ensure(){
    if(!raf&&!disposed&&ready&&visible&&!document.hidden)raf=requestAnimationFrame(tick);
  }
  function turnBy(x,y){
    target.premultiply(turn.setFromAxisAngle(axisY,x));
    target.premultiply(turn.setFromAxisAngle(axisX,y));
    target.normalize();lastInput=performance.now();idle=0;rate=0;renderOnce=true;ensure();
  }
  function tick(now){
    raf=0;
    if(disposed||!ready||!visible||document.hidden)return;
    const frame=now-previous;
    if(previous&&frame<(compact?40:30)){ensure();return;}
    const dt=previous?Math.min(.08,frame/1000):.025;
    previous=now;
    // Fall back if actual sustained rendering cadence is unusably low; skip starts, drags and hidden tabs.
    if(!active&&!requestedPause&&elapsed>2&&lastCanvasFrame){
      slowCount=now-lastCanvasFrame>112?slowCount+1:Math.max(0,slowCount-2);
      if(slowCount>=22){fail('rendering cadence too low');return;}
    }
    lastCanvasFrame=now;
    const t=now-lastInput;
    if(!requestedPause){
      elapsed+=dt;clock.value=elapsed;
      idle=(!pointer&&t>900)?Math.min(1,idle+dt*.42):0;
      rate=idle*.119;
      if(rate)target.multiply(turn.setFromAxisAngle(axis,rate*dt));
      geos.routes.forEach((a,i)=>{
        const f=(clock.value*.19+a.phase)%1;arcPoint(a.a,a.b,f,a.h,scratch);
        pulseAttribute.setXYZ(geos.cities.length+i,scratch.x,scratch.y,scratch.z);
      });pulseAttribute.needsUpdate=true;
    }
    group.quaternion.slerp(target,1-Math.exp(-dt*(active?28:16)));
    try{renderer.render(scene,camera);}catch{fail('WebGL render failed');return;}
    renderOnce=false;
    if(!requestedPause||active||group.quaternion.angleTo(target)>.003||renderOnce)ensure();
  }
  function hit(e){
    const b=canvas.getBoundingClientRect(),r=b.height*.423;
    return Math.hypot(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)<r;
  }
  function down(e){
    if(!ready||pointer||e.button>0||!e.isPrimary||!hit(e))return;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,touch:e.pointerType==='touch',suppressed:false};
    lastInput=performance.now();idle=0;rate=0;
    if(!pointer.touch){active=true;canvas.dataset.dragging='true';try{canvas.setPointerCapture(e.pointerId);}catch{}}
  }
  function move(e){
    if(!pointer||pointer.id!==e.pointerId||pointer.suppressed)return;
    if(!active){
      const x=Math.abs(e.clientX-pointer.sx),y=Math.abs(e.clientY-pointer.sy);
      if(y>8&&y>x*1.15){pointer.suppressed=true;return;}
      if(x<8||x<=y*1.15)return;
      pointer.x=e.clientX;pointer.y=e.clientY;active=true;canvas.dataset.dragging='true';
      try{canvas.setPointerCapture(e.pointerId);}catch{}
    }
    const speed=4.6/Math.max(230,canvas.clientHeight);
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    pointer.x=e.clientX;pointer.y=e.clientY;
    turnBy(dx*speed,dy*speed);
  }
  function end(e){
    if(!pointer||pointer.id!==e.pointerId)return;
    pointer=null;active=false;delete canvas.dataset.dragging;
    lastInput=performance.now();idle=0;rate=0;previous=0;lastCanvasFrame=0;ensure();
  }
  function key(e){
    const input={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]}[e.key];
    if(input){e.preventDefault();turnBy(...input);}
  }
  function cleanup(){
    if(disposed)return;disposed=true;
    stop();controller.abort();resize.disconnect();observer.disconnect();stage.parentElement?.removeAttribute('data-earth-active');
    textures.forEach(t=>t.dispose());
    [earthGeo,airGeo,geos.lines,geos.points,skin,air,lineMaterial,pointMaterial].forEach(i=>i.dispose());
    renderer.dispose();canvas.remove();delete stage.dataset.earthReady;delete stage.dataset.earthMotion;
  }
  function fail(reason){if(disposed)return;cleanup();onFallback(reason);}
  const resize=new ResizeObserver(size);
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;if(visible){renderOnce=true;ensure();}else stop();
  },{threshold:.05});
  resize.observe(host);observer.observe(host);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('WebGL context lost');},listen);
  canvas.addEventListener('pointerdown',down,listen);
  canvas.addEventListener('pointermove',move,listen);
  for(const e of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(e,end,listen);
  canvas.addEventListener('keydown',key,listen);
  button?.addEventListener('click',togglePause,listen);
  document.addEventListener('visibilitychange',()=>document.hidden?stop():ensure(),listen);
  reduce.addEventListener('change',e=>{if(e.matches)fail('reduced-motion preference');},listen);
  signal?.addEventListener('abort',cleanup,{once:true,signal:controller.signal});

  const loader=new TextureLoader();
  const fetchTexture=(name)=>loader.loadAsync(assets?.[name]||file(name)).then(t=>{
    if(disposed){t.dispose();return null;}
    t.colorSpace=NoColorSpace;textures.push(t);return t;
  });
  Promise.all([fetchTexture('day'),fetchTexture('night')]).then(([day,night])=>{
    if(disposed||!day||!night)return;
    skin.uniforms.dayMap.value=day;skin.uniforms.nightMap.value=night;
    host.append(canvas);size();
    try{renderer.render(scene,camera);}catch{fail('WebGL render failed');return;}
    ready=true;stage.dataset.earthReady='true';stage.dataset.earthMotion='playing';stage.parentElement.dataset.earthActive='true';onReady();ensure();
  }).catch(()=>fail('Earth textures could not be loaded'));
  return cleanup;
}
