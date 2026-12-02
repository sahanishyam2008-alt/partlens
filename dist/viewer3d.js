import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const host=document.querySelector('#viewer3d'),tip=document.querySelector('#viewertooltip');
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let onScreen=true,sceneDirty=true,modelSeen=null;
new IntersectionObserver(entries=>{onScreen=entries[0].isIntersecting;if(!onScreen)stopAutoRotation();else sceneDirty=true;}).observe(host);
function stopAutoRotation(){if(typeof controls!=='undefined'){controls.autoRotate=false;document.querySelector('#spin3d').setAttribute('aria-pressed','false');sceneDirty=true;}}
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});}catch(error){host.innerHTML='<div class="viewererror">WebGL is unavailable in this browser. The component catalog and financial panels remain usable. Enable hardware acceleration or open a supported browser for the 3D viewer.</div>';throw error;}
renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.7));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;host.replaceChildren(renderer.domElement);renderer.domElement.setAttribute('aria-label','Interactive 3D laptop. Drag to orbit; scroll to zoom. Parts are also selectable in the catalog.');renderer.domElement.tabIndex=0;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.1,200);camera.position.set(17,15,23);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.075;controls.minDistance=4;controls.maxDistance=43;controls.target.set(0,2,0);controls.maxPolarAngle=Math.PI*.96;controls.autoRotateSpeed=.75;controls.enablePan=true;
scene.add(new THREE.HemisphereLight(0xffffff,0x161418,2.4));const key=new THREE.DirectionalLight(0xffffff,3.0);key.position.set(5,15,10);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.camera.left=-15;key.shadow.camera.right=15;key.shadow.camera.top=18;key.shadow.camera.bottom=-15;key.shadow.bias=-.0003;scene.add(key);const rim=new THREE.DirectionalLight(0xb99adc,1.7);rim.position.set(-10,8,-9);scene.add(rim);const fill=new THREE.DirectionalLight(0xffffff,1.5);fill.position.set(-7,2,7);scene.add(fill);
const root=new THREE.Group();scene.add(root);
const mats={silver:new THREE.MeshStandardMaterial({color:0x8f9bad,metalness:.82,roughness:.29}),edge:new THREE.MeshStandardMaterial({color:0x59667b,metalness:.78,roughness:.3}),dark:new THREE.MeshStandardMaterial({color:0x0d1523,metalness:.35,roughness:.48}),pcb:new THREE.MeshStandardMaterial({color:0x26382e,metalness:.3,roughness:.65}),chip:new THREE.MeshStandardMaterial({color:0x101622,metalness:.35,roughness:.48}),gold:new THREE.MeshStandardMaterial({color:0xb6a270,metalness:.8,roughness:.36}),copper:new THREE.MeshStandardMaterial({color:0x9d6d45,metalness:.88,roughness:.32}),black:new THREE.MeshStandardMaterial({color:0x080c13,roughness:.6}),battery:new THREE.MeshStandardMaterial({color:0x202024,metalness:.3,roughness:.65}),blue:new THREE.MeshStandardMaterial({color:0x6a507f,metalness:.5,roughness:.35}),rubber:new THREE.MeshStandardMaterial({color:0x0d1420,roughness:.95})};
const groups={},pickables=[],animated=[];let selectedId='display',hover=null,explosion=0,targetExplosion=0,mode='assembled',motion=null;
function group(id,parent=root){const g=new THREE.Group();g.userData.partId=id;parent.add(g);(groups[id]??=[]).push(g);return g;}
function mesh(geo,mat,parent,x=0,y=0,z=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);pickables.push(m);return m;}
function box(w,h,d,mat,parent,x=0,y=0,z=0){return mesh(new THREE.BoxGeometry(w,h,d),mat,parent,x,y,z)}
function rounded(w,d,h,r=.15){const sh=new THREE.Shape(),x=-w/2,y=-d/2;sh.moveTo(x+r,y);sh.lineTo(x+w-r,y);sh.quadraticCurveTo(x+w,y,x+w,y+r);sh.lineTo(x+w,y+d-r);sh.quadraticCurveTo(x+w,y+d,x+w-r,y+d);sh.lineTo(x+r,y+d);sh.quadraticCurveTo(x,y+d,x,y+d-r);sh.lineTo(x,y+r);sh.quadraticCurveTo(x,y,x+r,y);const g=new THREE.ExtrudeGeometry(sh,{depth:h,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.025,bevelThickness:.02,curveSegments:8});g.translate(0,0,-h/2);g.rotateX(-Math.PI/2);return g;}
function plate(w,d,h,mat,parent,x=0,y=0,z=0,r=.15){return mesh(rounded(w,d,h,r),mat,parent,x,y,z)}
function cylinder(rad,height,mat,parent,x,y,z,segments=32){return mesh(new THREE.CylinderGeometry(rad,rad,height,segments),mat,parent,x,y,z)}
function tagTexture(text,bg='#172235',fg='#a1b7d3',width=512,height=128){const c=document.createElement('canvas');c.width=width;c.height=height;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,width,height);x.fillStyle=fg;x.font='500 28px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,width/2,height/2);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;}
function label(text,w,d,parent,x,y,z){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:tagTexture(text),side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);parent.add(m);return m;}
const shell=group('casing');plate(13,8.7,.16,mats.silver,shell,0,-.35,0,.32);box(.12,.72,8.15,mats.edge,shell,-6.42,.1,0);box(.12,.72,8.15,mats.edge,shell,6.42,.1,0);box(12.5,.72,.12,mats.edge,shell,0,.1,4.22);box(12.5,.72,.12,mats.edge,shell,0,.1,-4.22);
for(const x of [-5.8,5.8])for(const z of [-3.6,3.6]){cylinder(.15,.055,mats.rubber,shell,x,-.48,z);const screw=cylinder(.065,.025,mats.edge,shell,x,-.46,z+.35,16);box(.08,.009,.012,mats.black,shell,x,-.475,z+.35)}
for(let i=0;i<23;i++){box(.055,.012,1.0,mats.black,shell,-2.5+i*.22,-.45,-2.6)}label('ATLAS COMPUTING  /  MODEL 14  /  REV B',4,.65,shell,0,-.45,1.8).rotation.x=Math.PI/2;
const hardware=new THREE.Group();root.add(hardware);hardware.position.y=-.30;
const board=group('motherboard',hardware);plate(11.8,3.6,.12,mats.pcb,board,0,.09,-2.0,.12);
for(let i=0;i<52;i++){const x=-5.4+(i%13)*.86,z=-3.5+Math.floor(i/13)*.76;const trace=box(.6,.009,.014,mats.gold,board,x,.16,z);box(.013,.009,.35,mats.gold,board,x+.3,.16,z+.17);if(i%3===0){box(.19,.09,.1,mats.chip,board,x+.17,.2,z+.25);box(.04,.09,.08,mats.gold,board,x+.3,.2,z+.25)}}
const cpu=group('cpu',hardware);plate(1.8,1.6,.13,mats.edge,cpu,-1.25,.29,-2.0,.08);box(1.25,.11,1.08,mats.chip,cpu,-1.25,.4,-2.0);label('CPU + iGPU',1.0,.42,cpu,-1.25,.46,-2.0);
const gpu=group('gpu',hardware);plate(1.4,1.25,.13,mats.edge,gpu,1.1,.29,-2.05,.08);box(1,.1,.9,mats.chip,gpu,1.1,.4,-2.05);label('GPU',.75,.35,gpu,1.1,.46,-2.05);for(const [x,z]of[[.1,-2.8],[1.2,-2.8],[2.2,-2.1],[2.2,-1.3]])box(.55,.08,.35,mats.chip,gpu,x,.25,z);
const fans=[];const cooling=group('cooling',hardware);for(const x of [-4.25,4.25]){cylinder(1.05,.16,mats.dark,cooling,x,.29,-2.6,48);const blades=new THREE.Group();blades.position.set(x,.4,-2.6);cooling.add(blades);for(let i=0;i<29;i++){const b=box(.07,.045,.73,mats.edge,blades);const a=i/29*Math.PI*2;b.position.set(Math.cos(a)*.59,0,Math.sin(a)*.59);b.rotation.y=-a+.4;}cylinder(.26,.11,mats.chip,cooling,x,.43,-2.6);fans.push(blades);for(let i=0;i<11;i++)box(.07,.15,.38,mats.dark,cooling,x-.48+i*.095,.28,-3.75);}
function pipe(points,parent,r=.095){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));return mesh(new THREE.TubeGeometry(curve,30,r,10,false),mats.copper,parent)}
pipe([[-4.3,.52,-2.6],[-3,.54,-2.5],[-2.6,.54,-1.7],[-1.2,.54,-1.65],[1,.54,-1.7],[2.8,.54,-2.5],[4.3,.52,-2.6]],cooling);pipe([[-4.3,.57,-2.8],[-2.8,.6,-3.2],[0,.6,-3.25],[2.8,.6,-3.2],[4.3,.57,-2.8]],cooling,.07);
const ram=group('ram',hardware);for(const z of [-.1,.58]){plate(3.15,.56,.08,mats.pcb,ram,-2,.24,z,.025);for(let i=0;i<4;i++)box(.49,.09,.33,mats.chip,ram,-3.08+i*.7,.32,z);for(let i=0;i<19;i++)box(.06,.025,.12,mats.gold,ram,-3.37+i*.15,.25,z+.31);}label('DDR5 / 16 GB',2.1,.25,ram,-2,.37,.58);
const ssd=group('ssd',hardware);plate(2.9,.78,.08,mats.pcb,ssd,2,.24,.3,.05);box(1.85,.06,.6,mats.chip,ssd,1.95,.31,.3);label('512 GB  /  NVMe',2.0,.48,ssd,1.95,.35,.3);cylinder(.065,.04,mats.silver,ssd,3.34,.29,.3);for(let i=0;i<9;i++)box(.06,.025,.14,mats.gold,ssd,.64+i*.07,.25,.3);
const wifi=group('wifi',hardware);plate(.9,.76,.07,mats.pcb,wifi,4.7,.22,.35,.02);box(.68,.09,.5,mats.silver,wifi,4.7,.29,.35);label('Wi-Fi 6E',.6,.35,wifi,4.7,.35,.35);pipe([[4.6,.33,.7],[5.3,.2,.9],[5.6,.19,-.5],[5.5,.2,-3.7]],wifi,.015);
const battery=group('battery',hardware);plate(10.9,2.35,.28,mats.battery,battery,0,.17,2.55,.14);for(const x of [-3.6,0,3.6]){plate(3.5,2.14,.035,mats.dark,battery,x,.33,2.55,.08)}label('ATLAS   |   56 Wh   |   LI-ION',5.5,.7,battery,0,.36,2.6);for(let i=0;i<4;i++)box(.06,.08,.16,[mats.copper,mats.black][i%2],battery,-.13+i*.09,.32,1.28);
const speakers=group('audio',hardware);for(const x of [-5.83,5.83]){plate(.4,2.4,.17,mats.dark,speakers,x,.2,1.7,.12);for(let i=0;i<15;i++)box(.25,.02,.045,mats.black,speakers,x,.3,.75+i*.13)}
const ports=group('ports');for(const side of [-1,1]){const px=side*6.48;for(const [z,len,kind]of[[-2.55,.55,'USB-C'],[-1.4,.7,'USB-A'],[.15,.8,'HDMI'],[1.5,.32,'AUDIO']]){box(.08,.16,len,mats.silver,ports,px,.12,z);box(.09,.10,len-.1,mats.black,ports,px+side*.025,.13,z);if(kind==='USB-A')box(.105,.03,.46,mats.blue,ports,px+side*.04,.14,z);}}
const trackpad=group('trackpad');plate(4.5,1.9,.045,mats.edge,trackpad,0,.47,2.55,.12);plate(4.4,1.8,.035,mats.silver,trackpad,0,.5,2.55,.1);
const deck=group('keyboard');plate(12.8,8.45,.10,mats.silver,deck,0,.38,0,.28);const keyboard=plate(11.65,4.65,.025,mats.dark,deck,0,.45,-1.25,.13);
const legends=[['esc','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12','⌫'],['~','1','2','3','4','5','6','7','8','9','0','-','=','del'],['tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],['caps','A','S','D','F','G','H','J','K','L',';','\'','enter'],['shift','Z','X','C','V','B','N','M',',','.','/','↑','shift'],['ctrl','fn','alt','cmd','space','','','','alt','ctrl','←','↓','→']];
const keyTex=document.createElement('canvas');keyTex.width=2048;keyTex.height=1024;const kx=keyTex.getContext('2d');kx.clearRect(0,0,2048,1024);kx.fillStyle='#a4b5ce';kx.font='27px sans-serif';kx.textAlign='center';kx.textBaseline='middle';
for(let row=0;row<6;row++){const count=row<3?14:13;for(let col=0;col<count;col++){if(row===5&&col>=5&&col<=7)continue;const space=row===5&&col===4;let x=-5.37+col*.82;if(space)x+=1.23;const z=-3.18+row*.74;plate(space?3.2:.7,.6,.065,mats.dark,deck,x,.51,z,.06);const legend=legends[row][col]||'';kx.fillText(legend,(x/11.8+.5)*2048,(z+3.55)/4.55*1024);}}
const kt=new THREE.CanvasTexture(keyTex);kt.colorSpace=THREE.SRGBColorSpace;kt.anisotropy=8;const legendPlane=new THREE.Mesh(new THREE.PlaneGeometry(11.8,4.55),new THREE.MeshBasicMaterial({map:kt,transparent:true,depthWrite:false}));legendPlane.rotation.x=-Math.PI/2;legendPlane.position.set(0,.55,-1.275);deck.add(legendPlane);
// Trackpad belongs to the keyboard deck mechanically, but remains separately selectable.
root.remove(trackpad);deck.add(trackpad);trackpad.position.y=.02;
for(const x of [-5.9,5.9])for(let i=0;i<19;i++)box(.025,.01,.07,mats.dark,deck,x,.46,1.65+i*.09);
const display=group('display');display.position.set(0,.35,-4.12);display.rotation.x=-.25;
// Screen is a closed shell with distinct front and rear faces.
const lid=new THREE.Mesh(rounded(12.75,7.8,.17,.28),mats.silver);lid.rotation.x=Math.PI/2;lid.position.y=3.9;display.add(lid);pickables.push(lid);lid.castShadow=true;
box(12.35,7.38,.09,mats.black,display,0,3.93,.11);
const screenCanvas=document.createElement('canvas');screenCanvas.width=1600;screenCanvas.height=1000;const sc=screenCanvas.getContext('2d');const grad=sc.createLinearGradient(0,0,1600,1000);grad.addColorStop(0,'#111111');grad.addColorStop(.5,'#241334');grad.addColorStop(1,'#7823dc');sc.fillStyle=grad;sc.fillRect(0,0,1600,1000);for(let i=0;i<6;i++){sc.beginPath();sc.moveTo(-100,800-i*70);sc.bezierCurveTo(400,100+i*60,900,1150-i*90,1750,200+i*50);sc.strokeStyle=['#b088de','#d7c1ee','#7823dc'][i%3];sc.globalAlpha=.14;sc.lineWidth=60-i*6;sc.stroke()}sc.globalAlpha=1;sc.fillStyle='#ffffff';sc.font='300 112px sans-serif';sc.textAlign='center';sc.fillText('ATLAS',800,500);sc.fillStyle='#d5c2e9';sc.font='22px sans-serif';sc.fillText('PRODUCT INTELLIGENCE / GENERATION 4',800,563);const st=new THREE.CanvasTexture(screenCanvas);st.colorSpace=THREE.SRGBColorSpace;st.anisotropy=8;
const screen=new THREE.Mesh(new THREE.PlaneGeometry(11.9,6.8),new THREE.MeshBasicMaterial({map:st}));screen.position.set(0,3.95,.164);display.add(screen);pickables.push(screen);
const cameraModule=group('camera',display);const cam=mesh(new THREE.CylinderGeometry(.075,.075,.025,24),mats.chip,cameraModule,0,7.51,.18);cam.rotation.x=Math.PI/2;const glass=mesh(new THREE.SphereGeometry(.037,16,12),new THREE.MeshStandardMaterial({color:0x2f6194,metalness:.8,roughness:.08}),cameraModule,0,7.51,.203);for(const x of [-.18,.18]){const dot=mesh(new THREE.SphereGeometry(.025,12,8),mats.dark,cameraModule,x,7.51,.19)}
const backLogo=new THREE.Mesh(new THREE.PlaneGeometry(2.1,.55),new THREE.MeshBasicMaterial({map:tagTexture('ATLAS','#8592a5','#425068')}));backLogo.position.set(0,4,-.12);backLogo.rotation.y=Math.PI;display.add(backLogo);
const hinges=group('bezel');for(const x of [-4.8,4.8]){const hinge=mesh(new THREE.CylinderGeometry(.18,.18,1.05,24),mats.edge,hinges,x,.27,-4.05);hinge.rotation.z=Math.PI/2;}
const charger=group('charger');plate(1.65,2.3,.68,mats.dark,charger,8,.3,2,.2);label('100 W / USB-C',1.3,.6,charger,8,.66,2);const cable=group('cable');pipe([[8,.3,3.2],[8.7,.15,4.2],[7.3,.1,4.8],[6,.13,4.3]],cable,.035);box(.42,.13,.23,mats.silver,cable,5.9,.15,4.3);
// Surface-mounted thermal pads have physical thickness, rather than an image overlay.
const thermal=group('thermal',hardware);box(.7,.06,.55,new THREE.MeshStandardMaterial({color:0x6d97b0,roughness:.9}),thermal,-.1,.27,-.95);
// Ground is view-only and never participates in part selection.
const floor=new THREE.Mesh(new THREE.PlaneGeometry(90,90),new THREE.ShadowMaterial({opacity:.19}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.1;floor.receiveShadow=true;scene.add(floor);
const grid=new THREE.GridHelper(36,36,0x3a3342,0x252329);grid.position.y=-1.08;grid.material.transparent=true;grid.material.opacity=.28;scene.add(grid);
function partOf(object){let o=object;while(o&&o!==scene){if(o.userData.partId)return o.userData.partId;o=o.parent}return null;}
const outline=new THREE.Box3Helper(new THREE.Box3(),0xb78bed);outline.visible=false;outline.material.depthTest=false;outline.material.transparent=true;outline.material.opacity=.7;scene.add(outline);
function updateOutline(){const gs=groups[selectedId];if(!gs?.length){outline.visible=false;return}const b=new THREE.Box3();gs.forEach(g=>{if(g.visible)b.union(new THREE.Box3().setFromObject(g))});if(b.isEmpty()){outline.visible=false;return}outline.box.copy(b.expandByScalar(.08));outline.visible=true;}
function select(id){sceneDirty=true;selectedId=id;updateOutline();const candidates=groups[id];if(!candidates)return;const bounds=new THREE.Box3();candidates.forEach(g=>{if(g.visible)bounds.union(new THREE.Box3().setFromObject(g))});if(bounds.isEmpty())return;const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());const distance=Math.max(size.length()*1.4,6);const direction=new THREE.Vector3(1,.9,1.2).normalize();if(id==='camera'||id==='display')direction.set(.2,.18,1).normalize();moveCamera(center.clone().addScaledVector(direction,Math.min(distance,24)),center);}
function moveCamera(position,target){sceneDirty=true;if(reducedMotion.matches){camera.position.copy(position);controls.target.copy(target);motion=null;stopAutoRotation();return;}motion={from:camera.position.clone(),to:position,fromTarget:controls.target.clone(),target,start:performance.now()};controls.autoRotate=false;document.querySelector('#spin3d').setAttribute('aria-pressed','false')}
function resetCamera(){moveCamera(new THREE.Vector3(17,15,23),new THREE.Vector3(0,2,0));}
function assembly(layer){sceneDirty=true;mode=layer;deck.visible=['assembled','keyboard'].includes(layer);if(layer==='assembled')resetCamera();else if(layer==='keyboard')moveCamera(new THREE.Vector3(12,16,18),new THREE.Vector3(0,1,0));else moveCamera(new THREE.Vector3(12,17,16),new THREE.Vector3(0,.5,0));}
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null;
function hitAt(event){const r=renderer.domElement.getBoundingClientRect();pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(root.children,true);return hits.find(h=>{let o=h.object;while(o&&o!==root){if(!o.visible)return false;o=o.parent}return partOf(h.object)})}
renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};motion=null});renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>6){down=null;return}const hit=hitAt(e);down=null;if(hit){const id=partOf(hit.object);window.PartLensBridge.select(id)}});
renderer.domElement.addEventListener('pointermove',e=>{if(down){tip.hidden=true;return}const hit=hitAt(e);if(hit){const id=partOf(hit.object),r=host.getBoundingClientRect();tip.textContent=window.PartLensBridge.name(id);tip.style.left=Math.min(e.clientX-r.left+13,r.width-160)+'px';tip.style.top=Math.max(4,e.clientY-r.top-32)+'px';tip.hidden=false;renderer.domElement.style.cursor='pointer'}else{tip.hidden=true;renderer.domElement.style.cursor='grab'}});renderer.domElement.addEventListener('pointerleave',()=>{tip.hidden=true;down=null});
document.querySelector('#explode3d').oninput=e=>{targetExplosion=Number(e.target.value)/100;motion=null;if(targetExplosion>.1){deck.visible=true;moveCamera(new THREE.Vector3(19,17,25),new THREE.Vector3(0,4,0))}};
document.querySelector('#spin3d').onclick=()=>{motion=null;controls.autoRotate=!controls.autoRotate&&!reducedMotion.matches;sceneDirty=true;document.querySelector('#spin3d').setAttribute('aria-pressed',String(controls.autoRotate))};document.querySelector('#front3d').onclick=()=>moveCamera(new THREE.Vector3(0,10,29),new THREE.Vector3(0,2,0));document.querySelector('#back3d').onclick=()=>moveCamera(new THREE.Vector3(0,10,-29),new THREE.Vector3(0,2,0));document.querySelector('#bottom3d').onclick=()=>moveCamera(new THREE.Vector3(0,-16,12),new THREE.Vector3(0,0,0));document.querySelector('#reset3d').onclick=()=>{targetExplosion=0;document.querySelector('#explode3d').value='0';deck.visible=['assembled','keyboard'].includes(mode);resetCamera()};document.querySelector('#zoomreset').onclick=()=>{resetCamera()};
function resize(){sceneDirty=true;const r=host.getBoundingClientRect();if(r.width<1||r.height<1)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}new ResizeObserver(resize).observe(host);resize();
let last=performance.now();
function frame(now){
 requestAnimationFrame(frame);
 const dt=Math.min((now-last)/1000,.05);last=now;
 if(!onScreen||document.hidden)return;
 const previousExplosion=explosion;
 explosion=reducedMotion.matches?targetExplosion:THREE.MathUtils.damp(explosion,targetExplosion,7,dt);
 const exploding=Math.abs(previousExplosion-explosion)>.00001;
 if(exploding||sceneDirty){
  deck.position.y=explosion*3.6;
  display.position.y=.35+explosion*6.5;
  shell.position.y=-explosion*1.2;
  hardware.position.y=-.30+explosion*.9;
  hinges.position.y=explosion*2.5;
  charger.visible=mode==='power';cable.visible=mode==='power';
  if(explosion>.01)deck.visible=true;
 }
 if(modelSeen!==window.PartLensModel){modelSeen=window.PartLensModel;groups.gpu.forEach(g=>g.visible=modelSeen==='16');sceneDirty=true;}
 const moving=!!motion;
 if(motion){const t=Math.min((now-motion.start)/450,1),e=1-Math.pow(1-t,3);camera.position.lerpVectors(motion.from,motion.to,e);controls.target.lerpVectors(motion.fromTarget,motion.target,e);if(t===1)motion=null;}
 const cameraChanged=controls.update();
 if(sceneDirty||exploding||moving||cameraChanged){updateOutline();renderer.render(scene,camera);sceneDirty=false;}
}
renderer.domElement.addEventListener('focus',stopAutoRotation);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAutoRotation();else sceneDirty=true;});
reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches){stopAutoRotation();motion=null;}sceneDirty=true;});
function nudgeCamera(angle){const offset=camera.position.clone().sub(controls.target);offset.applyAxisAngle(new THREE.Vector3(0,1,0),angle);moveCamera(controls.target.clone().add(offset),controls.target.clone());}
function zoomCamera(scale){const offset=camera.position.clone().sub(controls.target);offset.setLength(THREE.MathUtils.clamp(offset.length()*scale,controls.minDistance,controls.maxDistance));moveCamera(controls.target.clone().add(offset),controls.target.clone());}
document.querySelector('#orbit-left3d').onclick=()=>nudgeCamera(-Math.PI/8);
document.querySelector('#orbit-right3d').onclick=()=>nudgeCamera(Math.PI/8);
document.querySelector('#zoom-in3d').onclick=()=>zoomCamera(.85);
document.querySelector('#zoom-out3d').onclick=()=>zoomCamera(1.15);
requestAnimationFrame(frame);window.PartLens3D={select,assembly,reset:resetCamera};window.PartLensModel='14';assembly('assembled');host.dataset.ready='true';
