export type Vec2 = { x: number; z: number };
export type Phase = 'title' | 'countdown' | 'driving' | 'paused' | 'finished';
export type DriveMode = 'free' | 'delivery';
export type DrivingInput = {
  steer: number; throttle: number; brake: number; boost: boolean; handbrake: boolean;
  cameraX: number; cameraY: number; lookBack: boolean;
};
export const neutralInput = (): DrivingInput => ({
  steer: 0, throttle: 0, brake: 0, boost: false, handbrake: false, cameraX: 0, cameraY: 0, lookBack: false,
});
export const SECTORS = ['TREASURY BOULEVARD', 'POTOMAC SWEEP', 'RESERVE STRAIGHT'];
export const HALF_WIDTH = 14;
export const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, z: a.z + b.z });
export const sub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, z: a.z - b.z });
export const mul = (a: Vec2, k: number): Vec2 => ({ x: a.x * k, z: a.z * k });
export const dot = (a: Vec2, b: Vec2): number => a.x * b.x + a.z * b.z;
export const length = (a: Vec2): number => Math.hypot(a.x, a.z);
export const normalize = (a: Vec2): Vec2 => mul(a, 1 / (length(a) || 1));
export const clamp = (n: number, low: number, high: number): number => Math.max(low, Math.min(high, n));
export const angleWrap = (n: number): number => Math.atan2(Math.sin(n), Math.cos(n));
export const elevation = (p: Vec2): number => 2.8 * Math.sin(p.z / 150) + 1.6 * Math.cos(p.x / 190);

export type TrackSample = { position: Vec2; forward: Vec2; right: Vec2; heading: number; distance: number };
export type Projection = { sample: TrackSample; offset: number; separation: number };
export const BUILDINGS = [
  { x: 0, z: 5, width: 146, depth: 98, height: 24 },
  { x: -420, z: -115, width: 78, depth: 54, height: 40 },
  { x: -430, z: 15, width: 70, depth: 65, height: 27 },
  { x: 435, z: -130, width: 72, depth: 76, height: 36 },
  { x: 460, z: 5, width: 82, depth: 68, height: 54 },
  { x: 400, z: 180, width: 62, depth: 70, height: 30 },
  { x: -105, z: -365, width: 100, depth: 58, height: 36 },
  { x: 50, z: -385, width: 84, depth: 64, height: 47 },
];

const COLLIDERS = [...BUILDINGS, { x: -145, z: 70, width: 7, depth: 7 }];

const makeSample = (position: Vec2, forward: Vec2, distance: number): TrackSample => ({
  position, forward, distance, right: { x: -forward.z, z: forward.x }, heading: Math.atan2(forward.x, -forward.z),
});

