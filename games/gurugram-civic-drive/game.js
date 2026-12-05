const THREE=window.THREE;
const buildCity=window.buildCity;

 (async function startGame(){
// CIVIC DRIVE — a compact, fictionalised play district based on Cyber City,
// Cyber Hub, Moulsari Avenue, DLF Phase III and the NH 48 edge of Gurugram.
const canvas=document.querySelector('#world');
canvas.tabIndex=0;canvas.setAttribute('aria-label','Gurugram driving game. Click the scene, then use W A S D to drive.');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.82;
const scene=new THREE.Scene();scene.background=new THREE.Color('#8ca9ac');scene.fog=new THREE.FogExp2('#91a9a5',.00145);
const camera=new THREE.PerspectiveCamera(56,innerWidth/innerHeight,.1,1400);
const clock=new THREE.Clock();
scene.add(new THREE.HemisphereLight('#d9eff2','#52635f',.9));
const sun=new THREE.DirectionalLight('#fff0d6',1.45);sun.position.set(-130,210,80);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-300;sun.shadow.camera.right=300;sun.shadow.camera.top=300;sun.shadow.camera.bottom=-300;sun.shadow.bias=-.00035;scene.add(sun);
const fill=new THREE.DirectionalLight('#95dbe1',.3);fill.position.set(100,80,-100);scene.add(fill);
const world=new THREE.Group();scene.add(world);
const mat=(color,rough=.8,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
function makeFacadeTexture(){const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');const sky=x.createLinearGradient(0,0,512,512);sky.addColorStop(0,'#82a8a6');sky.addColorStop(.43,'#396a70');sky.addColorStop(.44,'#1a353c');sky.addColorStop(1,'#689393');x.fillStyle=sky;x.fillRect(0,0,512,512);const cols=12,rows=18,cw=512/cols,rh=512/rows;for(let r=0;r<rows;r++)for(let col=0;col<cols;col++){const n=(r*37+col*19)%17,lit=n===2||n===9||n===13;x.fillStyle=lit?'#e8c99a':'#17333a';x.fillRect(col*cw+2,r*rh+2,cw-5,rh-5);x.fillStyle=lit?'rgba(255,239,191,.48)':'rgba(151,210,206,.32)';x.fillRect(col*cw+5,r*rh+5,cw-11,2)}for(let col=0;col<=cols;col++){x.fillStyle='rgba(208,224,206,.5)';x.fillRect(col*cw,0,2,512)}const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=renderer.capabilities.getMaxAnisotropy();return tex}
const facadeTexture=makeFacadeTexture();
const m={asphalt:mat('#252c2e'),road2:mat('#303739'),concrete:mat('#777b75'),sidewalk:mat('#b4aa99'),lane:mat('#d5caa3',.9),white:mat('#e8e1c8'),grass:mat('#52664c'),soil:mat('#91806a'),glass:mat('#387579',.24,.48),glassLight:mat('#709899',.27,.38),metal:mat('#425255',.32,.72),warm:mat('#e0bc83',.45,.14),brick:mat('#9b765c'),cream:mat('#c3b49b'),dark:mat('#182327'),leaf:mat('#435d43'),leaf2:mat('#6f8051'),mint:mat('#b4f15e',.36,.1),red:mat('#d75c42',.5,.1),water:mat('#428786',.15,.65)};
const boxGeo=new THREE.BoxGeometry(1,1,1);
function box(parent,x,y,z,w,h,d,material,cast=true,receive=true){const o=new THREE.Mesh(boxGeo,material);o.position.set(x,y+h/2,z);o.scale.set(w,h,d);o.castShadow=cast;o.receiveShadow=receive;parent.add(o);return o;}
function cylinder(parent,x,y,z,r1,r2,h,material,segments=12){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);o.position.set(x,y+h/2,z);o.castShadow=true;parent.add(o);return o;}
function plane(parent,x,y,z,w,h,material,rotate=-Math.PI/2){const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);o.rotation.x=rotate;o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;}
function textSprite(text,{color='#e8f1e9',bg='#152326',size=32}={}){const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.fillStyle=color;ctx.font='700 39px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text.toUpperCase(),256,64,480);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(size,size*.25,1);return s;}

// Urban tiles: broad clean hierarchy and landmark-specific massing, based on
// the city's actual business-district / metro / residential transition.
plane(world,0,-.18,0,900,900,mat('#788477'));
for(let i=0;i<90;i++){
  const x=(Math.random()-.5)*830,z=(Math.random()-.5)*830;
  const scrub=new THREE.Mesh(new THREE.CircleGeometry(2+Math.random()*8,7),mat(i%2?'#78836c':'#9a947c'));
  scrub.rotation.x=-Math.PI/2;scrub.position.set(x,-.16,z);world.add(scrub);
}

const roads=[];
function roadX(z,x1,x2,width=16,lanes=2,name='SECTOR ROAD'){
  const len=x2-x1;box(world,(x1+x2)/2,-.11,z,len,.18,width,m.asphalt,false,true);
  box(world,(x1+x2)/2,-.02,z,width>22?.65:.35,.07,width>22?1.8:.9,m.sidewalk,false,true);
  for(let s of [-1,1])box(world,(x1+x2)/2,-.035,z+s*(width/2+1.55),len,.16,3.0,m.sidewalk,false,true);
  for(let l=1;l<lanes;l++){
    const zz=z-width/2+width*l/lanes;
    for(let x=x1+4;x<x2-3;x+=12)box(world,x,-.012,zz,5,.025,.13,m.lane,false,false);
  }
  roads.push({axis:'x',fixed:z,a:x1,b:x2,width,name});
}
function roadZ(x,z1,z2,width=16,lanes=2,name='SECTOR ROAD'){
  const len=z2-z1;box(world,x,-.11,(z1+z2)/2,width,.18,len,m.asphalt,false,true);
  if(width>22){box(world,x,-.015,(z1+z2)/2,1.7,.08,len,m.sidewalk,false,true);box(world,x-width/2-1.5,-.03,(z1+z2)/2,3,.16,len,m.sidewalk,false,true);box(world,x+width/2+1.5,-.03,(z1+z2)/2,3,.16,len,m.sidewalk,false,true)}
  else{for(let s of [-1,1])box(world,x+s*(width/2+1.5),-.03,(z1+z2)/2,3,.16,len,m.sidewalk,false,true)}
  for(let l=1;l<lanes;l++){
    const xx=x-width/2+width*l/lanes;
    for(let z=z1+4;z<z2-3;z+=12)box(world,xx,-.012,z,.13,.025,5,m.lane,false,false);
  }
  roads.push({axis:'z',fixed:x,a:z1,b:z2,width,name});
}

// Cyber City / Udyog Vihar street hierarchy, the NH 48 service edge and a
// fictionalised but connected sector grid. Main road widths carry 2–3 lanes.
roadZ(-138,-250,250,42,6,'NH 48');
roadZ(-105,-220,220,13,2,'NH 48 SERVICE ROAD');
roadZ(-48,-235,235,23,4,'CYBER CITY ROAD');
roadZ(5,-230,230,17,3,'MOULSARI AVENUE');
roadZ(66,-220,220,17,3,'PHASE III ROAD');
roadZ(119,-205,205,14,2,'SECTOR 24 ROAD');
roadZ(169,-190,190,13,2,'UDYOG VIHAR ROAD');
roadX(-183,-150,175,15,2,'SECTOR ROAD');roadX(-135,-160,165,16,2,'SECTOR ROAD');roadX(-81,-170,180,18,3,'CYBER CITY ROAD');
roadX(-24,-170,190,18,3,'MOULSARI AVENUE');roadX(35,-170,180,15,2,'SECTOR ROAD');roadX(92,-175,180,17,3,'PHASE III ROAD');roadX(145,-155,170,16,2,'SECTOR ROAD');roadX(198,-150,160,14,2,'UDYOG VIHAR ROAD');

// Create glazed office towers with floor plates, façade fins, podiums, crowns,
// shadows and landscaped forecourts. These bespoke models define the local skyline.
function tower(x,z,w,d,h,{base='#465357',glass='#39787c',accent='#b4aa91',style=0,name=''}={}){
  const g=new THREE.Group();g.position.set(x,0,z);world.add(g);
  box(g,0,.02,0,w+10,.38,d+9,mat('#756f62'),false,true);
  box(g,0,.4,0,w+5,2.8,d+5,mat('#59635f'));
  const floors=Math.max(8,Math.floor(h/3.45));const floorH=h/floors;
  const bodyMat=mat(glass,.22,.46);bodyMat.map=facadeTexture;bodyMat.color.set(glass);bodyMat.needsUpdate=true;const darkGlass=mat(base,.23,.4);const trim=mat(accent,.45,.38);const slab=mat('#34464a',.4,.2);
  box(g,0,3.2,0,w,h-3.2,d,bodyMat);
  // Deep vertical façade mullions give the buildings a high-resolution silhouette.
  const finCount=Math.max(5,Math.round(w/2.2));
  for(let i=0;i<=finCount;i++){
    const xx=-w/2+w*i/finCount;
    box(g,xx,3.3,-d/2-.14,.14,h-3.35,.24,trim,false,true);box(g,xx,3.3,d/2+.14,.14,h-3.35,.24,trim,false,true);
  }
  const depthCount=Math.max(3,Math.round(d/3));
  for(let i=0;i<=depthCount;i++){const zz=-d/2+d*i/depthCount;box(g,-w/2-.1,3.3,zz,.22,h-3.35,.12,trim,false,true);box(g,w/2+.1,3.3,zz,.22,h-3.35,.12,trim,false,true)}
  for(let f=1;f<floors;f++){
    const yy=3.2+f*floorH;
    box(g,0,yy,-d/2-.05,w,.105,.22,slab,false,true);box(g,0,yy,d/2+.05,w,.105,.22,slab,false,true);
    if(style===1&&f%5===0)box(g,0,yy,w*.5,.18,.22,d*.5,mat('#9aa896'),false,true);
  }
  if(style===0){box(g,0,h+.8,0,w*.74,1.6,d*.75,trim);box(g,0,h+2.4,0,w*.52,1.5,d*.5,darkGlass);}
  if(style===1){box(g,0,h+1.6,-d*.18,w*.58,3.2,d*.58,trim);box(g,w*.14,h+3.4,-d*.18,w*.3,.5,d*.56,slab);}
  if(style===2){box(g,0,h+1,0,w*1.08,1.2,d*1.05,slab);box(g,0,h+3.4,0,w*.56,3.6,d*.55,darkGlass);}
  // Side fins and planted podiums read as built architectural elements.
  box(g,0,1.55,d/2+2,w+2,3.1,3.4,mat('#c4b49a'));
  for(let s=-1;s<=1;s+=2){box(g,s*(w/2+2),1.8,d/2+4,1,3.6,1.1,mat('#51645d'))}
  for(let i=0;i<5;i++) tree(g,-w*.42+i*w*.21,0,d/2+8+Math.sin(i*4)*1.4,.8+Math.random()*.35);
  if(name){const sign=textSprite(name,{size:Math.max(w*1.55,28),bg:'#102225'});sign.position.set(0,h+6,0);g.add(sign)}
  return g;
}
function tree(parent,x,y,z,r=1){
  const trunk=cylinder(parent,x,y,z,r*.18,r*.23,r*2.2,mat('#5a4938'),8);trunk.position.y=y+r*1.1;
  const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),new THREE.MeshStandardMaterial({color:['#45674c','#617b50','#78905b'][Math.floor(Math.random()*3)],roughness:.92}));
  crown.position.set(x,y+r*2.25,z);crown.castShadow=true;crown.receiveShadow=true;parent.add(crown);
  const crown2=new THREE.Mesh(new THREE.IcosahedronGeometry(r*.62,1),new THREE.MeshStandardMaterial({color:'#6f8350',roughness:.94}));crown2.position.set(x+r*.45,y+r*2.15,z-r*.25);parent.add(crown2);
}
// A cluster with varied floor counts/footprints around DLF Cyber City.
const towers=[
 [-85,-128,24,23,62,0,'DLF 7A'],[-18,-130,26,22,82,1,'DLF 7B'],[40,-128,27,25,110,2,'DLF 8'],[104,-130,24,23,95,1,'DLF 9A'],
 [-86,-68,30,22,93,1,'CYBER GREEN'],[-15,-68,25,24,72,0,'DLF 10'],[55,-65,31,25,123,2,'DLF 11'],[118,-66,27,25,102,1,'CYBER PARK'],
 [-90,22,25,22,58,0,'DLF ATRIA'],[-35,25,28,21,87,1,'CYBER PLAZA'],[108,26,24,24,63,0,'FORUM'],
 [-70,117,22,21,36,1,'PHASE III'],[41,117,24,22,43,0,'PHASE III'],[115,116,23,22,34,2,'PHASE III']
];
const bespokeLandmarks=[];
for(const [x,z,w,d,h,style,name] of towers)bespokeLandmarks.push(tower(x,z,w,d,h,{style,name,glass:style===2?'#47858a':'#376e74',base:style===1?'#a9beb4':'#243f48'}));

// Detailed street-level DLF Cyber Hub model: courtyard ring, dining pavilions,
// shaded arcades, garden and an open arrival plaza.
const hub=new THREE.Group();hub.position.set(4,0,-5);world.add(hub);
box(hub,0,.02,0,58,.36,47,mat('#ae9d82'),false,true);box(hub,0,.22,0,50,.08,39,mat('#d0c1a5'),false,true);
for(let i=0;i<7;i++){
  const x=-21+i*7;const width=6.1;
  box(hub,x,.35,-15,width,7.8,7.5,mat(i%2?'#a4785b':'#776556'));
  box(hub,x,.55,-10.96,width*.8,.13,.12,mat('#d4c3a3'));
  box(hub,x,4.4,-10.88,width*.8,.14,.12,mat('#d4c3a3'));
  for(let j=0;j<3;j++)box(hub,x-width*.3+j*width*.3,1.1,-10.84,.92,2.7,.12,mat('#34474a',.18,.25));
  box(hub,x,7.9,-15,width+.18,.42,7.85,mat('#3b4948'));
}
// Covered central promenade and small planted court.
box(hub,0,.35,5,40,.16,16,mat('#c7b99e'),false,true);
for(let x=-17;x<20;x+=5){cylinder(hub,x,.45,5,.22,.22,6.4,mat('#bdad91'),10);box(hub,x,6.85,5,5.3,.3,16,mat('#45524d'))}
plane(hub,0,.45,5,11,9,m.water);for(let i=0;i<6;i++)tree(hub,-5+i*2,.4,12,.65);
const hubSign=textSprite('CYBER HUB · DLF',{color:'#f4ead1',bg:'#1e2e2c',size:36});hubSign.position.set(0,11,-12);hub.add(hubSign);

// Rapid Metro: elevated rail viaduct, piers, platform and a named station.
const metroZ=51;
const metroModel=new THREE.Group();world.add(metroModel);bespokeLandmarks.push(metroModel);
box(metroModel,85,11,metroZ,250,1.35,6.4,mat('#d5c6a7'));
box(metroModel,85,11.75,metroZ,250,.3,6.8,mat('#485a58'));
for(let x=-32;x<210;x+=27){box(metroModel,x,0.2,metroZ,.9,10.4,1.3,mat('#c0b59f'));box(metroModel,x,10.3,metroZ,2.8,1.1,9,mat('#c3b9a2'))}
box(metroModel,42,13.3,metroZ,39,4.2,13,mat('#b5ad99'));
box(metroModel,42,15.55,metroZ,39,.4,13.5,mat('#46585b'));
for(let x=25;x<60;x+=3.4)box(metroModel,x,13.65,metroZ-6.61,.12,3.5,.12,mat('#5a9594'));
const metroLabel=textSprite('MOULSARI AVENUE · RAPID METRO',{color:'#e9f4ee',bg:'#284e4c',size:38});metroLabel.position.set(42,18.5,metroZ-6);metroModel.add(metroLabel);

// DLF Phase III and Sector 24 local homes, storefronts, trees and compound walls.
function lowRise(x,z,w,d,h,kind=0){
 const g=new THREE.Group();g.position.set(x,0,z);world.add(g);
 box(g,0,.06,0,w+1,.18,d+1,mat('#897f6e'),false,true);
 const walls=[mat('#d0c1a8'),mat('#b9a891'),mat('#c9ad8a'),mat('#c6c7b8')];box(g,0,.22,0,w,h,d,walls[kind%4]);
 const roof=[mat('#926b55'),mat('#827e70'),mat('#c0b79e')][kind%3];box(g,0,h+.18,0,w+.5,.34,d+.4,roof);
 for(let xx=-w*.32;xx<w*.4;xx+=w*.42){box(g,xx,h*.51,-d/2-.045,w*.22,h*.3,.09,mat('#507276',.22,.23));box(g,xx,h*.51,d/2+.045,w*.22,h*.3,.09,mat('#507276',.22,.23))}
 box(g,0,1.15,d/2+.12,w*.2,2.1,.14,mat('#493f35'));
 // rooftop tank and parapet, a recognisable north-Indian residential silhouette.
 for(let a of [-1,1]){box(g,a*(w/2-.15),h+.42,0,.25,.5,d,mat('#786c5b'));box(g,0,h+.42,a*(d/2-.15),w,.5,.25,mat('#786c5b'))}
 cylinder(g,w*.23,h+.5,-d*.2,.65,.65,1.1,mat('#657776'),12);
 return g;
}
for(let bx=-150;bx<178;bx+=54)for(let bz=62;bz<222;bz+=47){
  const inRoad=roads.some(r=>r.axis==='x'&&Math.abs(bz-r.fixed)<12)||roads.some(r=>r.axis==='z'&&Math.abs(bx-r.fixed)<13);
  const nearT=towers.some(t=>Math.abs(bx-t[0])<29&&Math.abs(bz-t[1])<31);
  if(!inRoad&&!nearT){lowRise(bx,bz,27+Math.random()*7,23+Math.random()*5,7+Math.random()*6,Math.floor(Math.random()*4));box(world,bx,0.05,bz+16,33,.8,.32,mat('#8b806e'))}
}
// More varied office podium masses around the far Cyber City blocks.
for(const [x,z] of [[-129,-110],[148,-110],[-130,9],[150,8],[-133,-38],[152,-38]]){
 box(world,x,.15,z,25,5,25,mat('#73827c'));box(world,x,5.25,z,21,.24,21,mat('#c9b897'));
 for(let xx=-8;xx<=8;xx+=4)box(world,x+xx,2.7,z-12.62,2.5,3.6,.12,mat('#476c6c',.22,.28));
}

// Street furniture, planted medians and palms lend scale and place character.
function lamp(x,z){cylinder(world,x,0,z,.12,.16,5,mat('#475658'),8);box(world,x+.62,4.85,z,.95,.14,.16,mat('#45565a'));const light=new THREE.PointLight('#ffda9f',1.2,15);light.position.set(x+.62,4.6,z);world.add(light)}
for(let x=-160;x<180;x+=24)for(const z of [-97,-12,101,154]){tree(world,x,0,z,1.45);if(x%2===0)lamp(x+6,z+4)}
for(let z=-195;z<195;z+=27){tree(world,-162,0,z,1.25);tree(world,173,0,z,1.25);if(z%2===0)lamp(-149,z)}
// DLF Cyber City / business-district gates, road names and directional signs.
function gantry(z,label){box(world,-138,9,z,.8,12,1,mat('#53666a'));box(world,-138,14,z+6,2,1,14,mat('#53666a'));box(world,-138,14,z+13,21,5.8,.7,mat('#2f4849'));const s=textSprite(label,{size:24,bg:'#284a45'});s.scale.set(19,3.9,1);s.position.set(-138,14.1,z+13.4);world.add(s)}
gantry(-185,'DELHI · NH 48');gantry(-82,'DLF CYBER CITY');gantry(90,'GURUGRAM · PHASE III');

// Civic works sites visible in the environment; permanent upgrades alter them.
const sites=[
 {id:'school',name:'Sector 24 Learning Hub',type:'EDUCATION',pos:new THREE.Vector3(515,0,628),cost:560,desc:'Classroom + evening study centre'},
 {id:'roads',name:'DLF Cyber City crossing',type:'SAFER ROADS',pos:new THREE.Vector3(-125,0,-130),cost:460,desc:'Raised crossing + clearer lane markings'},
 {id:'green',name:'Cyber Greens rain garden',type:'PUBLIC SPACE',pos:new THREE.Vector3(156,0,-59),cost:390,desc:'Shade trees + rainwater capture'}
];
function marker(pos,color='#b4f15e'){
 const g=new THREE.Group();g.position.copy(pos);world.add(g);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(4.2,.18,8,48),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9}));ring.rotation.x=Math.PI/2;ring.position.y=.18;g.add(ring);
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.2,1.7,13,20,1,true),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.13,side:THREE.DoubleSide,depthWrite:false}));beam.position.y=6.5;g.add(beam);
 const orb=new THREE.Mesh(new THREE.SphereGeometry(.42,16,12),new THREE.MeshBasicMaterial({color}));orb.position.y=8;g.add(orb);
 return g;
}
for(const s of sites){s.marker=marker(s.pos,s.id==='school'?'#67d9e1':'#b4f15e');const tag=textSprite(s.type,{color:'#fff',bg:'#12262a',size:21});tag.scale.set(12,3,1);tag.position.set(0,13,0);s.marker.add(tag)}

