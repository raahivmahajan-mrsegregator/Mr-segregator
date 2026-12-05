// Real Gurugram geometry comes from the bundled OpenStreetMap map data. The shape and height meshes below are generated
// from the mapped building footprints, with extra façade work on named towers.
(function(){
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const BUILDING_TONES=['#c8b99f','#b9ad98','#d3c6b0','#a99b86','#d1c9b9','#b78f72','#aeb8ad','#c1aa8d'];
const TALL_TONES=['#387078','#4c7d80','#496b76','#598689','#3d6872'];
const roadWidths={motorway:31,trunk:23,primary:17,secondary:14,tertiary:10,residential:7,unclassified:6,living_street:6,service:5,track:4,footway:1.8,pedestrian:4,path:2,steps:1.5,cycleway:2.5};
function seeded(i){const s=Math.sin(Number(i)*127.1+311.7)*43758.5453;return s-Math.floor(s)}
function meshLineSegments(THREE,segments,width,material,root,y=-.055){
 const v=[];for(const [x1,z1,x2,z2] of segments){const dx=x2-x1,dz=z2-z1,l=Math.hypot(dx,dz);if(l<.1)continue;const nx=-dz/l*width/2,nz=dx/l*width/2;v.push(x1+nx,y,z1+nz,x1-nx,y,z1-nz,x2+nx,y,z2+nz,x1-nx,y,z1-nz,x2-nx,y,z2-nz,x2+nx,y,z2+nz)}
 if(!v.length)return null;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.computeVertexNormals();const o=new THREE.Mesh(geo,material);o.frustumCulled=false;o.receiveShadow=true;root.add(o);return o;
}
function buildingShape(THREE,b){
 const points=b.points;if(!points||points.length<3)return null;
 const filtered=points.slice();if(Math.hypot(filtered[0].x-filtered.at(-1).x,filtered[0].z-filtered.at(-1).z)<.15)filtered.pop();if(filtered.length<3)return null;
 const sh=new THREE.Shape();sh.moveTo(filtered[0].x,-filtered[0].z);for(let i=1;i<filtered.length;i++)sh.lineTo(filtered[i].x,-filtered[i].z);sh.closePath();
 const geo=new THREE.ExtrudeGeometry(sh,{depth:Math.max(4,b.h),bevelEnabled:false,curveSegments:1,steps:1});geo.rotateX(-Math.PI/2);geo.computeVertexNormals();return {geo,filtered};
}
function pointInPolygon(x,z,pts){let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)c=!c}return c}

async function loadKenneyModels(THREE,onProgress){
 const entries=Object.entries(window.KENNEY_GLBS||{});if(!entries.length||!THREE.GLTFLoader)return {};
 const loader=new THREE.GLTFLoader(),models={};
 for(let i=0;i<entries.length;i++){
  const [name,encoded]=entries[i];onProgress('IMPORTING KENNEY MODELS',`FREE CITY ASSETS · ${i+1}/${entries.length}`);
  try{const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));const gltf=await new Promise((resolve,reject)=>loader.parse(bytes.buffer,'',resolve,reject));const scene=gltf.scene;scene.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(scene);const size=bounds.getSize(new THREE.Vector3());models[name]={scene,size,minY:bounds.min.y};}
  catch(error){console.warn(`Kenney asset ${name} could not be imported`,error)}
  await new Promise(resolve=>setTimeout(resolve,0));
 }
 return models;
}

function findModelJunctions(data){
 const nodes=new Map();
 for(const road of data.roads){const points=road.points||[];if(points.length<2)continue;const width=roadWidths[road.kind]||5;for(let i=0;i<points.length;i++){const p=points[i],key=`${Math.round(p.x)}:${Math.round(p.z)}`;let node=nodes.get(key);if(!node){node={x:p.x,z:p.z,ways:new Map()};nodes.set(key,node)}if(!node.ways.has(String(road.id))){const q=points[i+1]||points[i-1];node.ways.set(String(road.id),{kind:road.kind,width,dx:q.x-p.x,dz:q.z-p.z})}}}
 return [...nodes.values()].filter(n=>n.ways.size>=3&&[...n.ways.values()].some(w=>['motorway','trunk','primary','secondary'].includes(w.kind))).sort((a,b)=>b.ways.size-a.ways.size);
}