export class Circuit {
  samples: TrackSample[] = [];
  length = 0;
  constructor() {
    const anchors = [[0, 240], [-200, 200], [-300, 60], [-270, -130], [-120, -240],
      [100, -250], [270, -150], [310, 60], [200, 230]].map(([x, z]) => ({ x, z }));
    const points: Vec2[] = [];
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[(i + anchors.length - 1) % anchors.length], b = anchors[i];
      const c = anchors[(i + 1) % anchors.length], d = anchors[(i + 2) % anchors.length];
      for (let j = 0; j < 64; j++) {
        const t = j / 64, t2 = t * t, t3 = t2 * t;
        const axis = (k: 'x' | 'z') => 0.5 * (2 * b[k] + (c[k] - a[k]) * t
          + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - 3 * c[k] + d[k] - a[k]) * t3);
        points.push({ x: axis('x'), z: axis('z') });
      }
    }
    points.forEach((point, i) => {
      const delta = sub(points[(i + 1) % points.length], point);
      this.samples.push(makeSample(point, normalize(delta), this.length));
      this.length += length(delta);
    });
  }

  sample(rawDistance: number): TrackSample {
    const distance = ((rawDistance % this.length) + this.length) % this.length;
    let low = 0, high = this.samples.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (this.samples[middle].distance <= distance) low = middle;
      else high = middle - 1;
    }
    const a = this.samples[low], b = this.samples[(low + 1) % this.samples.length];
    const t = (distance - a.distance) / length(sub(b.position, a.position));
    return makeSample(add(a.position, mul(sub(b.position, a.position), t)),
      normalize(add(mul(a.forward, 1 - t), mul(b.forward, t))), distance);
  }

  project(p: Vec2): Projection {
    let bestSquared = Infinity;
    let best: Projection = { sample: this.samples[0], offset: 0, separation: 0 };
    for (let i = 0; i < this.samples.length; i++) {
      const a = this.samples[i], b = this.samples[(i + 1) % this.samples.length];
      const segment = sub(b.position, a.position);
      const t = clamp(dot(sub(p, a.position), segment) / dot(segment, segment), 0, 1);
      const nearest = add(a.position, mul(segment, t)), delta = sub(p, nearest), squared = dot(delta, delta);
      if (squared < bestSquared) {
        bestSquared = squared;
        const sample = makeSample(nearest, normalize(segment), a.distance + length(segment) * t);
        best = { sample, offset: dot(delta, sample.right), separation: Math.sqrt(squared) };
      }
    }
    return best;
  }

  isPaved(p: Vec2, projection: Projection): boolean {
    return projection.separation <= HALF_WIDTH + 0.8
      || (Math.abs(p.x) < 115 && p.z > 55 && p.z < 170)
      || (p.x > 28 && p.x < 50 && p.z >= 165 && p.z < 270);
  }
}

export const CIRCUIT = new Circuit();
export type RoadObject = { id: number; kind: 'bond' | 'barrier' | 'sedan' | 'van'; distance: number; lane: number; resolved: boolean };
export const objectPose = (object: RoadObject): TrackSample => {
  const sample = CIRCUIT.sample(object.distance);
  return { ...sample, position: add(sample.position, mul(sample.right, object.lane * HALF_WIDTH)) };
};
export type GameEvent =
  | { type: 'countdown'; number: number }
  | { type: 'checkpoint'; number: number }
  | { type: 'lap'; number: number }
  | { type: 'go' | 'bond' | 'collision' | 'recovered' | 'finish' };

function makeObjects(): RoadObject[] {
  const objects: RoadObject[] = [];
  const push = (kind: RoadObject['kind'], distance: number, lane: number) =>
    objects.push({ id: objects.length, kind, distance, lane, resolved: false });
  for (let i = 0; i < 22; i++) {
    const distance = 65 + i * (CIRCUIT.length - 110) / 22, lane = [-0.42, 0, 0.42][i % 3];
    push('bond', distance, lane);
    if (i % 5 === 2) push('barrier', distance + 25, lane > 0 ? -0.7 : 0.7);
  }
  for (let i = 0; i < 5; i++) push(i % 2 === 0 ? 'sedan' : 'van', 150 + i * 330, i % 2 === 0 ? -0.65 : 0.65);
  return objects;
}

/** Independent world-space velocity and yaw, with a bicycle steering model and lateral tire slip. */
export class DrivingGame {
  phase: Phase = 'title';
  mode: DriveMode = 'free';
  position: Vec2 = { ...CIRCUIT.sample(12).position };
  heading = CIRCUIT.sample(12).heading;
  velocity: Vec2 = { x: 0, z: 0 };
  yawRate = 0;
  steeringAngle = 0;
  bodyRoll = 0;
  bodyPitch = 0;
  wheelTravel = 0;
  timeRemaining = 65;
  boostReserve = 70;
  bonds = 0;
  collisions = 0;
  countdown = 3;
  elapsed = 0;
  invulnerability = 0;
  boosting = false;
  braking = false;
  handbraking = false;
  delivered = false;
  lapNumber = 1;
  lastLapTime = 0;
  bestLapTime = 0;
  lapStart = 0;
  nextGate = 1;
  projection = CIRCUIT.project(this.position);
  objects = makeObjects();
  events: GameEvent[] = [];
  private resumePhase: Phase = 'driving';
  private lastCountdown = 3;

