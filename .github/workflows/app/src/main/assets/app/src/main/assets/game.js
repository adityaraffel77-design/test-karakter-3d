var $=function(i){return document.getElementById(i)};
var W=innerWidth,H=innerHeight;
var scene=new THREE.Scene();
scene.background=new THREE.Color(0xf0f0f0);
scene.fog=new THREE.Fog(0xf0f0f0,20,80);
var cam=new THREE.PerspectiveCamera(65,W/H,0.05,200);
cam.rotation.order="YXZ";
var vmScene=new THREE.Scene();
var vmCam=new THREE.PerspectiveCamera(65,W/H,0.01,5);
var ren=new THREE.WebGLRenderer({antialias:true});
ren.autoClear=false;
ren.setClearColor(0xf0f0f0,1);
ren.setPixelRatio(Math.min(devicePixelRatio,2));
ren.setSize(W,H);
ren.shadowMap.enabled=true;
document.body.appendChild(ren.domElement);
addEventListener("resize",function(){W=innerWidth;H=innerHeight;cam.aspect=vmCam.aspect=W/H;cam.updateProjectionMatrix();vmCam.updateProjectionMatrix();ren.setSize(W,H)});

scene.add(new THREE.HemisphereLight(0xffffff,0xd8d8d8,0.5));
var sun=new THREE.DirectionalLight(0xffffff,0.55);
sun.position.set(6,12,4);
sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
var sc=sun.shadow.camera;sc.left=-12;sc.right=12;sc.top=12;sc.bottom=-12;sc.near=1;sc.far=40;
scene.add(sun);scene.add(sun.target);

vmScene.add(new THREE.HemisphereLight(0xffffff,0x888888,0.9));
var vl=new THREE.DirectionalLight(0xffffff,0.7);vl.position.set(0.5,1,0.6);vmScene.add(vl);

function M(c){return new THREE.MeshStandardMaterial({color:c,roughness:0.95,metalness:0})}

var hitables=[],targets=[];

var cv=document.createElement("canvas");cv.width=cv.height=256;
var cx=cv.getContext("2d"),idt=cx.createImageData(256,256);
for(var i=0;i<idt.data.length;i+=4){var v=232+Math.random()*14;idt.data[i]=idt.data[i+1]=idt.data[i+2]=v;idt.data[i+3]=255}
cx.putImageData(idt,0,0);
var tex=new THREE.CanvasTexture(cv);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(120,120);
var gr=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({map:tex,roughness:1,metalness:0}));
gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;scene.add(gr);hitables.push(gr);

function tgtTex(){
  var c=document.createElement("canvas");c.width=c.height=128;
  var x=c.getContext("2d"),cols=["#d33","#fff","#d33","#fff","#d33"];
  for(var i=0;i<5;i++){x.fillStyle=cols[i];x.beginPath();x.arc(64,64,64-i*12,0,6.283);x.fill()}
  return new THREE.CanvasTexture(c);
}
var tt=tgtTex();
var tPos=[[-7,-14],[0,-18],[7,-14],[-12,-24],[4,-26],[13,-22]];
tPos.forEach(function(p){
  var g=new THREE.Group();g.position.set(p[0],0,p[1]);scene.add(g);
  var post=new THREE.Mesh(new THREE.BoxGeometry(0.07,1.3,0.07),M(0xe8e8e8));post.position.set(0,0.65,-0.06);post.castShadow=true;g.add(post);
  var body=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.42,0.06,28),M(0xf2f2f2));body.rotation.x=Math.PI/2;body.position.y=1.35;body.castShadow=true;g.add(body);
  var face=new THREE.Mesh(new THREE.CircleGeometry(0.4,32),new THREE.MeshBasicMaterial({map:tt}));face.position.set(0,1.35,0.031);g.add(face);
  var t={g:g,down:0,k:0};
  body.userData.t=t;face.userData.t=t;
  hitables.push(body,face,post);targets.push(t);
});