// Swap out the white-box blockout for the real mapped road and building mesh.
// The source includes 1,891 Gurugram footprints and 775 actual road features.
const blockout=new THREE.Group();blockout.name='temporary blockout';blockout.add(...world.children);world.add(blockout);blockout.visible=false;
for(const s of sites){blockout.remove(s.marker);world.add(s.marker)}
const landmarkDistrict=new THREE.Group();landmarkDistrict.name='DLF Cyber City landmark models';
for(const model of bespokeLandmarks){blockout.remove(model);landmarkDistrict.add(model)}
world.add(landmarkDistrict);
roads.length=0;
const loadingTitle=document.getElementById('loadingTitle'),loadingDetail=document.getElementById('loadingDetail'),loadingBar=document.getElementById('loadingBar');
let cityModel;
try{
 cityModel=await buildCity(THREE,world,{textSprite,onProgress:(title,detail)=>{loadingTitle.textContent=title;loadingDetail.textContent=detail;const percent=Number(detail.match(/(\d+)%/)?.[1]),ratio=detail.match(/(\d+)\/(\d+)/);if(Number.isFinite(percent))loadingBar.style.width=`${Math.max(4,percent)}%`;else if(ratio)loadingBar.style.width=`${10+Math.round(Number(ratio[1])/Number(ratio[2])*70)}%`;else loadingBar.style.width='8%'}});
 loadingTitle.textContent='CITY READY';loadingDetail.textContent='WELCOME TO DLF CYBER CITY';loadingBar.style.width='100%';
}catch(error){
 console.error('Gurugram city failed to load:',error);
 loadingTitle.textContent='CITY COULD NOT LOAD';loadingDetail.textContent=error?.message||'Refresh the page and try again.';
 loadingDetail.style.maxWidth='min(80vw,640px)';loadingDetail.style.textAlign='center';loadingDetail.style.lineHeight='1.6';
 throw error;
}
const liveRoads=cityModel.roadSegments,buildingCollisions=cityModel.collisionBuildings;
const loadingScreen=document.getElementById('loading');