  get forward(): Vec2 { return { x: Math.sin(this.heading), z: -Math.cos(this.heading) }; }
  get right(): Vec2 { return { x: Math.cos(this.heading), z: Math.sin(this.heading) }; }
  get speed(): number { return length(this.velocity); }
  get forwardSpeed(): number { return dot(this.velocity, this.forward); }
  get lateralSpeed(): number { return dot(this.velocity, this.right); }
  get offRoad(): boolean { return !CIRCUIT.isPaved(this.position, this.projection); }
  get distance(): number { return this.projection.sample.distance; }
  get progress(): number { return this.delivered ? 1 : this.distance / CIRCUIT.length; }
  get sector(): number { return Math.min(2, Math.floor(this.progress * 3)); }
  get mph(): number { return Math.floor(this.speed * 2.23694); }
  get gear(): string { return this.forwardSpeed < -0.5 ? 'R' : this.speed < 0.3 ? 'N' : String(Math.min(6, 1 + Math.floor(this.speed / 12))); }
  get lapTime(): number { return this.elapsed - this.lapStart; }
  get score(): number { return this.bonds * 10_000 + (this.delivered ? 250_000 + Math.floor(this.timeRemaining) * 2_500 : 0); }
  get wrongWay(): boolean { return this.speed > 3 && this.projection.separation < 24 && dot(this.velocity, this.projection.sample.forward) < -2; }

  start(mode: DriveMode = 'free') {
    Object.assign(this, new DrivingGame());
    this.mode = mode;
    this.countdown = mode === 'free' ? 0 : 3;
    this.phase = mode === 'free' ? 'driving' : 'countdown';
    this.events = [mode === 'free' ? { type: 'go' } : { type: 'countdown', number: 3 }];
  }
  pause() {
    if (this.phase === 'driving' || this.phase === 'countdown') {
      this.resumePhase = this.phase; this.phase = 'paused'; this.boosting = false;
    }
  }
  togglePause() { if (this.phase === 'paused') this.phase = this.resumePhase; else this.pause(); }
  toTitle() { Object.assign(this, new DrivingGame()); }
  drainEvents(): GameEvent[] { const events = this.events; this.events = []; return events; }
  recover() {
    if (this.phase !== 'driving' && this.phase !== 'paused') return;
    const sample = CIRCUIT.project(this.position).sample;
    this.position = { ...sample.position }; this.heading = sample.heading; this.velocity = { x: 0, z: 0 };
    this.yawRate = 0; this.steeringAngle = 0; this.bodyRoll = 0; this.bodyPitch = 0;
    this.projection = CIRCUIT.project(this.position);
    if (this.mode === 'delivery') this.timeRemaining = Math.max(0, this.timeRemaining - 2);
    this.events.push({ type: 'recovered' });
  }

  step(rawDelta: number, input: DrivingInput) {
    const dt = clamp(Number.isFinite(rawDelta) ? rawDelta : 0, 0, 0.05);
    if (!dt) return;
    if (this.phase === 'countdown') {
      this.countdown = Math.max(0, this.countdown - dt);
      const number = Math.ceil(this.countdown);
      if (number > 0 && number !== this.lastCountdown) {
        this.lastCountdown = number; this.events.push({ type: 'countdown', number });
      }
      if (this.countdown === 0) { this.phase = 'driving'; this.events.push({ type: 'go' }); }
      return;
    }
    if (this.phase !== 'driving') return;
    const count = Math.max(1, Math.ceil(dt / (1 / 120)));
    for (let i = 0; i < count && this.phase === 'driving'; i++) this.integrate(dt / count, input);
  }

