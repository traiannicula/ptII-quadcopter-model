import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// LOAD CONFIG
async function loadConfig(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  const config = await response.json();
  return config;
}

loadConfig("config.json")
  .then((config) => {
    init(config);
  })
  .catch((error) => {
    console.error("Error loading config:", error);
  });

async function init(config) {
  // SCENE
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcee7f7);
  scene.fog = new THREE.Fog(scene.background, 1, 5000);
  // scene.fog = new THREE.Fog(0xa0a0a0, 100, 130);

  let defaultCamera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );

  defaultCamera.position.x = 20;
  defaultCamera.position.y = 50;
  defaultCamera.position.z = 20;
  defaultCamera.name = "Defaul camera";
  let camera = defaultCamera;

  // GROUND

  const groundGeo = new THREE.PlaneGeometry(10000, 10000);
  const groundMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  groundMat.color.setHSL(0.095, 1, 0.75);

  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = 0.0;
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  document.body.appendChild(renderer.domElement);

  // LIGHTS
  const light = new THREE.DirectionalLight(0xffffff, 5.0);
  light.position.x = 3;
  light.position.y = 40;
  light.position.z = 2;
  light.castShadow = true; // default false
  scene.add(light);

  // CONTROLS

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.maxPolarAngle = (1.0 * Math.PI) / 2;
  controls.enableZoom = true;
  controls.target.set(0, 20, 0);
  let activeControls = controls;

  // Add coordinate axes
  const axesHelper = new THREE.AxesHelper(50); // Size of the axes (50 units long)
  scene.add(axesHelper);

  // Add grid helper
  const size = 100;
  const divisions = 10;
  const gridHelper = new THREE.GridHelper(size, divisions);
  scene.add(gridHelper);

   // LOADER
  const loader = new THREE.ObjectLoader();

  // LOAD DRONE
  const drone_sample = await loader.loadAsync("./models/drone_sample.json");
  drone_sample.position.y = -3.0;
  drone_sample.scale.set(10, 10, 10); // Scale the drone 2-fold in all dimensions
  scene.add(drone_sample);

  // Reference to drone for animation
  const drone = drone_sample.clone();
  scene.add(drone);
  let dronePos = {x: 0, y: 10, z: 0, phi: 0, theta: 0, psi: 0};
  drone.position.y = dronePos.y;
 
 

  window.addEventListener("resize", onWindowResize);

  function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  // Current and target positions/rotations for interpolation
  let currentPos = dronePos;
  let targetPos = { x: 0, y: 30, z: 0, phi: 0, theta: 0, psi: 0 };
  const lerpFactor = 0.1; // Adjust this value to control smoothing (0-1)

  // Setup trajectory line
  const maxTrajectoryPoints = 1000; // Maximum number of points to keep in trajectory
  const trajectoryPoints = [];
  const trajectoryGeometry = new THREE.BufferGeometry();
  const trajectoryMaterial = new THREE.LineBasicMaterial({ 
    color: 0xff00ff,    // Magenta color
    linewidth: 2        // Line thickness (note: may not work in all browsers)
  });
  const trajectoryLine = new THREE.Line(trajectoryGeometry, trajectoryMaterial);
  let hasReceivedData = false; // Flag to track if we've received any WebSocket data
  scene.add(trajectoryLine);

  function updateTrajectoryLine() {
    // Only add points after we've received real data
    if (!hasReceivedData) {
      return;
    }

    // Add new point
    trajectoryPoints.push(new THREE.Vector3(currentPos.x, currentPos.y, currentPos.z));
    
    // Remove oldest point if we exceed maximum
    if (trajectoryPoints.length > maxTrajectoryPoints) {
      trajectoryPoints.shift();
    }

    // Create new geometry and update the line
    const newGeometry = new THREE.BufferGeometry().setFromPoints(trajectoryPoints);
    trajectoryLine.geometry.dispose(); // Dispose of the old geometry
    trajectoryLine.geometry = newGeometry;
  }

  function lerp(start, end, factor) {
    return start + (end - start) * factor;
  }

  function animate() {
    // Update target position from received data
    if (dronePos) {
      // Convert from Cartesian (Z-up) to Three.js (Y-up) coordinate system
      targetPos.x = dronePos.x;          // X remains the same
      targetPos.y = dronePos.z;          // Z becomes Y (up axis)
      targetPos.z = -dronePos.y;         // Y becomes -Z (maintain right-hand rule)
      
      // Transform rotation angles
      targetPos.phi = dronePos.phi;      // Roll (around X) remains the same
      targetPos.theta = -dronePos.psi;   // Yaw becomes negative rotation around Y
      targetPos.psi = dronePos.theta;    // Pitch becomes rotation around Z
    }

    // Smoothly interpolate between current and target positions
    currentPos.x = lerp(currentPos.x, targetPos.x, lerpFactor);
    currentPos.y = lerp(currentPos.y, targetPos.y, lerpFactor);
    currentPos.z = lerp(currentPos.z, targetPos.z, lerpFactor);
    currentPos.phi = lerp(currentPos.phi, targetPos.phi, lerpFactor);
    currentPos.theta = lerp(currentPos.theta, targetPos.theta, lerpFactor);
    currentPos.psi = lerp(currentPos.psi, targetPos.psi, lerpFactor);

    // Apply interpolated positions and rotations
    drone.position.x = currentPos.x;
    drone.position.y = currentPos.y;
    drone.position.z = currentPos.z;
    drone.rotation.x = currentPos.phi;
    drone.rotation.y = currentPos.theta;
    drone.rotation.z = currentPos.psi;

    // Update trajectory line
    updateTrajectoryLine();

    const rotor1 = drone.getObjectByName("Circle002");
    const rotor2 = drone.getObjectByName("Circle003");
    const rotor3 = drone.getObjectByName("Circle004");
    const rotor4 = drone.getObjectByName("Circle005");
    rotor1.rotation.z += 30;
    rotor3.rotation.z += 30;
    rotor2.rotation.z += -30;
    rotor4.rotation.z += -30;

    if (activeControls) {
      activeControls.update();
    }

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  animate();

  // WS start
  const endpoint = "ws://localhost:8080/chat/ptII";
  let wscon;

  function connectToWS() {
    if (wscon !== undefined) {
      wscon.close();
    }

    wscon = new WebSocket(endpoint);

    wscon.onmessage = function (event) {
      const data = event.data;
      console.log(data);
      if (typeof data === "string") {
        try {
          dronePos = JSON.parse(data);
          hasReceivedData = true; // Set flag when we receive valid data
          // JSON received — process as object
          console.log(dronePos);
        } catch (err) {
          // Not JSON — handle as plain text
           console.log("String received");
        }
      } else {
        // Binary (ArrayBuffer/Blob) — handle separately
        console.log("Binary data received");
      }
    };

    wscon.onopen = function (evt) {
      console.log("onopen.");
    };

    wscon.onclose = function (evt) {
      console.log("onclose.");
    };

    wscon.onerror = function (evt) {
      console.log("Error!");
    };
  }

  function sendMsg() {
    wscon.send(message);
  }

  function closeConn() {
    wscon.close();
  }

  connectToWS();
}