var obs=[],pm=M(0xf2f2f2);
for(var n=0;n<26;n++){
  var s=0.6+Math.random()*1.8,ph0=0.4+Math.random()*2.2,box=Math.random()<0.5;
  var a=Math.random()*6.283,r=6+Math.random()*30,px=Math.cos(a)*r,pz=Math.sin(a)*r,bad=false;
  for(var q=0;q<tPos.length;q++)if(Math.hypot(px-tPos[q][0],pz-tPos[q][1])<3.5)bad=true;
  if(bad){n--;continue}
  var pr=new THREE.Mesh(box?new THREE.BoxGeometry(s,ph0,s):new THREE.CylinderGeometry(s*0.5,s*0.55,ph0,20),pm);
  pr.position.set(px,ph0/2,pz);
  pr.rotation.y=Math.random()*3;
  pr.castShadow=pr.receiveShadow=true;scene.add(pr);hitables.push(pr);
  obs.push({x:px,z:pz,r:s*(box?0.72:0.55),h:ph0});
}

var cMetal=M(0x1f2022),cPoly=M(0x2e3033),cGrey=M(0x45484c),cSkin=M(0xdcd6d0),cShirt=M(0xf4f4f4);
function bx(w,h,d,mat,x,y,z,parent){var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m}
function cy(r1,r2,l,mat,x,y,z,parent){var m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,l,16),mat);m.position.set(x,y,z);m.rotation.x=Math.PI/2;parent.add(m);return m}
function limb(p1,p2,r1,r2,mat,parent){
  var a=new THREE.Vector3().fromArray(p1),b=new THREE.Vector3().fromArray(p2),d=b.clone().sub(a),l=d.length();
  var m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,l,14),mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
  parent.add(m);return m;
}
function flashTex(){
  var c=document.createElement("canvas");c.width=c.height=64;
  var x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,"rgba(255,255,230,1)");g.addColorStop(0.3,"rgba(255,200,90,0.9)");g.addColorStop(1,"rgba(255,120,0,0)");
  x.fillStyle=g;x.fillRect(0,0,64,64);
  return new THREE.CanvasTexture(c);
}

var vm=new THREE.Group();vmScene.add(vm);
var gun=new THREE.Group();vm.add(gun);
bx(0.05,0.07,0.17,cMetal,0,-0.035,0.02,gun);
bx(0.052,0.052,0.27,cMetal,0,0.026,-0.03,gun);
bx(0.022,0.012,0.27,cGrey,0,0.058,-0.03,gun);
bx(0.022,0.03,0.025,cMetal,0,0.07,0.08,gun);
bx(0.022,0.04,0.03,cMetal,0,0.055,-0.43,gun);
bx(0.01,0.045,0.01,cMetal,0,0.082,-0.43,gun);
cy(0.031,0.031,0.27,cPoly,0,0.02,-0.285,gun);
cy(0.011,0.011,0.14,cMetal,0,0.02,-0.49,gun);
cy(0.0155,0.0155,0.07,cMetal,0,0.02,-0.585,gun);
var mag=new THREE.Group();mag.position.set(0,-0.07,-0.02);mag.rotation.x=0.14;gun.add(mag);
bx(0.034,0.15,0.052,cPoly,0,-0.075,0,mag);
var magY=mag.position.y;
var grip=bx(0.032,0.1,0.042,cPoly,0,-0.115,0.088,gun);grip.rotation.x=-0.35;
bx(0.01,0.02,0.05,cMetal,0,-0.085,0.025,gun);
cy(0.02,0.02,0.16,cMetal,0,0.015,0.2,gun);
bx(0.045,0.085,0.14,cPoly,0,-0.005,0.335,gun);
bx(0.047,0.09,0.015,cMetal,0,-0.005,0.41,gun);
bx(0.028,0.014,0.03,cMetal,0,0.05,0.115,gun);