  private integrate(dt: number, input: DrivingInput) {
    this.elapsed += dt;
    if (this.mode === 'delivery') this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    this.invulnerability = Math.max(0, this.invulnerability - dt);
    const throttle = clamp(input.throttle, 0, 1), brake = clamp(input.brake, 0, 1), steer = clamp(input.steer, -1, 1);
    const offRoad = this.offRoad, previousSpeed = this.forwardSpeed, sideSpeed = this.lateralSpeed;
    let longitudinal = previousSpeed;
    this.handbraking = input.handbrake;
    this.braking = brake > 0.08 || input.handbrake;
    this.boosting = input.boost && this.boostReserve > 0 && throttle > 0.1 && brake < 0.1 && longitudinal >= 0 && !input.handbrake;
    this.boostReserve = clamp(this.boostReserve + (this.boosting ? -24 : 6) * dt, 0, 100);
    let acceleration = throttle * (this.boosting ? 18 : 10);
    if (longitudinal < -0.5 && throttle > 0.1) acceleration += throttle * 12;
    acceleration -= brake * (longitudinal > 0.7 ? 24 : 6);
    const drag = (offRoad ? 2.3 : 0.42) + longitudinal ** 2 * (offRoad ? 0.012 : 0.0028);
    if (Math.abs(longitudinal) > 0.05) acceleration -= Math.sign(longitudinal) * drag;
    if (input.handbrake && Math.abs(longitudinal) > 0.5) acceleration -= Math.sign(longitudinal) * 5;
    longitudinal += acceleration * dt;
    if (throttle === 0 && brake === 0 && Math.abs(longitudinal) < 0.08) longitudinal = 0;
    longitudinal = clamp(longitudinal, -12, offRoad ? 33 : this.boosting ? 76 : 62);

    const maxSteering = 0.52 / (1 + this.speed / 48);
    this.steeringAngle += (steer * maxSteering - this.steeringAngle) * Math.min(1, dt * 7);
    const bicycleYaw = longitudinal / 3.15 * Math.tan(this.steeringAngle);
    const yawLimit = input.handbrake ? 1.25 : (offRoad ? 7.5 : 16.5) / Math.max(7, Math.abs(longitudinal));
    const targetYaw = clamp(bicycleYaw * (input.handbrake ? 1.25 : 1), -yawLimit, yawLimit);
    this.yawRate += (targetYaw - this.yawRate) * Math.min(1, dt * (input.handbrake ? 6 : 9));
    const inertialVelocity = add(mul(this.forward, longitudinal), mul(this.right, sideSpeed));
    this.heading = angleWrap(this.heading + this.yawRate * dt);
    const newLongitudinal = dot(inertialVelocity, this.forward);
    const newSide = dot(inertialVelocity, this.right) * Math.exp(-(input.handbrake ? 1.2 : offRoad ? 3.8 : 12.5) * dt);
    this.velocity = add(mul(this.forward, newLongitudinal), mul(this.right, newSide));
    const previousPosition = this.position;
    this.position = add(this.position, mul(this.velocity, dt));
    this.wheelTravel += newLongitudinal * dt;
    this.bodyRoll += (clamp(-this.yawRate * newLongitudinal * 0.006, -0.14, 0.14) - this.bodyRoll) * Math.min(1, dt * 5);
    this.bodyPitch += (clamp((newLongitudinal - previousSpeed) / dt * 0.006, -0.08, 0.08) - this.bodyPitch) * Math.min(1, dt * 5);
    this.resolveBuildings();
    this.resolveObjects(dt);
    this.projection = CIRCUIT.project(this.position);
    if (Math.abs(this.position.x) > 950 || Math.abs(this.position.z) > 950) this.recover();
    this.checkGate(previousPosition);
    if (this.mode === 'delivery' && this.timeRemaining <= 0 && this.phase === 'driving') this.finish(false);
  }

