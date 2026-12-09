// Builds the solar system, keeps the planets moving, and updates the
// 3D panels used inside a VR headset. The flat HTML panels in index.html
// call these same functions, so both views stay in sync.

const OrbitVR = (function () {
  const SPEED_MIN = 0.25;
  const SPEED_MAX = 3;

  const state = {
    speed: 1,
    orbitsPaused: false,
    labelsVisible: true,
    beltVisible: true,
    flying: false,
    focusId: null,
    tour: false,
    soundOn: false,
    selectedId: null,
    bodies: [],
    ready: false
  };

  let sceneEl;
  let systemEl;
  let vrRoot;
  let vrInfo;
  let vrQuiz;
  let vrControls;
  let onChange = function () {};
  let labelsPlaced = 0;
  let rigEl = null;
  let flyTime = 0;
  const worldUp = new THREE.Vector3();
  const worldPoint = new THREE.Vector3();

  // Saturn's ring picture is a strip: the left edge is the inside of the ring.
  // A-Frame's default coordinates do not match that, so this rewrites them.
  AFRAME.registerComponent("ring-map", {
  schema: {
    inner: { type: "number", default: 1 },
    outer: { type: "number", default: 2 }
  },
  init: function () {
    const remap = this.remap.bind(this);
    this.el.addEventListener("object3dset", remap);
    this.el.addEventListener("loaded", remap);
  },
  remap: function () {
    const mesh = this.el.getObject3D("mesh");
    if (!mesh || !mesh.geometry || !mesh.geometry.attributes.position) {
      return;
    }
    const positions = mesh.geometry.attributes.position;
    const coords = mesh.geometry.attributes.uv;
    const span = this.data.outer - this.data.inner || 1;
    for (let i = 0; i < positions.count; i += 1) {
      const radius = Math.hypot(positions.getX(i), positions.getY(i));
      coords.setXY(i, (radius - this.data.inner) / span, 0.5);
    }
    coords.needsUpdate = true;
  }
});

// Turns a name tag toward the headset or desktop camera.
  // A-Frame text faces +Z, which is the same direction lookAt uses.
  AFRAME.registerComponent("face-camera", {
    init: function () {
      this.target = new THREE.Vector3();
    },
    tick: function () {
      const camera = this.el.sceneEl.camera;
      if (!camera) {
        return;
      }
      camera.getWorldPosition(this.target);
      // Aim the front of the text (+Z) at the viewer.
      this.el.object3D.lookAt(this.target);
    }
  });

  // Moves every planet. The user stays still; only the model animates.
  AFRAME.registerComponent("solar-animator", {
    tick: function (time, deltaMs) {
      if (labelsPlaced < 3) {
        raiseLabelsAbovePlanets();
        labelsPlaced += 1;
      }
      const dt = Math.min(deltaMs, 50) / 1000;
      state.bodies.forEach(function (body) {
        body.spinAngle += dt * body.spinRate;
        if (body.path !== "belt") {
          body.globe.object3D.rotation.y = body.spinAngle;
        }
        if (body.clouds) {
          body.clouds.object3D.rotation.y = body.spinAngle * 1.15;
        }
        if (!body.orbits || state.orbitsPaused || body.held) {
          if (body.tail) {
            aimTail(body);
          }
          return;
        }
        body.angle += dt * body.orbitRate * state.speed;
        moveBody(body);
      });
      updateCamera(dt, time);
      pulseSun(time);
      spinFlares(time);
    }
  });

  function placeOnOrbit(body) {
    const x = Math.cos(body.angle) * body.data.distance;
    const z = Math.sin(body.angle) * body.data.distance;
    body.pivot.object3D.position.set(x, 0, z);
  }

  function moveBody(body) {
    if (body.path === "belt") {
      body.pivot.object3D.rotation.y = body.angle;
      return;
    }
    if (body.path === "ellipse") {
      const x = Math.cos(body.angle) * body.ellipseA;
      const z = Math.sin(body.angle) * body.ellipseB;
      body.pivot.object3D.position.set(x, 0, z);
      aimTail(body);
      return;
    }
    placeOnOrbit(body);
  }

  // Points the comet's tail away from the Sun.
  function aimTail(body) {
    if (!body.tail || !systemEl) {
      return;
    }
    const sun = new THREE.Vector3();
    systemEl.object3D.getWorldPosition(sun);
    body.tail.object3D.lookAt(sun);
    body.tail.object3D.rotateY(Math.PI);
  }

  function notify() {
    onChange(getUiState());
    updateVrPanels();
  }

  function getUiState() {
    const selected = getBody(state.selectedId);
    return {
      speed: state.speed,
      orbitsPaused: state.orbitsPaused,
      labelsVisible: state.labelsVisible,
      beltVisible: state.beltVisible,
      flying: state.flying,
      focusId: state.focusId,
      tour: state.tour,
      soundOn: state.soundOn,
      info: selected ? toInfo(selected) : null,
      quiz: Quiz.view()
    };
  }

  function toInfo(data) {
    return {
      id: data.id,
      name: data.name,
      kindLabel: data.kindLabel,
      distanceTitle: data.distanceTitle || "Distance from the Sun",
      distance: data.distanceLabel,
      temperature: data.temperature,
      diameter: data.diameter,
      gravity: data.gravity,
      year: data.year,
      facts: data.facts
    };
  }

  function init() {
    sceneEl = document.querySelector("a-scene");
    buildLights();
    buildSky();
    buildSystem();
    buildVrUi();

    const animator = document.createElement("a-entity");
    animator.setAttribute("solar-animator", "");
    sceneEl.appendChild(animator);

    rigEl = document.querySelector("#rig");
    aimAlongThePlanets();
    sceneEl.addEventListener("enter-vr", function () {
      vrRoot.object3D.visible = true;
      state.flying = false;
      notify();
    });
    sceneEl.addEventListener("exit-vr", function () {
      vrRoot.object3D.visible = false;
    });

    state.ready = true;
    installReliableClicks();
    notify();
  }

  // A-Frame updates the mouse ray on the next frame. A fast click can land
  // before that happens, so refresh the ray during the mouse-down itself.
  function installReliableClicks() {
    const canvas = sceneEl.canvas;
    canvas.addEventListener("mousedown", function (event) {
      const cursor = sceneEl.components.cursor;
      const raycaster = sceneEl.components.raycaster;
      if (!cursor || !raycaster || cursor.data.rayOrigin !== "mouse") {
        return;
      }
      cursor.onMouseMove(event);
      raycaster.checkIntersections();
    }, true);
  }

  function buildLights() {
    // Only a trace of ambient light. The Sun is the real light, so each world
    // has a bright day side and a dark night side.
    addLight("ambient", { color: "#3d4a66", intensity: 0.08 });
  }

  function addLight(type, props) {
    const light = document.createElement("a-entity");
    light.setAttribute("light", Object.assign({ type: type }, props));
    sceneEl.appendChild(light);
    return light;
  }

  function buildSky() {
    const sky = document.createElement("a-sky");
    sky.setAttribute("radius", "120");
    // Stay black if the star photo is slow or fails. A missing photo used to turn space white.
    sky.setAttribute("material", "shader: flat; side: back; color: #000000");
    sky.setAttribute("material", "src", Textures.starfield());
    sky.addEventListener("materialtextureloaded", function () {
      sky.setAttribute("material", "color", "#ffffff");
    });
    sceneEl.appendChild(sky);
    sceneEl.appendChild(createNebula());
  }

  function createNebula() {
    const cloud = document.createElement("a-plane");
    cloud.setAttribute("width", "16");
    cloud.setAttribute("height", "9");
    cloud.setAttribute("position", "16 -8 -14");
    cloud.setAttribute("material", {
      src: Textures.nebula(),
      shader: "flat",
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: "additive",
      side: "double"
    });
    return cloud;
  }

  function buildSystem() {
    systemEl = document.createElement("a-entity");
    systemEl.setAttribute("id", "solar-system");
    // Tilt the model toward the viewer, like a museum exhibit.
    // The person stays at eye height and does not have to look straight down.
    systemEl.setAttribute("position", "0 0.15 0");
    systemEl.setAttribute("rotation", "-42 0 0");
    sceneEl.appendChild(systemEl);

    SOLAR_BODIES.forEach(function (data) {
      if (data.kind === "planet") {
        systemEl.appendChild(createOrbitPath(data));
      }
      const body = createBody(data);
      systemEl.appendChild(body.pivot);
      state.bodies.push(body);
      if (data.id === "sun") {
        const lamp = document.createElement("a-entity");
        lamp.setAttribute("light", "type: point; color: #fff6df; intensity: 4.4; distance: 90; decay: 0.055");
        body.pivot.appendChild(lamp);
        body.pivot.appendChild(createCorona());
        body.pivot.appendChild(createFlares());
      }
      if (data.id === "earth") {
        earthPivot = body.pivot;
      }
    });

    buildMoon(earthPivot);
    buildBelt();
    buildComet();
  }

  let earthPivot = null;

  function createOrbitPath(data) {
    const ring = document.createElement("a-ring");
    const thickness = 0.008;
    ring.setAttribute("radius-inner", data.distance - thickness);
    ring.setAttribute("radius-outer", data.distance + thickness);
    ring.setAttribute("rotation", "-90 0 0");
    ring.setAttribute("material", {
      color: "#7f93b0",
      shader: "flat",
      transparent: true,
      opacity: 0.16,
      side: "double"
    });
    return ring;
  }

  function surfaceRoughness(data) {
    if (data.kind === "star") {
      return 1;
    }
    if (data.id === "earth") {
      return 0.5;
    }
    if (data.id === "venus") {
      return 0.38;
    }
    if (data.id === "jupiter" || data.id === "saturn" || data.id === "uranus" || data.id === "neptune") {
      return 0.58;
    }
    return 0.94;
  }

  function createBody(data) {
    const pivot = document.createElement("a-entity");
    pivot.setAttribute("class", "orbit-pivot");

    const tilt = document.createElement("a-entity");
    tilt.setAttribute("rotation", data.tilt + " 0 0");
    pivot.appendChild(tilt);

    const globe = document.createElement("a-sphere");
    globe.setAttribute("class", "globe");
    globe.setAttribute("radius", data.radius);
    globe.setAttribute("segments-width", "64");
    globe.setAttribute("segments-height", "48");
    const material = {
      shader: "standard",
      roughness: surfaceRoughness(data),
      metalness: 0,
      color: data.color || "#ffffff"
    };
    if (data.texture === "moon") {
      material.src = Textures.moon();
    } else if (data.texture === "color") {
      material.color = data.color || "#ffffff";
      material.emissive = data.color || "#ffffff";
      material.emissiveIntensity = data.tail ? 0.85 : 0.2;
    } else {
      material.src = Textures.forBody(data.id);
    }
    if (data.kind === "star") {
      // A light warm tint keeps the Sun's photograph visible under the glow.
      material.emissive = "#ff7a22";
      material.emissiveIntensity = 0.35;
      material.roughness = 0.85;
    } else if (data.texture !== "color") {
      material.emissive = data.color || "#1a2438";
      material.emissiveIntensity = 0.06;
    }
    globe.setAttribute("material", material);
    if (material.src) {
      globe.addEventListener("materialtextureloaded", function () {
        globe.setAttribute("material", "color", "#ffffff");
      });
    }
    tilt.appendChild(globe);

    let clouds = null;
    if (data.id === "earth") {
      clouds = document.createElement("a-sphere");
      clouds.setAttribute("radius", data.radius * 1.02);
      clouds.setAttribute("segments-width", "48");
      clouds.setAttribute("segments-height", "32");
      clouds.setAttribute("material", {
        src: Textures.clouds(),
        shader: "standard",
        roughness: 0.7,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        side: "double"
      });
      tilt.appendChild(clouds);
      tilt.appendChild(createAtmosphere(data.radius, "#7eb6ff", 1.12, 0.34));
    }
    if (data.id === "venus") {
      tilt.appendChild(createAtmosphere(data.radius, "#f0d7a0", 1.06, 0.16));
    }
    if (data.id === "mars") {
      tilt.appendChild(createAtmosphere(data.radius, "#e08a62", 1.05, 0.1));
    }

    if (data.rings) {
      tilt.appendChild(createRings(data));
    }

    const label = document.createElement("a-text");
    label.setAttribute("value", data.name);
    label.setAttribute("align", "center");
    label.setAttribute("anchor", "center");
    label.setAttribute("color", "#f7fbff");
    label.setAttribute("width", data.labelWidth || "0.85");
    label.setAttribute("wrap-count", "10");
    label.setAttribute("position", "0 " + (data.radius + 0.22) + " 0");
    label.setAttribute("face-camera", "");
    label.setAttribute("class", "planet-label");
    pivot.appendChild(label);

    const marker = document.createElement("a-ring");
    marker.setAttribute("radius-inner", data.radius * 1.22);
    marker.setAttribute("radius-outer", data.radius * 1.3);
    marker.setAttribute("material", {
      color: "#d5e8ff",
      shader: "flat",
      transparent: true,
      opacity: 0.4,
      side: "double"
    });
    marker.setAttribute("face-camera", "");
    marker.setAttribute("visible", "false");
    marker.setAttribute("class", "select-marker");
    pivot.appendChild(marker);

    const hit = document.createElement("a-sphere");
    hit.setAttribute("class", "clickable " + (data.kind === "planet" ? "planet" : data.kind));
    hit.dataset.id = data.id;
    hit.setAttribute("radius", data.hitRadius || Math.max(data.radius * 1.8, 0.2));
    hit.setAttribute("material", "opacity: 0; transparent: true; depthWrite: false");
    hit.addEventListener("click", onBodyClick);
    hit.addEventListener("mouseenter", function () {
      tilt.object3D.scale.set(1.12, 1.12, 1.12);
      document.body.style.cursor = "pointer";
    });
    hit.addEventListener("mouseleave", function () {
      tilt.object3D.scale.set(1, 1, 1);
      document.body.style.cursor = "default";
    });
    pivot.appendChild(hit);

    const angle = data.kind === "planet" ? data.distance * 1.7 : 0.4;
    const tail = data.tail ? createTail() : null;
    if (tail) {
      pivot.appendChild(tail);
    }
    const body = {
      data: data,
      pivot: pivot,
      globe: globe,
      clouds: clouds,
      label: label,
      marker: marker,
      tail: tail,
      angle: angle,
      spinAngle: 0,
      held: false,
      orbits: data.kind !== "star",
      path: data.path || "circle",
      ellipseA: data.ellipseA || 0,
      ellipseB: data.ellipseB || 0,
      orbitRate: data.orbitSeconds ? (Math.PI * 2) / data.orbitSeconds : 0,
      spinRate: (Math.PI * 2) / data.spinSeconds,
      startAngle: angle
    };
    moveBody(body);
    return body;
  }

  function createCorona() {
    const glow = document.createElement("a-plane");
    glow.setAttribute("width", "8.2");
    glow.setAttribute("height", "8.2");
    glow.setAttribute("material", {
      src: Textures.corona(),
      shader: "flat",
      transparent: true,
      opacity: 0.72,
      blending: "additive",
      depthWrite: false,
      side: "double"
    });
    glow.setAttribute("face-camera", "");
    return glow;
  }

  function createFlares() {
    const group = document.createElement("a-entity");
    group.setAttribute("id", "solar-flares");
    for (let i = 0; i < 4; i += 1) {
      const flare = document.createElement("a-plane");
      flare.setAttribute("width", "0.85");
      flare.setAttribute("height", "0.045");
      flare.setAttribute("position", (1.35 + (i % 2) * 0.18) + " 0 0.05");
      flare.setAttribute("rotation", "0 0 " + (i * 47));
      flare.setAttribute("material", {
        color: "#ffc56a",
        shader: "flat",
        transparent: true,
        opacity: 0.22,
        blending: "additive",
        depthWrite: false,
        side: "double"
      });
      group.appendChild(flare);
    }
    return group;
  }

  function createTail() {
    const tail = document.createElement("a-entity");
    for (let i = 1; i <= 6; i += 1) {
      const bit = document.createElement("a-sphere");
      bit.setAttribute("radius", String(0.055 - i * 0.006));
      bit.setAttribute("position", "0 0 " + (i * 0.18));
      bit.setAttribute("segments-width", "10");
      bit.setAttribute("segments-height", "8");
      bit.setAttribute("material", {
        color: i < 3 ? "#fff4cc" : "#9ec8ff",
        shader: "flat",
        transparent: true,
        opacity: String(0.5 - i * 0.06),
        blending: "additive",
        depthWrite: false
      });
      tail.appendChild(bit);
    }
    return tail;
  }

  function buildMoon(parent) {
    const moon = createBody(getBody("moon"));
    parent.appendChild(moon.pivot);
    state.bodies.push(moon);

    const path = document.createElement("a-ring");
    path.setAttribute("radius-inner", "0.7");
    path.setAttribute("radius-outer", "0.74");
    path.setAttribute("rotation", "-90 0 0");
    path.setAttribute("material", {
      color: "#d7e6ff",
      shader: "flat",
      transparent: true,
      opacity: 0.55,
      side: "double"
    });
    parent.appendChild(path);
  }

  function buildComet() {
    const holder = document.createElement("a-entity");
    holder.setAttribute("rotation", "30 18 0");
    const comet = createBody(getBody("comet"));
    holder.appendChild(comet.pivot);
    systemEl.appendChild(holder);
    state.bodies.push(comet);
  }

  function buildBelt() {
    const data = getBody("asteroid-belt");
    const group = document.createElement("a-entity");
    const rand = makeRand(11);
    for (let i = 0; i < 84; i += 1) {
      const rock = document.createElement("a-sphere");
      const angle = (i / 84) * Math.PI * 2;
      const dist = 5.45 + rand() * 0.7;
      const y = (rand() - 0.5) * 0.12;
      rock.setAttribute("position", (Math.cos(angle) * dist) + " " + y + " " + (Math.sin(angle) * dist));
      const clickable = i % 12 === 0;
      rock.setAttribute("radius", clickable ? "0.045" : String(0.012 + rand() * 0.016));
      rock.setAttribute("segments-width", "8");
      rock.setAttribute("segments-height", "6");
      rock.setAttribute("material", {
        color: rand() > 0.55 ? "#b5a48c" : "#6d5e4e",
        roughness: 1,
        shader: "standard"
      });
      if (clickable) {
        rock.setAttribute("class", "clickable belt");
        rock.dataset.id = "asteroid-belt";
        rock.addEventListener("click", onBodyClick);
      }
      group.appendChild(rock);
    }

    const label = document.createElement("a-entity");
    group.appendChild(label);

    const marker = document.createElement("a-ring");
    marker.setAttribute("radius-inner", "5.35");
    marker.setAttribute("radius-outer", "6.2");
    marker.setAttribute("rotation", "-90 0 0");
    marker.setAttribute("material", {
      color: "#8fe9ff",
      shader: "flat",
      transparent: true,
      opacity: 0.35,
      side: "double"
    });
    marker.setAttribute("visible", "false");
    group.appendChild(marker);

    systemEl.appendChild(group);
    state.bodies.push({
      data: data,
      pivot: group,
      globe: group,
      label: label,
      marker: marker,
      tail: null,
      angle: 0,
      spinAngle: 0,
      held: false,
      orbits: true,
      path: "belt",
      orbitRate: (Math.PI * 2) / data.orbitSeconds,
      spinRate: 0,
      startAngle: 0
    });
  }

  function makeRand(seed) {
    let value = seed;
    return function () {
      value = (value * 16807) % 2147483647;
      return (value - 1) / 2147483646;
    };
  }

  function createAtmosphere(radius, color, scale, opacity) {
    const shell = document.createElement("a-sphere");
    shell.setAttribute("radius", radius * scale);
    shell.setAttribute("segments-width", "32");
    shell.setAttribute("segments-height", "24");
    shell.setAttribute("material", {
      color: color,
      shader: "flat",
      transparent: true,
      opacity: opacity,
      side: "back",
      blending: "additive",
      depthWrite: false
    });
    return shell;
  }

  function createRings(data) {
    const group = document.createElement("a-entity");
    const inner = data.radius * 1.22;
    const outer = data.radius * 2.32;
    const ring = document.createElement("a-ring");
    ring.setAttribute("radius-inner", inner);
    ring.setAttribute("radius-outer", outer);
    ring.setAttribute("segments-theta", "128");
    ring.setAttribute("material", {
      src: Textures.rings(),
      shader: "standard",
      roughness: 0.72,
      transparent: true,
      opacity: 1,
      side: "double",
      depthWrite: false
    });
    ring.setAttribute("ring-map", "inner: " + inner + "; outer: " + outer);
    ring.setAttribute("class", "clickable");
    ring.dataset.id = data.id;
    ring.addEventListener("click", onBodyClick);
    group.appendChild(ring);
    group.setAttribute("rotation", "-90 0 0");
    return group;
  }

  function raiseLabelsAbovePlanets() {
    state.bodies.forEach(function (body) {
      body.pivot.object3D.updateWorldMatrix(true, false);
      body.pivot.object3D.getWorldPosition(worldPoint);
      worldUp.set(worldPoint.x, worldPoint.y + body.data.radius + 0.26, worldPoint.z);
      body.pivot.object3D.worldToLocal(worldUp);
      body.label.object3D.position.copy(worldUp);
      body.marker.object3D.position.set(0, 0, 0);
    });
  }

  function onBodyClick(event) {
    event.stopPropagation();
    const id = event.currentTarget.dataset.id || event.currentTarget.getAttribute("data-id");
    toggleSelect(id);
  }

  function toggleSelect(id) {
    if (state.selectedId === id) {
      closeInfo();
      return;
    }
    select(id);
  }

  function select(id) {
    const next = findRuntime(id);
    if (!next) {
      return;
    }
    if (state.selectedId && state.selectedId !== id) {
      const previous = findRuntime(state.selectedId);
      if (previous) {
        previous.held = false;
        previous.marker.setAttribute("visible", "false");
      }
    }
    state.selectedId = id;
    state.focusId = id;
    state.flying = false;
    if (!tourAdvancing) {
      state.tour = false;
    }
    // Only the selected planet stops circling. Its spin keeps going.
    next.held = next.orbits;
    next.marker.setAttribute("visible", "true");
    if (!sceneEl.is("vr-mode")) {
      Sound.blip();
    }
    notify();
  }

  function closeInfo() {
    if (state.selectedId) {
      const current = findRuntime(state.selectedId);
      if (current) {
        current.held = false;
        current.marker.setAttribute("visible", "false");
      }
    }
    state.selectedId = null;
    state.focusId = null;
    state.tour = false;
    notify();
  }

  function findRuntime(id) {
    return state.bodies.find(function (body) {
      return body.data.id === id;
    });
  }

  function togglePause() {
    state.orbitsPaused = !state.orbitsPaused;
    notify();
  }

  function setSpeed(value) {
    const number = Number(value);
    if (Number.isNaN(number)) {
      return;
    }
    state.speed = Math.min(SPEED_MAX, Math.max(SPEED_MIN, number));
    notify();
  }

  function stepSpeed(direction) {
    setSpeed(Math.round((state.speed + direction * 0.25) * 100) / 100);
  }

  function toggleLabels() {
    state.labelsVisible = !state.labelsVisible;
    state.bodies.forEach(function (body) {
      body.label.setAttribute("visible", state.labelsVisible);
    });
    notify();
  }

  function reset() {
    state.speed = 1;
    state.orbitsPaused = false;
    state.labelsVisible = true;
    state.selectedId = null;
    Quiz.close();
    state.bodies.forEach(function (body) {
      body.held = false;
      body.angle = body.startAngle;
      body.spinAngle = 0;
      body.label.setAttribute("visible", true);
      body.marker.setAttribute("visible", "false");
      moveBody(body);
    });
    state.beltVisible = true;
    state.flying = false;
    state.focusId = null;
    state.tour = false;
    flyTime = 0;
    if (rigEl) {
      rigEl.object3D.position.set(-0.8, 2.1, 5.6);
    }
    const belt = findRuntime("asteroid-belt");
    if (belt) {
      belt.pivot.setAttribute("visible", true);
    }
    notify();
  }

  function toggleBelt() {
    state.beltVisible = !state.beltVisible;
    const belt = findRuntime("asteroid-belt");
    if (belt) {
      belt.pivot.setAttribute("visible", state.beltVisible);
    }
    notify();
  }

  const overviewPos = new THREE.Vector3(0, 6.8, 16);
  const desiredPos = new THREE.Vector3();
  const planetPos = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  let tourClock = 0;
  let tourIndex = 0;
  let tourAdvancing = false;
  let freeLook = false;
  const TOUR_IDS = ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"];

  function aimAlongThePlanets() {
    lookAtWorld(new THREE.Vector3(0, 0.3, 0));
  }

  function lookAtWorld(point) {
    const camera = document.querySelector("#camera");
    if (!camera) {
      return;
    }
    if (camera.components["look-controls"]) {
      camera.removeAttribute("look-controls");
      freeLook = false;
    }
    camera.object3D.lookAt(point);
    // The camera looks down -Z, while lookAt aims +Z at the target.
    camera.object3D.rotateY(Math.PI);
  }

  function setFreeLook(on) {
    if (freeLook === on) {
      return;
    }
    const camera = document.querySelector("#camera");
    if (!camera) {
      return;
    }
    freeLook = on;
    if (on) {
      const turn = camera.object3D.rotation;
      camera.setAttribute("rotation", {
        x: THREE.MathUtils.radToDeg(turn.x),
        y: THREE.MathUtils.radToDeg(turn.y),
        z: 0
      });
      camera.setAttribute("look-controls", "pointerLockEnabled: false; magicWindowTrackingEnabled: false");
    } else if (camera.components["look-controls"]) {
      camera.removeAttribute("look-controls");
    }
  }

  function updateCamera(dt) {
    if (state.tour) {
      advanceTour(dt);
    }
    if (!rigEl || sceneEl.is("vr-mode")) {
      return;
    }
    if (state.flying) {
      updateFlight(dt);
      lookAtWorld(new THREE.Vector3(rigEl.object3D.position.x + 6, 0.2, 0));
      return;
    }
    if (state.focusId) {
      const body = findRuntime(state.focusId);
      if (body) {
        body.pivot.object3D.getWorldPosition(planetPos);
        const pullback = Math.max(body.data.radius * 6, 1.6);
        desiredPos.set(planetPos.x, planetPos.y + body.data.radius * 0.7, planetPos.z + pullback);
        lookTarget.copy(planetPos);
        setFreeLook(false);
      }
    } else {
      desiredPos.copy(overviewPos);
      lookTarget.set(0, 0.3, 0);
    }
    rigEl.object3D.position.lerp(desiredPos, Math.min(1, dt * 1.5));
    const settled = rigEl.object3D.position.distanceTo(desiredPos) < 0.08;
    if (!state.focusId && settled) {
      setFreeLook(true);
    } else {
      lookAtWorld(lookTarget);
    }
  }

  function advanceTour(dt) {
    tourClock += dt;
    if (tourClock < 8 && state.selectedId) {
      return;
    }
    tourClock = 0;
    tourAdvancing = true;
    select(TOUR_IDS[tourIndex]);
    tourAdvancing = false;
    tourIndex = (tourIndex + 1) % TOUR_IDS.length;
  }

  function pulseSun(time) {
    const sun = findRuntime("sun");
    if (!sun) {
      return;
    }
    const mesh = sun.globe.getObject3D("mesh");
    if (mesh && mesh.material) {
      mesh.material.emissiveIntensity = 0.32 + Math.sin(time / 900) * 0.06;
    }
  }

  function spinFlares(time) {
    const group = document.getElementById("solar-flares");
    if (!group) {
      return;
    }
    group.object3D.rotation.y = time / 3500;
    group.object3D.rotation.z = Math.sin(time / 1600) * 0.25;
  }

  function updateFlight(dt) {
    if (!state.flying || !rigEl || (sceneEl && sceneEl.is("vr-mode"))) {
      return;
    }
    flyTime += dt;
    const duration = 50;
    const t = (flyTime % duration) / duration;
    rigEl.object3D.position.set(
      -0.8 + t * 13,
      2.05,
      5.2 + Math.sin(t * Math.PI) * 0.5
    );
  }

  const Sound = (function () {
    let ctx = null;
    let nodes = [];
    let on = false;

    function audio() {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      return ctx;
    }

    function toggle() {
      on = !on;
      if (!on) {
        nodes.forEach(function (node) {
          if (node.stop) {
            node.stop();
          }
          if (node.disconnect) {
            node.disconnect();
          }
        });
        nodes = [];
        return false;
      }
      const context = audio();
      const master = context.createGain();
      master.gain.value = 0.03;
      master.connect(context.destination);
      [55, 82.5, 110, 164.8].forEach(function (freq) {
        const osc = context.createOscillator();
        osc.type = "sine";
        osc.frequency.value = freq;
        const gain = context.createGain();
        gain.gain.value = 0.22;
        osc.connect(gain);
        gain.connect(master);
        osc.start();
        nodes.push(osc);
      });
      nodes.push(master);
      return true;
    }

    function blip() {
      if (!on) {
        return;
      }
      const context = audio();
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = "sine";
      osc.frequency.value = 540;
      gain.gain.setValueAtTime(0.045, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(context.destination);
      osc.start();
      osc.stop(context.currentTime + 0.24);
    }

    return { toggle: toggle, blip: blip };
  })();

  function toggleSound() {
    state.soundOn = Sound.toggle();
    notify();
  }

  function toggleTour() {
    state.tour = !state.tour;
    state.flying = false;
    if (state.tour) {
      tourClock = 99;
      tourIndex = 0;
    }
    notify();
  }

  function showOverview() {
    state.tour = false;
    state.flying = false;
    closeInfo();
  }

  function toggleFly() {
    state.flying = !state.flying;
    if (state.flying) {
      flyTime = 0;
      state.focusId = null;
      state.tour = false;
      if (state.selectedId) {
        const current = findRuntime(state.selectedId);
        if (current) {
          current.held = false;
          current.marker.setAttribute("visible", "false");
        }
        state.selectedId = null;
      }
    }
    notify();
  }

  function surprise() {
    const ids = ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune", "moon", "comet"];
    const pick = ids[Math.floor(Math.random() * ids.length)];
    select(pick);
  }

  function openQuiz() {
    Quiz.open();
    notify();
  }

  function closeQuiz() {
    Quiz.close();
    notify();
  }

  function answerQuiz(choiceIndex) {
    Quiz.choose(choiceIndex);
    notify();
  }

  function nextQuiz() {
    if (Quiz.view().done) {
      Quiz.open();
    } else {
      Quiz.next();
    }
    notify();
  }

  function buildVrUi() {
    const rig = document.querySelector("#rig");
    vrRoot = document.createElement("a-entity");
    vrRoot.setAttribute("id", "vr-ui");
    vrRoot.setAttribute("visible", "false");
    rig.appendChild(vrRoot);

    vrControls = makePanel(vrRoot, "-0.86 1.18 -1.4", "0 26 0", 0.76, 1.12);
    vrText(vrControls, "ORBITVR", 0, 0.38, 0.5, 10, "#9ad7ff");
    vrText(vrControls, "Point and press the trigger.", 0, 0.27, 0.55, 28, "#d5e9f8");

    makeVrButton(vrControls, "Pause orbits", "-0.16 0.12 0.02", function () {
      togglePause();
    }, "vr-pause");
    makeVrButton(vrControls, "Reset", "0.16 0.12 0.02", reset);
    makeVrButton(vrControls, "Slower", "-0.16 -0.02 0.02", function () {
      stepSpeed(-1);
    });
    makeVrButton(vrControls, "Faster", "0.16 -0.02 0.02", function () {
      stepSpeed(1);
    });
    vrText(vrControls, "Speed 1×", 0, -0.16, 0.42, 14, "#e7f6ff", "vr-speed");
    makeVrButton(vrControls, "Hide labels", "-0.16 -0.32 0.02", toggleLabels, "vr-labels");
    makeVrButton(vrControls, "Surprise", "0.16 -0.32 0.02", surprise, "vr-surprise");
    makeVrButton(vrControls, "Quiz", "0 -0.44 0.02", openQuiz);

    vrInfo = makePanel(vrRoot, "0.8 1.2 -1.28", "0 -24 0", 0.82, 1.16);
    vrInfo.setAttribute("visible", "false");
    vrText(vrInfo, "", 0, 0.48, 0.7, 14, "#ffffff", "vr-info-name");
    vrText(vrInfo, "", 0, 0.38, 0.4, 16, "#8ecfff", "vr-info-kind");
    vrText(vrInfo, "", -0.36, 0.26, 0.7, 40, "#d7ecff", "vr-info-distance", "left");
    vrText(vrInfo, "", -0.36, 0.16, 0.7, 40, "#d7ecff", "vr-info-temp", "left");
    vrText(vrInfo, "", -0.36, 0.06, 0.7, 40, "#d7ecff", "vr-info-diameter", "left");
    vrText(vrInfo, "", -0.36, -0.04, 0.7, 40, "#d7ecff", "vr-info-gravity", "left");
    vrText(vrInfo, "", -0.36, -0.14, 0.7, 42, "#d7ecff", "vr-info-year", "left");
    vrText(vrInfo, "", -0.36, -0.26, 0.7, 38, "#f3fbff", "vr-info-fact-0", "left");
    vrText(vrInfo, "", -0.36, -0.4, 0.7, 38, "#f3fbff", "vr-info-fact-1", "left");
    makeVrButton(vrInfo, "Close", "0 -0.5 0.02", closeInfo);

    vrQuiz = makePanel(vrRoot, "0 1.34 -1.15", "0 0 0", 0.78, 0.86);
    vrQuiz.setAttribute("visible", "false");
    vrText(vrQuiz, "Quiz", 0, 0.34, 0.4, 10, "#9ad7ff");
    vrText(vrQuiz, "", 0, 0.24, 0.5, 22, "#d7ecff", "vr-quiz-progress");
    vrText(vrQuiz, "", 0, 0.12, 0.68, 32, "#ffffff", "vr-quiz-question");
    for (let i = 0; i < 4; i += 1) {
      const column = i % 2 === 0 ? -0.17 : 0.17;
      const row = i < 2 ? -0.04 : -0.17;
      makeVrButton(vrQuiz, "", column + " " + row + " 0.01", function () {
        answerQuiz(i);
      }, "vr-quiz-choice-" + i);
    }
    vrText(vrQuiz, "", 0, -0.28, 0.66, 34, "#b7f0c8", "vr-quiz-feedback");
    makeVrButton(vrQuiz, "Next", "-0.16 -0.36 0.01", nextQuiz, "vr-quiz-next");
    makeVrButton(vrQuiz, "Close", "0.16 -0.36 0.01", closeQuiz, "vr-quiz-close");

    const note = document.createElement("a-text");
    note.setAttribute("value", "Sizes and distances are not to scale.");
    note.setAttribute("align", "center");
    note.setAttribute("color", "#9eb6d2");
    note.setAttribute("width", "1.3");
    note.setAttribute("wrap-count", "42");
    note.setAttribute("position", "0 0.78 -1.55");
    vrRoot.appendChild(note);
  }

  function makePanel(parent, position, rotation, width, height) {
    const panel = document.createElement("a-entity");
    panel.setAttribute("position", position);
    panel.setAttribute("rotation", rotation);
    parent.appendChild(panel);

    const glow = document.createElement("a-plane");
    glow.setAttribute("width", width + 0.03);
    glow.setAttribute("height", height + 0.03);
    glow.setAttribute("position", "0 0 -0.01");
    glow.setAttribute("material", "color: #1c6cff; shader: flat; transparent: true; opacity: 0.35");
    panel.appendChild(glow);

    const plate = document.createElement("a-plane");
    plate.setAttribute("width", width);
    plate.setAttribute("height", height);
    plate.setAttribute("material", "color: #07131f; shader: flat; transparent: true; opacity: 0.9");
    panel.appendChild(plate);
    return panel;
  }

  function vrText(parent, value, x, y, width, wrapCount, color, id, align) {
    const text = document.createElement("a-text");
    text.setAttribute("value", value);
    text.setAttribute("position", x + " " + y + " 0.04");
    text.setAttribute("width", width);
    text.setAttribute("wrap-count", wrapCount);
    text.setAttribute("color", color);
    text.setAttribute("align", align || "center");
    text.setAttribute("anchor", align === "left" ? "left" : "center");
    text.setAttribute("baseline", "center");
    if (id) {
      text.setAttribute("id", id);
    }
    parent.appendChild(text);
    return text;
  }

  function makeVrButton(parent, label, position, onClick, id) {
    const button = document.createElement("a-entity");
    button.setAttribute("position", position);
    button.setAttribute("class", "clickable");
    button.setAttribute("geometry", "primitive: plane; width: 0.3; height: 0.09");
    button.setAttribute("material", "color: #12344c; shader: flat");
    button.addEventListener("click", function (event) {
      event.stopPropagation();
      onClick();
    });
    button.addEventListener("mouseenter", function () {
      button.setAttribute("material", "color", "#1d567a");
    });
    button.addEventListener("mouseleave", function () {
      button.setAttribute("material", "color", "#12344c");
    });
    parent.appendChild(button);

    const text = document.createElement("a-text");
    text.setAttribute("value", label);
    text.setAttribute("align", "center");
    text.setAttribute("color", "#e9f7ff");
    text.setAttribute("width", "0.28");
    text.setAttribute("wrap-count", "16");
    text.setAttribute("position", "0 0 0.01");
    if (id) {
      text.setAttribute("id", id);
    }
    button.appendChild(text);
    return button;
  }

  function setVrText(id, value) {
    const el = document.getElementById(id);
    if (el) {
      el.setAttribute("value", value);
    }
  }

  function updateVrPanels() {
    if (!vrRoot) {
      return;
    }
    const ui = getUiState();
    setVrText("vr-pause", ui.orbitsPaused ? "Resume" : "Pause orbits");
    setVrText("vr-labels", ui.labelsVisible ? "Hide labels" : "Show labels");
    setVrText("vr-speed", "Speed " + formatSpeed(ui.speed));

    vrInfo.object3D.visible = Boolean(ui.info);
    if (ui.info) {
      setVrText("vr-info-name", ui.info.name);
      setVrText("vr-info-kind", ui.info.kindLabel);
      setVrText("vr-info-distance", "Distance: " + ui.info.distance);
      setVrText("vr-info-temp", "Temperature: " + ui.info.temperature);
      setVrText("vr-info-diameter", "Diameter: " + ui.info.diameter);
      setVrText("vr-info-gravity", "Gravity: " + ui.info.gravity);
      setVrText("vr-info-year", "Year: " + ui.info.year);
      setVrText("vr-info-fact-0", ui.info.facts[0]);
      setVrText("vr-info-fact-1", ui.info.facts[1]);
    }

    const quiz = ui.quiz;
    vrQuiz.object3D.visible = Boolean(quiz.open);
    if (!quiz.open) {
      return;
    }

    if (quiz.done) {
      setVrText("vr-quiz-progress", "Finished");
      setVrText("vr-quiz-question", "You scored " + quiz.score + " / " + quiz.total);
      setVrText("vr-quiz-feedback", quiz.feedback);
      setVrText("vr-quiz-next", "Try again");
      setButtonVisible("vr-quiz-next", true);
      for (let i = 0; i < 4; i += 1) {
        setChoiceVisible(i, false);
      }
      return;
    }

    setVrText("vr-quiz-progress", "Question " + (quiz.index + 1) + " of " + quiz.total);
    setVrText("vr-quiz-question", quiz.question);
    setVrText("vr-quiz-feedback", quiz.feedback || "");
    setVrText("vr-quiz-next", "Next");
    setButtonVisible("vr-quiz-next", quiz.phase === "feedback");
    const showChoices = quiz.phase === "ask";
    quiz.choices.forEach(function (choice, i) {
      setVrText("vr-quiz-choice-" + i, showChoices ? choice : "");
      setChoiceVisible(i, showChoices);
    });
  }

  function setButtonVisible(textId, visible) {
    const text = document.getElementById(textId);
    if (text && text.parentElement) {
      text.parentElement.setAttribute("visible", visible);
    }
  }

  function setChoiceVisible(index, visible) {
    const text = document.getElementById("vr-quiz-choice-" + index);
    if (!text || !text.parentElement) {
      return;
    }
    text.parentElement.setAttribute("visible", visible);
  }

  function formatSpeed(value) {
    const rounded = Math.round(value * 100) / 100;
    return (rounded % 1 === 0 ? rounded.toFixed(0) : String(rounded)) + "×";
  }

  return {
    init: init,
    setUpdater: function (fn) {
      onChange = fn;
    },
    getUiState: getUiState,
    toggleSelect: toggleSelect,
    select: select,
    closeInfo: closeInfo,
    togglePause: togglePause,
    setSpeed: setSpeed,
    stepSpeed: stepSpeed,
    toggleLabels: toggleLabels,
    toggleBelt: toggleBelt,
    toggleFly: toggleFly,
    toggleTour: toggleTour,
    toggleSound: toggleSound,
    showOverview: showOverview,
    surprise: surprise,
    reset: reset,
    openQuiz: openQuiz,
    closeQuiz: closeQuiz,
    answerQuiz: answerQuiz,
    nextQuiz: nextQuiz,
    notify: notify,
    formatSpeed: formatSpeed
  };
})();
