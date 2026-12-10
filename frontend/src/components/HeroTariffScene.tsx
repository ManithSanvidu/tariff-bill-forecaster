"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

const LOOP_DURATION = 12.0; // seconds

interface DisposableResource {
  dispose: () => void;
}

function createLabelTexture(
  text: string,
  bgColor: string,
  textColor: string,
  borderColor?: string,
  width = 256,
  height = 128,
  fontSize = 52
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = bgColor;
    const r = 24;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(width - r, 0);
    ctx.quadraticCurveTo(width, 0, width, r);
    ctx.lineTo(width, height - r);
    ctx.quadraticCurveTo(width, height, width - r, height);
    ctx.lineTo(r, height);
    ctx.quadraticCurveTo(0, height, 0, height - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    ctx.fill();

    if (borderColor) {
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    ctx.fillStyle = textColor;
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, width / 2, height / 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function drawBillCard(
  ctx: CanvasRenderingContext2D,
  title: string,
  amountRs: number,
  units: number,
  unitLabel: string,
  progress: number,
  accentColor: string,
  width: number,
  height: number
): void {
  ctx.clearRect(0, 0, width, height);

  // Card background
  ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
  const r = 24;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(width - r, 0);
  ctx.quadraticCurveTo(width, 0, width, r);
  ctx.lineTo(width, height - r);
  ctx.quadraticCurveTo(width, height, width - r, height);
  ctx.lineTo(r, height);
  ctx.quadraticCurveTo(0, height, 0, height - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();
  ctx.fill();

  // Subtle border
  ctx.strokeStyle = "rgba(21, 21, 21, 0.12)";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Accent dot
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(36, 38, 9, 0, Math.PI * 2);
  ctx.fill();

  // Title
  ctx.fillStyle = "#555753";
  ctx.font = "600 26px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 56, 39);

  // Unit badge on top-right
  const unitText = `${Math.round(units)} ${unitLabel}`;
  ctx.font = "700 24px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "right";
  ctx.fillStyle = accentColor;
  ctx.fillText(unitText, width - 26, 39);

  // Amount in Rs
  ctx.textAlign = "left";
  ctx.fillStyle = "#151515";
  ctx.font = "700 42px system-ui, -apple-system, sans-serif";
  ctx.fillText(`Rs ${Math.round(amountRs).toLocaleString("en-US")}`, 26, 92);

  // Mini unit progress bar at bottom
  const barX = 26;
  const barY = 128;
  const barW = width - 52;
  const barH = 10;
  ctx.fillStyle = "rgba(21, 21, 21, 0.08)";
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 5);
  ctx.fill();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(barX, barY, Math.max(8, barW * Math.min(1, progress)), barH, 5);
  ctx.fill();
}

export default function HeroTariffScene() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const disposables: DisposableResource[] = [];
    const track = <T extends DisposableResource>(res: T): T => {
      disposables.push(res);
      return res;
    };

    const initialW = container.clientWidth || 560;
    const initialH = container.clientHeight || 520;

    // Scene & low-FOV isometric-style camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, initialW / initialH, 0.1, 100);
    const baseCamPos = new THREE.Vector3(7.2, 5.4, 9.2);
    camera.position.copy(baseCamPos);
    camera.lookAt(0.4, 0.9, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initialW, initialH);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Soft lighting: Ambient + 1 Directional
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.4);
    dirLight.position.set(6, 10, 7);
    scene.add(dirLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Soft circular platform
    const platformGeo = track(new THREE.CylinderGeometry(3.8, 3.9, 0.16, 48));
    const platformMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xe7e6e0,
        roughness: 0.85,
        metalness: 0.05,
        transparent: true,
        opacity: 1,
      })
    );
    const platform = new THREE.Mesh(platformGeo, platformMat);
    platform.position.set(0.2, -0.08, 0);
    rootGroup.add(platform);

    // 2. Low-poly Sri Lankan house on the left of the platform
    const houseGroup = new THREE.Group();
    houseGroup.position.set(-1.95, 0, -0.2);
    rootGroup.add(houseGroup);

    const wallGeo = track(new THREE.BoxGeometry(1.5, 1.1, 1.4));
    const wallMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf4f3ee,
        roughness: 0.7,
        transparent: true,
        opacity: 1,
      })
    );
    const walls = new THREE.Mesh(wallGeo, wallMat);
    walls.position.y = 0.55;
    houseGroup.add(walls);

    // Pitched roof (4-sided cone)
    const roofGeo = track(new THREE.ConeGeometry(1.22, 0.75, 4));
    const roofMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0f766e, // teal primary
        roughness: 0.6,
        transparent: true,
        opacity: 1,
      })
    );
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 1.47;
    roof.rotation.y = Math.PI / 4;
    houseGroup.add(roof);

    // Door
    const doorGeo = track(new THREE.BoxGeometry(0.32, 0.58, 0.06));
    const doorMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.7,
        transparent: true,
        opacity: 1,
      })
    );
    const door = new THREE.Mesh(doorGeo, doorMat);
    door.position.set(0, 0.29, 0.71);
    houseGroup.add(door);

    // Wall-mounted Electricity Meter (amber, "kWh")
    const elecMeterGeo = track(new THREE.BoxGeometry(0.24, 0.3, 0.1));
    const elecMeterMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xe7a62b,
        roughness: 0.35,
        transparent: true,
        opacity: 1,
      })
    );
    const elecMeter = new THREE.Mesh(elecMeterGeo, elecMeterMat);
    elecMeter.position.set(0.78, 0.7, 0.3);
    houseGroup.add(elecMeter);

    const kwhTex = track(
      createLabelTexture("kWh", "#FEF3C7", "#B45309", "#F59E0B", 160, 80, 44)
    );
    const kwhMat = track(
      new THREE.SpriteMaterial({ map: kwhTex, transparent: true, opacity: 1 })
    );
    const kwhSprite = new THREE.Sprite(kwhMat);
    kwhSprite.position.set(0.95, 1.02, 0.35);
    kwhSprite.scale.set(0.55, 0.28, 1);
    houseGroup.add(kwhSprite);

    // Wall-mounted Water Meter (blue, "m³")
    const waterMeterGeo = track(new THREE.BoxGeometry(0.24, 0.3, 0.1));
    const waterMeterMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        roughness: 0.35,
        transparent: true,
        opacity: 1,
      })
    );
    const waterMeter = new THREE.Mesh(waterMeterGeo, waterMeterMat);
    waterMeter.position.set(0.78, 0.7, -0.3);
    houseGroup.add(waterMeter);

    const m3Tex = track(
      createLabelTexture("m³", "#DBEAFE", "#1D4ED8", "#3B82F6", 160, 80, 44)
    );
    const m3Mat = track(
      new THREE.SpriteMaterial({ map: m3Tex, transparent: true, opacity: 1 })
    );
    const m3Sprite = new THREE.Sprite(m3Mat);
    m3Sprite.position.set(0.95, 1.02, -0.35);
    m3Sprite.scale.set(0.55, 0.28, 1);
    houseGroup.add(m3Sprite);

    // 3. 3-Slab Tariff Staircase rising left to right (Green -> Amber -> Red)
    const slabConfigs = [
      { x: -0.25, h: 0.55, color: 0x10b981 }, // Slab 1: Low (green)
      { x: 0.95, h: 1.15, color: 0xf59e0b },  // Slab 2: Mid (amber)
      { x: 2.15, h: 1.95, color: 0xef4444 },  // Slab 3: Costly (red)
    ];

    const fadeableMaterials: Array<{
      mat: THREE.Material;
      baseOpacity: number;
    }> = [
      { mat: platformMat, baseOpacity: 1 },
      { mat: wallMat, baseOpacity: 1 },
      { mat: roofMat, baseOpacity: 1 },
      { mat: doorMat, baseOpacity: 1 },
      { mat: elecMeterMat, baseOpacity: 1 },
      { mat: kwhMat, baseOpacity: 1 },
      { mat: waterMeterMat, baseOpacity: 1 },
      { mat: m3Mat, baseOpacity: 1 },
    ];

    slabConfigs.forEach((cfg) => {
      const geo = track(new THREE.BoxGeometry(1.12, cfg.h, 1.5));
      const mat = track(
        new THREE.MeshStandardMaterial({
          color: cfg.color,
          transparent: true,
          opacity: 0.32,
          roughness: 0.35,
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(cfg.x, cfg.h / 2, 0);
      rootGroup.add(mesh);
      fadeableMaterials.push({ mat, baseOpacity: 0.32 });
    });

    // Thin glowing boundary lines between slabs
    const boundary1Points = [
      new THREE.Vector3(0.35, 0, -0.78),
      new THREE.Vector3(0.35, 1.35, -0.78),
      new THREE.Vector3(0.35, 1.35, 0.78),
      new THREE.Vector3(0.35, 0, 0.78),
    ];
    const boundary1Geo = track(
      new THREE.BufferGeometry().setFromPoints(boundary1Points)
    );
    const boundary1Mat = track(
      new THREE.LineBasicMaterial({
        color: 0x14b8a6,
        transparent: true,
        opacity: 0.65,
      })
    );
    rootGroup.add(new THREE.Line(boundary1Geo, boundary1Mat));
    fadeableMaterials.push({ mat: boundary1Mat, baseOpacity: 0.65 });

    // Boundary 2 (Slab 2 -> Slab 3): tints red on alert
    const boundary2Points = [
      new THREE.Vector3(1.55, 0, -0.78),
      new THREE.Vector3(1.55, 2.15, -0.78),
      new THREE.Vector3(1.55, 2.15, 0.78),
      new THREE.Vector3(1.55, 0, 0.78),
    ];
    const boundary2Geo = track(
      new THREE.BufferGeometry().setFromPoints(boundary2Points)
    );
    const boundary2Mat = track(
      new THREE.LineBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.75,
      })
    );
    rootGroup.add(new THREE.Line(boundary2Geo, boundary2Mat));
    fadeableMaterials.push({ mat: boundary2Mat, baseOpacity: 0.75 });

    // 4. Sparse glowing reading markers (5 spheres) + solid connecting line
    const readingPositions = [
      new THREE.Vector3(-0.65, 0.62, 0.2),
      new THREE.Vector3(-0.15, 0.74, -0.1),
      new THREE.Vector3(0.3, 0.95, 0.15),
      new THREE.Vector3(0.75, 1.24, -0.05),
      new THREE.Vector3(1.12, 1.44, 0.1),
    ];

    const markerGeo = track(new THREE.SphereGeometry(0.085, 18, 18));
    const markerMeshes: THREE.Mesh[] = [];
    const markerMats: THREE.MeshStandardMaterial[] = [];

    readingPositions.forEach((pos) => {
      const mMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x14b8a6,
          emissive: 0x0d9488,
          emissiveIntensity: 0.7,
          transparent: true,
          opacity: 0,
        })
      );
      const m = new THREE.Mesh(markerGeo, mMat);
      m.position.copy(pos);
      m.scale.setScalar(0.001);
      rootGroup.add(m);
      markerMeshes.push(m);
      markerMats.push(mMat);
    });

    const solidLineGeo = track(
      new THREE.BufferGeometry().setFromPoints(readingPositions)
    );
    const solidLineMat = track(
      new THREE.LineBasicMaterial({
        color: 0x0f766e,
        transparent: true,
        opacity: 0.95,
      })
    );
    const solidLine = new THREE.Line(solidLineGeo, solidLineMat);
    solidLineGeo.setDrawRange(0, 0);
    rootGroup.add(solidLine);

    // 5. Dashed forecast curve from last reading through Slab 2 -> Slab 3 boundary
    const forecastCurve = new THREE.CatmullRomCurve3([
      readingPositions[4],
      new THREE.Vector3(1.38, 1.62, 0.05),
      new THREE.Vector3(1.55, 1.76, 0.0), // Crossing point at Slab 2->3 boundary
      new THREE.Vector3(2.05, 2.08, -0.05),
      new THREE.Vector3(2.55, 2.28, 0.0), // Month-end position
    ]);
    const forecastPoints = forecastCurve.getPoints(40);
    const forecastGeo = track(
      new THREE.BufferGeometry().setFromPoints(forecastPoints)
    );
    const forecastLine = new THREE.Line(
      forecastGeo,
      track(
        new THREE.LineDashedMaterial({
          color: 0xf59e0b,
          dashSize: 0.14,
          gapSize: 0.08,
          transparent: true,
          opacity: 0.95,
        })
      )
    );
    forecastLine.computeLineDistances();
    forecastGeo.setDrawRange(0, 0);
    rootGroup.add(forecastLine);
    const forecastMat = forecastLine.material as THREE.LineDashedMaterial;

    // 6. Warning ring (Torus) + "!" sprite at the Slab 2 -> Slab 3 crossing point
    const crossingPoint = new THREE.Vector3(1.55, 1.76, 0.0);
    const torusGeo = track(new THREE.TorusGeometry(0.24, 0.03, 12, 32));
    const torusMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0,
      })
    );
    const warningRing = new THREE.Mesh(torusGeo, torusMat);
    warningRing.position.copy(crossingPoint);
    warningRing.rotation.y = Math.PI / 2;
    rootGroup.add(warningRing);

    const alertTex = track(
      createLabelTexture("!", "#FEE2E2", "#DC2626", "#EF4444", 128, 128, 72)
    );
    const alertSpriteMat = track(
      new THREE.SpriteMaterial({
        map: alertTex,
        transparent: true,
        opacity: 0,
      })
    );
    const alertSprite = new THREE.Sprite(alertSpriteMat);
    alertSprite.position.set(crossingPoint.x, crossingPoint.y + 0.42, crossingPoint.z);
    alertSprite.scale.set(0.36, 0.36, 1);
    rootGroup.add(alertSprite);

    // 7. Two floating bill cards ("Electricity" and "Water") with Rs count-up
    const elecCanvas = document.createElement("canvas");
    elecCanvas.width = 360;
    elecCanvas.height = 150;
    const elecCtx = elecCanvas.getContext("2d");
    const elecCardTex = track(new THREE.CanvasTexture(elecCanvas));
    const elecCardMat = track(
      new THREE.SpriteMaterial({
        map: elecCardTex,
        transparent: true,
        opacity: 1,
      })
    );
    const elecCard = new THREE.Sprite(elecCardMat);
    elecCard.position.set(-0.3, 2.85, 0.2);
    elecCard.scale.set(1.85, 0.77, 1);
    rootGroup.add(elecCard);

    const waterCanvas = document.createElement("canvas");
    waterCanvas.width = 360;
    waterCanvas.height = 150;
    const waterCtx = waterCanvas.getContext("2d");
    const waterCardTex = track(new THREE.CanvasTexture(waterCanvas));
    const waterCardMat = track(
      new THREE.SpriteMaterial({
        map: waterCardTex,
        transparent: true,
        opacity: 1,
      })
    );
    const waterCard = new THREE.Sprite(waterCardMat);
    waterCard.position.set(1.85, 2.85, -0.15);
    waterCard.scale.set(1.85, 0.77, 1);
    rootGroup.add(waterCard);

    // Mouse parallax state
    let targetMouseX = 0;
    let targetMouseY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      targetMouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetMouseY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove);

    // Pause control: visibility & IntersectionObserver
    let isTabVisible = !document.hidden;
    let isInView = true;
    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]) {
          isInView = entries[0].isIntersecting;
        }
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    // ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          renderer.setSize(width, height);
        }
      }
    });
    resizeObserver.observe(container);

    // Reduced motion check
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const applySceneState = (cycleTime: number, elapsed: number) => {
      // Fade out in last 1.5s of the 12s loop, fade in during first 0.6s
      let globalAlpha = 1;
      if (cycleTime < 0.6) {
        globalAlpha = cycleTime / 0.6;
      } else if (cycleTime > LOOP_DURATION - 1.5) {
        globalAlpha = Math.max(0, (LOOP_DURATION - cycleTime) / 1.5);
      }

      fadeableMaterials.forEach(({ mat, baseOpacity }) => {
        mat.opacity = baseOpacity * globalAlpha;
      });
      elecCardMat.opacity = globalAlpha;
      waterCardMat.opacity = globalAlpha;

      // Sparse readings appear one by one between t=0.6s and t=4.2s
      markerMeshes.forEach((m, idx) => {
        const startT = 0.6 + idx * 0.75;
        const p = Math.min(1, Math.max(0, (cycleTime - startT) / 0.45));
        const scale = p > 0 ? 0.4 + 0.6 * p : 0.001;
        m.scale.setScalar(scale);
        markerMats[idx].opacity = p * globalAlpha;
      });

      // Solid line connects appeared readings
      const readingProgress = Math.min(
        1,
        Math.max(0, (cycleTime - 0.8) / 3.4)
      );
      solidLineGeo.setDrawRange(
        0,
        Math.floor(readingProgress * readingPositions.length)
      );
      solidLineMat.opacity = 0.95 * globalAlpha;

      // Dashed forecast draws from t=4.2s to t=7.8s
      const forecastProgress = Math.min(
        1,
        Math.max(0, (cycleTime - 4.2) / 3.6)
      );
      forecastGeo.setDrawRange(
        0,
        Math.floor(forecastProgress * forecastPoints.length)
      );
      forecastMat.opacity = 0.95 * globalAlpha;

      // Warning ring + "!" sprite + red boundary tint from t=5.6s onward
      const alertActive = cycleTime >= 5.6;
      if (alertActive) {
        const alertAge = cycleTime - 5.6;
        const pulse = 1 + 0.25 * Math.sin(alertAge * 5.0);
        warningRing.scale.setScalar(pulse);
        torusMat.opacity = 0.85 * globalAlpha;
        alertSpriteMat.opacity = globalAlpha;
        boundary2Mat.color.setHex(0xef4444);
      } else {
        torusMat.opacity = 0;
        alertSpriteMat.opacity = 0;
        boundary2Mat.color.setHex(0xf59e0b);
      }

      // Bill cards count up as forecast draws (t=1.0s to t=7.8s)
      const billProgress = Math.min(1, Math.max(0, (cycleTime - 1.0) / 6.8));
      const easedBill = 1 - Math.pow(1 - billProgress, 2);
      const elecUnits = 112 * easedBill;
      const elecColor =
        elecUnits > 90 ? "#EF4444" : elecUnits > 60 ? "#F59E0B" : "#10B981";
      if (elecCtx) {
        drawBillCard(
          elecCtx,
          "Electricity",
          4850 * easedBill,
          elecUnits,
          "kWh",
          easedBill,
          elecColor,
          360,
          150
        );
        elecCardTex.needsUpdate = true;
      }
      if (waterCtx) {
        drawBillCard(
          waterCtx,
          "Water",
          1420 * easedBill,
          18 * easedBill,
          "m³",
          easedBill * 0.65,
          "#3B82F6",
          360,
          150
        );
        waterCardTex.needsUpdate = true;
      }

      // Gentle floating bob on the two bill cards
      elecCard.position.y = 2.85 + Math.sin(elapsed * 1.6) * 0.06;
      waterCard.position.y = 2.85 + Math.sin(elapsed * 1.6 + 1.4) * 0.06;

      // Gentle ±12° auto-orbit + subtle mouse parallax
      const orbitAngle = Math.sin(elapsed * 0.35) * 0.21; // ~±12°
      rootGroup.rotation.y = orbitAngle + targetMouseX * 0.08;
      rootGroup.rotation.x = targetMouseY * 0.04;
    };

    if (prefersReducedMotion) {
      // Static frame showing the final alert state
      applySceneState(8.5, 0);
      renderer.render(scene, camera);
    }

    let animId = 0;
    const clock = new THREE.Clock();
    let accumulatedTime = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.1);
      if (!isTabVisible || !isInView || prefersReducedMotion) {
        return;
      }
      accumulatedTime += delta;
      const cycleTime = accumulatedTime % LOOP_DURATION;
      applySceneState(cycleTime, accumulatedTime);
      renderer.render(scene, camera);
    };

    if (!prefersReducedMotion) {
      animate();
    }

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      disposables.forEach((res) => res.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="hidden md:block h-[420px] lg:h-[520px] w-full select-none"
    />
  );
}
