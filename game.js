
/* =================================
   BATTLE ROYALE INDIA V10
   3D GAME ENGINE
================================= */

const canvas = document.createElement("canvas");
canvas.id = "gameCanvas";
document.body.appendChild(canvas);

canvas.style.position = "fixed";
canvas.style.inset = "0";
canvas.style.width = "100%";
canvas.style.height = "100%";
canvas.style.zIndex = "1";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 40, 180);

const camera = new THREE.PerspectiveCamera(
  70,
  innerWidth / innerHeight,
  0.1,
  500
);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;

// LIGHT
scene.add(new THREE.HemisphereLight(0xffffff, 0x556644, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(30, 50, 20);
sunlight.castShadow = true;
scene.add(sunlight);

// GROUND
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: 0x477b36 })
);

ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// GRID
const grid = new THREE.GridHelper(200, 40, 0x555555, 0x777777);
grid.position.y = 0.02;
scene.add(grid);

// PLAYER
const player = new THREE.Group();
scene.add(player);

// BODY
const body = new THREE.Mesh(
  new THREE.BoxGeometry(0.65, 1, 0.35),
  new THREE.MeshStandardMaterial({ color: 0x263c32 })
);
body.position.y = 1.2;
body.castShadow = true;
player.add(body);

// HEAD
const head = new THREE.Mesh(
  new THREE.SphereGeometry(0.25, 16, 16),
  new THREE.MeshStandardMaterial({ color: 0xc58d65 })
);
head.position.y = 1.85;
player.add(head);

// LEGS
const legs = [];

for (let i = 0; i < 2; i++) {
  const leg = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.8, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x202a38 })
  );

  leg.position.set(i === 0 ? -0.18 : 0.18, 0.45, 0);
  player.add(leg);
  legs.push(leg);
}

// ARMS
for (let i = 0; i < 2; i++) {
  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.8, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x263c32 })
  );

  arm.position.set(i === 0 ? -0.48 : 0.48, 1.2, 0);
  player.add(arm);
}

// GUN
const gun = new THREE.Mesh(
  new THREE.BoxGeometry(0.12, 0.12, 0.8),
  new THREE.MeshStandardMaterial({ color: 0x171717 })
);
gun.position.set(0.45, 1.35, -0.35);
player.add(gun);

// BUILDINGS
function createBuilding(x, z, w, h, d) {
  const building = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: 0xb6a18b })
  );

  building.position.set(x, h / 2, z);
  building.castShadow = true;
  building.receiveShadow = true;
  scene.add(building);
}

createBuilding(8, -10, 8, 5, 8);
createBuilding(-12, -15, 10, 7, 8);
createBuilding(18, 12, 9, 6, 9);
createBuilding(-18, 14, 8, 5, 10);

// TREES
function createTree(x, z) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.35, 2),
    new THREE.MeshStandardMaterial({ color: 0x654321 })
  );

  trunk.position.set(x, 1, z);
  scene.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0x176b29 })
  );

  leaves.position.set(x, 2.7, z);
  scene.add(leaves);
}

for (let i = 0; i < 30; i++) {
  createTree(
    Math.random() * 100 - 50,
    Math.random() * 100 - 50
  );
}

// MOVEMENT
const keys = {};
let moveX = 0;
let moveZ = 0;
let velocityY = 0;
let grounded = true;
let cameraAngle = 0;
let cameraPitch = 0.15;
let bullets = [];
let firing = false;

window.addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;
});

window.addEventListener("keyup", e => {
  keys[e.key.toLowerCase()] = false;
});

// MOBILE CONTROLS
const controls = document.createElement("div");

controls.innerHTML = `
<style>
#gameControls button {
 background:rgba(20,20,20,.65);
 color:white;
 border:2px solid white;
 border-radius:50%;
 font-size:17px;
 width:65px;
 height:65px;
 touch-action:none;
}
#gameControls {
 position:fixed;
 inset:0;
 z-index:5;
 pointer-events:none;
}
#gameControls button,#gameControls #joystick {
 pointer-events:auto;
}
#joystick {
 position:absolute;
 bottom:25px;
 left:25px;
 width:125px;
 height:125px;
 border:2px solid white;
 border-radius:50%;
 background:#ffffff25;
 touch-action:none;
}
#stick {
 position:absolute;
 width:48px;
 height:48px;
 border-radius:50%;
 background:#ffffffaa;
 left:37px;
 top:37px;
}
#actions {
 position:absolute;
 right:25px;
 bottom:25px;
 display:flex;
 gap:12px;
 flex-direction:column;
}
</style>
<div id="gameControls">
 <div id="joystick"><div id="stick"></div></div>
 <div id="actions">
  <button id="fireBtn">FIRE</button>
  <button id="jumpBtn">JUMP</button>
  <button id="runBtn">RUN</button>
 </div>
</div>`;

