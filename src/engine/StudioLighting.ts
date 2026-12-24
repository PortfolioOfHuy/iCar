import * as THREE from 'three';

/**
 * Bản đồ môi trường Studio Tán Sáng Đều 360° (Uniform Automotive Light Tent):
 * - Cân bằng độ sáng giữa trần (Nắp Capo) và vách ngang (Cửa Xe / Thân Xe)
 *   để 3 vùng sơn hiển thị ĐỒNG MÀU TUYỆT ĐỐI, KHÔNG BỊ CHÁY SÁNG và KHÔNG BỊ TỐI VÙNG CỬA.
 * - Dùng các dải softbox mềm kiểm soát độ chói để giữ phản xạ Clearcoat chân thực.
 */
export function createUniformShowroomEnvironmentTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 1024;
  const envCanvas = document.createElement('canvas');
  envCanvas.width = W;
  envCanvas.height = H;
  const ectx = envCanvas.getContext('2d');

  if (ectx) {
    // Smooth, balanced neutral studio light-tent (no blown-out pure white ceiling, no harsh dark band!)
    const g = ectx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0.0, '#8d929b');
    g.addColorStop(0.22, '#9ba0a9');
    g.addColorStop(0.42, '#a8adb6');
    g.addColorStop(0.5, '#b6bbc4');
    g.addColorStop(0.56, '#8e939c');
    g.addColorStop(0.78, '#777c85');
    g.addColorStop(1.0, '#626770');
    ectx.fillStyle = g;
    ectx.fillRect(0, 0, W, H);

    const drawControlledSoftbox = (
      cx: number,
      cy: number,
      rw: number,
      rh: number,
      peakAlpha: number
    ) => {
      ectx.save();
      ectx.translate(cx, cy);
      ectx.scale(rw, rh);
      const rg = ectx.createRadialGradient(0, 0, 0.12, 0, 0, 1.0);
      rg.addColorStop(0.0, `rgba(255, 255, 255, ${peakAlpha})`);
      rg.addColorStop(0.55, `rgba(248, 250, 253, ${peakAlpha * 0.65})`);
      rg.addColorStop(0.85, `rgba(240, 243, 248, ${peakAlpha * 0.2})`);
      rg.addColorStop(1.0, 'rgba(240, 243, 248, 0)');
      ectx.fillStyle = rg;
      ectx.beginPath();
      ectx.arc(0, 0, 1.0, 0, Math.PI * 2);
      ectx.fill();
      ectx.restore();
    };

    // Subtle overhead & side architectural studio strips (gives crisp specular lines without burning paint)
    drawControlledSoftbox(W * 0.25, H * 0.14, 340, 44, 0.52);
    drawControlledSoftbox(W * 0.75, H * 0.14, 340, 44, 0.52);
    drawControlledSoftbox(W * 0.25, H * 0.34, 320, 32, 0.44);
    drawControlledSoftbox(W * 0.75, H * 0.34, 320, 32, 0.44);
    drawControlledSoftbox(W * 0.5, H * 0.34, 240, 28, 0.36);
  }

  const tex = new THREE.CanvasTexture(envCanvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface StudioLightingRig {
  envRenderTarget: THREE.WebGLRenderTarget;
  dispose: () => void;
}

export function setupStudioLighting(scene: THREE.Scene, renderer: THREE.WebGLRenderer): StudioLightingRig {
  const rawEnvTex = createUniformShowroomEnvironmentTexture();
  const pmremGen = new THREE.PMREMGenerator(renderer);
  pmremGen.compileEquirectangularShader();
  const envRenderTarget = pmremGen.fromEquirectangular(rawEnvTex);
  scene.environment = envRenderTarget.texture;
  rawEnvTex.dispose();
  pmremGen.dispose();

  // Balanced, zero-burn 360° showroom light rig for Three.js r170 + Khronos NeutralToneMapping
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x9aa0aa, 0.88);
  scene.add(hemiLight);

  // Equalized 45-degree front-right & front-left lights so Hood, Doors, and Body match color uniformly
  const keyLight = new THREE.DirectionalLight(0xffffff, 0.92);
  keyLight.position.set(7.5, 6.5, 7.5);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xf8faff, 0.82);
  fillLight.position.set(-7.5, 5.5, 6.5);
  scene.add(fillLight);

  const rearRightLight = new THREE.DirectionalLight(0xffffff, 0.68);
  rearRightLight.position.set(6.5, 5.5, -7.5);
  scene.add(rearRightLight);

  const rearLeftLight = new THREE.DirectionalLight(0xf8faff, 0.68);
  rearLeftLight.position.set(-6.5, 5.5, -7.5);
  scene.add(rearLeftLight);

  return {
    envRenderTarget,
    dispose: () => {
      envRenderTarget.dispose();
    },
  };
}
