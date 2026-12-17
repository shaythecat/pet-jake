/* loads assets/JakeSim.glb and animates it.
  The file only holds a still pose, so every movement is made here by
  moving the bones of the Sims 4 rig (eyelids, mouth, head, chest...). */

import * as THREE from 'three';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';
import { CAMERA, ANIM } from './config.js';

const MODEL_URL = 'assets/JakeSim.glb';

const rand = ([a, b]) => a + Math.random() * (b - a);
/* 0 → 1 → 0 bump used by one-off gestures (p goes from 0 to 1) */
const bump = p => Math.sin(Math.PI * Math.min(Math.max(p, 0), 1));
/* fade in quickly, hold, fade out */
const hold = p => Math.min(1, p * 6, (1 - p) * 6);

/* ---------------------------------------------------------------------
   GESTURES: short reactions layered on top of the idle animation.
   Each returns how much to add to the pose at progress p (0..1).
   Keys: smile, frown, lids, jaw, brow, yaw, pitch, roll, hop, eyeX
   --------------------------------------------------------------------- */
const GESTURES = {
  happy:     { time: 2.2, pose: p => ({ smile: hold(p), lids: 0.25 * hold(p), roll: 0.09 * Math.sin(p * 9) * hold(p) }) },
  love:      { time: 2.8, pose: p => ({ smile: hold(p), lids: 0.85 * hold(p), roll: 0.16 * hold(p), pitch: 0.05 * hold(p) }) },
  excited:   { time: 2.2, pose: p => ({ smile: hold(p), jaw: 0.35 * bump(p * 2), brow: hold(p), hop: Math.abs(Math.sin(p * Math.PI * 4)) * (1 - p) }) },
  eat:       { time: 2.6, pose: p => ({ jaw: p < 0.75 ? Math.abs(Math.sin(p * 34)) * 0.35 : 0, smile: p > 0.55 ? hold((p - 0.55) / 0.45) : 0, pitch: 0.06 * bump(p * 4) }) },
  yuck:      { time: 2.4, pose: p => ({ frown: hold(p), lids: 0.75 * hold(p), brow: -hold(p), yaw: 0.2 * Math.sin(p * 22) * (1 - p), jaw: 0.3 * bump((p - 0.5) * 3) }) },
  wash:      { time: 3.2, pose: p => ({ smile: 0.7 * hold(p), lids: hold(p), roll: 0.13 * Math.sin(p * 18) * hold(p) }) },
  relief:    { time: 2.8, pose: p => ({ brow: p < 0.45 ? -1 : 0.3, lids: p < 0.45 ? 0.6 : hold((p - 0.4) / 0.6), pitch: p < 0.45 ? 0.1 : -0.1 * bump((p - 0.45) * 2), smile: p > 0.5 ? hold((p - 0.5) * 2) : 0 }) },
  brush:     { time: 3.0, pose: p => ({ smile: hold(p), jaw: 0.28 * hold(p), yaw: 0.05 * Math.sin(p * 40) * hold(p) }) },
  nod:       { time: 1.6, pose: p => ({ pitch: 0.14 * Math.sin(p * 12) * (1 - p), smile: 0.6 * hold(p) }) },
  sad:       { time: 3.0, pose: p => ({ frown: hold(p), brow: -hold(p), pitch: 0.16 * hold(p), lids: 0.3 * hold(p) }) },
  surprised: { time: 1.6, pose: p => ({ brow: hold(p), jaw: 0.4 * hold(p), lids: -0.25 * hold(p) }) },
  cheeky:    { time: 2.4, pose: p => ({ smile: hold(p), roll: -0.14 * hold(p), eyeX: 0.22 * hold(p) }) },
  lookLeft:  { time: 1.8, pose: p => ({ yaw: -0.42 * hold(p), eyeX: -0.15 * hold(p) }) },
  lookRight: { time: 1.8, pose: p => ({ yaw: 0.42 * hold(p), eyeX: 0.15 * hold(p) }) }
};

