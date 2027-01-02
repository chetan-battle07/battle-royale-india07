
"use strict";

// BATTLE ROYALE INDIA V10

const statusText = document.getElementById("status");
const menu = document.getElementById("menu");
const gameCanvas = document.getElementById("game");
const joinBtn = document.getElementById("joinBtn");
const nameInput = document.getElementById("playerName");
const roomInput = document.getElementById("roomCode");

let selectedMode = "Battle Royale";
let socket = null;
let scene, camera, renderer, player;
let running = false;
let moveX = 0;
let moveZ = 0;
let rotation = 0;
let jumpSpeed = 0;
let playerY = 0;
let lastTime = 0;

function setStatus(message) {
  if (statusText) statusText.textContent = message;
}

// MODE SELECTION

document.querySelectorAll(".mode").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".mode").forEach(b =>
      b.classList.remove("selected")
    );

    button.classList.add("selected");
    selectedMode = button.dataset.mode || button.textContent.trim();

    setStatus("Selected: " + selectedMode);
  });
});

// SETTINGS

document.getElementById("settingsOpen")?.addEventListener("click", () => {
  document.getElementById("settings").style.display = "block";
});

document.getElementById("closeSettings")?.addEventListener("click", () => {
  document.getElementById("settings").style.display = "none";
});

// SERVER CONNECTION

function connectServer() {
  if (typeof io === "undefined") {
    setStatus("Server connection library not loaded.");
    return false;
  }

  try {
    socket = io(window.location.origin);

    socket.on("connect", () => {
      setStatus("Connected successfully!");
    });

    socket.on("connect_error", () => {
      setStatus("Server connection error.");
    });

    socket.on("disconnect", () => {
      setStatus("Disconnected from server.");
    });

    return true;
  } catch (error) {
    setStatus("Connection failed: " + error.message);
    return false;
  }
}

// 3D PLAYER

function createPlayer() {
  const group = new THREE.Group();

  const uniform = new THREE.MeshStandardMaterial({
    color: 0x344b39
  });

  const skin = new THREE.MeshStandardMaterial({
    color: 0xc58a60
  });

  function part(w, h, d, x, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      material
    );
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }

  // Body
  part(0.65, 0.9, 0.35, 0, 1.35, 0, uniform);

  // Head
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 16, 16),
    skin
  );
  head.position.y = 2;
  group.add(head);

  // Helmet
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.29, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x202b22 })
  );
  helmet.scale.y = 0.65;
  helmet.position.y = 2.15;
  group.add(helmet);

  // Arms
  part(0.2, 0.75, 0.22, -0.45, 1.35, 0, uniform);
  part(0.2, 0.75, 0.22, 0.45, 1.35, 0, uniform);

  // Legs
  part(0.26, 0.85, 0.28, -0.18, 0.48, 0, uniform);
  part(0.26, 0.85, 0.28, 0.18, 0.48, 0, uniform);

  return group;
}

// CREATE 3D WORLD

function createWorld() {
  if (!window.THREE) {
    setStatus("Three.js not loaded.");
    return;
  }

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87b5d0);

  camera = new THREE.PerspectiveCamera(
    65,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );

  renderer = new THREE.WebGLRenderer({
    canvas: gameCanvas,
    antialias: true
  });

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const light = new THREE.HemisphereLight(0xffffff, 0x526044, 2);
  scene.add(light);

  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(10, 20, 10);
  scene.add(sun);

  // Ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ color: 0x507b42 })
  );

  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Buildings
  for (let i = 0; i < 18; i++) {
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(5, 4 + Math.random() * 5, 5),
      new THREE.MeshStandardMaterial({
        color: 0x9a8974
      })
    );

    building.position.set(
      Math.random() * 70 - 35,
      building.geometry.parameters.height / 2,
      Math.random() * 70 - 35
    );

    scene.add(building);
  }

  player = createPlayer();
  scene.add(player);

  camera.position.set(0, 4, 7);
  camera.lookAt(player.position);

  window.addEventListener("resize", resizeGame);

  animate(0);
}

function resizeGame() {
  if (!camera || !renderer) return;

  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
}

// MOVEMENT

function animate(time) {
  requestAnimationFrame(animate);

  if (!player) return;

  const delta = Math.min((time - lastTime) / 1000, 0.05);
  lastTime = time;

  player.position.x += moveX * delta * 5;
  player.position.z += moveZ * delta * 5;

  if (Math.abs(moveX) + Math.abs(moveZ) > 0) {
    player.rotation.y = Math.atan2(moveX, moveZ);
  }

  if (playerY > 0 || jumpSpeed > 0) {
    playerY += jumpSpeed * delta;
    jumpSpeed -= 12 * delta;

    if (playerY < 0) {
      playerY = 0;
      jumpSpeed = 0;
    }
  }

  player.position.y = playerY;

  camera.position.x = player.position.x;
  camera.position.y = player.position.y + 4;
  camera.position.z = player.position.z + 7;

  camera.lookAt(
    player.position.x,
    player.position.y + 1,
    player.position.z
  );

  renderer.render(scene, camera);
}

// START MATCH

joinBtn.addEventListener("click", () => {
  const playerName = nameInput.value.trim() || "Player";
  const roomCode = roomInput.value.trim() || "INDIA1";

  if (!socket || !socket.connected) {
    setStatus("Connecting to server...");

    if (typeof io !== "undefined") {
      if (!socket) connectServer();
      else socket.connect();
    } else {
      setStatus("Server library unavailable.");
    }

    return;
  }

  setStatus("Connected successfully! Preparing game...");

  if (socket.connected) {
    socket.emit("joinRoom", {
      name: playerName,
      room: roomCode,
      mode: selectedMode
    });
  }

  menu.style.display = "none";
  gameCanvas.style.display = "block";

  createWorld();
});

// BASIC KEYBOARD CONTROLS

window.addEventListener("keydown", event => {
  if (event.key === "w" || event.key === "ArrowUp") moveZ = -1;
  if (event.key === "s" || event.key === "ArrowDown") moveZ = 1;
  if (event.key === "a" || event.key === "ArrowLeft") moveX = -1;
  if (event.key === "d" || event.key === "ArrowRight") moveX = 1;

  if (event.code === "Space" && jumpSpeed === 0) {
    jumpSpeed = 7;
  }
});

window.addEventListener("keyup", () => {
  moveX = 0;
  moveZ = 0;
});

// INITIAL CONNECTION

connectServer();
