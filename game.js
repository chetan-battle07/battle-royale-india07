
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

/* BATTLE ROYALE INDIA V10 */

const $ = id => document.getElementById(id);

const menu = $("menu");
const canvas = $("game");
const hud = $("hud");
const settings = $("settings");

settings.style.display = "none";
hud.style.display = "none";

if ($("aimBtn")) $("aimBtn").style.display = "none";

canvas.style.position = "fixed";
canvas.style.inset = "0";
canvas.style.zIndex = "1";
canvas.style.touchAction = "none";

let gameStarted = false;
let selectedMode = "Battle Royale";
let sensitivity = 5;
let moveSpeed = 11;
let ammo = 30;
let reserveAmmo = 120;
let firing = false;
let crouching = false;
let running = false;
let jumping = false;
let velocityY = 0;
let yaw = 0;
let pitch = 0.15;
let lastX = 0;
let lastY = 0;
let cameraDragging = false;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8cc8e8);
scene.fog = new THREE.Fog(0x8cc8e8, 65, 180);

const camera = new THREE.PerspectiveCamera(
  65, innerWidth / innerHeight, 0.1, 400
);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true
});

renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

scene.add(new THREE.HemisphereLight(0xffffff, 0x405b39, 2));

const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(30, 50, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

// GROUND

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(220, 220),
  new THREE.MeshStandardMaterial({ color: 0x648b45 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// ROAD

const road = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 180),
  new THREE.MeshStandardMaterial({ color: 0x44494c })
);
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0.025, 0);
scene.add(road);

// BUILDINGS

const obstacles = [];

function building(x, z, w, h, d, color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color })
  );

  mesh.position.set(x, h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);

  obstacles.push({
    x, z,
    w: w + 0.8,
    d: d + 0.8
  });

  // Windows
  for (let y = 1.5; y < h - 0.5; y += 2) {
    for (let side = -1; side <= 1; side += 2) {
      const windowMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.8, 0.08),
        new THREE.MeshStandardMaterial({
          color: 0x6ba9c7,
          metalness: 0.3,
          roughness: 0.3
        })
      );
      windowMesh.position.set(
        x + side * (w / 2 + 0.04),
        y,
        z
      );
      scene.add(windowMesh);
    }
  }
}

building(15, -15, 12, 9, 12, 0xc0a184);
building(-17, -20, 12, 7, 12, 0xb1a18b);
building(22, 15, 13, 11, 12, 0x9d9d91);
building(-22, 18, 12, 8, 13, 0xb5a18a);
building(0, -38, 18, 12, 12, 0x8e9b9c);

// TREES

function tree(x, z) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.35, 2),
    new THREE.MeshStandardMaterial({ color: 0x694329 })
  );
  trunk.position.set(x, 1, z);
  scene.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.ConeGeometry(1.5, 3.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x226b35 })
  );
  leaves.position.set(x, 3.5, z);
  leaves.castShadow = true;
  scene.add(leaves);

  obstacles.push({ x, z, w: 1.4, d: 1.4 });
}

for (let i = 0; i < 45; i++) {
  const x = Math.random() * 160 - 80;
  const z = Math.random() * 160 - 80;

  if (Math.abs(x) > 9) tree(x, z);
}

// 3D PLAYER MODEL

const player = new THREE.Group();
scene.add(player);

const soldier = new THREE.Group();
player.add(soldier);

function material(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.85
  });
}