// Real-feeling but fictional vehicle meshes, with Indian road-going proportions.
function vehicleModel(kind){
 const g=new THREE.Group();const car=kind==='car';
 if(car){
  box(g,0,.6,0,2.15,.67,4.25,mat('#bed0c8',.26,.38));
  const body=box(g,0,1.18,-.15,1.83,.75,2.38,mat('#819f92',.23,.46));
  // Slight taper, glazing, distinct bonnet and boot.
  box(g,0,1.62,-.38,1.65,.16,1.48,mat('#8db8b7',.19,.32));
  box(g,0,1.3,1.36,1.75,.45,1.12,mat('#9cb4a9',.26,.3));
  for(const side of [-1,1]){
   const window=mat('#294649',.14,.5);box(g,side*.93,1.42,-.56,.06,.52,.86,window);box(g,side*.93,1.42,.42,.06,.52,.52,window);
   box(g,side*1.075,.68,-1.55,.055,.25,.46,mat('#ed5b48',.28,.1));box(g,side*1.075,.67,1.9,.055,.22,.36,mat('#ffd68c',.3,.1));
  }
  for(const x of [-1,1])for(const z of [-1.35,1.35]){
   const w=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.2,24),mat('#171d1e',.86));w.rotation.z=Math.PI/2;w.position.set(x*1.04,.4,z);w.castShadow=true;g.add(w);
   const hub=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.205,16),mat('#c1c3b5',.35,.72));hub.rotation.z=Math.PI/2;hub.position.set(x*1.04,.4,z);g.add(hub);
  }
  for(const x of [-.73,.73]){const head=new THREE.Mesh(new THREE.BoxGeometry(.42,.15,.08),new THREE.MeshBasicMaterial({color:'#fff0c3'}));head.position.set(x,.88,-2.12);g.add(head)}
  box(g,0,.42,2.15,.66,.34,.14,mat('#233034'));
 }else if(kind==='auto'){
  // Three-wheel Delhi-NCR passenger auto with open side, green body and yellow canopy.
  const green=mat('#37765b',.42,.2),yellow=mat('#dfb84c',.46,.16),dark=mat('#27302d');
  for(const x of [-.83,.83]){const wheel=new THREE.Mesh(new THREE.TorusGeometry(.39,.12,10,24),mat('#191d1e',.88));wheel.position.set(x,.48,.68);wheel.rotation.y=Math.PI/2;wheel.castShadow=true;g.add(wheel)}
  const rear=new THREE.Mesh(new THREE.TorusGeometry(.38,.11,10,24),mat('#191d1e',.88));rear.position.set(0,.48,-1.12);rear.rotation.y=Math.PI/2;g.add(rear);
  box(g,0,.55,.05,1.86,.8,2.68,green);box(g,0,1.43,-.12,1.76,.13,2.2,yellow);
  box(g,0,1.68,-.28,1.75,.42,1.9,yellow);box(g,0,1.93,-.28,1.85,.12,2.05,dark);
  box(g,0,1.22,.79,1.24,.54,.09,mat('#38595a',.16,.3));
  for(const side of [-1,1]){box(g,side*.91,1.12,-.12,.11,1.1,.13,dark);box(g,side*.91,1.12,-.93,.11,1.1,.13,dark);box(g,side*.89,1.57,-.55,.14,.11,1.12,dark)}
  box(g,0,.83,-.75,1.45,.24,.42,mat('#303633'));box(g,0,1.02,-1.05,.92,.36,.3,mat('#e0b24d',.43,.12));
  for(const x of [-.59,.59]){const head=new THREE.Mesh(new THREE.CircleGeometry(.16,16),new THREE.MeshBasicMaterial({color:'#ffedb6'}));head.position.set(x,.85,1.42);head.rotation.y=Math.PI;g.add(head)}
  box(g,0,.35,1.4,.46,.25,.16,dark);
 }else{
  // Indian commuter motorcycle: tank, seat, front fork, two wheels and headlamp.
  const wheelMat=mat('#171c1e',.88);for(const z of [-1.1,1.05]){const w=new THREE.Mesh(new THREE.TorusGeometry(.42,.105,10,24),wheelMat);w.position.set(0,.54,z);w.rotation.y=Math.PI/2;w.castShadow=true;g.add(w);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.14,16),mat('#aab4aa',.3,.7));hub.rotation.z=Math.PI/2;hub.position.set(0,.54,z);g.add(hub)}
  const red=mat('#b85f3d',.24,.4);box(g,0,1.12,.02,.82,.47,.91,red);box(g,0,1.43,.08,.56,.22,.52,mat('#b98753',.26,.34));box(g,0,1.24,.81,.62,.2,.55,mat('#1a2222'));
  const fork=mat('#737d7c',.23,.73);for(const x of [-.19,.19]){const f=cylinder(g,x,.57,-1.02,.045,.045,.88,fork,8);f.rotation.x=-.13}
  box(g,0,1.29,-1.15,.63,.07,.12,mat('#343b3a'));const lamp=new THREE.Mesh(new THREE.SphereGeometry(.22,14,12),new THREE.MeshBasicMaterial({color:'#ffefbf'}));lamp.scale.z=.45;lamp.position.set(0,1.25,-1.19);g.add(lamp);
  box(g,0,1.86,-.04,.11,.76,.12,mat('#303b3b'));box(g,0,2.28,-.03,.85,.07,.12,mat('#758080'));
  box(g,0,1.82,.53,.42,.57,.16,mat('#242e2e'));box(g,0,2.12,.52,.36,.24,.12,mat('#bcb6a3'));
 }
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return g;
}
let rideKind='car';let ride=vehicleModel(rideKind);world.add(ride);ride.position.set(-422,0,-108);ride.rotation.y=Math.PI/2;
const carState={speed:0,steer:0,yaw:Math.PI/2,x:-422,z:-108,handbrake:false};

