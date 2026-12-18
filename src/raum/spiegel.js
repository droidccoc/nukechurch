// Echte Spiegel für den Gang der Krypta: je Seite liegen alle Spiegel in einer Ebene und teilen sich ein gespiegeltes Bild.
// Pro Bild wird nur eine Seite neu gezeichnet, damit es flüssig bleibt.
import * as THREE from 'three';

const SCALE = 0.75;                 // Auflösung des Spiegelbilds gegenüber dem Bildschirm

/** Ebene bei x (oder z, wenn axis = 'z'), facing = Richtung, in die der Spiegel schaut (1 oder -1). move(v) verschiebt sie */
export function mirrorPlane(x, facing, axis = 'x', scale = SCALE) {
  const deep = axis === 'z', normal = deep ? new THREE.Vector3(0, 0, facing) : new THREE.Vector3(facing, 0, 0), spot = new THREE.Vector3();
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), cam = new THREE.PerspectiveCamera();
  cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false;
  const flip = new THREE.Matrix4(), aim = () => (deep ? flip.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 2 * x, 0, 0, 0, 1) : flip.set(-1, 0, 0, 2 * x, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)), turn = new THREE.Matrix4().makeScale(-1, 1, 1);
  const uMap = { value: target.texture }, uMat = { value: new THREE.Matrix4() }, size = new THREE.Vector2(), plane = new THREE.Plane(), c = new THREE.Vector4(), q = new THREE.Vector4();
  let drawn = false;
  const own = [];                                 // Spiegel dieser Ebene: im eigenen Bild unsichtbar
  aim();
  return {
    own,
    /** Noch nie gezeichnet oder nach einer neuen Fenstergröße leer: dann sofort zeichnen, sonst sieht man ein dunkles Glas */
    stale(renderer) { renderer.getDrawingBufferSize(size).multiplyScalar(scale).floor(); return !drawn || target.width !== size.x || target.height !== size.y; },
    move(v) { if (v !== x) { x = v; aim(); } },
    render(renderer, scene, camera) {
      drawn = true;
      renderer.getDrawingBufferSize(size).multiplyScalar(scale).floor();
      if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
      camera.updateMatrixWorld();
      cam.matrixWorld.multiplyMatrices(flip, camera.matrixWorld).multiply(turn);
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      cam.projectionMatrix.copy(camera.projectionMatrix);
      uMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      // alles hinter dem Spiegel abschneiden (schräge Nahebene)
      plane.setFromNormalAndCoplanarPoint(normal, deep ? spot.set(0, 0, x) : spot.set(x, 0, 0)).applyMatrix4(cam.matrixWorldInverse);
      c.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const p = cam.projectionMatrix.elements;
      q.set((Math.sign(c.x) + p[8]) / p[0], (Math.sign(c.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
      c.multiplyScalar(2 / c.dot(q));
      p[2] = c.x; p[6] = c.y; p[10] = c.z + 1; p[14] = c.w;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      own.forEach((m) => { m.visible = false; });
      renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null);
      own.forEach((m) => { m.visible = true; });
    },
    // col = Farbe des Schimmers am Rand, k = Stärke, shift = Versatz im geschliffenen Rand
    material: (uTime, col, k, shift = 0) => new THREE.ShaderMaterial({
      uniforms: { uMap, uMat, uTime, uCol: { value: new THREE.Color(col) }, uK: k, uShift: { value: shift } },
      vertexShader: 'uniform mat4 uMat; varying vec4 vP; varying vec2 vUv; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vP = uMat * w; vUv = uv; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D uMap; uniform float uTime, uK, uShift; uniform vec3 uCol; varying vec4 vP; varying vec2 vUv; varying vec3 vW;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
        void main(){
          vec2 c = vUv - vec2(.5, .42), s = vP.xy / vP.w;
          s += (vec2(n(vW.zy * 2.2), n(vW.zy * 2.2 + 9.)) - .5) * .006 + normalize(c + 1e-4) * uShift;      // altes, leicht welliges Glas
          vec3 r = texture2D(uMap, clamp(s, .002, .998)).rgb;
          float edge = smoothstep(.2, .56, length(c * vec2(1., .92))), spot = smoothstep(.56, .8, n(vW.zy * 7.) * .65 + n(vW.zy * 19.) * .35 + edge * .16) * edge;
          float gleam = smoothstep(.07, 0., abs(fract((vUv.x * .55 + vUv.y) * .5 - uTime * .035) - .5));
          vec3 o = r * vec3(.9, .97, 1.02) * (1.08 - edge * .3) + vec3(.012, .016, .024);
          o = mix(o, vec3(.03, .025, .04), spot * .7) + uCol * edge * (.02 + uK * .16) + gleam * .028;
          gl_FragColor = vec4(o * (uShift == 0. ? 1. : 1.12) + (uShift == 0. ? 0. : .02), 1.);
          #include <colorspace_fragment>
        }`,
      side: THREE.DoubleSide,
    }),
  };
}