function addKenneyRoads(THREE,root,data,models){
 const junctionModel=models['road-crossroad']?.scene,signalModel=models['traffic-light']?.scene,signModel=models['road-sign-street']?.scene;
 if(!junctionModel)return;
 const junctions=findModelJunctions(data).filter(j=>j.x>-1100&&j.x<800&&j.z>-950&&j.z<950).slice(0,18);
 junctions.forEach((j,i)=>{
  const roads=[...j.ways.values()],main=roads.find(r=>['motorway','trunk','primary','secondary'].includes(r.kind))||roads[0],extent=Math.max(9,Math.min(30,main.width*1.5)),heading=Math.atan2(main.dx,-main.dz);
  const crossing=junctionModel.clone(true);crossing.position.set(j.x,.015,j.z);crossing.rotation.y=heading;crossing.scale.set(extent,1,extent);crossing.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});root.add(crossing);
  if(signalModel&&i%3===0){for(const side of [-1,1]){const signal=signalModel.clone(true);signal.position.set(j.x+Math.cos(heading)*side*(extent*.55),0,j.z+Math.sin(heading)*side*(extent*.55));signal.scale.setScalar(8);root.add(signal)}}
  if(signModel&&i%5===0){const sign=signModel.clone(true);sign.position.set(j.x- Math.sin(heading)*(extent*.65),0,j.z-Math.cos(heading)*(extent*.65));sign.scale.setScalar(6);sign.rotation.y=heading;root.add(sign)}
 });
}

