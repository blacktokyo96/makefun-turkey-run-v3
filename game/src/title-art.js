// Painted title backdrop: the chase art on a camera-attached plane that covers the title frustum.
import * as THREE from 'three';

const ART_ASPECT = 16 / 9;
const DIST = 20;

export function createTitleArt(camera) {
  let loaded = false;
  const texture = new THREE.TextureLoader().load(
    'assets/title-bg.jpg',
    () => { loaded = true; },
    undefined,
    () => { loaded = true; } // failed load must not hang the shot gate
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture, fog: false, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.position.set(0, 0, -DIST);
  mesh.renderOrder = -1;
  mesh.visible = false;
  camera.add(mesh);

  function fit() {
    // Cover the frustum with the 16:9 art (like background-size: cover): crop the
    // long side, never leave a gap.
    const halfH = DIST * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const h = 2 * halfH;
    let w;
    let hh;
    if (camera.aspect <= ART_ASPECT) {
      hh = h;
      w = h * ART_ASPECT;
    } else {
      w = h * camera.aspect;
      hh = w / ART_ASPECT;
    }
    mesh.scale.set(w, hh, 1);
  }

  fit();
  return {
    mesh,
    fit,
    setVisible(v) { mesh.visible = v; },
    get loaded() { return loaded; },
  };
}