// Ambient traffic rides the streets. Each vehicle is a separate high-quality mesh.
const traffic=[];
function addTraffic(kind,segment,progress,direction,color){const g=vehicleModel(kind);g.traverse(o=>{if(o.isMesh&&o.material&&o.material.color&&o.material.color.getHex()===0x819f92)o.material=mat(color,.25,.42)});world.add(g);const dx=segment.x2-segment.x1,dz=segment.z2-segment.z1,len=Math.hypot(dx,dz),side=segment.width*.2,x=segment.x1+dx*progress+(len?(-dz/len)*side:0),z=segment.z1+dz*progress+(len?(dx/len)*side:0),yaw=Math.atan2(dx,-dz)+(direction<0?Math.PI:0);g.position.set(x,0,z);g.rotation.y=yaw;traffic.push({g,x,z,yaw,speed:4.4+Math.random()*5.8,kind,segment,progress,direction})}
const trafficRoads=liveRoads.filter(r=>['motorway','primary','secondary','tertiary','residential','service'].includes(r.kind)&&Math.hypot(r.x2-r.x1,r.z2-r.z1)>24&&(r.x1+r.x2)/2>-1300&&(r.x1+r.x2)/2<900&&(r.z1+r.z2)/2>-1200&&(r.z1+r.z2)/2<1100);
for(let i=0;i<14&&trafficRoads.length;i++){const seg=trafficRoads[(i*67+23)%trafficRoads.length];addTraffic(i%5===0?'bike':'car',seg,.2+(i%4)*.18,i%2?1:-1,['#cfb77e','#596b72','#a75842','#c4c4ad'][i%4])}