export class Jake {
  constructor(canvas) {
    this.canvas = canvas;
    this.bones = {};
    this.ready = false;
    this.sleeping = false;
    this.talking = false;
    this.mood = 'neutral';
    this.gesture = null;
    this.time = 0;
    /* smoothed pose values */
    this.pose = { smile: 0, frown: 0, lids: 0, jaw: 0, brow: 0, yaw: 0, pitch: 0, roll: 0, eyeX: 0, hop: 0 };
    this.idle = { nextBlink: 2, blinkStart: -9, nextLook: 3, yaw: 0, pitch: 0, nextSmile: 5, smileUntil: 0 };
  }

  /* Returns a promise: resolves when Jake is on screen, rejects on error. */
  async load(onProgress) {
    if (!this.renderer) {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(24, 4 / 3, 0.05, 20);

      /* warm, soft lighting */
      this.scene.add(new THREE.HemisphereLight(0xfff4e6, 0x9a7b6a, 2.0));
      const key = new THREE.DirectionalLight(0xffe8cc, 2.1);
      key.position.set(1, 2.4, 2);
      this.scene.add(key);
      this.light = key;

      new ResizeObserver(() => this.resize()).observe(this.canvas);
    }

    const gltf = await new GLTFLoader().loadAsync(MODEL_URL, e => {
      if (e.total) onProgress?.(Math.round(e.loaded / e.total * 100));
    });

    this.model = gltf.scene;
    this.scene.add(this.model);
    this.model.traverse(o => {
      if (o.isSkinnedMesh) o.frustumCulled = false;
      if (o.isBone || o.name.startsWith('b__')) {
        this.bones[o.name] = { node: o, q: o.quaternion.clone(), p: o.position.clone() };
      }
    });
    this.resize();
    this.ready = true;

    this.clock = new THREE.Clock();
    this.renderer.setAnimationLoop(() => this.update(Math.min(this.clock.getDelta(), 0.05)));
  }

  /* Keeps the bust framing whatever the screen size. */
  resize() {
    if (!this.renderer) return;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const dist = CAMERA.height / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.camera.position.set(0, CAMERA.centerY, dist);
    this.camera.lookAt(0, CAMERA.centerY, 0);
    this.camera.updateProjectionMatrix();
  }

  /* ---- called by the game ---- */
  play(name) { if (GESTURES[name]) this.gesture = { ...GESTURES[name], start: this.time }; }
  setSleeping(v) { this.sleeping = v; if (v) this.gesture = null; }
  setMood(m) { this.mood = m; }
  setTalking(v) { this.talking = v; }

  /* Rotates / moves a bone relative to its original pose. */
  set(name, rx = 0, ry = 0, rz = 0, px = 0, py = 0, pz = 0) {
    const b = this.bones[name];
    if (!b) return; // another model without this bone: simply skip
    b.node.quaternion.copy(b.q).multiply(this.tmpQ.setFromEuler(this.tmpE.set(rx, ry, rz)));
    b.node.position.set(b.p.x + px, b.p.y + py, b.p.z + pz);
  }
  tmpQ = new THREE.Quaternion();
  tmpE = new THREE.Euler();

