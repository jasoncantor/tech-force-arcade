import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  BUILDINGS, CIRCUIT, HALF_WIDTH, add, clamp, elevation, mul, objectPose,
} from './engine';
import type { DrivingGame, DrivingInput, Vec2 } from './engine';

type Vehicle = {
  root: THREE.Group; body: THREE.Group; wheels: { pivot: THREE.Group; axle: THREE.Group; front: boolean }[];
  brakes: THREE.MeshStandardMaterial;
};
type BoxPlacement = { x: number; y: number; z: number; w: number; h: number; d: number; yaw?: number };

/** All scenery, vehicles, lighting, and decals are generated locally. No model or texture downloads. */
export class TreasuryWorld {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.15, 2400);
  private readonly sun = new THREE.DirectionalLight(0xffe3af, 3.2);
  private readonly player: Vehicle;
  private readonly objects = new Map<number, THREE.Group>();
  private readonly signs = new Map<string, THREE.MeshStandardMaterial>();
  private readonly materials = new Map<string, THREE.MeshStandardMaterial>();
  private readonly textures = new Set<THREE.Texture>();
  private readonly resizeObserver: ResizeObserver;
  private readonly cameraTarget = new THREE.Vector3();
  private readonly lookTarget = new THREE.Vector3();
  private lookingBack = false;
  private cameraReady = false;
  private orbit = 0;
  private orbitHeight = 0;
  private lastPhase = '';
  private skidIndex = 0;
  private skidTime = 0;
  private readonly skidmarks: THREE.InstancedMesh;
  private readonly dummy = new THREE.Object3D();
  cameraMode: 'chase' | 'hood' = 'chase';
  private width = 1;
  private height = 1;
  private reducedMotion: boolean;
  private host: HTMLElement;

  constructor(host: HTMLElement, game: DrivingGame) {
    this.host = host;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.domElement.setAttribute('aria-label', '3D Treasury district and armored vehicle');
    this.host.appendChild(this.renderer.domElement);
    this.scene.fog = new THREE.FogExp2(0xc8c9b8, 0.00135);
    this.lighting();
    this.terrain();
    this.roads();
    this.district();
    this.vegetation();
    this.checkpoints();
    this.player = this.vehicle(0x355c49, true);
    this.scene.add(this.player.root);
    for (const object of game.objects) {
      let node: THREE.Group;
      if (object.kind === 'bond') node = this.bond();
      else if (object.kind === 'barrier') node = this.barrier();
      else node = this.vehicle(object.kind === 'sedan' ? 0xa84937 : 0xd7cdb8, object.kind === 'van').root;
      this.objects.set(object.id, node);
      this.scene.add(node);
    }
    const skidMaterial = new THREE.MeshBasicMaterial({ color: 0x222824, transparent: true, opacity: 0.24, depthWrite: false });
    this.skidmarks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.32, 1.6), skidMaterial, 240);
    this.skidmarks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.skidmarks.frustumCulled = false;
    for (let i = 0; i < 240; i++) { this.dummy.scale.setScalar(0); this.dummy.updateMatrix(); this.skidmarks.setMatrixAt(i, this.dummy.matrix); }
    this.scene.add(this.skidmarks);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.resize();
  }

  private material(color: number, roughness = 0.75, metalness = 0): THREE.MeshStandardMaterial {
    const key = `${color}-${roughness}-${metalness}`;
    let material = this.materials.get(key);
    if (!material) {
      material = new THREE.MeshStandardMaterial({ color, roughness, metalness });
      this.materials.set(key, material);
    }
    return material;
  }

  private box(parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number,
    material: THREE.Material | number, rounded = false): THREE.Mesh {
    const geometry = rounded ? new RoundedBoxGeometry(w, h, d, 2, Math.min(0.1, h / 5)) : new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geometry, typeof material === 'number' ? this.material(material) : material);
    mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
    return mesh;
  }

  private batchBoxes(placements: BoxPlacement[], material: THREE.Material, castShadow = true) {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, placements.length);
    const transform = new THREE.Object3D();
    placements.forEach((p, i) => {
      transform.position.set(p.x, p.y, p.z); transform.rotation.set(0, p.yaw ?? 0, 0); transform.scale.set(p.w, p.h, p.d);
      transform.updateMatrix(); mesh.setMatrixAt(i, transform.matrix);
    });
    mesh.castShadow = castShadow; mesh.receiveShadow = true; this.scene.add(mesh);
    return mesh;
  }

  private lighting() {
    const sky = new Sky(); sky.scale.setScalar(5000);
    const uniforms = sky.material.uniforms;
    uniforms.rayleigh.value = 1.3;
    uniforms.mieCoefficient.value = 0.012;
    uniforms.mieDirectionalG.value = 0.82;
    uniforms.sunPosition.value.set(-0.65, 0.34, -0.6).normalize();
    this.scene.add(sky);
    this.scene.add(new THREE.HemisphereLight(0xe5edff, 0x71805b, 2.4));
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -85, right: 85, top: 85, bottom: -85, near: 10, far: 340 });
    this.sun.shadow.normalBias = 0.06;
    this.sun.shadow.bias = -0.0001;
    this.scene.add(this.sun, this.sun.target);
  }

  private terrain() {
    const geometry = new THREE.PlaneGeometry(2300, 2300, 96, 96);
    geometry.rotateX(-Math.PI / 2);
    const positions = geometry.attributes.position, colors: number[] = [];
    const base = new THREE.Color();
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), z = positions.getZ(i);
      positions.setY(i, elevation({ x, z }) - 0.04);
      const variation = 0.94 + Math.sin(x * 0.031) * Math.cos(z * 0.027) * 0.055;
      base.setHex(0x78886b).multiplyScalar(variation); colors.push(base.r, base.g, base.b);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    const ground = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    ground.receiveShadow = true; this.scene.add(ground);
    const mountains = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5), this.material(0x819386), 28);
    const transform = new THREE.Object3D();
    for (let i = 0; i < 28; i++) {
      const angle = i / 28 * Math.PI * 2, radius = 960 + Math.sin(i * 7) * 90, height = 95 + (i * 37 % 145);
      transform.position.set(Math.sin(angle) * radius, height / 2 - 20, Math.cos(angle) * radius);
      transform.rotation.y = i; transform.scale.set(160 + i % 4 * 30, height, 160 + i % 3 * 25);
      transform.updateMatrix(); mountains.setMatrixAt(i, transform.matrix);
    }
    this.scene.add(mountains);
  }

  private strip(left: number, right: number, material: THREE.Material, height = 0.035) {
    const vertices: number[] = [], indices: number[] = [];
    for (let i = 0; i <= CIRCUIT.samples.length; i++) {
      const sample = CIRCUIT.samples[i % CIRCUIT.samples.length];
      for (const offset of [left, right]) {
        const p = add(sample.position, mul(sample.right, offset));
        vertices.push(p.x, elevation(p) + height, p.z);
      }
      if (i < CIRCUIT.samples.length) { const n = i * 2; indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material); mesh.receiveShadow = true; this.scene.add(mesh);
  }

  private pavedRectangle(x: number, z: number, width: number, depth: number, material: THREE.Material) {
    const geo = new THREE.PlaneGeometry(width, depth, 20, 20); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      p.setXYZ(i, p.getX(i) + x, elevation({ x: p.getX(i) + x, z: p.getZ(i) + z }) + 0.025, p.getZ(i) + z);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material); mesh.receiveShadow = true; this.scene.add(mesh);
  }

  private roads() {
    this.strip(-HALF_WIDTH - 1.8, HALF_WIDTH + 1.8, this.material(0xb3ac93), 0.02);
    this.strip(-HALF_WIDTH, HALF_WIDTH, this.material(0x3d4547, 0.96));
    this.strip(-13.5, -13.28, this.material(0xe3dbc1), 0.055);
    this.strip(13.28, 13.5, this.material(0xe3dbc1), 0.055);
    const dashes: BoxPlacement[] = [], whiteCurbs: BoxPlacement[] = [], redCurbs: BoxPlacement[] = [];
    for (let d = 0; d < CIRCUIT.length; d += 9) {
      const s = CIRCUIT.sample(d);
      for (const offset of [-4.65, 4.65]) {
        const p = add(s.position, mul(s.right, offset));
        dashes.push({ x: p.x, y: elevation(p) + 0.06, z: p.z, w: 0.17, h: 0.025, d: 3.6, yaw: -s.heading });
      }
    }
    for (let d = 0; d < CIRCUIT.length; d += 3.2) {
      const s = CIRCUIT.sample(d);
      for (const offset of [-14.6, 14.6]) {
        const p = add(s.position, mul(s.right, offset));
        (Math.floor(d / 3.2) % 2 ? whiteCurbs : redCurbs).push({
          x: p.x, y: elevation(p) + 0.09, z: p.z, w: 0.8, h: 0.14, d: 3.22, yaw: -s.heading,
        });
      }
    }
    this.batchBoxes(dashes, this.material(0xe1d9bf), false);
    this.batchBoxes(whiteCurbs, this.material(0xe7ddc8), false);
    this.batchBoxes(redCurbs, this.material(0xb25a43), false);
    this.pavedRectangle(0, 112, 230, 116, this.material(0xa8a795));
    this.pavedRectangle(39, 210, 22, 110, this.material(0x51595a));
    const streetLines: BoxPlacement[] = [];
    for (let z = 172; z < 254; z += 9) streetLines.push({ x: 39, y: elevation({ x: 39, z }) + 0.06, z, w: 0.16, h: 0.02, d: 4 });
    this.batchBoxes(streetLines, this.material(0xe9dec1), false);
    // Painted directional arrows make the clockwise course readable without constraining the car.
    const arrowTexture = this.canvasTexture(128, 256, ctx => {
      ctx.fillStyle = '#e8dfbe'; ctx.beginPath(); ctx.moveTo(64, 14); ctx.lineTo(116, 88);
      ctx.lineTo(80, 88); ctx.lineTo(80, 228); ctx.lineTo(48, 228); ctx.lineTo(48, 88); ctx.lineTo(12, 88); ctx.closePath(); ctx.fill();
    });
    const arrowMaterial = new THREE.MeshStandardMaterial({ map: arrowTexture, transparent: true, depthWrite: false, roughness: 0.9 });
    for (let d = 35; d < CIRCUIT.length; d += 85) {
      const s = CIRCUIT.sample(d), arrow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 5), arrowMaterial);
      arrow.rotation.order = 'YXZ'; arrow.rotation.set(-Math.PI / 2, -s.heading, 0);
      arrow.position.set(s.position.x, elevation(s.position) + 0.07, s.position.z); this.scene.add(arrow);
    }
  }

  private district() {
    const treasury = new THREE.Group(), y = elevation({ x: 0, z: 0 });
    treasury.position.y = y; this.scene.add(treasury);
    const stone = this.material(0xcfc6ac), trim = this.material(0xe3d7ba), glass = this.material(0x536b6b, 0.18, 0.35);
    this.box(treasury, 143, 3, 80, 0, 0, 0, 0xb6ae98);
    this.box(treasury, 138, 22, 74, 0, 12, 0, stone);
    this.box(treasury, 143, 1.6, 78, 0, 24, 0, trim);
    this.box(treasury, 145, 0.7, 80, 0, 25.3, 0, trim);
    for (let i = 0; i < 5; i++) this.box(treasury, 151 - i * 3, 0.45, 13 - i * 2, 0, 0.5 + i * 0.45, 43 + i * 0.8, trim);
    const columns = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.1, 1.45, 18, 12), trim, 26);
    const transform = new THREE.Object3D();
    for (let i = 0; i < 26; i++) {
      transform.position.set(-65 + i * 5.2, 12, 41); transform.updateMatrix(); columns.setMatrixAt(i, transform.matrix);
      this.box(treasury, 3.2, 0.8, 3.2, -65 + i * 5.2, 3.2, 41, trim);
      this.box(treasury, 3.4, 0.7, 3.4, -65 + i * 5.2, 21.3, 41, trim);
    }
    columns.castShadow = true; columns.receiveShadow = true; treasury.add(columns);
    this.box(treasury, 140, 2, 10, 0, 23, 41, trim);
    const pediment = new THREE.Shape(); pediment.moveTo(-40, 0); pediment.lineTo(0, 10); pediment.lineTo(40, 0); pediment.closePath();
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(pediment, { depth: 10, bevelEnabled: false }), trim);
    roof.position.set(0, 25.7, 32); roof.castShadow = true; treasury.add(roof);
    const windows: BoxPlacement[] = [];
    for (let i = 0; i < 25; i++) for (let row = 0; row < 3; row++) {
      for (const z of [-37.1, 37.1]) windows.push({ x: -63 + i * 5.2, y: y + 5 + row * 5.4, z, w: 2.1, h: 3.2, d: 0.12 });
    }
    this.batchBoxes(windows, glass, false);
    this.sign(treasury, 'UNITED STATES TREASURY', 0, 23.3, 46.1, 69, 1.9, '#efe5c8', '#394d40');
    this.flag(treasury, 0, 36, 0);
    BUILDINGS.slice(1).forEach((building, index) => {
      const root = new THREE.Group(); root.position.set(building.x, elevation(building) - 0.7, building.z);
      this.scene.add(root);
      this.box(root, building.width, building.height, building.depth, 0, building.height / 2, 0, index % 2 ? 0xb4b6a9 : 0xa6a99c);
      this.box(root, building.width + 3, 1.3, building.depth + 3, 0, building.height, 0, 0xd6ccaf);
      const panes: BoxPlacement[] = [];
      for (let x = -building.width / 2 + 5; x < building.width / 2 - 2; x += 7) {
        for (let h = 5; h < building.height - 2; h += 6) {
          for (const side of [-1, 1]) panes.push({ x: building.x + x, y: root.position.y + h, z: building.z + side * (building.depth / 2 + 0.05), w: 3.3, h: 3.5, d: 0.15 });
        }
      }
      this.batchBoxes(panes, glass, false);
    });
    const fountain = new THREE.Group(); fountain.position.set(0, elevation({ x: 0, z: 112 }), 112); this.scene.add(fountain);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(16, 17, 1.1, 48), trim); basin.position.y = 0.5; basin.receiveShadow = true; fountain.add(basin);
    const water = new THREE.Mesh(new THREE.CircleGeometry(14.8, 48), this.material(0x729e9c, 0.08, 0.4));
    water.rotation.x = -Math.PI / 2; water.position.y = 1.1; fountain.add(water);
    this.box(fountain, 3.8, 3.4, 3.8, 0, 2.7, 0, stone);
    const seal = new THREE.Mesh(new THREE.IcosahedronGeometry(3.1, 1), this.material(0x9a8450, 0.25, 0.75));
    seal.position.y = 6.2; fountain.add(seal);
    // Washington Monument beyond the south lawn.
    const monument = new THREE.Group(); monument.position.set(-145, elevation({ x: -145, z: 70 }), 70);
    this.box(monument, 7, 76, 7, 0, 38, 0, trim);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(5, 9, 4), trim); tip.rotation.y = Math.PI / 4; tip.position.y = 80; monument.add(tip);
    this.scene.add(monument);
  }

  private flag(parent: THREE.Group, x: number, y: number, z: number) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 16, 8), this.material(0xaaa899, 0.3, 0.7));
    pole.position.set(x, y, z); parent.add(pole);
    const texture = this.canvasTexture(260, 140, ctx => {
      for (let i = 0; i < 13; i++) { ctx.fillStyle = i % 2 ? '#ece2cd' : '#a7443a'; ctx.fillRect(0, i * 140 / 13, 260, 140 / 13 + 1); }
      ctx.fillStyle = '#35465a'; ctx.fillRect(0, 0, 106, 76);
      ctx.fillStyle = '#ece2cd';
      for (let row = 0; row < 5; row++) for (let col = 0; col < 6; col++) ctx.fillRect(8 + col * 16, 8 + row * 14, 3, 3);
    });
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.8), new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 1 }));
    flag.position.set(x + 4.5, y + 5, z); parent.add(flag);
  }

  private vegetation() {
    const positions: Vec2[] = [];
    for (let d = 20; d < CIRCUIT.length; d += 24) {
      const sample = CIRCUIT.sample(d);
      for (const side of [-1, 1]) {
        const p = add(sample.position, mul(sample.right, side * (24 + (Math.floor(d) % 7))));
        if (Math.abs(p.x - 39) < 18 && p.z > 150) continue;
        positions.push(p);
      }
    }
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.55, 4, 7), this.material(0x665548), positions.length);
    const foliage = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), this.material(0x4c6c4c), positions.length);
    const transform = new THREE.Object3D();
    positions.forEach((p, i) => {
      transform.position.set(p.x, elevation(p) + 2, p.z); transform.scale.set(1, 1, 1); transform.updateMatrix(); trunks.setMatrixAt(i, transform.matrix);
      transform.position.y += 4; transform.scale.set(2.9 + i % 3 * 0.4, 3.4 + i % 4 * 0.4, 3); transform.rotation.y = i;
      transform.updateMatrix(); foliage.setMatrixAt(i, transform.matrix);
    });
    trunks.castShadow = true; foliage.castShadow = true; foliage.receiveShadow = true; this.scene.add(trunks, foliage);
    const lampPosts: BoxPlacement[] = [], lampHeads: BoxPlacement[] = [];
    for (let d = 0; d < CIRCUIT.length; d += 90) {
      const s = CIRCUIT.sample(d), p = add(s.position, mul(s.right, 18.7)), y = elevation(p);
      lampPosts.push({ x: p.x, y: y + 5, z: p.z, w: 0.22, h: 10, d: 0.22 });
      const arm = add(p, mul(s.right, -1.3));
      lampHeads.push({ x: arm.x, y: y + 10, z: arm.z, w: 2.8, h: 0.22, d: 0.65, yaw: -s.heading });
    }
    this.batchBoxes(lampPosts, this.material(0x4b5552, 0.45, 0.4));
    this.batchBoxes(lampHeads, this.material(0xd9c99b));
  }

  private checkpoints() {
    for (let i = 1; i <= 3; i++) {
      const sample = CIRCUIT.sample(i * CIRCUIT.length / 3), root = new THREE.Group();
      root.position.set(sample.position.x, elevation(sample.position), sample.position.z); root.rotation.y = -sample.heading;
      this.box(root, 0.45, 7.6, 0.5, -15.5, 3.8, 0, 0xd5d0b6);
      this.box(root, 0.45, 7.6, 0.5, 15.5, 3.8, 0, 0xd5d0b6);
      this.box(root, 31.5, 1.6, 0.7, 0, 7.4, 0, 0x355c4c);
      this.sign(root, i === 3 ? 'TREASURY RUN  /  START · FINISH' : `CHECKPOINT 0${i}  /  +20 SEC`, 0, 7.4, 0.37, 27, 1.1, '#eee3c7', '#355c4c');
      this.sign(root, i === 3 ? 'START · FINISH' : `CHECKPOINT 0${i}`, 0, 7.4, -0.37, 20, 1.1, '#eee3c7', '#355c4c', Math.PI);
      for (let j = 0; j < 14; j++) this.box(root, 2.2, 0.015, 2, -14.3 + j * 2.2, 0.07, 0, j % 2 ? 0xe5dcc7 : 0x394445);
      this.scene.add(root);
    }
  }

  private vehicle(color: number, armored: boolean): Vehicle {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const paint = this.material(color, 0.35, 0.45), glass = this.material(0x243b44, 0.12, 0.45), trim = this.material(0x25302f, 0.6);
    const wheels: Vehicle['wheels'] = [];
    const brakes = new THREE.MeshStandardMaterial({ color: 0xa72116, emissive: 0xc93216, emissiveIntensity: 0.5, roughness: 0.35 });
    this.box(body, 2.25, 0.55, 4.6, 0, 0.85, 0, paint, true);
    if (armored) {
      this.box(body, 2.25, 1.65, 2.75, 0, 1.75, 0.7, paint, true);
      this.box(body, 2.16, 1.25, 1.55, 0, 1.65, -1.45, paint, true);
      this.box(body, 2.05, 0.45, 0.85, 0, 1.14, -2.1, paint, true);
      this.box(body, 1.85, 0.66, 0.06, 0, 1.86, -2.245, glass).rotation.x = -0.1;
      this.box(body, 0.06, 0.62, 1.08, -1.09, 1.91, -1.43, glass);
      this.box(body, 0.06, 0.62, 1.08, 1.09, 1.91, -1.43, glass);
      for (const x of [-0.49, 0.49]) this.box(body, 0.76, 0.54, 0.025, x, 2.06, 2.09, glass);
      this.box(body, 0.025, 1.42, 0.03, 0, 1.65, 2.1, trim);
      for (const side of [-1, 1]) {
        this.sign(body, 'U.S. TREASURY', side * 1.13, 1.83, 0.76, 2.36, 0.46, '#355c49', '#e6cf94', side * Math.PI / 2);
      }
      this.sign(body, '$', 0, 1.48, 2.115, 0.8, 0.8, '#e6cf94', '#355c49');
      this.sign(body, 'TR–01', 0, 0.87, 2.35, 0.65, 0.2, '#304a3c', '#e6dcc1');
      this.box(body, 1.6, 0.12, 1.5, 0, 2.64, 0.2, 0x8c9a84, true);
    } else {
      this.box(body, 1.9, 0.9, 2.55, 0, 1.4, 0.2, paint, true);
      this.box(body, 1.72, 0.6, 0.04, 0, 1.5, -1.09, glass).rotation.x = -0.24;
      this.box(body, 1.72, 0.55, 0.04, 0, 1.5, 1.49, glass).rotation.x = 0.24;
      for (const x of [-0.97, 0.97]) this.box(body, 0.035, 0.62, 2.05, x, 1.5, 0.2, glass);
    }
    for (const side of [-1, 1]) {
      this.box(body, 0.28, 0.26, 0.4, side * 1.23, 1.75, -1.65, trim, true);
      this.box(body, 0.4, 0.25, 0.06, side * 0.86, 0.98, 2.32, brakes);
      const headlight = new THREE.MeshStandardMaterial({ color: 0xffe3aa, emissive: 0xffcf7e, emissiveIntensity: 0.7 });
      this.box(body, 0.6, 0.24, 0.08, side * 0.7, 1.1, -2.37, headlight);
    }
    this.box(body, 2.32, 0.18, 0.23, 0, 0.66, 2.35, 0xb6baaa, true);
    this.box(body, 2.28, 0.2, 0.2, 0, 0.71, -2.39, 0x737e76, true);
    this.box(body, 0.7, 0.3, 0.04, 0, 1.07, -2.39, trim);
    for (const x of [-1.14, 1.14]) for (const z of [-1.6, 1.5]) {
      const pivot = new THREE.Group(), axle = new THREE.Group();
      pivot.position.set(x, 0.56, z); pivot.add(axle); root.add(pivot);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.35, 18), this.material(0x202624, 0.95));
      tire.rotation.z = Math.PI / 2; tire.castShadow = true; axle.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.37, 10), this.material(0xaeb5ac, 0.25, 0.8));
      rim.rotation.z = Math.PI / 2; axle.add(rim);
      this.box(axle, 0.4, 0.1, 0.55, 0, 0, 0, 0x59665f);
      wheels.push({ pivot, axle, front: z < 0 });
    }
    return { root, body, wheels, brakes };
  }

  private bond(): THREE.Group {
    const group = new THREE.Group();
    this.box(group, 2.4, 1.15, 0.12, 0, 0, 0, this.material(0xbda264, 0.25, 0.6), true);
    this.sign(group, '$10,000', 0, 0, 0.071, 2.25, 0.95, '#f1dfab', '#406247');
    this.sign(group, '$10,000', 0, 0, -0.071, 2.25, 0.95, '#f1dfab', '#406247', Math.PI);
    return group;
  }

  private barrier(): THREE.Group {
    const group = new THREE.Group();
    for (const x of [-1.8, 1.8]) this.box(group, 0.25, 1.4, 0.7, x, 0.7, 0, 0x5a6058);
    this.box(group, 4.6, 0.8, 0.25, 0, 1.3, 0, 0xd7bc93);
    for (let i = 0; i < 6; i++) this.box(group, 0.32, 0.8, 0.27, -2.05 + i * 0.8, 1.3, 0, 0xa64b3c).rotation.z = -0.3;
    this.sign(group, 'RED TAPE', 0, 1.3, 0.15, 1.8, 0.45, '#703c31', '#efe0bb');
    return group;
  }

  private canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy()); this.textures.add(texture);
    return texture;
  }

  private sign(parent: THREE.Object3D, text: string, x: number, y: number, z: number, width: number, height: number,
    ink: string, background: string, rotation = 0) {
    const key = [text, ink, background, width, height].join('/');
    let material = this.signs.get(key);
    if (!material) {
      const texture = this.canvasTexture(512, Math.max(64, Math.round(512 * height / width)), ctx => {
        const w = ctx.canvas.width, h = ctx.canvas.height; ctx.fillStyle = background; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = ink; ctx.font = `bold ${Math.min(h * 0.65, w / Math.max(1, text.length) * 1.45)}px monospace`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, w / 2, h / 2, w * 0.94);
      });
      material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8 });
      this.signs.set(key, material);
    }
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    plane.position.set(x, y, z); plane.rotation.y = rotation; parent.add(plane);
  }

  onResize?: () => void;

  reduceQuality() {
    const ratio = this.renderer.getPixelRatio();
    if (ratio > 0.6) this.renderer.setPixelRatio(Math.max(0.6, ratio * 0.7));
    else this.renderer.shadowMap.enabled = false;
  }

  resize() {
    this.width = Math.max(1, this.host.clientWidth); this.height = Math.max(1, this.host.clientHeight);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height; this.camera.updateProjectionMatrix();
    this.onResize?.();
  }

  cycleCamera() { this.cameraMode = this.cameraMode === 'chase' ? 'hood' : 'chase'; this.cameraReady = false; }
  resetCamera() { this.cameraReady = false; this.orbit = 0; this.orbitHeight = 0; }

  update(game: DrivingGame, dt: number, clock: number, input: DrivingInput) {
    const title = game.phase === 'title', p = game.position, f = game.forward, r = game.right;
    const baseY = elevation(p);
    this.player.root.position.set(p.x, baseY + 0.08, p.z);
    this.player.root.rotation.y = -game.heading;
    const slope = (elevation(add(p, mul(f, 1.7))) - elevation(add(p, mul(f, -1.7)))) / 3.4;
    const sideSlope = (elevation(add(p, mul(r, 1))) - elevation(add(p, mul(r, -1)))) / 2;
    this.player.body.rotation.set(slope + game.bodyPitch, 0, sideSlope + game.bodyRoll);
    this.player.body.position.y = game.offRoad && game.speed > 3 && !this.reducedMotion ? Math.sin(clock * 33) * 0.025 : 0;
    for (const wheel of this.player.wheels) {
      wheel.pivot.rotation.y = wheel.front ? -game.steeringAngle : 0;
      wheel.axle.rotation.x = -game.wheelTravel / 0.54;
    }
    this.player.brakes.emissiveIntensity = game.braking ? 2.8 : 0.4;
    for (const object of game.objects) {
      const node = this.objects.get(object.id);
      if (!node) continue;
      node.visible = !object.resolved;
      const pose = objectPose(object);
      node.position.set(pose.position.x, elevation(pose.position) + (object.kind === 'bond' ? 1.8 + Math.sin(clock * 2 + object.id) * 0.2 : 0.08), pose.position.z);
      node.rotation.y = object.kind === 'bond' ? clock * 0.75 + object.id : -pose.heading;
    }
    this.sun.position.set(p.x - 100, baseY + 140, p.z - 95); this.sun.target.position.set(p.x, baseY, p.z);
    if (this.lookingBack !== input.lookBack) {
      this.lookingBack = input.lookBack;
      this.cameraReady = false;
    }
    if (game.phase !== this.lastPhase && (title || this.lastPhase === 'title')) this.cameraReady = false;
    this.lastPhase = game.phase;
    if (title) {
      const angle = this.reducedMotion ? 0.95 : 0.95 + Math.sin(clock * 0.1) * 0.18;
      const portrait = this.width < 800;
      const radius = portrait ? 12 : 8;
      this.cameraTarget.set(p.x + radius * Math.cos(angle), baseY + 3, p.z + radius * Math.sin(angle));
      this.lookTarget.set(p.x, baseY + 1.5, p.z);
      this.camera.fov = 47;
      this.camera.setViewOffset(this.width, this.height, portrait ? 0 : -this.width * 0.17,
        portrait ? this.height * 0.23 : -this.height * 0.06, this.width, this.height);
    } else {
      if (this.camera.view?.enabled) this.camera.clearViewOffset();
      if (Math.abs(input.cameraX) > 0.12) this.orbit += input.cameraX * dt * 2.3;
      else this.orbit *= Math.exp(-dt * 3);
      if (Math.abs(input.cameraY) > 0.12) this.orbitHeight = clamp(this.orbitHeight - input.cameraY * dt * 2, -0.5, 1.4);
      else this.orbitHeight *= Math.exp(-dt * 3);
      const angle = game.heading + this.orbit + (input.lookBack ? Math.PI : 0);
      const cameraForward = { x: Math.sin(angle), z: -Math.cos(angle) };
      if (this.cameraMode === 'hood' && !input.lookBack) {
        this.cameraTarget.set(p.x + f.x * 1.1, baseY + 2.22, p.z + f.z * 1.1);
        this.lookTarget.set(p.x + cameraForward.x * 45, baseY + 2.35 + this.orbitHeight * 5, p.z + cameraForward.z * 45);
      } else {
        const distance = 11.5 + (this.reducedMotion ? 0 : game.speed * 0.035);
        const cp = add(p, mul(cameraForward, -distance));
        this.cameraTarget.set(cp.x, Math.max(baseY + 4.7 + this.orbitHeight * 3, elevation(cp) + 2.4), cp.z);
        this.lookTarget.set(p.x + cameraForward.x * 7, baseY + 1.4, p.z + cameraForward.z * 7);
      }
      this.camera.fov += ((this.reducedMotion ? 60 : 58 + game.speed * 0.12 + (game.boosting ? 4 : 0)) - this.camera.fov) * Math.min(1, dt * 4);
    }
    this.player.root.visible = title || this.cameraMode === 'chase' || input.lookBack;
    if (!this.cameraReady || this.cameraMode === 'hood') { this.camera.position.copy(this.cameraTarget); this.cameraReady = true; }
    else this.camera.position.lerp(this.cameraTarget, 1 - Math.exp(-dt * 8));
    this.camera.lookAt(this.lookTarget);
    this.camera.updateProjectionMatrix();
    if (game.handbraking && game.speed > 7 && !game.offRoad && game.phase === 'driving') {
      this.skidTime += dt;
      if (this.skidTime > 0.07) {
        this.skidTime = 0;
        for (const side of [-1, 1]) {
          const point = add(add(p, mul(f, -1.5)), mul(r, side * 1.13));
          this.dummy.position.set(point.x, elevation(point) + 0.075, point.z);
          this.dummy.rotation.order = 'YXZ'; this.dummy.rotation.set(-Math.PI / 2, -game.heading, 0);
          this.dummy.scale.set(1, 1, 1); this.dummy.updateMatrix();
          this.skidmarks.setMatrixAt(this.skidIndex++ % 240, this.dummy.matrix);
        }
        this.skidmarks.instanceMatrix.needsUpdate = true;
      }
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.resizeObserver.disconnect();
    const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
    this.scene.traverse(node => {
      if (node instanceof THREE.InstancedMesh) node.dispose();
      if (node instanceof THREE.Mesh) {
        geometries.add(node.geometry);
        (Array.isArray(node.material) ? node.material : [node.material]).forEach(material => materials.add(material));
      }
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    this.textures.forEach(texture => texture.dispose());
    this.sun.shadow.dispose();
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
}