  private resolveBuildings() {
    for (const building of COLLIDERS) {
      const minX = building.x - building.width / 2 - 1.5, maxX = building.x + building.width / 2 + 1.5;
      const minZ = building.z - building.depth / 2 - 1.5, maxZ = building.z + building.depth / 2 + 1.5;
      if (this.position.x <= minX || this.position.x >= maxX || this.position.z <= minZ || this.position.z >= maxZ) continue;
      const depths = [this.position.x - minX, maxX - this.position.x, this.position.z - minZ, maxZ - this.position.z];
      const index = depths.indexOf(Math.min(...depths)), normal = [{ x: -1, z: 0 }, { x: 1, z: 0 }, { x: 0, z: -1 }, { x: 0, z: 1 }][index];
      this.position = add(this.position, mul(normal, depths[index] + 0.02));
      const incoming = dot(this.velocity, normal);
      if (incoming < -1) { this.velocity = sub(this.velocity, mul(normal, incoming * 1.3)); this.collision(); }
    }
    const delta = sub(this.position, { x: 0, z: 112 });
    if (length(delta) < 17) {
      const normal = length(delta) > 0 ? normalize(delta) : { x: 1, z: 0 };
      this.position = add({ x: 0, z: 112 }, mul(normal, 17.02));
      const incoming = dot(this.velocity, normal);
      if (incoming < -1) { this.velocity = sub(this.velocity, mul(normal, incoming * 1.2)); this.collision(); }
    }
  }

  private resolveObjects(dt: number) {
    for (const object of this.objects) {
      if (object.resolved) continue;
      object.distance = (object.distance + (object.kind === 'sedan' ? 15 : object.kind === 'van' ? 11 : 0) * dt) % CIRCUIT.length;
      const pose = objectPose(object), delta = sub(this.position, pose.position), radius = object.kind === 'bond' ? 3.3 : 3;
      if (dot(delta, delta) >= radius * radius) continue;
      if (object.kind === 'bond') {
        object.resolved = true; this.bonds++; this.boostReserve = Math.min(100, this.boostReserve + 18);
        this.events.push({ type: 'bond' });
      } else {
        const normal = length(delta) > 0.001 ? normalize(delta) : mul(this.forward, -1);
        this.position = add(pose.position, mul(normal, radius + 0.05));
        const incoming = dot(this.velocity, normal);
        if (incoming < -0.5) { this.velocity = sub(this.velocity, mul(normal, incoming * 1.2)); this.collision(); }
      }
    }
  }
  private collision() {
    if (this.invulnerability > 0) return;
    this.collisions++; this.invulnerability = 1;
    if (this.mode === 'delivery') this.timeRemaining = Math.max(0, this.timeRemaining - 2);
    this.events.push({ type: 'collision' });
  }
  private checkGate(previous: Vec2) {
    const gate = CIRCUIT.sample(this.nextGate * CIRCUIT.length / 3);
    if (dot(sub(previous, gate.position), gate.forward) >= 0 || dot(sub(this.position, gate.position), gate.forward) < 0
      || Math.abs(dot(sub(this.position, gate.position), gate.right)) >= HALF_WIDTH + 4) return;
    if (this.nextGate < 3) {
      if (this.mode === 'delivery') this.timeRemaining += 20;
      this.events.push({ type: 'checkpoint', number: this.nextGate }); this.nextGate++;
    } else if (this.mode === 'delivery') this.finish(true);
    else {
      this.lastLapTime = this.lapTime;
      this.bestLapTime = this.bestLapTime ? Math.min(this.bestLapTime, this.lastLapTime) : this.lastLapTime;
      this.events.push({ type: 'lap', number: this.lapNumber });
      this.lapNumber++; this.nextGate = 1; this.lapStart = this.elapsed;
      this.objects.filter(o => o.kind === 'bond').forEach(o => { o.resolved = false; });
    }
  }
  private finish(delivered: boolean) { this.delivered = delivered; this.boosting = false; this.phase = 'finished'; this.events.push({ type: 'finish' }); }
}
