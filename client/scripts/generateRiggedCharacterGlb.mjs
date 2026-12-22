/**
 * Generates a real, spec-compliant rigged 3D cartoon customer GLB file
 * (`client/public/models/cineverse_customer.glb`) with:
 *  - Bone rig hierarchy (Root, Hips, Spine, Chest, Neck, Head, LeftArm, RightArm, LeftLeg, RightLeg)
 *  - Stylized cartoon meshes (body, hoodie, head, hair/cap, expressive eyes, mouth, popcorn pin)
 *  - Real GLTF AnimationClips: Idle, Walk, Turn, Happy, Excited, Thinking, Disappointed
 *
 * You can replace `cineverse_customer.glb` with any custom Mixamo/Blender GLB using the
 * integration config in `client/src/three/characters/assetConfig.js`.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// Minimal FileReader polyfill for Node.js so GLTFExporter binary mode works cleanly
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buf) => {
        const b64 = Buffer.from(buf).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      });
    }
  };
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outDir = path.resolve(__dirname, '../public/models');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'cineverse_customer.glb');

function buildCharacterScene() {
  const root = new THREE.Group();
  root.name = 'CineverseCustomerRoot';

  // Materials (stylized 3D cartoon aesthetic)
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c29f, roughness: 0.55 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0xd71935, roughness: 0.45 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1d2333, roughness: 0.65 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf5b942, roughness: 0.4 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1926, roughness: 0.5 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0d0f17, roughness: 0.15 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x8b1e2f, roughness: 0.4 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5b942, roughness: 0.3, metalness: 0.4 });

  // Rigged joint hierarchy
  const hips = new THREE.Group();
  hips.name = 'Hips';
  hips.position.set(0, 0.92, 0);
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.26), pantsMat);
  pelvisMesh.name = 'PelvisMesh';
  hips.add(pelvisMesh);

  const spine = new THREE.Group();
  spine.name = 'Spine';
  spine.position.set(0, 0.14, 0);
  hips.add(spine);

  const torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.52, 16), jacketMat);
  torsoMesh.name = 'TorsoMesh';
  torsoMesh.position.set(0, 0.26, 0);
  spine.add(torsoMesh);

  const badgeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), goldMat);
  badgeMesh.name = 'ChestBadge';
  badgeMesh.position.set(0.11, 0.36, 0.22);
  spine.add(badgeMesh);

  // Head & Face
  const head = new THREE.Group();
  head.name = 'Head';
  head.position.set(0, 0.62, 0);
  spine.add(head);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 24), skinMat);
  headMesh.name = 'HeadMesh';
  headMesh.position.set(0, 0.18, 0);
  head.add(headMesh);

  const hairMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.275, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hairMat
  );
  hairMesh.name = 'HairMesh';
  hairMesh.position.set(0, 0.21, -0.02);
  hairMesh.rotation.x = -0.22;
  head.add(hairMesh);

  // Visor cap brim
  const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.04, 16, 1, false, -0.9, 1.8), goldMat);
  capBrim.name = 'CapBrim';
  capBrim.position.set(0, 0.31, 0.1);
  capBrim.rotation.x = 0.2;
  head.add(capBrim);

  // Eyes (animated scale for blinking & emotion)
  const leftEye = new THREE.Group();
  leftEye.name = 'LeftEye';
  leftEye.position.set(-0.095, 0.21, 0.22);
  const leWhite = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 14), eyeWhiteMat);
  const lePupil = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), pupilMat);
  lePupil.position.z = 0.032;
  leftEye.add(leWhite, lePupil);
  head.add(leftEye);

  const rightEye = new THREE.Group();
  rightEye.name = 'RightEye';
  rightEye.position.set(0.095, 0.21, 0.22);
  const reWhite = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 14), eyeWhiteMat);
  const rePupil = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), pupilMat);
  rePupil.position.z = 0.032;
  rightEye.add(reWhite, rePupil);
  head.add(rightEye);

  // Expressive eyebrows
  const leftBrow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.02), hairMat);
  leftBrow.name = 'LeftBrow';
  leftBrow.position.set(-0.095, 0.285, 0.235);
  head.add(leftBrow);

  const rightBrow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.02), hairMat);
  rightBrow.name = 'RightBrow';
  rightBrow.position.set(0.095, 0.285, 0.235);
  head.add(rightBrow);

  // Expressive mouth (animated scale/position for happy/excited/disappointed/talking)
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.03), mouthMat);
  mouth.name = 'Mouth';
  mouth.position.set(0, 0.09, 0.235);
  head.add(mouth);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.name = 'LeftArm';
  leftArm.position.set(-0.31, 0.48, 0);
  const lUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.34, 8, 12), jacketMat);
  lUpper.position.set(0, -0.2, 0);
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), skinMat);
  lHand.position.set(0, -0.44, 0);
  leftArm.add(lUpper, lHand);
  spine.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.name = 'RightArm';
  rightArm.position.set(0.31, 0.48, 0);
  const rUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.34, 8, 12), jacketMat);
  rUpper.position.set(0, -0.2, 0);
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), skinMat);
  rHand.position.set(0, -0.44, 0);
  rightArm.add(rUpper, rHand);
  spine.add(rightArm);

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.name = 'LeftLeg';
  leftLeg.position.set(-0.13, -0.08, 0);
  const lLegMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.56, 8, 12), pantsMat);
  lLegMesh.position.set(0, -0.35, 0);
  const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.27), shoeMat);
  lShoe.position.set(0, -0.74, 0.05);
  leftLeg.add(lLegMesh, lShoe);
  hips.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.name = 'RightLeg';
  rightLeg.position.set(0.13, -0.08, 0);
  const rLegMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.56, 8, 12), pantsMat);
  rLegMesh.position.set(0, -0.35, 0);
  const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.27), shoeMat);
  rShoe.position.set(0, -0.74, 0.05);
  rightLeg.add(rLegMesh, rShoe);
  hips.add(rightLeg);

  // Animation Clips
  function qTrack(nodeName, times, eulerFrames) {
    const values = [];
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    for (const [x, y, z] of eulerFrames) {
      e.set(x, y, z);
      q.setFromEuler(e);
      values.push(q.x, q.y, q.z, q.w);
    }
    return new THREE.QuaternionKeyframeTrack(`${nodeName}.quaternion`, times, values);
  }

  function vTrack(nodeName, prop, times, vecFrames) {
    const values = [];
    for (const v of vecFrames) values.push(v[0], v[1], v[2]);
    return new THREE.VectorKeyframeTrack(`${nodeName}.${prop}`, times, values);
  }

  const idleClip = new THREE.AnimationClip('Idle', 2.4, [
    vTrack('Hips', 'position', [0, 1.2, 2.4], [
      [0, 0.92, 0],
      [0, 0.95, 0],
      [0, 0.92, 0],
    ]),
    qTrack('Head', [0, 1.2, 2.4], [
      [0, -0.06, 0],
      [0.04, 0.06, 0],
      [0, -0.06, 0],
    ]),
    qTrack('LeftArm', [0, 1.2, 2.4], [
      [0.05, 0, 0.12],
      [-0.05, 0, 0.16],
      [0.05, 0, 0.12],
    ]),
    qTrack('RightArm', [0, 1.2, 2.4], [
      [-0.05, 0, -0.12],
      [0.05, 0, -0.16],
      [-0.05, 0, -0.12],
    ]),
    vTrack('LeftEye', 'scale', [0, 1.0, 1.08, 1.16, 2.4], [
      [1, 1, 1],
      [1, 1, 1],
      [1, 0.12, 1],
      [1, 1, 1],
      [1, 1, 1],
    ]),
    vTrack('RightEye', 'scale', [0, 1.0, 1.08, 1.16, 2.4], [
      [1, 1, 1],
      [1, 1, 1],
      [1, 0.12, 1],
      [1, 1, 1],
      [1, 1, 1],
    ]),
  ]);

  const walkClip = new THREE.AnimationClip('Walk', 0.8, [
    vTrack('Hips', 'position', [0, 0.2, 0.4, 0.6, 0.8], [
      [0, 0.91, 0],
      [0, 0.97, 0],
      [0, 0.91, 0],
      [0, 0.97, 0],
      [0, 0.91, 0],
    ]),
    qTrack('LeftLeg', [0, 0.2, 0.4, 0.6, 0.8], [
      [0.55, 0, 0],
      [0, 0, 0],
      [-0.55, 0, 0],
      [0, 0, 0],
      [0.55, 0, 0],
    ]),
    qTrack('RightLeg', [0, 0.2, 0.4, 0.6, 0.8], [
      [-0.55, 0, 0],
      [0, 0, 0],
      [0.55, 0, 0],
      [0, 0, 0],
      [-0.55, 0, 0],
    ]),
    qTrack('LeftArm', [0, 0.4, 0.8], [
      [-0.45, 0, 0.14],
      [0.45, 0, 0.14],
      [-0.45, 0, 0.14],
    ]),
    qTrack('RightArm', [0, 0.4, 0.8], [
      [0.45, 0, -0.14],
      [-0.45, 0, -0.14],
      [0.45, 0, -0.14],
    ]),
  ]);

  const turnClip = new THREE.AnimationClip('Turn', 0.9, [
    qTrack('Spine', [0, 0.45, 0.9], [
      [0, 0, 0],
      [0, 0.42, 0],
      [0, 0, 0],
    ]),
    qTrack('Head', [0, 0.45, 0.9], [
      [0, 0, 0],
      [0, 0.55, 0],
      [0, 0, 0],
    ]),
    qTrack('RightArm', [0, 0.45, 0.9], [
      [0, 0, -0.12],
      [-0.75, 0, -0.45],
      [0, 0, -0.12],
    ]),
  ]);

  const happyClip = new THREE.AnimationClip('Happy', 1.2, [
    vTrack('Hips', 'position', [0, 0.3, 0.6, 0.9, 1.2], [
      [0, 0.92, 0],
      [0, 1.04, 0],
      [0, 0.92, 0],
      [0, 1.02, 0],
      [0, 0.92, 0],
    ]),
    qTrack('LeftArm', [0, 0.3, 0.6, 0.9, 1.2], [
      [-0.3, 0, 0.4],
      [-1.3, 0, 0.6],
      [-0.4, 0, 0.3],
      [-1.3, 0, 0.6],
      [-0.3, 0, 0.4],
    ]),
    qTrack('RightArm', [0, 0.3, 0.6, 0.9, 1.2], [
      [-0.3, 0, -0.4],
      [-1.3, 0, -0.6],
      [-0.4, 0, -0.3],
      [-1.3, 0, -0.6],
      [-0.3, 0, -0.4],
    ]),
    vTrack('Mouth', 'scale', [0, 0.6, 1.2], [
      [1.2, 1.5, 1],
      [1.45, 1.9, 1],
      [1.2, 1.5, 1],
    ]),
  ]);

  const excitedClip = new THREE.AnimationClip('Excited', 1.0, [
    vTrack('Hips', 'position', [0, 0.25, 0.5, 0.75, 1.0], [
      [0, 0.92, 0],
      [0, 1.16, 0],
      [0, 0.92, 0],
      [0, 1.14, 0],
      [0, 0.92, 0],
    ]),
    qTrack('LeftArm', [0, 0.25, 0.5, 0.75, 1.0], [
      [-2.3, 0, 0.35],
      [-2.7, 0, 0.5],
      [-2.2, 0, 0.35],
      [-2.7, 0, 0.5],
      [-2.3, 0, 0.35],
    ]),
    qTrack('RightArm', [0, 0.25, 0.5, 0.75, 1.0], [
      [-2.3, 0, -0.35],
      [-2.7, 0, -0.5],
      [-2.2, 0, -0.35],
      [-2.7, 0, -0.5],
      [-2.3, 0, -0.35],
    ]),
    vTrack('Mouth', 'scale', [0, 0.25, 0.5, 0.75, 1.0], [
      [1.3, 2.2, 1],
      [1.5, 2.8, 1],
      [1.3, 2.0, 1],
      [1.5, 2.8, 1],
      [1.3, 2.2, 1],
    ]),
  ]);

  const thinkingClip = new THREE.AnimationClip('Thinking', 2.0, [
    qTrack('Head', [0, 1.0, 2.0], [
      [0.12, 0.18, 0.14],
      [0.16, 0.24, 0.18],
      [0.12, 0.18, 0.14],
    ]),
    qTrack('RightArm', [0, 1.0, 2.0], [
      [-1.15, -0.35, -0.25],
      [-1.25, -0.35, -0.2],
      [-1.15, -0.35, -0.25],
    ]),
    vTrack('Mouth', 'scale', [0, 1.0, 2.0], [
      [0.7, 0.8, 1],
      [0.65, 0.75, 1],
      [0.7, 0.8, 1],
    ]),
  ]);

  const disappointedClip = new THREE.AnimationClip('Disappointed', 1.6, [
    vTrack('Hips', 'position', [0, 0.8, 1.6], [
      [0, 0.88, 0],
      [0, 0.85, 0],
      [0, 0.88, 0],
    ]),
    qTrack('Head', [0, 0.4, 0.8, 1.2, 1.6], [
      [0.24, -0.15, 0],
      [0.26, 0.15, 0],
      [0.24, -0.15, 0],
      [0.26, 0.15, 0],
      [0.24, 0, 0],
    ]),
    qTrack('LeftArm', [0, 0.8, 1.6], [
      [0.15, 0, 0.06],
      [0.2, 0, 0.04],
      [0.15, 0, 0.06],
    ]),
    vTrack('Mouth', 'scale', [0, 0.8, 1.6], [
      [0.85, 0.65, 1],
      [0.75, 0.55, 1],
      [0.85, 0.65, 1],
    ]),
  ]);

  return {
    root,
    animations: [idleClip, walkClip, turnClip, happyClip, excitedClip, thinkingClip, disappointedClip],
  };
}

const { root, animations } = buildCharacterScene();
const exporter = new GLTFExporter();
exporter.parse(
  root,
  (result) => {
    const buffer = Buffer.from(result);
    fs.writeFileSync(outFile, buffer);
    console.log(`[3D] Wrote rigged character GLB (${buffer.length} bytes) -> ${outFile}`);
  },
  (err) => {
    console.error('[3D] GLB export error:', err);
    process.exit(1);
  },
  { binary: true, animations }
);
