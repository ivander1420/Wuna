import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {ChevronDown, ChevronUp, RotateCcw} from 'lucide-react';

interface Museum3DViewerProps {
  modelType: 'brass_vessel' | 'woven_headdress' | 'wooden_drum' | 'stone_tablet';
  title: string;
}

function createWoodGrainTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#6B4226';
  ctx.fillRect(0, 0, 512, 512);

  // Organic wood grain striations
  for (let i = 0; i < 180; i++) {
    const y = (i / 180) * 512;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(42,24,14,0.28)' : 'rgba(145,98,58,0.18)';
    ctx.lineWidth = 1.5 + Math.random() * 2.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + Math.sin(i * 0.4) * 14, 340, y - Math.cos(i * 0.3) * 12, 512, y);
    ctx.stroke();
  }

  // Carved decorative Muna geometric bands along the drum waist
  const bandPositions = [180, 332];
  for (const by of bandPositions) {
    ctx.fillStyle = '#3B2314';
    ctx.fillRect(0, by - 14, 512, 28);
    ctx.strokeStyle = '#E0B973';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, by - 12);
    ctx.lineTo(512, by - 12);
    ctx.moveTo(0, by + 12);
    ctx.lineTo(512, by + 12);
    ctx.stroke();
    for (let x = 0; x < 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, by);
      ctx.lineTo(x + 16, by - 9);
      ctx.lineTo(x + 32, by);
      ctx.lineTo(x + 16, by + 9);
      ctx.closePath();
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createParchmentTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  grad.addColorStop(0, '#F5EAD5');
  grad.addColorStop(0.75, '#E4CFA9');
  grad.addColorStop(1, '#BE9B6E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130,96,56,0.08)' : 'rgba(255,250,238,0.12)';
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createWovenTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  // Rich forest-green base with horizontal woven crimson & cocoa stripes
  ctx.fillStyle = '#1E4632';
  ctx.fillRect(0, 0, 512, 512);

  const stripes = [
    {y: 48, h: 36, color: '#7B3429'},
    {y: 192, h: 28, color: '#693B2A'},
    {y: 292, h: 28, color: '#693B2A'},
    {y: 428, h: 36, color: '#7B3429'},
  ];
  for (const s of stripes) {
    ctx.fillStyle = s.color;
    ctx.fillRect(0, s.y, 512, s.h);
  }

  // Fine cloth warp/weft grain
  for (let y = 0; y < 512; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(255,244,220,0.06)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, y, 512, 2);
  }
  for (let x = 0; x < 512; x += 6) {
    ctx.fillStyle = 'rgba(255,244,220,0.04)';
    ctx.fillRect(x, 0, 2, 512);
  }

  // Heritage gold geometric diamond motifs
  ctx.strokeStyle = '#E5BE71';
  ctx.lineWidth = 4;
  for (let i = -64; i < 576; i += 64) {
    for (let j = -64; j < 576; j += 64) {
      ctx.beginPath();
      ctx.moveTo(i, j - 22);
      ctx.lineTo(i + 22, j);
      ctx.lineTo(i, j + 22);
      ctx.lineTo(i - 22, j);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = '#FFF0C8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(i, j - 10);
      ctx.lineTo(i + 10, j);
      ctx.lineTo(i, j + 10);
      ctx.lineTo(i - 10, j);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = '#E5BE71';
      ctx.lineWidth = 4;
      ctx.fillStyle = '#D96B4F';
      ctx.beginPath();
      ctx.arc(i, j, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createHammeredBrassTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#8A8A8A';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 4 + Math.random() * 14;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(215,215,215,0.28)');
    g.addColorStop(1, 'rgba(90,90,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createKarstCaveTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Layered warm karst limestone wall
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#B9A489');
  bg.addColorStop(0.5, '#CEBB9F');
  bg.addColorStop(1, '#A99276');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(110,82,58,0.16)'
        : i % 3 === 1
        ? 'rgba(245,235,216,0.18)'
        : 'rgba(145,108,72,0.1)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 6 + Math.random() * 18, 3 + Math.random() * 10);
  }

  // Stylized ochre-red cave motifs inspired by Liang Kabori documentation
  ctx.strokeStyle = '#7D3220';
  ctx.fillStyle = 'rgba(125, 50, 32, 0.72)';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outrigger boat & rowers
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(95, 365);
  ctx.quadraticCurveTo(256, 415, 415, 355);
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(118, 385);
  ctx.quadraticCurveTo(256, 428, 392, 378);
  ctx.stroke();
  for (const px of [165, 225, 285, 345]) {
    ctx.beginPath();
    ctx.moveTo(px, 378);
    ctx.lineTo(px, 318);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, 308, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px - 14, 340);
    ctx.lineTo(px + 16, 330);
    ctx.stroke();
  }

  // Stylized deer/horse silhouette (upper-left)
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(165, 195, 42, 18, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(132, 188);
  ctx.lineTo(112, 152);
  ctx.lineTo(95, 155);
  ctx.stroke();
  // Legs & antlers
  ctx.beginPath();
  ctx.moveTo(136, 206);
  ctx.lineTo(130, 248);
  ctx.moveTo(152, 210);
  ctx.lineTo(158, 248);
  ctx.moveTo(185, 208);
  ctx.lineTo(182, 248);
  ctx.moveTo(200, 204);
  ctx.lineTo(212, 246);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(112, 152);
  ctx.lineTo(106, 128);
  ctx.moveTo(110, 140);
  ctx.lineTo(126, 126);
  ctx.stroke();

  // Hand stencil halo (upper-right)
  const handGrad = ctx.createRadialGradient(348, 178, 12, 348, 178, 66);
  handGrad.addColorStop(0, 'rgba(138,56,36,0.0)');
  handGrad.addColorStop(0.55, 'rgba(138,56,36,0.55)');
  handGrad.addColorStop(1, 'rgba(138,56,36,0.0)');
  ctx.fillStyle = handGrad;
  ctx.beginPath();
  ctx.arc(348, 178, 66, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#D4C2A8';
  ctx.beginPath();
  ctx.ellipse(348, 188, 18, 22, 0.1, 0, Math.PI * 2);
  ctx.fill();
  const fingerAngles = [-0.85, -0.35, 0, 0.3, 0.62];
  for (const ang of fingerAngles) {
    ctx.save();
    ctx.translate(348, 174);
    ctx.rotate(ang);
    ctx.fillRect(-4, -36, 8, 30);
    ctx.restore();
  }

  // Sun / diamond emblem
  ctx.strokeStyle = '#7D3220';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(256, 70);
  ctx.lineTo(292, 108);
  ctx.lineTo(256, 146);
  ctx.lineTo(220, 108);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 108, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#7D3220';
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function buildArtifactGroup(
  type: Museum3DViewerProps['modelType'],
  renderer: THREE.WebGLRenderer
): THREE.Group {
  const group = new THREE.Group();

  // Shared museum pedestal with stepped travertine & brass trim
  const plinthMat = new THREE.MeshStandardMaterial({color: 0xd9cfc0, roughness: 0.85, metalness: 0.04});
  const plinthBase = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 0.18, 48), plinthMat);
  plinthBase.position.y = 0.09;
  plinthBase.receiveShadow = true;
  group.add(plinthBase);

  const plinthStep = new THREE.Mesh(
    new THREE.CylinderGeometry(1.06, 1.12, 0.1, 48),
    new THREE.MeshStandardMaterial({color: 0xeee6d8, roughness: 0.72, metalness: 0.02})
  );
  plinthStep.position.y = 0.23;
  plinthStep.receiveShadow = true;
  group.add(plinthStep);

  const brassTrimMat = new THREE.MeshStandardMaterial({color: 0xc9a362, roughness: 0.28, metalness: 0.86});
  const plinthRing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.018, 14, 56), brassTrimMat);
  plinthRing.rotation.x = Math.PI / 2;
  plinthRing.position.y = 0.28;
  group.add(plinthRing);

  const artifact = new THREE.Group();
  artifact.position.y = 0.28;

  if (type === 'brass_vessel') {
    const bumpTex = createHammeredBrassTexture(renderer);
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: 0xc49c54,
      metalness: 0.9,
      roughness: 0.26,
      bumpMap: bumpTex,
      bumpScale: 0.012,
      anisotropy: 0.55,
    });
    const patinaMat = new THREE.MeshStandardMaterial({
      color: 0x5c4a32,
      metalness: 0.74,
      roughness: 0.52,
    });

    const points = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.38, 0),
      new THREE.Vector2(0.41, 0.06),
      new THREE.Vector2(0.29, 0.16),
      new THREE.Vector2(0.46, 0.34),
      new THREE.Vector2(0.58, 0.56),
      new THREE.Vector2(0.54, 0.84),
      new THREE.Vector2(0.26, 1.08),
      new THREE.Vector2(0.24, 1.24),
      new THREE.Vector2(0.32, 1.32),
      new THREE.Vector2(0.35, 1.38),
      new THREE.Vector2(0.26, 1.38),
      new THREE.Vector2(0.2, 1.08),
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(points, 56), brassMat);
    body.castShadow = true;
    artifact.add(body);

    // Ornamental relief rings along foot, belly, shoulder & neck
    for (const [y, r, tube] of [
      [0.06, 0.41, 0.02],
      [0.56, 0.585, 0.028],
      [0.82, 0.538, 0.022],
      [1.08, 0.265, 0.02],
    ]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 12, 48), patinaMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = y;
      artifact.add(band);
    }

    // Engraved shoulder studs
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), brassTrimMat);
      stud.position.set(Math.cos(a) * 0.555, 0.69, Math.sin(a) * 0.555);
      artifact.add(stud);
    }

    // Domed finial lid
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.245, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), brassMat);
    lid.position.y = 1.34;
    lid.castShadow = true;
    artifact.add(lid);
    const finialStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.065, 0.14, 16), patinaMat);
    finialStem.position.y = 1.62;
    artifact.add(finialStem);
    const finialTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), brassTrimMat);
    finialTip.position.y = 1.72;
    artifact.add(finialTip);

    // Gooseneck pouring spout with collar & lip
    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.46, 0.56, 0),
      new THREE.Vector3(0.76, 0.78, 0),
      new THREE.Vector3(0.84, 1.15, 0),
      new THREE.Vector3(0.92, 1.24, 0),
    ]);
    const spout = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 28, 0.052, 16, false), brassMat);
    spout.castShadow = true;
    artifact.add(spout);
    const spoutCollar = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.018, 10, 20), patinaMat);
    spoutCollar.position.set(0.54, 0.62, 0);
    spoutCollar.rotation.y = Math.PI / 2;
    spoutCollar.rotation.x = 0.6;
    artifact.add(spoutCollar);

    // Riveted S-scroll handle
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.26, 1.2, 0),
      new THREE.Vector3(-0.68, 1.24, 0),
      new THREE.Vector3(-0.82, 0.92, 0),
      new THREE.Vector3(-0.68, 0.66, 0),
      new THREE.Vector3(-0.52, 0.56, 0),
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 28, 0.038, 14, false), brassMat);
    handle.castShadow = true;
    artifact.add(handle);
    const rivetTop = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), patinaMat);
    rivetTop.position.set(-0.28, 1.2, 0);
    const rivetBot = rivetTop.clone();
    rivetBot.position.set(-0.52, 0.56, 0);
    artifact.add(rivetTop, rivetBot);
  } else if (type === 'woven_headdress') {
    const tex = createWovenTexture(renderer);
    const clothMat = new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.84,
      metalness: 0.06,
      sheen: 0.72,
      sheenColor: new THREE.Color(0xe5be71),
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({color: 0x452b1c, roughness: 0.62, metalness: 0.06});

    // Turned wooden display stand for kampurui
    const standFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.1, 32), darkWoodMat);
    standFoot.position.y = 0.05;
    const standPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.44, 24), darkWoodMat);
    standPole.position.y = 0.32;
    artifact.add(standFoot, standPole);

    const kampurui = new THREE.Group();
    kampurui.position.set(-0.14, 0.48, 0.05);

    // Base headband & folded pleats
    const baseBand = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.34, 44), clothMat);
    baseBand.position.y = 0.17;
    baseBand.castShadow = true;
    kampurui.add(baseBand);

    for (let i = 0; i < 3; i++) {
      const fold = new THREE.Mesh(new THREE.TorusGeometry(0.51 + i * 0.03, 0.12 - i * 0.015, 16, 44), clothMat);
      fold.rotation.x = Math.PI / 2;
      fold.position.y = 0.32 + i * 0.11;
      fold.rotation.z = i * 0.25;
      fold.castShadow = true;
      kampurui.add(fold);
    }

    // Iconic rising folded triangular crest
    const crestShape = new THREE.Shape();
    crestShape.moveTo(-0.48, 0);
    crestShape.quadraticCurveTo(-0.34, 0.72, 0, 1.04);
    crestShape.quadraticCurveTo(0.42, 0.76, 0.48, 0);
    crestShape.closePath();
    const crest = new THREE.Mesh(
      new THREE.ExtrudeGeometry(crestShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelSize: 0.04,
        bevelThickness: 0.04,
        bevelSegments: 5,
      }),
      clothMat
    );
    crest.position.set(0, 0.38, -0.07);
    crest.rotation.y = 0.22;
    crest.castShadow = true;
    kampurui.add(crest);

    // Gold braided trim & front crest brooch
    const rimBraid = new THREE.Mesh(new THREE.TorusGeometry(0.615, 0.022, 10, 44), brassTrimMat);
    rimBraid.rotation.x = Math.PI / 2;
    rimBraid.position.y = 0.06;
    kampurui.add(rimBraid);
    const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), brassTrimMat);
    brooch.position.set(0, 0.34, 0.56);
    brooch.scale.set(1.15, 0.9, 0.4);
    kampurui.add(brooch);
    artifact.add(kampurui);

    // Draped miniature woven bheta textile banner beside the kampurui
    const bannerBar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 16), darkWoodMat);
    bannerBar.position.set(0.68, 1.06, -0.18);
    bannerBar.rotation.z = Math.PI / 2;
    bannerBar.rotation.y = -0.35;
    artifact.add(bannerBar);

    const bannerPost = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 1.12, 16), darkWoodMat);
    bannerPost.position.set(0.68, 0.56, -0.2);
    artifact.add(bannerPost);

    const bannerGeo = new THREE.PlaneGeometry(0.5, 0.86, 12, 16);
    const pos = bannerGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const x = pos.getX(i);
      pos.setZ(i, Math.sin(y * 5.2 + x * 2) * 0.045);
    }
    bannerGeo.computeVertexNormals();
    const banner = new THREE.Mesh(bannerGeo, clothMat);
    banner.position.set(0.68, 0.62, -0.14);
    banner.rotation.y = -0.35;
    banner.castShadow = true;
    artifact.add(banner);
  } else if (type === 'wooden_drum') {
    const woodTex = createWoodGrainTexture(renderer);
    const skinTex = createParchmentTexture(renderer);
    const woodMat = new THREE.MeshStandardMaterial({map: woodTex, roughness: 0.6, metalness: 0.04});
    const darkWoodMat = new THREE.MeshStandardMaterial({color: 0x3b2415, roughness: 0.72, metalness: 0.05});
    const skinMat = new THREE.MeshStandardMaterial({map: skinTex, roughness: 0.84, metalness: 0.0});
    const ropeMat = new THREE.MeshStandardMaterial({color: 0xb69464, roughness: 0.88, metalness: 0.0});

    // Barrel-shaped Ganda Muna drum body
    const pts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.36, 0),
      new THREE.Vector2(0.42, 0.24),
      new THREE.Vector2(0.48, 0.64),
      new THREE.Vector2(0.44, 1.08),
      new THREE.Vector2(0.35, 1.38),
      new THREE.Vector2(0.01, 1.38),
    ];
    const shell = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), woodMat);
    shell.rotation.z = Math.PI / 2;
    shell.position.set(0.68, 0.56, -0.06);
    shell.castShadow = true;
    artifact.add(shell);

    // Dual taut parchment drumheads + rattan rim hoops
    for (const [x, r] of [
      [0.68, 0.36],
      [-0.68, 0.37],
    ]) {
      const head = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.035, 36), skinMat);
      head.rotation.z = Math.PI / 2;
      head.position.set(x, 0.56, -0.06);
      artifact.add(head);

      const hoop = new THREE.Mesh(new THREE.TorusGeometry(r + 0.015, 0.032, 12, 36), darkWoodMat);
      hoop.rotation.y = Math.PI / 2;
      hoop.position.set(x, 0.56, -0.06);
      hoop.castShadow = true;
      artifact.add(hoop);
    }

    // Crisp zig-zag rattan tension ropes + tuning wedges
    const ropeCount = 12;
    for (let i = 0; i < ropeCount; i++) {
      const a1 = (i / ropeCount) * Math.PI * 2;
      const a2 = ((i + 0.5) / ropeCount) * Math.PI * 2;
      const a3 = ((i + 1) / ropeCount) * Math.PI * 2;

      const p1 = new THREE.Vector3(-0.66, 0.56 + Math.sin(a1) * 0.385, -0.06 + Math.cos(a1) * 0.385);
      const p2 = new THREE.Vector3(0.66, 0.56 + Math.sin(a2) * 0.375, -0.06 + Math.cos(a2) * 0.375);
      const p3 = new THREE.Vector3(-0.66, 0.56 + Math.sin(a3) * 0.385, -0.06 + Math.cos(a3) * 0.385);

      artifact.add(
        new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p1, p2), 2, 0.014, 8, false), ropeMat),
        new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p2, p3), 2, 0.014, 8, false), ropeMat)
      );

      // Wooden tuning peg wedge at center belt
      if (i % 2 === 0) {
        const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.14, 8), darkWoodMat);
        peg.position.set(0, 0.56 + Math.sin(a2) * 0.465, -0.06 + Math.cos(a2) * 0.465);
        peg.rotation.z = Math.PI / 2;
        artifact.add(peg);
      }
    }

    // Carved wooden cradle stand with cross-beam
    const standL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.62), darkWoodMat);
    standL.position.set(-0.36, 0.14, -0.06);
    const standR = standL.clone();
    standR.position.x = 0.36;
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.12), darkWoodMat);
    crossBeam.position.set(0, 0.09, -0.06);
    artifact.add(standL, standR, crossBeam);

    // Pair of curved wooden drumsticks resting cleanly beside the drum
    const tipMat = new THREE.MeshStandardMaterial({color: 0xe9d8bc, roughness: 0.78});
    for (let s = 0; s < 2; s++) {
      const stick = new THREE.Group();
      const shaftCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.34, 0.025, 0),
        new THREE.Vector3(0, 0.03, 0.02),
        new THREE.Vector3(0.32, 0.035, 0),
      ]);
      const shaft = new THREE.Mesh(new THREE.TubeGeometry(shaftCurve, 16, 0.018, 10, false), darkWoodMat);
      shaft.castShadow = true;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), tipMat);
      tip.position.set(0.34, 0.036, 0);
      stick.add(shaft, tip);
      stick.position.set(s === 0 ? -0.1 : 0.12, 0.0, 0.52 + s * 0.12);
      stick.rotation.y = s === 0 ? 0.22 : -0.18;
      artifact.add(stick);
    }
  } else {
    // Sculpted irregular karst limestone panel (Liang Kabori rock art)
    const tex = createKarstCaveTexture(renderer);
    const faceMat = new THREE.MeshStandardMaterial({map: tex, roughness: 0.92, metalness: 0.02});
    const sideMat = new THREE.MeshStandardMaterial({color: 0x9b8970, roughness: 0.95, metalness: 0.01});

    const rockShape = new THREE.Shape();
    rockShape.moveTo(-0.62, 0);
    rockShape.lineTo(0.64, 0);
    rockShape.quadraticCurveTo(0.76, 0.55, 0.62, 1.15);
    rockShape.quadraticCurveTo(0.42, 1.56, -0.04, 1.62);
    rockShape.quadraticCurveTo(-0.56, 1.52, -0.7, 1.02);
    rockShape.quadraticCurveTo(-0.78, 0.45, -0.62, 0);

    const backingGeo = new THREE.ExtrudeGeometry(rockShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 4,
    });
    const rockBody = new THREE.Mesh(backingGeo, sideMat);
    rockBody.position.set(0, 0.08, -0.13);
    rockBody.castShadow = true;
    artifact.add(rockBody);

    // Recessed painted limestone face plate
    const artPlate = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.24, 0.04), faceMat);
    artPlate.position.set(0, 0.78, 0.17);
    artPlate.receiveShadow = true;
    artifact.add(artPlate);

    // Secondary subtle ledge stone beside slab
    const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 1), sideMat);
    pebble.scale.set(1.4, 0.55, 1.0);
    pebble.position.set(0.68, 0.09, 0.28);
    artifact.add(pebble);

    // Conservation iron display stanchions
    const ironMat = new THREE.MeshStandardMaterial({color: 0x363a36, roughness: 0.42, metalness: 0.88});
    for (const sx of [-0.46, 0.46]) {
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.44), ironMat);
      clamp.position.set(sx, 0.11, 0);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 10), ironMat);
      pin.position.set(sx, 0.22, 0.2);
      artifact.add(clamp, pin);
    }
  }

  group.add(artifact);
  return group;
}