function part(parent, geometry, color, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// Body
part(soldier, new THREE.BoxGeometry(0.75, 0.95, 0.4),
  0x354b39, 0, 1.35, 0);

// Vest
part(soldier, new THREE.BoxGeometry(0.79, 0.55, 0.44),
  0x26342c, 0, 1.35, -0.02);

// Head
part(soldier, new THREE.SphereGeometry(0.24, 20, 16),
  0xc58d68, 0, 2.02, 0);

// Helmet
part(soldier, new THREE.SphereGeometry(0.265, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
  0x344a36, 0, 2.1, 0);

// Arms
const arms = [];

for (let side of [-1, 1]) {
  const arm = part(
    soldier,
    new THREE.BoxGeometry(0.22, 0.75, 0.25),
    0x344a36,
    side * 0.49,
    1.3,
    -0.12
  );
  arms.push(arm);
}

// Legs
const legs = [];

for (let side of [-1, 1]) {
  const leg = part(
    soldier,
    new THREE.BoxGeometry(0.27, 0.8, 0.3),
    0x252d32,
    side * 0.19,
    0.43,
    0
  );
  legs.push(leg);
}

// Boots
for (let side of [-1, 1]) {
  part(soldier, new THREE.BoxGeometry(0.3, 0.18, 0.45),
    0x171d20, side * 0.19, 0.1, -0.08);
}

// Weapon prop
const weapon = part(
  soldier,
  new THREE.BoxGeometry(0.13, 0.13, 0.85),
  0x171717,
  0.38, 1.3, -0.48
);

player.position.set(0, 0, 10);

// MOVEMENT COLLISION

function blocked(x, z) {
  if (Math.abs(x) > 105 || Math.abs(z) > 105) return true;

  return obstacles.some(o =>
    Math.abs(x - o.x) < o.w / 2 + 0.35 &&
    Math.abs(z - o.z) < o.d / 2 + 0.35
  );
}

function movePlayer(dx, dz) {
  const nx = player.position.x + dx;
  const nz = player.position.z + dz;

  if (!blocked(nx, player.position.z)) {
    player.position.x = nx;
  }

  if (!blocked(player.position.x, nz)) {
    player.position.z = nz;
  }
}

// JOYSTICK

let moveX = 0;
let moveZ = 0;

const joystick = $("joystick");
const stick = $("stick");

if (joystick && stick) {
  joystick.addEventListener("pointerdown", e => {
    joystick.setPointerCapture(e.pointerId);
    joystickMove(e);
  });

  joystick.addEventListener("pointermove", e => {
    if (joystick.hasPointerCapture(e.pointerId)) {
      joystickMove(e);
    }
  });

  function joystickMove(e) {
    const r = joystick.getBoundingClientRect();
    let x = e.clientX - r.left - r.width / 2;
    let y = e.clientY - r.top - r.height / 2;
    const len = Math.hypot(x, y);

    if (len > 38) {
      x *= 38 / len;
      y *= 38 / len;
    }

    moveX = x / 38;
    moveZ = y / 38;

    stick.style.transform = `translate(${x}px,${y}px)`;
  }

  function resetJoystick() {
    moveX = 0;
    moveZ = 0;
    stick.style.transform = "translate(0px,0px)";
  }

  joystick.addEventListener("pointerup", resetJoystick);
  joystick.addEventListener("pointercancel", resetJoystick);
}

// KEYBOARD

const keys = {};

window.addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;
});

window.addEventListener("keyup", e => {
  keys[e.key.toLowerCase()] = false;
});

// JUMP

$("jumpBtn").onclick = () => {
  if (!jumping) {
    velocityY = 7;
    jumping = true;
  }
};

// CROUCH

$("crouchBtn").onclick = () => {
  crouching = !crouching;
  $("crouchBtn").textContent = crouching ? "STAND" : "CROUCH";
};

// RUN

const runButton = document.createElement("button");
runButton.id = "runBtn";
runButton.textContent = "RUN";
$("actions").appendChild(runButton);

runButton.onclick = () => {
  running = !running;
  runButton.style.background = running ? "#c68b20" : "";
};

// FIRE

const bullets = [];

function shoot() {
  if (ammo <= 0) {
    $("message").textContent = "RELOAD YOUR WEAPON";
    return;
  }

  ammo--;
  $("ammo").textContent = `AMMO: ${ammo} / ${reserveAmmo}`;

  const direction = new THREE.Vector3(0, 0, -1);
  direction.applyQuaternion(player.quaternion);

  const bullet = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe36b })
  );

  bullet.position.copy(player.position);
  bullet.position.y += 1.3;
  bullet.userData.velocity = direction.multiplyScalar(1.4);
  bullet.userData.life = 1.5;

  scene.add(bullet);
  bullets.push(bullet);
}

$("fireBtn").addEventListener("pointerdown", e => {
  e.preventDefault();
  firing = true;
});

["pointerup", "pointercancel", "pointerleave"].forEach(event => {
  $("fireBtn").addEventListener(event, () => firing = false);
});

// RELOAD

$("reloadBtn").onclick = () => {
  const amount = Math.min(30 - ammo, reserveAmmo);
  ammo += amount;
  reserveAmmo -= amount;
  $("ammo").textContent = `AMMO: ${ammo} / ${reserveAmmo}`;
  $("message").textContent = "RELOADED";
};

// CAMERA TOUCH

canvas.addEventListener("pointerdown", e => {
  cameraDragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
});

canvas.addEventListener("pointermove", e => {
  if (!cameraDragging || !gameStarted) return;

  yaw -= (e.clientX - lastX) * 0.006 * sensitivity / 5;
  pitch += (e.clientY - lastY) * 0.003 * sensitivity / 5;

  pitch = THREE.MathUtils.clamp(pitch, -0.2, 0.7);

  lastX = e.clientX;
  lastY = e.clientY;
});