const missions=[
 {id:'lane',tag:'01 · ROAD SAFETY',title:'Lane discipline run',desc:'Take the Delhi-Gurugram Expressway service edge toward Cyber City. Stay in lane and approach the Cyber Hub junction safely.',reward:360,stops:[{x:-422,z:-108,name:'DLF Phase III service road'},{x:-125,z:-130,name:'Cyber Hub junction'},{x:156,z:-59,name:'Cyber Greens crossing'}]},
 {id:'school',tag:'02 · EDUCATION',title:'Books before the bell',desc:'Take a school supplies run from Cyber Hub toward Sector 24. Ease off through residential streets and reach the learning hub safely.',reward:420,stops:[{x:-125,z:-130,name:'Cyber Hub junction'},{x:105,z:453,name:'DLF Epitome approach'},{x:515,z:628,name:'Sector 24 Learning Hub'}]},
 {id:'green',tag:'03 · CLEAN STREETS',title:'Rain garden response',desc:'Deliver a rainwater kit across the DLF office district to Cyber Greens. Keep the ride steady and protect the cargo.',reward:390,stops:[{x:-125,z:-130,name:'Cyber Hub junction'},{x:221,z:-104,name:'Building 9B approach'},{x:156,z:-59,name:'Cyber Greens rain garden'}]},
 {id:'crossing',tag:'04 · CIVIC SENSE',title:'A safer school crossing',desc:'Bring the road crew from the Cyber Hub junction to the Sector 24 Learning Hub. Use marked lanes and stop cleanly at the work site.',reward:340,stops:[{x:156,z:-59,name:'Cyber Greens crossing'},{x:105,z:453,name:'DLF Epitome approach'},{x:515,z:628,name:'Sector 24 Learning Hub'}]}
];
const upgrades=[
 {id:'roads',name:'Safer Moulsari crossing',type:'SAFER ROADS',cost:460,description:'Raised zebra crossing, lane paint and signal timing.'},
 {id:'green',name:'Cyber City rain garden',type:'CLEANER STREETS',cost:390,description:'Native shade trees and monsoon water capture.'},
 {id:'school',name:'Sector 24 Learning Hub',type:'EDUCATION',cost:560,description:'After-school classrooms and a public reading room.'}
];
let credits=1250,activeMission=null,stopIndex=0,missionScore=0,completed=new Set(),owned=new Set(),toastTimer;
const $=s=>document.querySelector(s);const modal=$('#modal');
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600)}
function format(n){return Math.round(n).toLocaleString('en-IN')}
function refreshFund(){ $('#credits').textContent=format(credits);$('#modalCredits').textContent=format(credits);$('#impactBar').style.width=`${Math.min(100,owned.size*27+completed.size*4)}%`;$('#impactLevel').textContent=owned.size>=3?'CYBER CITY · IMPACT COMPLETE':`STREETS · LEVEL ${1+owned.size}`; }
function missionUI(){
 if(!activeMission){$('#missionStatus').textContent='CITY DISPATCH';$('#missionTitle').innerHTML='Make every<br>trip count.';$('#missionCopy').textContent='Drive the real work forward. Keep the lane, reach the next civic site, and turn clean runs into better streets.';$('#progressText').textContent='NO ACTIVE JOB';$('#progressCount').textContent='—';$('#progressBar').style.width='0%';$('#nextStop').textContent='Choose a dispatch';$('#missionButton').textContent='OPEN DISPATCH ↗';$('#missionButton').onclick=openDispatch;return}
 $('#missionStatus').textContent=activeMission.tag;$('#missionTitle').textContent=activeMission.title;$('#missionCopy').textContent=activeMission.desc;$('#progressText').textContent='ROUTE CHECKPOINTS';$('#progressCount').textContent=`${Math.min(stopIndex,activeMission.stops.length)} / ${activeMission.stops.length}`;$('#progressBar').style.width=`${stopIndex/activeMission.stops.length*100}%`;$('#nextStop').textContent=activeMission.stops[stopIndex]?.name||'Complete';$('#missionButton').textContent='ABANDON JOB';$('#missionButton').onclick=()=>{activeMission=null;stopIndex=0;missionUI();toast('Dispatch cleared. Take another when you’re ready.')};
}
function openDispatch(){renderDispatch();modal.classList.add('open')}
function renderDispatch(){const list=$('#dispatchList');list.innerHTML='';missions.forEach((job,i)=>{const item=document.createElement('button');item.className='dispatch-item';item.innerHTML=`<span class="job-number">0${i+1}</span><span class="job-info"><strong>${job.title}</strong><small>${job.desc.slice(0,112)}…</small></span><span class="job-reward">+₹${job.reward}</span>`;item.onclick=()=>{activeMission=job;stopIndex=0;missionScore=100;modal.classList.remove('open');missionUI();toast(`DISPATCH ACCEPTED · ${job.tag}`)};list.appendChild(item)})}
function renderUpgrades(){const list=$('#upgradeList');list.innerHTML='';upgrades.forEach(u=>{const item=document.createElement('div');item.className='upgrade-item';const isOwned=owned.has(u.id);item.innerHTML=`<span class="job-number">${isOwned?'✓':'+'}</span><span class="upgrade-info"><strong>${u.name}</strong><small>${u.description}</small></span><span class="upgrade-tag">${u.type}</span><button ${isOwned?'disabled':''} class="${isOwned?'owned':''}">${isOwned?'FUNDED':`₹${u.cost}`}</button>`;item.querySelector('button').onclick=()=>buyUpgrade(u);list.appendChild(item)})}
function buyUpgrade(u){if(owned.has(u.id))return;if(credits<u.cost){toast('CITY FUND IS SHORT · FINISH A DISPATCH TO EARN MORE');return}credits-=u.cost;owned.add(u.id);refreshFund();renderUpgrades();applyUpgrade(u.id);toast(`${u.name.toUpperCase()} · FUNDED`)}
function applyUpgrade(id){if(id==='green'){for(let i=0;i<17;i++)tree(world,145+Math.random()*34,0,-49+Math.random()*32,.9+Math.random()*.5);box(world,165,.1,-31,22,.12,19,mat('#8c9c72'))}if(id==='roads'){for(let k=0;k<7;k++)box(world,-130+k*1.3,.012,-130,1.1,.03,.34,mat('#efe7ca'),false,false);for(let x=-150;x<-105;x+=9)lamp(x,-120)}if(id==='school'){lowRise(515,680,24,18,9,3);const s=textSprite('LEARNING HUB · OPEN',{color:'#f2f4dd',bg:'#305f58',size:31});s.scale.set(17,4,1);s.position.set(515,13,680);world.add(s);for(let i=0;i<7;i++)tree(world,502+i*4,0,694,.8)}}
$('#missionButton').onclick=openDispatch;$('#mapButton').onclick=openDispatch;$('#closeModal').onclick=()=>modal.classList.remove('open');modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.remove('open')});$('#upgradeButton').onclick=()=>{$('#upgradeModal').classList.add('open');renderUpgrades()};$('#closeUpgrade').onclick=()=>$('#upgradeModal').classList.remove('open');$('#upgradeModal').addEventListener('click',e=>{if(e.target===$('#upgradeModal'))$('#upgradeModal').classList.remove('open')});