export const Museum3DViewer: React.FC<Museum3DViewerProps> = ({modelType, title}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [lightingMode, setLightingMode] = useState<'gallery' | 'warm'>('gallery');
  const [resetSignal, setResetSignal] = useState(0);

  const controlsRef = useRef<OrbitControls | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x211b17);
    scene.fog = new THREE.Fog(0x211b17, 7, 16);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(2.5, 2.05, 3.6);

    const renderer = new THREE.WebGLRenderer({antialias: !isSoftwareGl, powerPreference: 'high-performance'});
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xf3e8d8, 0x3b2c22, 0.8);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1dc, 2.3);
    key.position.set(3.5, 5.2, 4.0);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 15;
    key.shadow.camera.left = -2.5;
    key.shadow.camera.right = 2.5;
    key.shadow.camera.top = 2.5;
    key.shadow.camera.bottom = -2.5;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    scene.add(key);
    keyLightRef.current = key;

    const rim = new THREE.DirectionalLight(0x98da8b, 0.95);
    rim.position.set(-4, 2.6, -3.4);
    scene.add(rim);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(6, 64),
      new THREE.MeshStandardMaterial({color: 0x261f1a, roughness: 0.96, metalness: 0.02})
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const modelGroup = buildArtifactGroup(modelType, renderer);
    scene.add(modelGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.9, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.9;
    controls.maxDistance = 6.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controlsRef.current = controls;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };
    requestRenderRef.current = requestRender;

    controls.addEventListener('change', requestRender);
    requestRender();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
    };
  }, [modelType]);

  useEffect(() => {
    if (keyLightRef.current) {
      keyLightRef.current.color.setHex(lightingMode === 'warm' ? 0xffd79e : 0xfff1dc);
      keyLightRef.current.intensity = lightingMode === 'warm' ? 2.6 : 2.3;
      requestRenderRef.current?.();
    }
  }, [lightingMode]);

  useEffect(() => {
    if (resetSignal > 0 && controlsRef.current) {
      controlsRef.current.object.position.set(2.5, 2.05, 3.6);
      controlsRef.current.target.set(0, 0.9, 0);
      controlsRef.current.update();
      requestRenderRef.current?.();
    }
  }, [resetSignal]);

  return (
    <div className="relative rounded-[32px] overflow-hidden bg-[#211b17] h-[380px] sm:h-[460px] w-full shadow-xl border border-white/15">
      <div ref={mountRef} className="w-full h-full" />

      {/* Solid translucent caption overlay (no backdrop-filter over WebGL) */}
      <div
        className="pointer-events-none absolute top-4 left-4 px-3.5 py-2 rounded-2xl text-[#FFF6EB]"
        style={{backgroundColor: 'rgba(28, 22, 18, 0.8)'}}
      >
        <p className="text-[11px] text-[#E5BE71] font-semibold">Koleksi 3D Interaktif</p>
        <p className="text-xs font-bold">{title}</p>
      </div>

      {/* Collapsible control dock */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 max-w-[92%]">
        <button
          onClick={() => setDockOpen((v) => !v)}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold text-[#FFF6EB] cursor-pointer"
          style={{backgroundColor: 'rgba(28, 22, 18, 0.84)'}}
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Sembunyikan' : 'Kontrol 3D'}
        </button>
        {dockOpen && (
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-2xl text-xs text-[#FFF6EB] border border-white/10"
            style={{backgroundColor: 'rgba(28, 22, 18, 0.9)'}}
          >
            <button
              onClick={() => setLightingMode('gallery')}
              className={`px-3 py-1.5 rounded-xl cursor-pointer whitespace-nowrap font-semibold transition ${
                lightingMode === 'gallery' ? 'bg-[#FFF6EB] text-[#2C211C]' : 'hover:bg-white/10'
              }`}
            >
              Galeri
            </button>
            <button
              onClick={() => setLightingMode('warm')}
              className={`px-3 py-1.5 rounded-xl cursor-pointer whitespace-nowrap font-semibold transition ${
                lightingMode === 'warm' ? 'bg-[#E5BE71] text-[#2C211C]' : 'hover:bg-white/10'
              }`}
            >
              Hangat
            </button>
            <button
              onClick={() => setResetSignal((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-white/10 cursor-pointer whitespace-nowrap font-semibold"
              title="Reset sudut kamera"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