var muzzle=new THREE.Group();muzzle.position.set(0,0.02,-0.63);gun.add(muzzle);
var fl=new THREE.Mesh(new THREE.PlaneGeometry(0.2,0.2),new THREE.MeshBasicMaterial({map:flashTex(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
fl.visible=false;muzzle.add(fl);
var mfl=new THREE.PointLight(0xffaa55,0,2);muzzle.add(mfl);

var rh=new THREE.Mesh(new THREE.SphereGeometry(0.04,14,12),cSkin);rh.scale.set(0.9,1.2,1);rh.position.set(0.025,-0.115,0.1);gun.add(rh);
for(var i=0;i<4;i++){var fg=new THREE.Mesh(new THREE.CylinderGeometry(0.0095,0.0095,0.05,8),cSkin);fg.rotation.z=Math.PI/2;fg.position.set(-0.002,-0.082-i*0.02,0.062);gun.add(fg)}
var th1=new THREE.Mesh(new THREE.CylinderGeometry(0.011,0.009,0.06,8),cSkin);th1.rotation.x=Math.PI/2;th1.position.set(-0.022,-0.075,0.085);gun.add(th1);
var lh=new THREE.Mesh(new THREE.SphereGeometry(0.042,14,12),cSkin);lh.scale.set(1.1,0.8,1.2);lh.position.set(-0.02,-0.03,-0.29);gun.add(lh);
for(var i=0;i<4;i++){var fg2=new THREE.Mesh(new THREE.CylinderGeometry(0.0095,0.0095,0.055,8),cSkin);fg2.rotation.z=Math.PI/2;fg2.position.set(0.012,-0.018,-0.255-i*0.02);gun.add(fg2)}
var th2=new THREE.Mesh(new THREE.CylinderGeometry(0.011,0.009,0.06,8),cSkin);th2.rotation.x=Math.PI/2;th2.position.set(-0.033,0.012,-0.31);gun.add(th2);
limb([0.02,-0.11,0.11],[0.07,-0.2,0.38],0.03,0.04,cSkin,gun);
limb([0.07,-0.2,0.38],[0.12,-0.28,0.62],0.05,0.058,cShirt,gun);
limb([-0.03,-0.035,-0.28],[-0.16,-0.1,0.0],0.03,0.04,cSkin,gun);
limb([-0.16,-0.1,0.0],[-0.30,-0.16,0.26],0.05,0.058,cShirt,gun);
var vmBase=new THREE.Vector3(0.11,-0.11,-0.5);

var decals=[],di=0;
for(var i=0;i<60;i++){
  var dc=new THREE.Mesh(new THREE.CircleGeometry(0.035,10),new THREE.MeshBasicMaterial({color:0x2b2b2b,transparent:true,opacity:0.75,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}));
  dc.visible=false;scene.add(dc);decals.push(dc);
}
function decal(h){
  var n=h.face.normal.clone().transformDirection(h.object.matrixWorld);
  var d=decals[di++%60];
  d.position.copy(h.point).addScaledVector(n,0.012);
  d.lookAt(h.point.clone().add(n));
  d.visible=true;
}
var trs=[];
function tracer(a,b){
  var g=new THREE.BufferGeometry().setFromPoints([a.clone(),b.clone()]);
  var l=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xffcf70,transparent:true,opacity:0.9}));
  scene.add(l);trs.push({l:l,t:0.07});
}
function updTr(dt){
  for(var i=trs.length-1;i>=0;i--){
    var o=trs[i];o.t-=dt;
    if(o.t<=0){scene.remove(o.l);o.l.geometry.dispose();o.l.material.dispose();trs.splice(i,1)}
    else o.l.material.opacity=o.t/0.07;
  }
}

var AC=null,nb=null;
function audioInit(){
  if(AC){if(AC.state==="suspended")AC.resume();return}
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    var n=Math.floor(AC.sampleRate*0.3),b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);
    for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
    nb=b;
  }catch(e){}
}
function sfx(){
  if(!AC||!nb)return;
  var s=AC.createBufferSource();s.buffer=nb;
  var f=AC.createBiquadFilter();f.type="lowpass";f.frequency.value=2400;
  var g=AC.createGain();g.gain.value=0.5;
  s.connect(f);f.connect(g);g.connect(AC.destination);s.start();
  var o=AC.createOscillator(),og=AC.createGain(),t0=AC.currentTime;
  o.frequency.setValueAtTime(140,t0);o.frequency.exponentialRampToValueAtTime(40,t0+0.12);
  og.gain.setValueAtTime(0.5,t0);og.gain.exponentialRampToValueAtTime(0.001,t0+0.14);
  o.connect(og);og.connect(AC.destination);o.start();o.stop(t0+0.15);
}