// Driving uses acceleration, traction, rolling drag, speed-sensitive steering,
// a handbrake slide and collision response rather than position teleporting.
const keys=new Set();window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys.add(k);if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if(k==='e')interact();if(k==='m')openDispatch();if(k==='escape'){modal.classList.remove('open');$('#upgradeModal').classList.remove('open')}});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown',()=>canvas.focus({preventScroll:true}));
window.addEventListener('blur',()=>keys.clear());
function switchRide(){if(Math.abs(carState.speed)>.45){toast('SLOW TO A STOP BEFORE SWITCHING RIDES');return}rideKind=rideKind==='car'?'bike':rideKind==='bike'?'auto':'car';world.remove(ride);ride=vehicleModel(rideKind);world.add(ride);ride.position.set(carState.x,0,carState.z);ride.rotation.y=carState.yaw;$('#vehicleIcon').textContent=rideKind==='car'?'▰':rideKind==='bike'?'⌁':'◩';$('#vehicleName').textContent=rideKind==='car'?'CITY SEDAN':rideKind==='bike'?'COMMUTER BIKE':'AUTO-RICKSHAW';toast(`${$('#vehicleName').textContent} READY`)}
$('#vehicleSwap').onclick=switchRide;
const maxSpeed={car:32,bike:22,auto:20},accel={car:2.1,bike:1.55,auto:1.35},steerRate={car:1.28,bike:1.62,auto:1.05};
let lastBump=0,checkpointMarker=null,checkpointId='';
function nearestRoad(x,z){let best=null,dist=1e9;for(const r of liveRoads){const dx=r.x2-r.x1,dz=r.z2-r.z1,l2=dx*dx+dz*dz;if(l2<.01)continue;const t=THREE.MathUtils.clamp(((x-r.x1)*dx+(z-r.z1)*dz)/l2,0,1);const px=r.x1+t*dx,pz=r.z1+t*dz,d=Math.hypot(x-px,z-pz);if(d<dist){const side=((x-px)*(-dz)+(z-pz)*dx)/Math.sqrt(l2);best={axis:Math.abs(dx)>=Math.abs(dz)?'x':'z',fixed:Math.abs(dx)>=Math.abs(dz)?pz:px,a:-1e9,b:1e9,width:r.width,off:side,name:r.name};dist=d}}return best}
function updateDriving(dt){
 const fwd=keys.has('w')||keys.has('arrowup'),back=keys.has('s')||keys.has('arrowdown'),left=keys.has('a')||keys.has('arrowleft'),right=keys.has('d')||keys.has('arrowright'),brake=keys.has(' ')||keys.has('shift');
 const max=maxSpeed[rideKind],a=accel[rideKind],pedal=(fwd?1:0)-(back?1:0),brakeForce=rideKind==='bike'?6.5:rideKind==='auto'?6.0:8.5;
 if(brake){const loss=(keys.has('shift')?11:brakeForce)*dt;carState.speed=Math.sign(carState.speed)*Math.max(0,Math.abs(carState.speed)-loss);carState.handbrake=keys.has('shift')}
 else if(pedal){if(carState.speed===0||Math.sign(carState.speed)===pedal)carState.speed+=pedal*a*dt;else carState.speed=Math.sign(carState.speed)*Math.max(0,Math.abs(carState.speed)-brakeForce*dt);carState.handbrake=false}
 else{carState.speed=Math.sign(carState.speed)*Math.max(0,Math.abs(carState.speed)-(rideKind==='bike'?.22:.18)*dt);carState.handbrake=false}
 carState.speed=THREE.MathUtils.clamp(carState.speed,-max*.39,max);
 const speedFactor=Math.min(1,Math.abs(carState.speed)/2.4);const turn=(left?1:0)-(right?1:0);
 const targetSteer=turn*speedFactor*(carState.handbrake?1.18:1);carState.steer=THREE.MathUtils.damp(carState.steer,targetSteer,carState.handbrake?7:5,dt);
 const forwardSign=carState.speed>=0?1:-1;carState.yaw+=carState.steer*steerRate[rideKind]*Math.abs(carState.speed)/max*dt*forwardSign;
 carState.slide=(carState.slide||0)+turn*Math.abs(carState.speed)*(carState.handbrake?.22:.035)*dt;carState.slide*=Math.exp(-(carState.handbrake?1.4:5.2)*dt);
 let vx=Math.sin(carState.yaw)*carState.speed+Math.cos(carState.yaw)*carState.slide, vz=-Math.cos(carState.yaw)*carState.speed+Math.sin(carState.yaw)*carState.slide;
 // On the wide road grid, lateral grip steadily pulls the vehicle toward the lane center.
 const road=nearestRoad(carState.x,carState.z);if(road){
  const off=road.off;const laneLimit=road.width*.41;
  if(Math.abs(off)<laneLimit&&Math.abs(carState.speed)>.4){if(road.axis==='x'){vz-=off*.018*Math.abs(carState.speed);vx*=.999}else{vx-=off*.018*Math.abs(carState.speed);vz*=.999}}
  if(Math.abs(off)>road.width*.5&&Math.abs(carState.speed)>.1){carState.speed*=Math.max(.88,1-.65*dt);if(clock.elapsedTime-lastBump>1.1){toast('CURB STRIKE · SLOW DOWN');lastBump=clock.elapsedTime}}
 }
 const nx=carState.x+vx*dt,nz=carState.z+vz*dt;
 let collision=false;for(const b of buildingCollisions){if(nx<b.minX-2.4||nx>b.maxX+2.4||nz<b.minZ-2.4||nz>b.maxZ+2.4)continue;if(pointInBuilding(nx,nz,b.points)){collision=true;break}}
 if(collision){carState.speed*=-.19;carState.x-=vx*dt*.7;carState.z-=vz*dt*.7;if(clock.elapsedTime-lastBump>.8){toast('IMPACT · KEEP CLEAR OF BUILDING FRONTS');lastBump=clock.elapsedTime}}
 else{carState.x=THREE.MathUtils.clamp(nx,-1400,1000);carState.z=THREE.MathUtils.clamp(nz,-1300,1200)}
 ride.position.set(carState.x,0,carState.z);ride.rotation.y=carState.yaw;ride.rotation.z=carState.steer*(rideKind==='bike'?.2:.045)*Math.min(1,Math.abs(carState.speed)/max);
 const speedKmh=Math.round(Math.abs(carState.speed)*3.6);$('#speed').textContent=String(speedKmh).padStart(2,'0');$('#gear').textContent=carState.speed<-.015?'R':speedKmh<2?'P':speedKmh<26?'1':speedKmh<54?'2':speedKmh<83?'3':'4';$('#speedNeedle').style.width=`${Math.min(100,speedKmh/120*100)}%`;
}
function pointInBuilding(x,z,pts){let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside}return inside}
function interact(){let closest=null,dist=Infinity;for(const s of sites){const d=Math.hypot(s.pos.x-carState.x,s.pos.z-carState.z);if(d<dist){dist=d;closest=s}}if(dist<15&&closest){$('#upgradeModal').classList.add('open');renderUpgrades();toast(`${closest.type} SITE · ${closest.name}`)}else toast('MOVE CLOSER TO A CIVIC SITE · LOOK FOR A GREEN MARKER')}