canvas.addEventListener("pointerup", () => cameraDragging = false);
canvas.addEventListener("pointercancel", () => cameraDragging = false);

// LOBBY MODE SELECTION

document.querySelectorAll(".mode").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll(".mode").forEach(b =>
      b.classList.remove("selected")
    );

    btn.classList.add("selected");
    selectedMode = btn.dataset.mode;
    $("status").textContent = "SELECTED: " + selectedMode;
  };
});

// SETTINGS

$("settingsOpen").onclick = () => {
  settings.style.display = "flex";
};

$("settingsClose").onclick = () => {
  sensitivity = Number($("sensitivity").value);
  moveSpeed = Number($("moveSpeed").value);
  $("sensValue").textContent = sensitivity;
  settings.style.display = "none";
};

$("sensitivity").oninput = e => {
  $("sensValue").textContent = e.target.value;
};

// START GAME

$("joinBtn").onclick = async () => {
  gameStarted = true;
  menu.style.display = "none";
  canvas.style.display = "block";
  hud.style.display = "block";

  $("roomLabel").textContent = "ROOM: " + $("roomCode").value;
  $("playerLabel").textContent = "PLAYERS: 1";
  $("message").textContent = "WELCOME SOLDIER";

  try {
    if (document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    }
    if (screen.orientation?.lock) {
      await screen.orientation.lock("landscape");
    }
  } catch (e) {
    // Orientation lock depends on browser support.
  }
};

// LEAVE

$("leaveBtn").onclick = () => {
  gameStarted = false;
  firing = false;
  hud.style.display = "none";
  canvas.style.display = "none";
  menu.style.display = "flex";

  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }
};

// ANIMATION

const clock = new THREE.Clock();
let walkingTime = 0;
let shotTimer = 0;

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);

  if (gameStarted) {
    let forward = moveZ;
    let side = moveX;

    if (keys.w) forward -= 1;
    if (keys.s) forward += 1;
    if (keys.a) side -= 1;
    if (keys.d) side += 1;

    const length = Math.hypot(forward, side);
    if (length > 1) {
      forward /= length;
      side /= length;
    }

    const moving = length > 0.05;
    const speed = moveSpeed * (running ? 1.5 : 1) *
                  (crouching ? 0.45 : 1);

    const dx = (
      side * Math.cos(yaw) - forward * Math.sin(yaw)
    ) * speed * dt;

    const dz = (
      side * Math.sin(yaw) + forward * Math.cos(yaw)
    ) * speed * dt;

    movePlayer(dx, dz);

    if (moving) {
      player.rotation.y = yaw + Math.atan2(side, -forward);
      walkingTime += dt * speed * 1.5;
      legs[0].rotation.x = Math.sin(walkingTime) * 0.65;
      legs[1].rotation.x = -Math.sin(walkingTime) * 0.65;
      arms[0].rotation.x = -Math.sin(walkingTime) * 0.4;
      arms[1].rotation.x = Math.sin(walkingTime) * 0.4;
    } else {
      legs.forEach(l => l.rotation.x *= 0.8);
      arms.forEach(a => a.rotation.x *= 0.8);
    }

    velocityY -= 18 * dt;
    player.position.y += velocityY * dt;

    if (player.position.y <= 0) {
      player.position.y = 0;
      velocityY = 0;
      jumping = false;
    }

    soldier.scale.y = crouching ? 0.7 : 1;
    weapon.rotation.x = firing ? -0.08 : 0;

    if (firing) {
      shotTimer += dt;
      if (shotTimer > 0.25) {
        shoot();
        shotTimer = 0;
      }
    } else {
      shotTimer = 0;
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.position.addScaledVector(b.userData.velocity, 60 * dt);
      b.userData.life -= dt;

      if (b.userData.life <= 0) {
        scene.remove(b);
        bullets.splice(i, 1);
      }
    }

    // THIRD PERSON CAMERA

    const distance = 6;

    const target = new THREE.Vector3(
      player.position.x + Math.sin(yaw) * distance,
      player.position.y + 2.8 + pitch,
      player.position.z + Math.cos(yaw) * distance
    );

    camera.position.lerp(target, 0.12);

    camera.lookAt(
      player.position.x,
      player.position.y + 1.25,
      player.position.z
    );
  }

  renderer.render(scene, camera);
}

camera.position.set(0, 5, 16);
camera.lookAt(0, 1, 10);

window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

canvas.style.display = "none";
animate();

console.log("Battle Royale India V10 loaded");
