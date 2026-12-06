import {assetUrl} from './assets';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {LoaderCircle,RefreshCw} from 'lucide-react';
import {sceneSample,sceneTrace,type SceneCaseId} from './fhr-scene';
import {timeLabel,valuesAt} from './fhr';
export type RoomView='wide'|'bedside'|'monitor';
export interface RoomProps {caseId:SceneCaseId;gaps:[number,number][];pulse:number|null;time:number;running:boolean;started:boolean;reduced:boolean;contraction:number;talking:boolean;checking:boolean;probeLost:boolean;probeLocked:boolean;probeOffset:number;view:RoomView;onView:(v:RoomView)=>void;onAction:(kind:'ask'|'pulse'|'monitor')=>void;onProbe:(offset:number,finish:boolean)=>void;onReady:(ready:boolean)=>void;onStart:()=>void;}
const VIEWS:Record<RoomView,{position:[number,number,number];target:[number,number,number]}>= {wide:{position:[2.15,1.95,2.25],target:[0,1.1,-.15]},bedside:{position:[1.55,1.75,.75],target:[0,1.13,-.4]},monitor:{position:[1.75,1.6,.75],target:[1.05,1.3,-.45]}};
function release(root:THREE.Object3D){const maps=new Set<THREE.Texture>();root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const v of Object.values(m))if(v instanceof THREE.Texture)maps.add(v);m.dispose();}}});maps.forEach(t=>t.dispose());}
export default function FhrRoomViewer(props:RoomProps){
 const host=useRef<HTMLDivElement>(null),live=useRef(props);live.current=props;
 const anchors=useRef<Record<string,HTMLButtonElement|null>>({}),guide=useRef<HTMLDivElement>(null);
 const runtime=useRef<{grab:(e:PointerEvent)=>void}|null>(null);
 const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading'),[retry,setRetry]=useState(0);
 useEffect(()=>{
  const el=host.current;if(!el)return;let dead=false,raf=0,previous=0,presentation=0,appliedView:RoomView|undefined,drag:{id:number;x:number;y:number;offset:number;direction:THREE.Vector2;span:number}|null=null;
  setStatus('loading');live.current.onReady(false);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#e7eeee');
  const camera=new THREE.PerspectiveCamera(42,1,.05,40);let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'});}catch{setStatus('error');return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.35:1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('role','img');renderer.domElement.setAttribute('aria-label','可操作的 3D 產房：產婦有呼吸、表情與宮縮反應；可點選人物、手腕與探頭。');el.appendChild(renderer.domElement);
  const pmrem=new THREE.PMREMGenerator(renderer),environment=new RoomEnvironment();const env=pmrem.fromScene(environment,.04);scene.environment=env.texture;scene.environmentIntensity=.45;environment.dispose();pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff,0xc4c8bf,.85));const light=new THREE.DirectionalLight(0xfff9ed,1.9);light.position.set(-3,6,2);light.castShadow=true;light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:15});light.shadow.bias=-.0004;light.shadow.normalBias=.02;scene.add(light);const fill=new THREE.DirectionalLight(0xddeef4,.55);fill.position.set(4,3,-3);scene.add(fill);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=1.5;controls.maxDistance=6;controls.minPolarAngle=.35;controls.maxPolarAngle=Math.PI*.48;
  let root:THREE.Group|undefined,head:THREE.Object3D|undefined,hand:THREE.Object3D|undefined,probe:THREE.Object3D|undefined,probeBase:THREE.Vector3|undefined,chest:THREE.Object3D|undefined,probeSurface:THREE.Vector3|undefined;
  const contactRay=new THREE.Raycaster(),contactOrigin=new THREE.Vector3(),contactDown=new THREE.Vector3(0,-1,0),contactNormal=new THREE.Vector3(),baseNormal=new THREE.Vector3(),baseRotation=new THREE.Quaternion(),parentRotation=new THREE.Quaternion(),surfaceRotation=new THREE.Quaternion();let contactLift=.023;
  const screenCanvas=document.createElement('canvas');screenCanvas.width=640;screenCanvas.height=400;const screenContext=screenCanvas.getContext('2d')!;const screenTexture=new THREE.CanvasTexture(screenCanvas);screenTexture.colorSpace=THREE.SRGBColorSpace;screenTexture.flipY=false;let screenTime=-1,screenCase:SceneCaseId|undefined;
  const morphMeshes:THREE.Mesh[]=[];const anchorNodes:Record<string,THREE.Object3D|undefined>={};const originals=new Map<THREE.Object3D,{rotation:THREE.Euler;position:THREE.Vector3}>();
  new GLTFLoader().load(assetUrl('models/fhr-room.glb?v=5'),g=>{
   if(dead){release(g.scene);return;}root=g.scene;scene.add(root);root.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;if(o.morphTargetDictionary)morphMeshes.push(o);}});
   head=root.getObjectByName('Patient_head');hand=root.getObjectByName('Patient_left_hand');probe=root.getObjectByName('FHR_transducer');probeBase=probe?.position.clone();
   chest=root.getObjectByName('Patient_chest');root.updateMatrixWorld(true);
   if(probe&&Array.isArray(probe.userData.contact_surface_web)&&Array.isArray(probe.userData.contact_normal_web)){
    probeSurface=new THREE.Vector3().fromArray(probe.userData.contact_surface_web);baseNormal.fromArray(probe.userData.contact_normal_web);
    probe.parent?.getWorldQuaternion(parentRotation);baseNormal.applyQuaternion(parentRotation.invert()).normalize();baseRotation.copy(probe.quaternion);contactLift=probe.userData.contact_offset??.023;
   }
   const screen=root.getObjectByName('Monitor_screen');if(screen instanceof THREE.Mesh){const old=screen.material;screen.material=new THREE.MeshBasicMaterial({map:screenTexture,toneMapped:false});for(const m of Array.isArray(old)?old:[old])m.dispose();}
   for(const o of [head,hand])if(o)originals.set(o,{rotation:o.rotation.clone(),position:o.position.clone()});
   anchorNodes.ask=root.getObjectByName('Anchor_patient');anchorNodes.pulse=root.getObjectByName('Anchor_pulse');anchorNodes.monitor=root.getObjectByName('Anchor_monitor');anchorNodes.probe=probe;
   setStatus('ready');live.current.onReady(true);
  },undefined,()=>{if(!dead){setStatus('error');live.current.onReady(false);}});
  let clickStart:{x:number;y:number;kind:'ask'|'pulse'|'monitor'}|null=null;
  const ray=new THREE.Raycaster(),point=new THREE.Vector2(),vec=new THREE.Vector3(),desiredPosition=new THREE.Vector3(),desiredTarget=new THREE.Vector3();let movingCamera=true;
  const project=(v:THREE.Vector3)=>{vec.copy(v).project(camera);return new THREE.Vector2((vec.x+1)*el.clientWidth/2,(1-vec.y)*el.clientHeight/2);};
  function start(e:PointerEvent){
   if(!live.current.probeLost||live.current.probeLocked||!probe||!probeBase||drag)return;
   e.preventDefault();e.stopImmediatePropagation();controls.enabled=false;
   const offset=live.current.probeOffset,base=project(probe.parent!.localToWorld(probeBase.clone()));
   const d=project(probe.getWorldPosition(new THREE.Vector3())).sub(base);
   if(Math.abs(offset)>.0001&&d.length()>1)d.multiplyScalar(.1/offset);
   else d.copy(project(probe.parent!.localToWorld(probeBase.clone().add(new THREE.Vector3(.1,0,0))))).sub(base);
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,offset,direction:d.clone().normalize(),span:Math.max(24,d.length())};renderer.domElement.setPointerCapture(e.pointerId);
  }
  runtime.current={grab:start};
  function down(e:PointerEvent){if(!root||e.button!==0)return;const r=renderer.domElement.getBoundingClientRect();point.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(point,camera);const hit=ray.intersectObject(root,true)[0];if(!hit)return;let o:THREE.Object3D|null=hit.object;while(o){if(o===probe&&live.current.probeLost){start(e);return;}if(o===head){clickStart={x:e.clientX,y:e.clientY,kind:'ask'};return;}if(o===hand){clickStart={x:e.clientX,y:e.clientY,kind:'pulse'};return;}if(o.name==='Monitor_screen'){clickStart={x:e.clientX,y:e.clientY,kind:'monitor'};return;}o=o.parent;}}
  function move(e:PointerEvent){if(!drag||e.pointerId!==drag.id)return;e.preventDefault();const d=new THREE.Vector2(e.clientX-drag.x,e.clientY-drag.y).dot(drag.direction)/drag.span*.1;live.current.onProbe(Math.max(-.06,Math.min(.06,drag.offset+d)),false);}
  function end(e:PointerEvent){if(clickStart){const c=clickStart;clickStart=null;if(e.type==='pointerup'&&Math.hypot(e.clientX-c.x,e.clientY-c.y)<6)live.current.onAction(c.kind);}if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;controls.enabled=true;if(renderer.domElement.hasPointerCapture(e.pointerId))renderer.domElement.releasePointerCapture(e.pointerId);if(e.type==='pointerup')live.current.onProbe(live.current.probeOffset,true);else live.current.onProbe(d.offset,false);}
  function cancel(){clickStart=null;if(!drag)return;const d=drag;drag=null;controls.enabled=true;if(renderer.domElement.hasPointerCapture(d.id))renderer.domElement.releasePointerCapture(d.id);live.current.onProbe(d.offset,false);}
  renderer.domElement.addEventListener('pointerdown',down,true);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',end);renderer.domElement.addEventListener('pointercancel',end);renderer.domElement.addEventListener('lostpointercapture',cancel);
  const hidden=()=>{if(document.hidden)cancel();};window.addEventListener('blur',cancel);document.addEventListener('visibilitychange',hidden);
  const resize=new ResizeObserver(()=>{renderer.setSize(el.clientWidth,el.clientHeight);camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();});resize.observe(el);
  const contextLost=(e:Event)=>{e.preventDefault();setStatus('error');live.current.onReady(false);};renderer.domElement.addEventListener('webglcontextlost',contextLost);
  function render(now:number){raf=requestAnimationFrame(render);if(document.hidden||now-previous<1000/30)return;const dt=Math.min((now-previous)/1000,.08);previous=now;const p=live.current;
   if(p.view!==appliedView){appliedView=p.view;const v=VIEWS[p.view];desiredPosition.set(...v.position);desiredTarget.set(...v.target);if(!root){camera.position.copy(desiredPosition);controls.target.copy(desiredTarget);}movingCamera=true;}
   if(movingCamera){const factor=p.reduced?1:1-Math.exp(-dt*6);camera.position.lerp(desiredPosition,factor);controls.target.lerp(desiredTarget,factor);if(camera.position.distanceTo(desiredPosition)<.015)movingCamera=false;}
   controls.update();if(!p.reduced&&(p.running||!p.started))presentation+=dt;
   const breath=p.reduced ? .35 :(Math.sin(presentation*(p.contraction>.25?2.35:1.5))*.5+.5),blink=p.reduced?0:Math.max(0,1-Math.abs((presentation%4.8)-4.5)/.12),talk=p.talking&&!p.reduced?(Math.sin(presentation*19)*.5+.5)*.65:0;
   for(const mesh of morphMeshes){const dict=mesh.morphTargetDictionary!,influences=mesh.morphTargetInfluences!;for(const [name,value] of [['Breath',breath],['Contraction',p.contraction],['Blink',blink],['Talk',talk]] as const)if(dict[name]!==undefined)influences[dict[name]]=value;}
   if(head){const base=originals.get(head)!;head.rotation.copy(base.rotation);head.rotation.z+=p.reduced?0:Math.sin(presentation*.6)*.012+p.contraction*.018;}
   if(hand){const base=originals.get(hand)!;hand.rotation.copy(base.rotation);hand.rotation.z+=(p.checking ? .06 :0)+p.contraction*.025;}
   if(probe&&probeBase){
    probe.position.copy(probeBase);if(probeSurface)probe.quaternion.copy(baseRotation);
    if(p.probeLost&&probeSurface&&chest){
     // Follow the lateral abdomen and stop before the probe leaves its surface.
     for(let step=0;step<=12;step++){
      contactOrigin.copy(probeSurface);contactOrigin.x+=p.probeOffset*(1-step/12);contactOrigin.y=3;contactRay.set(contactOrigin,contactDown);
      const hit=contactRay.intersectObject(chest,true)[0];if(!hit?.face)continue;
      contactNormal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);probe.position.copy(hit.point).addScaledVector(contactNormal,contactLift);probe.parent?.worldToLocal(probe.position);
      probe.parent?.getWorldQuaternion(parentRotation);contactNormal.applyQuaternion(parentRotation.invert()).normalize();surfaceRotation.setFromUnitVectors(baseNormal,contactNormal);probe.quaternion.copy(surfaceRotation.multiply(baseRotation));break;
     }
    }
   }
   scene.updateMatrixWorld(true);
   for(const [name,node] of Object.entries(anchorNodes)){const button=anchors.current[name];if(!node||!button)continue;const screen=project(node.getWorldPosition(new THREE.Vector3()));button.style.left=`${screen.x}px`;button.style.top=`${screen.y}px`;button.style.visibility=screen.x<0||screen.x>el!.clientWidth||screen.y<0||screen.y>el!.clientHeight?'hidden':'visible';}
   if(guide.current&&probe?.parent&&probeBase){const screen=project(probe.parent.localToWorld(probeBase.clone()));guide.current.style.left=`${screen.x}px`;guide.current.style.top=`${screen.y}px`;}
   if(Math.abs(p.time-screenTime)>.3||screenTime<0||screenCase!==p.caseId){screenTime=p.time;screenCase=p.caseId;const ctx=screenContext,v=sceneSample(p.caseId,p.time),valid=!p.probeLost;ctx.fillStyle='#172d3c';ctx.fillRect(0,0,640,400);ctx.font='22px sans-serif';ctx.fillStyle='#e7f2f4';ctx.fillText('FHR  bpm',26,35);ctx.fillText(timeLabel(Math.floor(p.time)),540,35);ctx.font='bold 58px sans-serif';ctx.fillStyle=valid?'#88e1d0':'#e8c084';ctx.fillText(valid?String(Math.round(v.fhr)):'—',26,102);ctx.font='20px sans-serif';ctx.fillStyle='#bdd0d8';ctx.fillText('MHR  '+(p.pulse??'—'),400,86);ctx.fillText('TOCO  relative',26,258);ctx.strokeStyle='#38515c';ctx.lineWidth=1;for(let x=26;x<=614;x+=49){ctx.beginPath();ctx.moveTo(x,120);ctx.lineTo(x,230);ctx.moveTo(x,275);ctx.lineTo(x,375);ctx.stroke();}for(const y of [120,148,175,203,230,275,300,325,350,375]){ctx.beginPath();ctx.moveTo(26,y);ctx.lineTo(614,y);ctx.stroke();}const start=Math.max(0,p.time-180),span=Math.max(180,p.time)-start,trace=sceneTrace(p.caseId);for(const track of [0,1]){ctx.beginPath();let connected=false;for(let t=Math.ceil(start*2)/2;t<=p.time;t+=.5){const lost=p.gaps.some(([a,b])=>t>=a&&t<b);if(track===0&&lost){connected=false;continue;}const data=valuesAt(trace,t),x=26+(t-start)/span*588,y=track===0?120+(180-data.fhr)/100*110:375-data.toco;connected?ctx.lineTo(x,y):ctx.moveTo(x,y);connected=true;}ctx.strokeStyle=track===0?'#88e1d0':'#dbe9ed';ctx.lineWidth=3;ctx.stroke();}screenTexture.needsUpdate=true;}
   renderer.render(scene,camera);
  }raf=requestAnimationFrame(render);
  return ()=>{dead=true;cancelAnimationFrame(raf);cancel();runtime.current=null;resize.disconnect();controls.dispose();window.removeEventListener('blur',cancel);document.removeEventListener('visibilitychange',hidden);renderer.domElement.removeEventListener('webglcontextlost',contextLost);if(root)release(root);env.texture.dispose();screenTexture.dispose();renderer.dispose();renderer.domElement.remove();};
 },[retry]);
 return <div className="room-viewer"><div ref={host} className="room-mount"/><div className="room-view-buttons" aria-label="產房觀察視角">{(['wide','bedside','monitor'] as RoomView[]).map((v,i)=><button key={v} aria-pressed={props.view===v} onClick={()=>props.onView(v)}>{['全景','床邊','監視器'][i]}</button>)}</div>
 {status==='ready'&&<>{!props.started&&<button className="primary room-start-overlay" onClick={props.onStart}>開始床邊觀察</button>}<button ref={e=>{anchors.current.ask=e;}} className="room-hotspot" aria-label="在產婦身旁詢問" onClick={()=>props.onAction('ask')}><span/>詢問</button><button ref={e=>{anchors.current.pulse=e;}} className="room-hotspot pulse-hotspot" aria-label="從手腕核對母體脈搏" onClick={()=>props.onAction('pulse')}><span/>脈搏</button><button ref={e=>{anchors.current.monitor=e;}} className="room-hotspot monitor-hotspot" aria-label="靠近床旁監視器" onClick={()=>{props.onView('monitor');props.onAction('monitor');}}><span/>監測</button>{props.probeLost&&!props.probeLocked&&<><div className="probe-target" ref={guide} aria-hidden="true"/><button ref={e=>{anchors.current.probe=e;}} className="probe-grab" aria-label="拖曳胎心探頭，方向鍵調整，Home 對齊，Enter 確認" onPointerDown={e=>runtime.current?.grab(e.nativeEvent)} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();props.onProbe(Math.max(-.06,Math.min(.06,props.probeOffset+(e.key==='ArrowLeft'?-.01:.01))),false);}else if(e.key==='Home'){e.preventDefault();props.onProbe(0,false);}else if(e.key==='Enter'||e.key===' '){e.preventDefault();props.onProbe(props.probeOffset,true);}}}>移回定位圈</button></>}</>}
 {status!=='ready'&&<div className="room-load-state">{status==='loading'?<><LoaderCircle className="spin" size={26}/><b>正在準備人物與產房…</b></>:<><p>3D 場景暫時無法載入。</p><button className="secondary" onClick={()=>setRetry(v=>v+1)}><RefreshCw size={17}/>重新載入場景</button></>}</div>}
 </div>;
}