function updateMission(dt){
 if(!activeMission)return;
 const stop=activeMission.stops[stopIndex];if(!stop)return;
 const d=Math.hypot(stop.x-carState.x,stop.z-carState.z);
 if(checkpointMarker&&checkpointMarker.children[1])checkpointMarker.children[1].material.opacity=.14+.08*Math.sin(clock.elapsedTime*4);
 if(d<10){
  const speedKmh=Math.abs(carState.speed)*3.6;const safe=speedKmh<55;const lane=nearestRoad(carState.x,carState.z);const laneOk=lane&&Math.abs(lane.off)<lane.width*.38;
  const add=(safe?24:8)+(laneOk?16:0);missionScore+=add;stopIndex++;
  if(stopIndex>=activeMission.stops.length){const finalScore=Math.min(100,missionScore);const reward=Math.round(activeMission.reward*finalScore/100);credits+=reward;completed.add(activeMission.id);activeMission=null;stopIndex=0;if(checkpointMarker)world.remove(checkpointMarker);checkpointMarker=null;checkpointId='';missionUI();refreshFund();toast(`JOB COMPLETE · +₹${format(reward)} · CIVIC SCORE ${finalScore}`);return}
  missionUI();toast(`${safe?'SAFE APPROACH':'SPEED PENALTY'} · ${stop.name.toUpperCase()}`);
 }
 const nowStop=activeMission?.stops[stopIndex];if(nowStop){const nextId=`${activeMission.id}:${stopIndex}`;if(checkpointId!==nextId){if(checkpointMarker)world.remove(checkpointMarker);checkpointMarker=marker(new THREE.Vector3(nowStop.x,0,nowStop.z),'#ff9d62');const label=textSprite(nowStop.name,{color:'#fff4df',bg:'#713f2f',size:24});label.scale.set(18,4,1);label.position.set(0,15,0);checkpointMarker.add(label);checkpointId=nextId}}
}