async function buildCity(THREE,root,{textSprite,onProgress=()=>{}}){
 onProgress('LOADING GURUGRAM MAP','FETCHING OPENSTREETMAP DATA');
 const data=window.GURUGRAM_MAP;if(!data)throw new Error('Bundled Gurugram map data is missing.');
 const kenney=await loadKenneyModels(THREE,onProgress);
 const city=new THREE.Group();city.name='Real Gurugram · OpenStreetMap';root.add(city);
 const mat=(color,rough=.8,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(5200,5200),mat('#817f6e',.96));ground.rotation.x=-Math.PI/2;ground.position.y=-.25;ground.receiveShadow=true;city.add(ground);
 const allRoad=[],majorRoad=[],walks=[],laneDashes=[],centerDashes=[],roadEdges=[],sidewalks=[],roadSegments=[],roadSurfaces=new Map();
 for(const r of data.roads){const pts=r.points||[];if(pts.length<2)continue;let width=roadWidths[r.kind]||5;const parsed=parseFloat(r.width);if(Number.isFinite(parsed)&&parsed>1&&parsed<60)width=parsed;else if(r.kind==='motorway'&&Number(r.lanes)>=6)width=37;
   const target=['footway','path','steps','pedestrian'].includes(r.kind)?walks:allRoad;const segments=[];
   for(let i=0;i<pts.length-1;i++){const p=pts[i],q=pts[i+1],dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz);if(l<.3)continue;const s=[p.x,p.z,q.x,q.z];target.push(s);segments.push(s);roadSegments.push({x1:p.x,z1:p.z,x2:q.x,z2:q.z,width,kind:r.kind,name:r.name||''});
     if(target===allRoad){const surfaceWidth=Math.min(34,Math.max(4,width));if(!roadSurfaces.has(surfaceWidth))roadSurfaces.set(surfaceWidth,[]);roadSurfaces.get(surfaceWidth).push(s)}
     const major=['motorway','trunk','primary','secondary'].includes(r.kind);
     if(major){const laneCount=Math.max(1,Math.min(8,parseInt(r.lanes,10)||2)),nx=-dz/l,nz=dx/l;for(let lane=1;lane<laneCount;lane++){const offset=-width/2+width*lane/laneCount,targetDash=laneCount%2===0&&lane===laneCount/2?centerDashes:laneDashes;for(let run=0;run<l;run+=12){const a=run/l,b=Math.min(l,run+5.4)/l;targetDash.push([p.x+dx*a+nx*offset,p.z+dz*a+nz*offset,p.x+dx*b+nx*offset,p.z+dz*b+nz*offset])}}}
     if(['primary','secondary','tertiary','residential','unclassified','service','living_street'].includes(r.kind)){const nx=-dz/l,nz=dx/l,curb=width/2;for(const side of [-1,1]){const ax=p.x+nx*curb*side,az=p.z+nz*curb*side,bx=q.x+nx*curb*side,bz=q.z+nz*curb*side;roadEdges.push([ax,az,bx,bz]);if(width<=18){const offset=curb+1.1;sidewalks.push([p.x+nx*offset*side,p.z+nz*offset*side,q.x+nx*offset*side,q.z+nz*offset*side])}}}
   }
   if(['motorway','trunk','primary','secondary','tertiary'].includes(r.kind))majorRoad.push(...segments);
 }
 for(const [width,segments] of roadSurfaces)meshLineSegments(THREE,segments,width,mat(width>20?'#252d30':'#2c3334',.92),city,-.07);
 addKenneyRoads(THREE,city,data,kenney);
 meshLineSegments(THREE,walks,1.55,mat('#a9a292',.92),city,-.03);
 meshLineSegments(THREE,sidewalks,1.65,mat('#aaa390',.9),city,-.035);
 meshLineSegments(THREE,roadEdges,.23,mat('#d6c8a9',.78),city,-.014);
 meshLineSegments(THREE,laneDashes,.16,mat('#f0ead6',.72),city,-.012);
 meshLineSegments(THREE,centerDashes,.2,mat('#efc45b',.68),city,-.011);

 // One real footprint polygon becomes one extruded mesh, using its mapped height
 // when available and a typology-based estimate where OSM has no height tag.
 const collisionBuildings=[];const named=[];const palette=BUILDING_TONES.map(c=>mat(c,.82,.03));
 const towerMaterials=TALL_TONES.map(c=>{const x=mat(c,.28,.38);x.map=makeWindowMap(THREE);x.color.set(c);return x});
 const roofMats=[mat('#858273',.91),mat('#958a75',.92),mat('#aaa18e',.92)];
 let count=0;
 for(let bi=0;bi<data.buildings.length;bi++){const b=data.buildings[bi];if(bi%20===0){onProgress('BUILDING GURUGRAM',`3D BUILDINGS · ${Math.round(bi/data.buildings.length*100)}%`);await new Promise(resolve=>setTimeout(resolve,0))}const built=buildingShape(THREE,b);if(!built)continue;const {geo,filtered}=built;const xs=filtered.map(p=>p.x),zs=filtered.map(p=>p.z),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);if(maxX-minX<1.1||maxZ-minZ<1.1)continue;
   const major=b.h>=28||!!b.name;let body=major?towerMaterials[Math.floor(seeded(b.id)*towerMaterials.length)]:palette[Math.floor(seeded(b.id)*palette.length)];const roof=roofMats[Math.floor(seeded(Number(b.id)+1)*roofMats.length)];
   const cx=(minX+maxX)/2,cz=(minZ+maxZ)/2,w=maxX-minX,d=maxZ-minZ;
   const skyscrapers=['building-skyscraper-a','building-skyscraper-b','building-skyscraper-c','building-skyscraper-d','building-skyscraper-e'];
   const commercial=['building-a','building-e','building-h','building-j','building-m','building-n'];
   const pool=b.h>=38?skyscrapers:commercial;const modelName=pool[Math.floor(seeded(Number(b.id)+79)*pool.length)];const asset=major&&w>5&&d>5?kenney[modelName]:null;
   if(asset){const model=asset.scene.clone(true),height=Math.max(8,Number(b.h)||18),scaleX=w*.88/asset.size.x,scaleY=height/asset.size.y,scaleZ=d*.88/asset.size.z;model.scale.set(scaleX,scaleY,scaleZ);model.position.set(cx,-asset.minY*scaleY,cz);model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});city.add(model);geo.dispose()}
   else{const mesh=new THREE.Mesh(geo,[body,roof]);mesh.castShadow=major;mesh.receiveShadow=false;mesh.frustumCulled=true;city.add(mesh)}
   if(major){
     // A restrained glass crown and vertical fins make mapped office landmarks
     // read as architecture while the extruded footprint remains the real one.
     if(!asset&&w>12&&d>12&&b.h>30){
       const finMat=mat('#a9c2b5',.33,.42);const n=Math.min(9,Math.max(3,Math.floor(w/13)));
       for(let i=0;i<n;i++){const x=minX+(i+.5)*w/n;const fin=new THREE.Mesh(new THREE.BoxGeometry(.24,b.h-.8,.2),finMat);fin.position.set(x,b.h/2,minZ);fin.castShadow=false;city.add(fin)}
       const cap=new THREE.Mesh(new THREE.BoxGeometry(w*.48,Math.min(3,b.h*.06),d*.44),mat('#253c43',.24,.5));cap.position.set(cx,b.h+Math.min(1.5,b.h*.03),cz);city.add(cap);
     }
     if(b.name&&b.h>20){const label=textSprite(b.name,{color:'#edf5eb',bg:'#143037',size:Math.max(17,Math.min(31,w*.78))});label.scale.set(Math.max(15,Math.min(42,w*1.2)),3.6,1);label.position.set(cx,b.h+8,cz);city.add(label)}
     named.push({name:b.name||'Gurugram office tower',x:cx,z:cz,h:b.h});
   }
   collisionBuildings.push({minX,maxX,minZ,maxZ,points:filtered.map(p=>({x:p.x,z:p.z})),h:b.h});count++;
 }
 // DLF Cyber Hub's pedestrian courtyard is a distinct local destination rather
 // than a generic street kit; the surrounding street geometry is OSM-based.
 addCyberHub(THREE,city,textSprite);
 return {city,data,roadSegments,collisionBuildings,named,count};
}