var P={x:0,z:2,y:0,vy:0,spd:0},yaw=0,pitch=0;
var jx=0,jy=0,keys={},wantJump=false,firing=false,ph=0,T=0;
var ammo=30,reserve=120,reloadT=0,fireCd=0,flashT=0,kick=0,score=0,hmT=0;
var rc=new THREE.Raycaster();rc.far=80;

function updAmmo(){$("ammo").textContent=ammo+" / "+reserve}
function reload(){
  if(reloadT>0||ammo>=30||reserve<=0)return;
  reloadT=1.7;$("ammo").textContent="Reload...";
}
function shoot(){
  if(reloadT>0)return;
  if(ammo<=0){reload();return}
  ammo--;fireCd=0.085;kick=1;flashT=0.05;sfx();
  fl.rotation.z=Math.random()*6.28;fl.scale.setScalar(0.8+Math.random()*0.6);
  pitch+=0.0045+Math.random()*0.003;yaw+=(Math.random()-0.5)*0.004;
  var sp=0.006+Math.min(P.spd,5)*0.0012;
  rc.setFromCamera({x:(Math.random()-0.5)*sp,y:(Math.random()-0.5)*sp},cam);
  var hs=rc.intersectObjects(hitables,false);
  var o=new THREE.Vector3();muzzle.getWorldPosition(o);o.applyMatrix4(cam.matrixWorld);
  var end;
  if(hs.length){
    var h=hs[0];end=h.point.clone();
    var t=h.object.userData.t;
    if(t){
      if(t.down<=0){t.down=2.5;score++;$("score").textContent="Kena: "+score;$("hm").classList.add("on");hmT=0.12}
    } else decal(h);
  } else end=rc.ray.at(60,new THREE.Vector3());
  tracer(o,end);
  updAmmo();
}

function animVM(dt,amp,run){
  kick+=(0-kick)*Math.min(1,dt*14);
  var f=reloadT>0?1-reloadT/1.7:0,rk=reloadT>0?Math.sin(Math.PI*f):0;
  var bob=Math.sin(ph)*0.008*amp,bobY=Math.abs(Math.cos(ph))*0.01*amp;
  vm.position.set(vmBase.x+bob,vmBase.y+bobY+Math.sin(T*1.5)*0.002-rk*0.12-(run?0.02:0),vmBase.z+kick*0.04);
  vm.rotation.set(kick*0.05+rk*0.35-(run?0.05:0),0,rk*0.5);
  mag.position.y=magY-0.2*Math.max(0,Math.sin(Math.PI*Math.min(1,Math.max(0,(f-0.2)/0.5))));
  mag.visible=!(reloadT>0&&f>0.38&&f<0.52);
  if(flashT>0){flashT-=dt;fl.visible=true;mfl.intensity=1.6}else{fl.visible=false;mfl.intensity=0}
}

function step(dt){
  T+=dt;
  var ix=jx+((keys.KeyD||keys.ArrowRight)?1:0)-((keys.KeyA||keys.ArrowLeft)?1:0);
  var iy=jy+((keys.KeyW||keys.ArrowUp)?1:0)-((keys.KeyS||keys.ArrowDown)?1:0);
  var m=Math.hypot(ix,iy);if(m>1){ix/=m;iy/=m;m=1}
  var fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
  var dx=fx*iy+rx*ix,dz=fz*iy+rz*ix;
  var run=(m>0.85)||keys.ShiftLeft||keys.ShiftRight;
  var tgt=m<0.05?0:(run?5.2:2.8);
  P.spd+=(tgt-P.spd)*Math.min(1,dt*9);
  if(m>0.05){P.x+=dx/m*P.spd*dt;P.z+=dz/m*P.spd*dt}
  for(var i=0;i<obs.length;i++){
    var o=obs[i],ox=P.x-o.x,oz=P.z-o.z,od=Math.hypot(ox,oz),mn=o.r+0.3;
    if(od<mn&&od>0.0001&&P.y<o.h-0.1){P.x=o.x+ox/od*mn;P.z=o.z+oz/od*mn}
  }
  if(wantJump&&P.y<=0.001)P.vy=5.4;
  wantJump=false;
  P.vy-=15*dt;P.y+=P.vy*dt;
  if(P.y<0){P.y=0;P.vy=0}
  var air=P.y>0.02,amp=air?0.2:Math.min(P.spd/4,1.2);
  ph+=dt*(3+P.spd*1.8);
  pitch=Math.max(-1.4,Math.min(1.4,pitch));
  cam.position.set(P.x,P.y+1.62+Math.abs(Math.sin(ph))*0.03*amp,P.z);
  cam.rotation.set(pitch,yaw,0);
  cam.updateMatrixWorld();
  fireCd-=dt;
  if(reloadT>0){
    reloadT-=dt;
    if(reloadT<=0){var need=30-ammo,tk=Math.min(need,reserve);ammo+=tk;reserve-=tk;updAmmo()}
  }
  if((firing||keys.KeyF||keys.Enter)&&fireCd<=0)shoot();
  animVM(dt,amp,run&&m>0.05);
  for(var j=0;j<targets.length;j++){
    var t=targets[j];
    if(t.down>0)t.down-=dt;
    t.k+=((t.down>0?1:0)-t.k)*Math.min(1,dt*10);
    t.g.rotation.x=-t.k*Math.PI/2;
  }
  updTr(dt);
  if(hmT>0){hmT-=dt;if(hmT<=0)$("hm").classList.remove("on")}
  sun.position.set(P.x+6,12,P.z+4);sun.target.position.set(P.x,0,P.z);
}