function updateTraffic(dt){for(const t of traffic){const s=t.segment,dx=s.x2-s.x1,dz=s.z2-s.z1,len=Math.hypot(dx,dz);t.progress+=t.direction*t.speed*dt/len;if(t.progress>1){t.progress=2-t.progress;t.direction=-1;t.yaw+=Math.PI}else if(t.progress<0){t.progress=-t.progress;t.direction=1;t.yaw+=Math.PI}const side=s.width*.2;t.x=s.x1+dx*t.progress+(-dz/len)*side;t.z=s.z1+dz*t.progress+(dx/len)*side;t.g.position.set(t.x,0,t.z);t.g.rotation.y=t.yaw}}
const cameraTarget=new THREE.Vector3(),lookTarget=new THREE.Vector3();
function updateCamera(dt){
 const back=rideKind==='bike'?10.5:13.5;const height=rideKind==='bike'?6.7:7.7;
 const ideal=new THREE.Vector3(carState.x-Math.sin(carState.yaw)*back,height,carState.z+Math.cos(carState.yaw)*back);
 cameraTarget.lerp(ideal,1-Math.exp(-3.3*dt));camera.position.copy(cameraTarget);
 lookTarget.set(carState.x+Math.sin(carState.yaw)*8,2.25,carState.z-Math.cos(carState.yaw)*8);camera.lookAt(lookTarget);
}
let gameReady=false;
function animate(){requestAnimationFrame(animate);const dt=Math.min(.04,clock.getDelta());const time=clock.elapsedTime;
 updateDriving(dt);updateTraffic(dt);updateMission(dt);updateCamera(dt);
 for(const s of sites){s.marker.rotation.y=time*.22;s.marker.children[0].scale.setScalar(1+Math.sin(time*2.4+s.pos.x)*.08)}
 renderer.render(scene,camera);
 if(!gameReady){gameReady=true;setTimeout(()=>{if(!loadingScreen.dataset.error){loadingScreen.style.opacity='0';setTimeout(()=>loadingScreen.remove(),600)}},350)}
}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
window.addEventListener('resize',resize);
missionUI();refreshFund();
$('#dispatchList')&&renderDispatch();
toast('WASD TO DRIVE · M FOR CIVIC DISPATCH');
canvas.focus({preventScroll:true});
animate();
})().catch(error=>{
 console.error('Game startup failed:',error);
 const title=document.getElementById('loadingTitle'),detail=document.getElementById('loadingDetail');
 if(title)title.textContent='CITY COULD NOT LOAD';
 if(detail){detail.textContent=error?.stack||error?.message||String(error);detail.style.maxWidth='min(85vw,760px)';detail.style.textAlign='center';detail.style.lineHeight='1.6';detail.style.overflowWrap='anywhere'}
});