document.body.appendChild(controls);

const joystick = document.getElementById("joystick");
const stick = document.getElementById("stick");

joystick.addEventListener("pointerdown", e => {
 joystick.setPointerCapture(e.pointerId);
 updateJoystick(e);
});

joystick.addEventListener("pointermove", e => {
 if (e.buttons) updateJoystick(e);
});

function updateJoystick(e) {
 const rect = joystick.getBoundingClientRect();
 let x = e.clientX - rect.left - 62.5;
 let y = e.clientY - rect.top - 62.5;

 const length = Math.hypot(x, y);
 if (length > 42) {
   x *= 42 / length;
   y *= 42 / length;
 }

 stick.style.transform = `translate(${x}px,${y}px)`;
 moveX = x / 42;
 moveZ = y / 42;
}

function stopJoystick() {
 moveX = 0;
 moveZ = 0;
 stick.style.transform = "translate(0px,0px)";
}

joystick.addEventListener("pointerup", stopJoystick);
joystick.addEventListener("pointercancel", stopJoystick);

document.getElementById("jumpBtn").onclick = () => {
 if (grounded) {
  velocityY = 7;
  grounded = false;
 }
};

document.getElementById("runBtn").onclick = () => {
 keys.run = !keys.run;
};

document.getElementById("fireBtn").onpointerdown = () => {
 firing = true;
};

document.getElementById("fireBtn").onpointerup = () => {
 firing = false;
};

// CAMERA TOUCH
let lastX = 0;
let lastY = 0;

canvas.addEventListener("pointerdown", e => {
 lastX = e.clientX;
 lastY = e.clientY;
});

canvas.addEventListener("pointermove", e => {
 if (e.buttons) {
  cameraAngle -= (e.clientX - lastX) * 0.005;
  cameraPitch += (e.clientY - lastY) * 0.003;
  cameraPitch = Math.max(-0.3, Math.min(0.8, cameraPitch));
  lastX = e.clientX;
  lastY = e.clientY;
 }
});

// FIRE
function shoot() {
 const direction = new THREE.Vector3(0, 0, -1);
 direction.applyQuaternion(player.quaternion);

 const bullet = new THREE.Mesh(
  new THREE.SphereGeometry(0.08, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0xffff00 })
 );

 bullet.position.copy(player.position);
 bullet.position.y += 1.4;
 bullet.userData.velocity = direction.multiplyScalar(1.2);

 scene.add(bullet);
 bullets.push(bullet);
}

// ANIMATION
let lastShot = 0;
let clock = new THREE.Clock();

function animate() {
 requestAnimationFrame(animate);

 const delta = Math.min(clock.getDelta(), 0.05);

 let forward = moveZ;
 let sideways = moveX;

 if (keys.w) forward -= 1;
 if (keys.s) forward += 1;
 if (keys.a) sideways -= 1;
 if (keys.d) sideways += 1;

 const speed = keys.run ? 8 : 4;

 const dx = sideways * speed * delta;
 const dz = forward * speed * delta;

 player.position.x += dx * Math.cos(cameraAngle) -
                      dz * Math.sin(cameraAngle);

 player.position.z += dx * Math.sin(cameraAngle) +
                      dz * Math.cos(cameraAngle);

 if (Math.abs(dx) + Math.abs(dz) > 0.001) {
  player.rotation.y = cameraAngle + Math.atan2(sideways, -forward);
 }

 velocityY -= 18 * delta;
 player.position.y += velocityY * delta;

 if (player.position.y <= 0) {
  player.position.y = 0;
  velocityY = 0;
  grounded = true;
 }

 if (firing && performance.now() - lastShot > 250) {
  shoot();
  lastShot = performance.now();
 }

 bullets.forEach((bullet, i) => {
  bullet.position.addScaledVector(bullet.userData.velocity, 1);
  if (bullet.position.distanceTo(player.position) > 100) {
   scene.remove(bullet);
   bullets.splice(i, 1);
  }
 });

 // THIRD PERSON CAMERA
 const cameraDistance = 7;

 camera.position.set(
  player.position.x + Math.sin(cameraAngle) * cameraDistance,
  player.position.y + 4 + cameraPitch * 2,
  player.position.z + Math.cos(cameraAngle) * cameraDistance
 );

 camera.lookAt(
  player.position.x,
  player.position.y + 1.3,
  player.position.z
 );

 renderer.render(scene, camera);
}

animate();

// RESIZE
window.addEventListener("resize", () => {
 camera.aspect = innerWidth / innerHeight;
 camera.updateProjectionMatrix();
 renderer.setSize(innerWidth, innerHeight);
});
