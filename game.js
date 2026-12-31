import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const socket = io();
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x091323);
scene.fog = new THREE.Fog(0x091323, 24, 75);
const camera = new THREE.PerspectiveCamera(65, innerWidth/innerHeight, .1, 150);
camera.position.set(0, 8, 12);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x9edcff, 0x172033, 2));
const sun = new THREE.DirectionalLight(0xffffff, 2.3);
sun.position.set(8, 16, 5); sun.castShadow = true; scene.add(sun);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(60,60), new THREE.MeshStandardMaterial({color:0x182c39, roughness:.9}));
floor.rotation.x = -Math.PI/2; floor.receiveShadow = true; scene.add(floor);
const grid = new THREE.GridHelper(60,60,0x26718b,0x244052); grid.position.y=.012; scene.add(grid);

function building(x,z,w,h,d,color){
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.75}));
  mesh.position.set(x,h/2,z);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(w+.04,.12,d+.04),new THREE.MeshStandardMaterial({color:0x50d9ef,emissive:0x124c5d}));
  trim.position.set(x,h*.72,z);scene.add(trim);
}
for(let i=0;i<26;i++){
  const a=i*Math.PI*2/26, r=17+(i%3)*3;
  building(Math.cos(a)*r,Math.sin(a)*r,3+(i%2),5+(i%5)*2,3, [0x263e59,0x30465a,0x263451][i%3]);
}
const portal = new THREE.Mesh(new THREE.TorusGeometry(2,.13,12,64),new THREE.MeshStandardMaterial({color:0x65edff,emissive:0x168ba8,emissiveIntensity:2}));
portal.position.set(0,2.3,-9);scene.add(portal);

const avatars = new Map();
function makeAvatar(p){
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({color:p.color||0x55dfff,roughness:.45});
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.48,.8,4,8),mat);body.position.y=1;body.castShadow=true;group.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),new THREE.MeshStandardMaterial({color:0xe5b58e}));head.position.y=1.85;group.add(head);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.65,.035,8,32),new THREE.MeshBasicMaterial({color:p.color||0x55dfff}));ring.rotation.x=Math.PI/2;ring.position.y=.05;group.add(ring);
  group.position.set(p.x,0,p.z);scene.add(group);avatars.set(p.id,group);
}
function removeAvatar(id){const a=avatars.get(id);if(a){scene.remove(a);avatars.delete(id)}}
let selfId=null, self={x:0,z:0}, ready=false;
socket.on("world:init",data=>{selfId=data.selfId;data.players.forEach(p=>makeAvatar(p));ready=true});
socket.on("player:joined",p=>makeAvatar(p));
socket.on("player:moved",p=>{const a=avatars.get(p.id);if(a)a.position.set(p.x,0,p.z)});
socket.on("player:left",removeAvatar);
socket.on("world:count",n=>document.getElementById("count").textContent=n);

const held=new Set();
addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(k)){held.add(k);e.preventDefault()}});
addEventListener("keyup",e=>held.delete(e.key.toLowerCase()));
for(const [id,key] of [["up","w"],["down","s"],["left","a"],["right","d"]]){
 const b=document.getElementById(id);
 b.addEventListener("pointerdown",e=>{e.preventDefault();held.add(key);b.setPointerCapture(e.pointerId)});
 b.addEventListener("pointerup",()=>held.delete(key));b.addEventListener("pointercancel",()=>held.delete(key));
}
let lastSend=0;
function animate(t){
 requestAnimationFrame(animate);
 let dx=(held.has("d")||held.has("arrowright")?1:0)-(held.has("a")||held.has("arrowleft")?1:0);
 let dz=(held.has("s")||held.has("arrowdown")?1:0)-(held.has("w")||held.has("arrowup")?1:0);
 if(dx||dz){const l=Math.hypot(dx,dz);self.x=Math.max(-24,Math.min(24,self.x+dx/l*.13));self.z=Math.max(-24,Math.min(24,self.z+dz/l*.13));const me=avatars.get(selfId);if(me)me.position.set(self.x,0,self.z);if(t-lastSend>45){socket.emit("player:move",self);lastSend=t}}
 const me=avatars.get(selfId);
 if(me){camera.position.lerp(new THREE.Vector3(self.x+7,8,self.z+10),.07);camera.lookAt(self.x,0,self.z)}
 portal.rotation.z+=.008;renderer.render(scene,camera);
}
requestAnimationFrame(animate);
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