var jid=null,jcx=0,jcy=0,cid=null,clx=0,cly=0,fid=null,jb=$("jb"),jk=$("jk");
addEventListener("pointerdown",function(e){
  audioInit();
  if(e.pointerType==="mouse"&&e.button!==0)return;
  if(e.pointerType!=="mouse"&&e.clientX<innerWidth*0.4){
    if(jid!==null)return;
    jid=e.pointerId;jcx=e.clientX;jcy=e.clientY;
    jb.style.display="block";jb.style.left=jcx+"px";jb.style.top=jcy+"px";
    jk.style.left="35px";jk.style.top="35px";
  } else if(cid===null){cid=e.pointerId;clx=e.clientX;cly=e.clientY}
  $("hud").style.opacity=0;
});
addEventListener("pointermove",function(e){
  if(e.pointerId===jid){
    var dx=e.clientX-jcx,dy=e.clientY-jcy,d=Math.hypot(dx,dy),R=55;
    if(d>R){dx*=R/d;dy*=R/d}
    jk.style.left=(35+dx)+"px";jk.style.top=(35+dy)+"px";
    jx=dx/R;jy=-dy/R;
  } else if(e.pointerId===cid){
    yaw-=(e.clientX-clx)*0.005;
    pitch-=(e.clientY-cly)*0.004;
    clx=e.clientX;cly=e.clientY;
  }
});
function endp(e){
  if(e.pointerId===jid){jid=null;jx=jy=0;jb.style.display="none"}
  if(e.pointerId===cid)cid=null;
  if(e.pointerId===fid){fid=null;firing=false;$("fire").classList.remove("on")}
}
addEventListener("pointerup",endp);
addEventListener("pointercancel",endp);
function flashBtn(b){b.classList.add("on");setTimeout(function(){b.classList.remove("on")},150)}
$("fire").addEventListener("pointerdown",function(e){e.stopPropagation();audioInit();fid=e.pointerId;firing=true;this.classList.add("on")});
$("jump").addEventListener("pointerdown",function(e){e.stopPropagation();wantJump=true;flashBtn(this)});
$("rel").addEventListener("pointerdown",function(e){e.stopPropagation();audioInit();reload();flashBtn(this)});
addEventListener("keydown",function(e){
  audioInit();
  keys[e.code]=true;
  if(e.code==="Space")wantJump=true;
  if(e.code==="KeyR")reload();
  e.preventDefault();
});
addEventListener("keyup",function(e){keys[e.code]=false});

var last=performance.now(),fc=0,ft=0;
function loop(now){
  requestAnimationFrame(loop);
  var dt=Math.min((now-last)/1000,0.05);last=now;
  step(dt);
  ren.clear();ren.render(scene,cam);
  ren.clearDepth();ren.render(vmScene,vmCam);
  fc++;ft+=dt;if(ft>=1){$("fps").textContent=fc+" fps";fc=0;ft=0}
}
requestAnimationFrame(loop);
setTimeout(function(){$("hud").style.opacity=0},7000);
