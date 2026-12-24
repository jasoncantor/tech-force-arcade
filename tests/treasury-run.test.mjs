import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CIRCUIT, DrivingGame, angleWrap, clamp, mul, neutralInput,
} from '../src/games/treasury-run/engine.ts';
import { readGamepad } from '../src/games/treasury-run/input.ts';

function drive(game, seconds, controls = {}) {
  const input = { ...neutralInput(), ...controls };
  for (let frame = 0; frame < Math.round(seconds * 60); frame++) game.step(1 / 60, input);
}

test('free steering leaves the circuit, recovery stops on pavement and reverse moves backwards', () => {
  const game = new DrivingGame();
  game.start();
  drive(game, 2, { throttle: 1, steer: 1 });
  drive(game, 3, { throttle: 1 });
  assert.ok(game.offRoad);
  assert.ok(game.projection.separation > 30);
  game.recover();
  assert.ok(game.projection.separation < 0.01);
  assert.equal(game.speed, 0);
  drive(game, 1, { brake: 1 });
  assert.equal(game.gear, 'R');
  assert.ok(game.forwardSpeed < -4);
});

test('handbrake increases lateral slip while cornering', () => {
  function slip(handbrake) {
    const game = new DrivingGame();
    game.start();
    drive(game, 3, { throttle: 1 });
    drive(game, 0.5, { steer: 1, handbrake });
    return Math.abs(game.lateralSpeed);
  }
  assert.ok(slip(true) > 2 * slip(false));
});

test('pause freezes countdown, motion and timer, and delivery expires', () => {
  const game = new DrivingGame();
  game.start('delivery');
  game.pause();
  drive(game, 1);
  assert.equal(game.countdown, 3);
  game.togglePause();
  drive(game, 4, { throttle: 1 });
  const { position, timeRemaining } = game;
  game.pause();
  drive(game, 1, { throttle: 1 });
  assert.deepEqual(game.position, position);
  assert.equal(game.timeRemaining, timeRemaining);
  game.togglePause();
  game.timeRemaining = 0.1;
  drive(game, 1);
  assert.equal(game.phase, 'finished');
  assert.equal(game.delivered, false);
});

test('Treasury wall collision bounces the vehicle and charges one penalty', () => {
  const game = new DrivingGame();
  game.start('delivery');
  drive(game, 3.1);
  game.position = { x: 30, z: 56 };
  game.heading = 0;
  game.velocity = { x: 0, z: -20 };
  const before = game.timeRemaining;
  drive(game, 0.2);
  assert.ok(game.position.z > 55.5 && game.velocity.z > 0);
  assert.equal(game.collisions, 1);
  assert.ok(Math.abs(before - game.timeRemaining - 2.2) < 0.01);
});

test('skipping a gate or crossing it backwards gives no credit', () => {
  const game = new DrivingGame();
  game.start('delivery');
  drive(game, 3.1);
  for (const [gate, direction] of [[2, 1], [3, 1], [1, -1]]) {
    const sample = CIRCUIT.sample(gate * CIRCUIT.length / 3 - direction);
    game.position = sample.position;
    game.heading = sample.heading;
    game.velocity = mul(sample.forward, direction * 10);
    drive(game, 0.2);
    assert.equal(game.nextGate, 1);
    assert.equal(game.phase, 'driving');
  }
});

test('a continuous lap collects bonds and clears both gates before delivery', () => {
  const game = new DrivingGame();
  game.start('delivery');
  const gates = [];
  for (let frame = 0; frame < 2200 && game.phase !== 'finished'; frame++) {
    const target = CIRCUIT.sample(game.distance + 28).position;
    const angle = Math.atan2(target.x - game.position.x, game.position.z - target.z);
    const steer = clamp(angleWrap(angle - game.heading) * 0.9, -1, 1);
    game.step(0.05, { ...neutralInput(), throttle: Number(game.speed < 29), steer });
    for (const event of game.drainEvents()) if (event.type === 'checkpoint') gates.push(event.number);
  }
  assert.deepEqual(gates, [1, 2]);
  assert.ok(game.delivered && game.timeRemaining > 0 && game.bonds > 0);
  assert.equal(game.score, 250000 + game.bonds * 10000 + Math.floor(game.timeRemaining) * 2500);
});

test('Xbox standard axes, analog triggers, bumpers, face buttons and D-pad', () => {
  const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
  const pad = { buttons, axes: [0.08, 0, -1, 1] };
  buttons[6].value = 0.25;
  buttons[7].value = 0.8;
  for (const i of [0, 1, 4]) buttons[i].pressed = true;
  assert.deepEqual(readGamepad(pad), {
    throttle: 0.8, brake: 0.25, steer: 0, cameraX: -1, cameraY: 1,
    boost: true, handbrake: true, lookBack: true,
  });
  buttons[0].pressed = false;
  buttons[5].pressed = true;
  pad.axes[0] = 1;
  assert.equal(readGamepad(pad).boost, true);
  assert.equal(readGamepad(pad).steer, 1);
  buttons[14].pressed = true;
  assert.equal(readGamepad(pad).steer, -1);
});