  update(dt) {
    const t = (this.time += dt);
    const I = this.idle;
    const target = { smile: 0.12, frown: 0, lids: 0, jaw: 0, brow: 0, yaw: 0, pitch: 0, roll: 0, eyeX: 0, hop: 0 };

    if (this.sleeping) {
      Object.assign(target, { lids: 1, smile: 0.1, pitch: 0.2 + Math.sin(t * 1.3) * 0.02, roll: 0.14, jaw: 0.04 });
    } else {
      /* glance left and right now and then */
      if (t > I.nextLook) {
        const turn = Math.random() < 0.55;
        I.yaw = turn ? (Math.random() - 0.5) * 2 * ANIM.lookAmount : 0;
        I.pitch = turn ? (Math.random() - 0.5) * 0.08 : 0;
        I.nextLook = t + (turn ? rand([1.4, 2.8]) : rand(ANIM.lookEvery));
      }
      /* occasional smile */
      if (t > I.nextSmile) {
        I.smileUntil = t + rand([1.8, 3.2]);
        I.nextSmile = I.smileUntil + rand(ANIM.smileEvery);
      }
      target.yaw = I.yaw;
      target.pitch = I.pitch;
      target.eyeX = I.yaw * 0.4;
      target.roll = Math.sin(t * 0.43) * 0.025;
      if (t < I.smileUntil) target.smile = 0.8;

      /* mood changes his resting face */
      if (this.mood === 'happy') target.smile = Math.max(target.smile, 0.35);
      if (this.mood === 'tired') { target.lids = 0.4; target.pitch += 0.07; }
      if (['hungry', 'lonely', 'bored', 'dirty'].includes(this.mood)) { target.brow = -0.45; target.smile *= 0.4; }
      if (this.mood === 'sick') Object.assign(target, { brow: -0.9, frown: 0.6, lids: 0.35, smile: 0 });
    }

    /* one-off reaction on top */
    if (this.gesture) {
      const p = (t - this.gesture.start) / this.gesture.time;
      if (p >= 1) this.gesture = null;
      else for (const [k, v] of Object.entries(this.gesture.pose(p))) {
        target[k] = (k === 'smile' || k === 'lids') ? Math.max(target[k] * (v < 0 ? 0 : 1), v) : target[k] + v;
      }
    }

    /* smooth transitions (bigger number = snappier) */
    const P = this.pose;
    const speed = { yaw: 4, pitch: 4, roll: 4, eyeX: 9, jaw: 18, hop: 16, lids: 10 };
    for (const k in P) P[k] += (target[k] - P[k]) * (1 - Math.exp(-(speed[k] || 6) * dt));

    /* blinking (quick, sometimes twice) */
    if (t > I.nextBlink) {
      I.blinkStart = t;
      I.nextBlink = t + (Math.random() < 0.15 ? 0.3 : rand(ANIM.blinkEvery));
    }
    const blink = bump((t - I.blinkStart) / 0.17);
    const lids = Math.max(P.lids, this.sleeping ? 0 : blink);
    const jaw = P.jaw + (this.talking && !this.sleeping ? Math.abs(Math.sin(t * 13)) * 0.22 : 0);
    const breath = Math.sin(t * (this.sleeping ? 1.3 : 2.0));

    /* ---- apply to the skeleton ----
       head bones: x = up, y = forward, z = Jake's left            */
    const smileUp = P.smile * ANIM.smileLift - P.frown * 0.003;
    for (const [side, dir] of [['L', 1], ['R', -1]]) {
      this.set(`b__${side}_UpLid__`, 0, 0, lids * ANIM.lidClose);
      this.set(`b__${side}_LoLid__`, 0, 0, -0.1 * P.smile);
      this.set(`b__${side}_Eye__`, P.eyeX, 0, 0);
      this.set(`b__${side}_Mouth__`, 0, 0, 0, smileUp, 0, dir * P.smile * ANIM.smileWide);
      this.set(`b__${side}_Cheek__`, 0, 0, 0, P.smile * 0.003, P.smile * 0.001, 0);
      this.set(`b__${side}_InBrow__`, 0, 0, 0, P.brow > 0 ? P.brow * 0.005 : -P.brow * 0.004);
      this.set(`b__${side}_MidBrow__`, 0, 0, 0, P.brow > 0 ? P.brow * 0.005 : 0);
      this.set(`b__${side}_OutBrow__`, 0, 0, 0, P.brow > 0 ? P.brow * 0.004 : P.brow * 0.003);
      this.set(`b__${side}_UpperArm__`, 0, -dir * CAMERA.armsDown, 0);
      this.set(`b__${side}_Clavicle__`, 0, -dir * breath * 0.008, 0);
    }
    this.set('b__Jaw__', 0, 0, -jaw * 0.3);
    this.set('b__Neck__', P.yaw * 0.4, P.roll * 0.4, P.pitch * 0.4);
    this.set('b__Head__', P.yaw * 0.6, P.roll * 0.6, P.pitch * 0.6 + breath * 0.006);
    this.set('b__Spine2__', P.yaw * 0.12, 0, breath * 0.009);

    this.model.position.y = P.hop * 0.03 + breath * 0.0015;
    this.light.intensity += ((this.sleeping ? 0.15 : 1.1) - this.light.intensity) * 0.04;
    this.renderer.render(this.scene, this.camera);
  }
}