function makeWindowMap(THREE){
 const c=document.createElement('canvas');c.width=256;c.height=512;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,256,512);g.addColorStop(0,'#86aaa6');g.addColorStop(.49,'#305e64');g.addColorStop(.5,'#254950');g.addColorStop(1,'#709797');x.fillStyle=g;x.fillRect(0,0,256,512);
 for(let r=0;r<20;r++)for(let col=0;col<8;col++){const k=(r*13+col*19)%31,light=k===2||k===11||k===21;x.fillStyle=light?'#e6c797':'#173139';x.fillRect(col*32+2,r*25.6+2,28,22);x.fillStyle=light?'rgba(255,242,198,.45)':'rgba(177,220,209,.35)';x.fillRect(col*32+4,r*25.6+4,24,2)}
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
}

function addCyberHub(THREE,root,textSprite){
 // Approximate site centre from the public map point, in the same origin as the city extract.
 const cx=-138,cz=-145,g=new THREE.Group();g.position.set(cx,0,cz);root.add(g);
 const stone=new THREE.MeshStandardMaterial({color:'#c6b697',roughness:.78}),terracotta=new THREE.MeshStandardMaterial({color:'#947455',roughness:.77}),glass=new THREE.MeshStandardMaterial({color:'#31595b',roughness:.24,metalness:.32});
 const floor=new THREE.Mesh(new THREE.BoxGeometry(78,.42,53),stone);floor.position.y=.05;floor.receiveShadow=true;g.add(floor);
 for(let i=0;i<9;i++){
  const x=-34+i*8.5;const w=7.5;const p=new THREE.Mesh(new THREE.BoxGeometry(w,9,9),i%2?terracotta:stone);p.position.set(x,4.75,-19);p.castShadow=true;p.receiveShadow=true;g.add(p);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.4,.42,9.4),new THREE.MeshStandardMaterial({color:'#3f4e48',roughness:.62}));roof.position.set(x,9.45,-19);g.add(roof);
  for(let j=0;j<3;j++){const win=new THREE.Mesh(new THREE.BoxGeometry(1.45,3.1,.1),glass);win.position.set(x-2+j*2,3.2,-14.4);g.add(win)}
 }
 const arcade=new THREE.Mesh(new THREE.BoxGeometry(55,.7,17),new THREE.MeshStandardMaterial({color:'#46564e',roughness:.65}));arcade.position.set(0,8.9,4);g.add(arcade);
 for(let x=-25;x<=25;x+=5){const col=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,7.8,10),stone);col.position.set(x,4.35,4);g.add(col)}
 const pool=new THREE.Mesh(new THREE.BoxGeometry(16,.12,9),new THREE.MeshStandardMaterial({color:'#4a8985',roughness:.2,metalness:.35}));pool.position.set(2,.34,16);g.add(pool);
 const sign=textSprite('DLF CYBER HUB',{color:'#f5e9d1',bg:'#294440',size:36});sign.scale.set(28,5,1);sign.position.set(0,13,-14);g.add(sign);
}
window.buildCity=buildCity;
})();
