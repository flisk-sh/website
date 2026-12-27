// The Flisk CLI mark as a solid object: a prompt, >_, set into a stack of green glass. Needs three.js 0.128 (MIT).
// fliskMark(canvas, calm) gives { kick, tone }, or null where the browser has no WebGL.
window.fliskMark = function fliskMark(canvas, calm) {
  const THREE = window.THREE;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  const root = new THREE.Group();
  camera.position.set(0, 0, 10.4);
  world.add(root);

  // Soft studio light, baked once into the reflections.
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0xaebbb0);
  const lamp = (w, h, x, y, z, v) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
  };
  lamp(9, 7, -2, 9, 3, 3);
  lamp(4, 9, -9, 1, 5, 2.4);
  lamp(3, 8, 9, 1, 2, 1.3);
  lamp(10, 3, 0, -8, 0, 0.6);
  world.environment = new THREE.PMREMGenerator(renderer).fromScene(studio, 0.04).texture;
  const sun = new THREE.DirectionalLight(0xffffff, 0.55);
  sun.position.set(-4, 6, 7);
  world.add(sun);

  const colour = (hex) => new THREE.Color(hex).convertSRGBToLinear();
  const material = (options) => new THREE.MeshPhysicalMaterial({ roughness: 0.24, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.18, envMapIntensity: 0.68, ...options });
  const box = (w, h, r) => {
    const p = new THREE.Shape();
    const x = w / 2 - r;
    const y = h / 2 - r;
    p.moveTo(-x, -h / 2);
    p.absarc(x, -y, r, -Math.PI / 2, 0);
    p.absarc(x, y, r, 0, Math.PI / 2);
    p.absarc(-x, y, r, Math.PI / 2, Math.PI);
    p.absarc(-x, -y, r, Math.PI, Math.PI * 1.5);
    return p;
  };
  const solid = (shape, depth, bevel) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 24 });
    g.translate(0, 0, -depth / 2);
    return g;
  };

  const GLASS = [colour('#5fc98a'), colour('#a5e3bb')];
  const HURT = [colour('#e0735c'), colour('#f4b3a3')];
  const thin = solid(box(3.1, 3.1, 0.86), 0.05, 0.05);
  const slabs = Array.from({ length: 5 }, (_, i) => {
    const mesh = new THREE.Mesh(thin, material({ color: GLASS[0].clone(), transparent: true, opacity: 0.34, depthWrite: false }));
    mesh.renderOrder = i;
    root.add(mesh);
    return mesh;
  });
  const front = new THREE.Mesh(solid(box(3.1, 3.1, 0.86), 0.3, 0.09), material({ color: GLASS[1].clone(), transparent: true, opacity: 0.9 }));
  front.renderOrder = 9;
  root.add(front);

  // One rounded bar of the prompt, green at the top left and teal at the bottom right as in the icon.
  const A = colour('#8eea4d');
  const B = colour('#0a9c76');
  const bar = (length, x, y, turn) => {
    const g = solid(box(length, 0.4, 0.199), 0.24, 0.06);
    g.rotateZ(turn);
    g.translate(x, y, 0);
    const at = g.attributes.position;
    const paint = [];
    for (let i = 0; i < at.count; i += 1) {
      const c = A.clone().lerp(B, Math.min(1, Math.max(0, (at.getX(i) - at.getY(i)) / 2.6 + 0.5)));
      paint.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3));
    const mesh = new THREE.Mesh(g, material({ color: 0xffffff, vertexColors: true }));
    mesh.renderOrder = 10;
    return mesh;
  };
  const arrow = new THREE.Group();
  arrow.add(bar(1.04, -0.55, 0.42, -Math.PI / 4), bar(1.04, -0.55, -0.12, Math.PI / 4));
  const line = bar(1.05, 0.55, -0.56, 0);
  root.add(arrow, line);

  const spot = document.createElement('canvas');
  spot.width = 128;
  spot.height = 128;
  const pen = spot.getContext('2d');
  const fade = pen.createRadialGradient(64, 64, 4, 64, 64, 62);
  fade.addColorStop(0, 'rgba(10,50,28,.34)');
  fade.addColorStop(1, 'rgba(10,50,28,0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 128, 128);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.85), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(spot), transparent: true, depthWrite: false }));
  shade.position.set(0.1, -2.02, -0.6);
  world.add(shade);

  let kick = 0;
  let hurt = 0;
  let hurtGoal = 0;
  let frame = 0;
  let size = {};
  let visible = true;
  const goal = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };
  const t0 = performance.now();

  const draw = (now) => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const ratio = renderer.getPixelRatio();
    if (!w || !h) return;
    if (size.w !== w || size.h !== h || size.ratio !== ratio) {
      size = { w, h, ratio };
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const still = calm.matches;
    const t = still ? 0 : (now - t0) / 1000;
    kick = still ? 0 : Math.max(0, kick - 0.02);
    hurt = still ? hurtGoal : hurt + (hurtGoal - hurt) * 0.08;
    look.x += (goal.x - look.x) * 0.06;
    look.y += (goal.y - look.y) * 0.06;
    const open = Math.sin(kick * Math.PI);
    root.rotation.set(0.08 + look.y * 0.2 + Math.sin(t * 0.7) * 0.03, 0.42 + look.x * 0.34 + Math.sin(t * 0.5) * 0.08, 0);
    root.position.y = Math.sin(t * 0.9) * 0.05;
    slabs.forEach((mesh, i) => {
      mesh.position.z = -0.95 + i * 0.15 - open * (5 - i) * 0.07;
      mesh.material.color.copy(GLASS[0]).lerp(HURT[0], hurt);
    });
    front.position.z = 0.02 + open * 0.05;
    front.material.color.copy(GLASS[1]).lerp(HURT[1], hurt);
    // A command pushes the arrow forward; the line under it blinks like a cursor.
    arrow.position.set(open * 0.16, 0, 0.27 + open * 0.24);
    line.position.z = 0.27 + (still || t % 1.2 < 0.75 ? 0 : -0.2);
    renderer.render(world, camera);
  };
  const loop = (now) => {
    frame = 0;
    if (!visible) return;
    draw(now);
    if (!calm.matches) frame = requestAnimationFrame(loop);
  };
  const wake = () => { if (!frame && visible) frame = requestAnimationFrame(loop); };
  new IntersectionObserver((all) => { visible = all.at(-1).isIntersecting; wake(); }).observe(canvas);
  new ResizeObserver(wake).observe(canvas);
  calm.addEventListener('change', wake);
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    goal.x = (event.clientX / window.innerWidth) * 2 - 1;
    goal.y = (event.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  return {
    kick() { kick = 1; wake(); },
    tone(bad) { hurtGoal = bad ? 1 : 0; wake(); },
  };
};
