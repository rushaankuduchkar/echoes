import * as T from '../vendor/three.min.js';

const { sin, cos, PI, max, min, abs, atan, tan, hypot } = Math;
const lerp = (a, b, k) => a + (b - a) * k;
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const ROOM_COLOR = { hall: '#dfe3e8', red: '#c8301e', amber: '#f0a818', blue: '#1d3fc0' };
const TONE_ID = { open: 0, sharp: 1, big: 2, gone: 3 };

// Bodies are turned profiles, one silhouette per person: [radius, height] from the floor up.
const PEOPLE = {
  Aarav:  { color: '#f0a818', head: .2,  tall: 1.62, body: [[.42,0],[.44,.03],[.4,.2],[.27,.75],[.13,1.22],[.09,1.32],[0,1.33]] },
  Rhea:   { color: '#14235a', head: .19, tall: 1.55, body: [[.2,0],[.22,.03],[.17,.42],[.36,.5],[.38,.56],[.2,.72],[.17,.86],[.33,.95],[.34,1.0],[.13,1.16],[.07,1.27],[0,1.28]] },
  Prachi: { color: '#1d3fc0', head: .2,  tall: 1.36, body: [[.46,0],[.49,.04],[.47,.12],[.33,.34],[.25,.66],[.19,.92],[.1,1.05],[0,1.07]] },
  Kabir:  { color: '#c8301e', head: .19, tall: 1.74, body: [[.27,0],[.29,.03],[.29,1.12],[.27,1.2],[.4,1.24],[.41,1.28],[.12,1.36],[.08,1.45],[0,1.46]] },
  Neha:   { color: '#ffb8a3', head: .2,  tall: 1.6,  body: [[.38,0],[.4,.03],[.37,.14],[.15,.62],[.17,.74],[.31,1.02],[.27,1.16],[.1,1.26],[0,1.31]] }
};
const SEATS = {
  you: [0, 2.7], Aarav: [-1.05, -1.0], Rhea: [1.05, -.85], Prachi: [-.95, -.75], Kabir: [1.1, -1.15], Neha: [.1, -.7]
};
const YOU_BODY = [[.37,0],[.4,.02],[.41,.06],[.36,.16],[.24,.42],[.2,.66],[.24,.92],[.27,1.06],[.24,1.17],[.11,1.27],[.09,1.32],[.14,1.37],[.2,1.45],[.22,1.55],[.2,1.65],[.13,1.73],[.05,1.765],[0,1.77]];

export function createWorld(canvas) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false;
  gl.toneMapping = T.NoToneMapping;
  let quality = min(devicePixelRatio || 1, 2);
  const scene = new T.Scene(); scene.background = new T.Color(ROOM_COLOR.hall);
  const cam = new T.PerspectiveCamera(45, 1, .05, 90);
  scene.add(cam);

  const hemi = new T.HemisphereLight('#ffffff', '#ffffff', 1.7); scene.add(hemi);
  const key = new T.DirectionalLight('#fff4e2', 1.65);
  key.position.set(-4.5, 7.5, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: .5, far: 24 });
  key.shadow.radius = 5; key.shadow.normalBias = .03; scene.add(key);

  const matte = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .72, metalness: 0, dithering: true, ...o });
  const mesh = (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
  const smooth = (pts, n = 90) => { // Catmull-Rom through the profile
    const out = [], P = i => pts[max(0, min(pts.length - 1, i))];
    for (let i = 0; i <= n; i++) {
      const f = i / n * (pts.length - 1), k = min(pts.length - 2, f | 0), t = f - k;
      const c = d => { const a = P(k - 1)[d], b = P(k)[d], e = P(k + 1)[d], g = P(k + 2)[d]; return .5 * (2 * b + (e - a) * t + (2 * a - 5 * b + 4 * e - g) * t * t + (3 * b - a - 3 * e + g) * t ** 3); };
      out.push(new T.Vector2(max(0, c(0)), max(0, c(1))));
    }
    return out;
  };

  // ---- reflections -----------------------------------------------------------
  const cubeRT = new T.WebGLCubeRenderTarget(256, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, type: T.HalfFloatType });
  const cube = new T.CubeCamera(.1, 60, cubeRT); cube.layers.enable(1); scene.add(cube);
  // Light panels only the mirror can see.
  const panels = new T.Group(); scene.add(panels);
  [[-5, 3.4, 2.5, .8, 5], [5.5, 3, 1, 1.6, 4], [1.5, 6.5, 5.5, 3, 1.1], [-2.5, 2.6, -6, .5, 4]].forEach(([x, y, z, w, h], i) => {
    const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : '#fff1da', side: T.DoubleSide }));
    p.position.set(x, y, z); p.lookAt(0, 1.1, 0); p.layers.set(1); panels.add(p);
  });
  // Dark flags give the chrome its edges, the way a studio photographs metal.
  [[-3, 1.8, 4.6, 1.7, 5], [3.6, 1.6, 4.2, 1.2, 5], [6, 1.5, -3, 3, 5], [-6, 1.5, -2.5, 2.4, 5]].forEach(([x, y, z, w, h]) => {
    const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: '#14161c', side: T.DoubleSide }));
    p.position.set(x, y, z); p.lookAt(0, 1.1, 0); p.layers.set(1); panels.add(p);
  });
  // In the hall you already carry a little of each room.
  const tint = new T.Group(); panels.add(tint);
  [['red', -1.5], ['amber', .15], ['blue', 1.75]].forEach(([k, x]) => {
    const p = new T.Mesh(new T.PlaneGeometry(1.25, 4.2), new T.MeshBasicMaterial({ color: ROOM_COLOR[k], side: T.DoubleSide }));
    p.position.set(x, 1.7, 5); p.lookAt(0, 1.1, 0); p.layers.set(1); tint.add(p);
  });

  // ---- you -------------------------------------------------------------------
  const youGeo = new T.LatheGeometry(smooth(YOU_BODY, 150), 120);
  class Mirror {
    constructor() {
      this.u = { uSpike: { value: 0 }, uSwell: { value: 0 }, uTime: { value: 0 }, uRipple: { value: 0 }, uFade: { value: 1 }, env: { value: cubeRT.texture } };
      this.m = new T.ShaderMaterial({ transparent: true, uniforms: this.u,
        vertexShader: `uniform float uSpike,uSwell,uTime,uRipple; varying vec3 vN,vW;
          void main(){
            vec3 p = position;
            float ang = atan(position.z, position.x), up = smoothstep(.1,.4,position.y);
            float cell = pow(abs(sin(ang*5.+position.y*4.)*sin(position.y*13.-ang*3.+.6)), 5.);
            p += normal * cell * uSpike * up * (.42 + .1*sin(uTime*9.+ang*3.));
            p.xz *= 1. + uSwell * smoothstep(.2,1.15,position.y) * (1.-smoothstep(1.2,1.4,position.y)) * .95;
            p += normal * sin(position.y*26. - uTime*7.) * uRipple * .03;
            vec4 w = modelMatrix * vec4(p,1.); vW = w.xyz; vN = mat3(modelMatrix) * normal;
            gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `uniform samplerCube env; uniform float uSpike,uFade; varying vec3 vN,vW;
          void main(){
            vec3 V = normalize(vW - cameraPosition), F = normalize(cross(dFdx(vW), dFdy(vW))), N = normalize(vN);
            N = normalize(mix(N, F, clamp(uSpike,0.,1.)*.85));
            vec3 c = textureCube(env, reflect(V, N)).rgb;
            float rim = pow(1. - abs(dot(V, N)), 4.);
            c = c * vec3(.9,.92,.95) + rim * .12;
            gl_FragColor = vec4(c, mix(uFade, 1., rim * .6));
            #include <colorspace_fragment>
          }` });
      this.body = mesh(youGeo, this.m); this.body.layers.enable(0);
      this.g = new T.Group(); this.g.add(this.body);
      this.now = { spike: 0, swell: 0, scale: 1, fade: 1, turn: 0, lean: 0, back: 0 }; this.to = { ...this.now };
      this.home = new T.Vector3(); this.face = 0;
    }
    shape(tone, level = 1, snap) {
      const k = [.72, 1, 1.25][level], base = { spike: 0, swell: 0, scale: 1, fade: 1, turn: 0, lean: 0, back: 0 };
      this.to = { ...base, ...({
        open: { lean: .1, scale: 1.02, back: -.25 },
        sharp: { spike: k, scale: 1.05, lean: .13 * k },
        big: { swell: k * .8, scale: 1.18 + .34 * k, lean: .15 * k, back: -.3 },
        gone: { scale: .74, fade: .4, turn: 1.1, back: 1, lean: -.05 }
      })[tone] };
      if (snap) Object.assign(this.now, this.to);
    }
    update(t, dt) {
      const k = 1 - Math.exp(-dt * 3.2), n = this.now;
      for (const i in n) n[i] = lerp(n[i], this.to[i], k);
      this.u.uSpike.value = n.spike; this.u.uSwell.value = n.swell; this.u.uTime.value = calm ? 0 : t;
      this.u.uRipple.value *= Math.exp(-dt * 1.8);
      this.u.uFade.value = n.fade; this.body.castShadow = n.fade > .7;
      const f = this.face;
      this.g.position.set(this.home.x + sin(f) * -n.back, 0, this.home.z + cos(f) * -n.back);
      this.g.rotation.set(0, f + n.turn, 0); this.body.rotation.x = n.lean + (calm ? 0 : sin(t * .8) * .012);
      this.g.scale.setScalar(n.scale * (1 + (calm ? 0 : sin(t * 1.5) * .006)));
    }
  }
  const you = new Mirror(); scene.add(you.g);
  const trio = [new Mirror(), new Mirror(), new Mirror()]; trio.forEach(m => scene.add(m.g));

  // ---- them ------------------------------------------------------------------
  const people = {};
  const headGeo = new T.SphereGeometry(1, 40, 28), eyeGeo = new T.CapsuleGeometry(.014, .032, 4, 10);
  for (const [name, p] of Object.entries(PEOPLE)) {
    const g = new T.Group(), body = new T.Group(), head = new T.Group(), mat = matte(p.color);
    body.add(mesh(new T.LatheGeometry(smooth(p.body, 110), 64), mat));
    const skull = mesh(headGeo, mat); skull.scale.setScalar(p.head); head.add(skull);
    const eyeM = new T.MeshBasicMaterial({ color: name === 'Rhea' || name === 'Prachi' || name === 'Kabir' ? '#ffffff' : '#14161c' });
    const eyes = [-1, 1].map(s => { const e = mesh(eyeGeo, eyeM, s * .068, .025, p.head * .955, false); e.rotation.y = s * .3; head.add(e); return e; });
    head.position.y = p.tall - p.head; body.add(head); g.add(body); scene.add(g); g.visible = false;
    people[name] = { ...p, name, g, bodyG: body, headG: head, eyes, mood: 0, moodTo: 0, talk: 0, look: null, blink: Math.random() * 4, jolt: 0, seed: Math.random() * 9 };
  }

  // ---- rooms -----------------------------------------------------------------
  const cove = (color, R, H) => { // floor curving into wall, so there is no corner to hide in
    const pts = [new T.Vector2(.001, 0), new T.Vector2(R - 2.5, 0)];
    for (let i = 1; i <= 14; i++) { const a = i / 14 * PI / 2; pts.push(new T.Vector2(R - 2.5 + sin(a) * 2.5, 2.5 - cos(a) * 2.5)); }
    pts.push(new T.Vector2(R, H));
    return mesh(new T.LatheGeometry(pts, 72), matte(color, { side: T.DoubleSide, roughness: .95 }), 0, 0, 0, false);
  };
  const sets = { hall: new T.Group(), red: new T.Group(), amber: new T.Group(), blue: new T.Group() };
  Object.values(sets).forEach(s => { s.visible = false; scene.add(s); });
  const ink = '#14161c', paper = '#f3f1ee';

  // Hall: three doorways, each showing nothing but its colour.
  sets.hall.add(cove(ROOM_COLOR.hall, 22, 45));
  const doors = {};
  ['red', 'amber', 'blue'].forEach((k, i) => {
    const x = (i - 1) * 2.55, w = 1.75, h = 3.3, z = -3, wall = matte('#eceef1');
    const pane = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: ROOM_COLOR[k] }));
    pane.position.set(x, h / 2, z - .3); pane.userData.door = k;
    const frame = new T.Group();
    frame.add(mesh(new T.BoxGeometry(.14, h + .14, .6), wall, x - w / 2 - .07, (h + .14) / 2, z), mesh(new T.BoxGeometry(.14, h + .14, .6), wall, x + w / 2 + .07, (h + .14) / 2, z), mesh(new T.BoxGeometry(w, .14, .6), wall, x, h + .07, z));
    // the room's light falling out across the floor
    const spill = new T.Mesh(new T.PlaneGeometry(w * 1.9, 3.4), new T.ShaderMaterial({ transparent: true, depthWrite: false,
      uniforms: { c: { value: new T.Color(ROOM_COLOR[k]) }, a: { value: .5 } },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 c;uniform float a;varying vec2 v;void main(){float d=1.-v.y,w=mix(.26,.46,d);float e=smoothstep(w+.03+d*.06,w-.03-d*.06,abs(v.x-.5));gl_FragColor=vec4(c,a*e*pow(1.-d,1.5));
        #include <colorspace_fragment>
      }` }));
    spill.rotation.x = -PI / 2; spill.position.set(x, .012, z + 1.4);
    sets.hall.add(pane, frame, spill); doors[k] = { pane, spill, x, z, hot: 0 };
  });

  // Red: a meeting table, a blank screen, a clock that is really running.
  sets.red.add(cove(ROOM_COLOR.red, 10, 34));
  const table = new T.Group(); sets.red.add(table);
  table.add(mesh(new T.CylinderGeometry(1.25, 1.25, .07, 72), matte('#e9543c'), 0, .82, .75), mesh(new T.CylinderGeometry(.09, .5, .8, 40), matte('#a32313'), 0, .4, .75));
  [[-.62, .35, .3], [.62, .42, -.35]].forEach(([x, z, r], i) => { const p = mesh(new T.BoxGeometry(.34, .012, .24), matte(paper), x, .865, z); p.rotation.y = r; table.add(p); });
  sets.red.add(mesh(new T.BoxGeometry(3.1, 1.75, .08), matte('#8f1d10'), 0, 2.75, -4.6));
  const clock = new T.Group(); clock.position.set(-2.3, 1.95, 6.6); clock.rotation.y = PI;
  const face = mesh(new T.CylinderGeometry(.62, .62, .08, 60), matte(paper)); face.rotation.x = PI / 2; clock.add(face);
  const hand = (l, w) => { const g = new T.Group(); g.add(mesh(new T.BoxGeometry(w, l, .02), matte(ink), 0, l / 2, .06)); clock.add(g); return g; };
  const hH = hand(.3, .05), hM = hand(.46, .035), hS = hand(.5, .012); sets.red.add(clock);

  // Amber: stools, a pinboard with one sketch on it.
  sets.amber.add(cove(ROOM_COLOR.amber, 10, 34));
  const board = new T.Group(); board.position.set(0, 1.9, -4.4);
  board.add(mesh(new T.BoxGeometry(4.4, 2.6, .1), matte('#f7c65c')));
  board.add(mesh(new T.BoxGeometry(.62, .8, .02), matte(paper), -.05, -.5, .07), mesh(new T.CircleGeometry(.17, 40), matte('#c8301e'), -.13, -.43, .09, false), mesh(new T.CircleGeometry(.1, 40), matte('#1d3fc0'), -.09 + .18, -.63, .09, false));
  sets.amber.add(board);
  [[-2.4, .4, .32, .5, '#c8301e'], [2.3, .7, .38, .42, '#f7c65c'], [1.75, 1.65, .26, .62, '#1d3fc0'], [-1.9, 1.7, .3, .36, '#fff']].forEach(([x, z, r, h, c]) => sets.amber.add(mesh(new T.CylinderGeometry(r, r * .86, h, 48), matte(c), x, h / 2, z)));
  const lit = new T.Mesh(new T.PlaneGeometry(2.2, 3.2), new T.MeshBasicMaterial({ color: '#ffe2a1' })); lit.position.set(-1.9, 2, 7); lit.rotation.y = PI; sets.amber.add(lit);

  // Blue: a corridor window and a bench.
  sets.blue.add(cove(ROOM_COLOR.blue, 10, 34));
  const glow = new T.MeshBasicMaterial({ color: '#4763dd' });
  [-1.75, -.55].forEach(x => { const w = new T.Mesh(new T.PlaneGeometry(1.05, 3.4), glow); w.position.set(x, 2.5, -4.6); sets.blue.add(w); });
  sets.blue.add(mesh(new T.BoxGeometry(2.2, .12, .55), matte('#5f7cf0'), 2.0, .5, -1.9), mesh(new T.BoxGeometry(.12, .46, .5), matte('#142c8c'), 1.2, .23, -1.9), mesh(new T.BoxGeometry(.12, .46, .5), matte('#142c8c'), 2.8, .23, -1.9));
  const bd = new T.Mesh(new T.PlaneGeometry(1.5, 3), glow); bd.position.set(1.6, 1.5, 7); bd.rotation.y = PI; sets.blue.add(bd);

  // ---- the wave your words make ----------------------------------------------
  const wave = new T.Mesh(new T.PlaneGeometry(18, 18), new T.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { p: { value: 9 }, tone: { value: 0 }, lv: { value: 1 }, c: { value: new T.Color('#ffffff') } },
    vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float p,tone,lv;uniform vec3 c;varying vec2 v;
      void main(){float r=length(v),a=atan(v.y,v.x),o=0.;
        float reach = tone>2.5 ? 2.6 : 8.5;
        if(tone>.5&&tone<1.5){ float saw=abs(fract(a*7./3.14159)-.5)*2.; r+=(saw-.5)*.9; }
        float w = tone>1.5&&tone<2.5 ? .55+.3*lv : tone>2.5 ? .03 : tone>.5 ? .09 : .05;
        for(int i=0;i<4;i++){ if(tone>1.5&&i>0)break; float d=p-float(i)*(tone>.5?.3:.55); if(d>0.) o+=smoothstep(w+.03,w,abs(r-d))*(1.-float(i)*.2); }
        o*=1.-smoothstep(reach*.35,reach,p); gl_FragColor=vec4(c,clamp(o,0.,1.)*(.5+.2*lv));
        #include <colorspace_fragment>
      }` }));
  wave.rotation.x = -PI / 2; wave.position.y = .016; wave.renderOrder = 2; scene.add(wave); wave.visible = false;
  let waving = null;

  // ---- camera ----------------------------------------------------------------
  const C = { pos: new T.Vector3(0, 1.6, 12), look: new T.Vector3(0, 1.3, 0), need: 1, base: 40, anim: null };
  let W = 1, H = 1, inset = { t: 0, b: 0, x: 0 }, insetTo = { t: 0, b: 0, x: 0 }, room = 'hall', mode = 'hall', cast = [], seatOf = null;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };

  // need: half the width in metres that must fit at the look target.
  function frame() {
    const d = C.pos.distanceTo(C.look), a = W / H;
    const v = 2 * atan(C.need / d / a) * 180 / PI;
    return max(C.base, min(74, v));
  }
  function shot(pos, look, need, base, ms) {
    const to = { pos: new T.Vector3(...pos), look: new T.Vector3(...look), need, base };
    if (!ms || calm) { C.pos.copy(to.pos); C.look.copy(to.look); C.need = need; C.base = base; C.anim = null; return Promise.resolve(); }
    return new Promise(res => { C.anim?.res(); C.anim = { t: 0, ms, from: { pos: C.pos.clone(), look: C.look.clone(), need: C.need, base: C.base }, to, res }; });
  }
  // Pull back when the screen is narrow so a wide row still fits.
  const fitZ = (half, minD, vfov) => max(minD, half / (tan(vfov * PI / 360) * (W / H)));

  const trioZ = () => W > H ? 8.2 : min(7, fitZ(2.6, 5.6, 60));

  function set(name) {
    room = name;
    for (const k in sets) sets[k].visible = k === name;
    scene.background.set(ROOM_COLOR[name]); tint.visible = name === 'hall'; table.visible = true;
    hemi.color.set('#ffffff'); hemi.groundColor.set(ROOM_COLOR[name]).lerp(new T.Color('#ffffff'), name === 'hall' ? .8 : .35);
    hemi.intensity = name === 'hall' ? 2 : 1.7;
    wave.material.uniforms.c.value.set(name === 'hall' || name === 'amber' ? ink : '#ffffff');
    for (const n in people) people[n].g.visible = false;
    trio.forEach(m => m.g.visible = false); you.g.visible = false; waving = null; wave.visible = false;
  }
  const place = (p, x, z, tx, tz) => { p.g.position.set(x, 0, z); p.face = Math.atan2(tx - x, tz - z); };

  const api = {
    hall(tone, ms = 0) {
      set('hall'); mode = 'hall';
      you.g.visible = true; you.home.set(0, 0, .1); you.face = 0; you.shape(tone || 'none', 1, true);
      const d = fitZ(3.9, 12, 52);
      return shot([0, 1.75, d - 3], [0, 1.45, -3], 3.9, 34, ms);
    },
    heat(k) { for (const n in doors) doors[n].to = n === k ? 1 : 0; },
    async enter(k) {
      const D = doors[k];
      you.to.turn = Math.atan2(D.x, D.z - .1);
      await shot([D.x * .92, 1.65, D.z + .55], [D.x, 1.6, D.z - 3], .4, 45, 1900);
    },
    room(k, names) {
      set(k); mode = 'room'; cast = names; seatOf = null;
      const [yx, yz] = SEATS.you;
      names.forEach(n => { const p = people[n]; p.g.visible = true; p.mood = p.moodTo = 0; p.talk = p.jolt = 0; p.look = null; place(p, ...SEATS[n], yx, yz); });
      return shot([0, 1.75, 6.6], [0, 1.25, -1], 1.6, 42, 0);
    },
    // Move into a seat. 'you' is where you spoke from; a name is where they heard it.
    seat(who, ms = 1700) {
      seatOf = who; mode = 'room'; table.visible = true;
      trio.forEach(m => m.g.visible = false);
      const [yx, yz] = SEATS.you;
      cast.forEach(n => { people[n].g.visible = true; place(people[n], ...SEATS[n], yx, yz); });
      if (who === 'you') { you.g.visible = false; return shot([0, 1.5, yz + .1], [cast.length > 1 ? 0 : SEATS[cast[0]][0], 1.22, -1], cast.length > 1 ? 1.75 : .95, 44, ms); }
      const [x, z] = SEATS[who], p = people[who];
      you.home.set(yx, 0, yz); you.face = Math.atan2(x - yx, z - yz); you.g.visible = true; p.g.visible = false;
      const h = p.tall - .16;
      return shot([x, h, z], [yx, 1.15, yz], .95, 46, ms);
    },
    showYou(tone, level) {
      you.shape(tone, level); you.u.uRipple.value = 1;
      if (seatOf && seatOf !== 'you') {
        const [x, z] = SEATS[seatOf], [yx, yz] = SEATS.you;
        const y = tone === 'big' ? 1.75 : tone === 'gone' ? .8 : 1.2;
        shot([x, people[seatOf].tall - (tone === 'big' ? .42 : .16), z], [yx, y, yz], tone === 'big' ? 1.35 : tone === 'sharp' ? 1.2 : .95, tone === 'gone' ? 40 : 50, 1500);
      }
    },
    neutral() { you.shape('none', 1, true); },
    say(name, level) { const p = people[name]; if (p) p.talk = level; cast.forEach(n => { people[n].look = name && n !== name ? name : null; }); },
    mood(name, v) { const p = people[name]; p.moodTo = max(-1, min(1, v)); },
    moodOf: name => people[name].moodTo,
    wave(tone, level, onHit) {
      const [x, z] = SEATS.you; wave.position.set(x, .016, z); wave.visible = true;
      wave.material.uniforms.tone.value = TONE_ID[tone]; wave.material.uniforms.lv.value = level;
      waving = { p: 0, tone, level, left: cast.map(n => ({ n, d: hypot(SEATS[n][0] - x, SEATS[n][1] - z) })), onHit };
    },
    ripple(x = 0, z = .1) { // hall: tap the floor
      wave.position.set(x, .016, z); wave.visible = true; wave.material.uniforms.tone.value = 0; wave.material.uniforms.lv.value = 1;
      waving = { p: 0, tone: 'open', level: 1, left: [] }; you.u.uRipple.value = 1;
    },
    // The three of you they met, side by side. The people stand behind the camera so the mirrors have someone in them.
    trio(tones, levels, ms = 0) {
      mode = 'trio'; seatOf = null; table.visible = false; waving = null; wave.visible = false; you.g.visible = false;
      cast.forEach((n, i) => { const p = people[n]; p.g.visible = true; place(p, (i - (cast.length - 1) / 2) * 2.2, 7.4, 0, 0); });
      trio.forEach((m, i) => { m.g.visible = true; m.home.set((i - 1) * 1.75, 0, -1.6); m.face = 0; m.shape(tones[i], levels[i], true); m.now.back = m.to.back = 0; if (tones[i] === 'gone') m.now.turn = m.to.turn = .7; if (tones[i] === 'big') { m.now.scale = m.to.scale = 1.42; m.now.swell = m.to.swell = .62; } });
      const d = trioZ();
      return shot([0, 1.45, d - 1.6], [0, 1.15, -1.6], 2.6, 40, ms);
    },
    inset(t, b, x = 0) { insetTo = { t, b, x }; },
    gap() { const d = trioZ(); return 1.75 / (d * tan(frame() * PI / 360) * W / H) * W / 2; },
    headX(name) { const p = people[name], v = new T.Vector3(p.g.position.x, p.tall, p.g.position.z).project(cam); return (v.x + 1) / 2 * W; },
    pick(x, y) {
      const r = new T.Raycaster(); r.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam);
      if (mode === 'hall') { const h = r.intersectObjects(Object.values(doors).map(d => d.pane))[0]; if (h) return { door: h.object.userData.door };
        const o = r.ray.origin, q = r.ray.direction; if (q.y < 0) { const k = -o.y / q.y; return { floor: [o.x + q.x * k, o.z + q.z * k] }; } }
      return {};
    },
    point(x, y) { pointer.x = x / W * 2 - 1; pointer.y = y / H * 2 - 1; },
    // A still for saving: rendered at its own size, straight to a 2D canvas.
    still(w, h) {
      const keep = { W, H, inset }; W = w; H = h; inset = { t: h * .08, b: 0, x: 0 };
      gl.setPixelRatio(1); gl.setSize(w, h, false); cam.aspect = w / h; draw(0, 0);
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(canvas, 0, 0, w, h);
      W = keep.W; H = keep.H; inset = keep.inset; size(); return c;
    }
  };

  function size() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    gl.setPixelRatio(quality); gl.setSize(W, H, false); cam.aspect = W / H;
    if (mode === 'hall' && !C.anim) { const d = fitZ(3.9, 12, 52); C.pos.z = d - 3; }
    if (mode === 'trio' && !C.anim) C.pos.z = trioZ() - 1.6;
  }
  addEventListener('resize', size); size();

  let time = 0, frameNo = 0;
  function draw(dt, t) {
    if (dt) {
      const a = C.anim;
      if (a) {
        a.t += dt * 1000; const k = ease(min(1, a.t / a.ms));
        C.pos.lerpVectors(a.from.pos, a.to.pos, k); C.look.lerpVectors(a.from.look, a.to.look, k);
        C.need = lerp(a.from.need, a.to.need, k); C.base = lerp(a.from.base, a.to.base, k);
        if (a.t >= a.ms) { C.anim = null; a.res(); }
      }
      const ik = 1 - Math.exp(-dt * 4); inset = { t: lerp(inset.t, insetTo.t, ik), b: lerp(inset.b, insetTo.b, ik), x: lerp(inset.x, insetTo.x, ik) };
      pointer.sx = lerp(pointer.sx, pointer.x, ik * .6); pointer.sy = lerp(pointer.sy, pointer.y, ik * .6);

      for (const k in doors) { const D = doors[k]; D.hot = lerp(D.hot, D.to || 0, ik); D.spill.material.uniforms.a.value = .42 + D.hot * .5; D.pane.scale.y = 1; }
      if (mode === 'hall' && !calm) you.to.turn = C.anim ? you.to.turn : pointer.sx * .9;

      if (waving) {
        const w = waving; w.p += dt * [2.6, 5.6, 2.9, 1.5][TONE_ID[w.tone]] * (.85 + w.level * .15);
        wave.material.uniforms.p.value = w.p;
        w.left = w.left.filter(h => { if (w.p < min(h.d, w.tone === 'gone' ? 2 : 99)) return true; w.onHit?.(h.n); const p = people[h.n]; p.jolt = w.tone === 'open' ? .25 : w.tone === 'gone' ? .1 : 1; return false; });
        if (w.p > 9.5 && !w.left.length) { waving = null; wave.visible = false; }
      }

      const d = new Date(); hS.rotation.z = -d.getSeconds() / 30 * PI; hM.rotation.z = -(d.getMinutes() + d.getSeconds() / 60) / 30 * PI; hH.rotation.z = -(d.getHours() % 12 + d.getMinutes() / 60) / 6 * PI;

      for (const n of cast) {
        const p = people[n]; if (!p.g.visible) continue;
        p.mood = lerp(p.mood, p.moodTo, 1 - Math.exp(-dt * 2.2)); p.jolt *= Math.exp(-dt * 3); p.talk *= Math.exp(-dt * 9);
        const m = p.mood, dn = max(0, -m), up = max(0, m), s = calm ? 0 : 1;
        p.g.rotation.y = p.face + dn * .75 * (p.g.position.x < .05 ? -1 : 1);
        p.bodyG.rotation.x = up * .1 - dn * .13 - p.jolt * .16;
        p.bodyG.rotation.z = s * sin(t * .7 + p.seed) * .014;
        p.bodyG.scale.set(1 + dn * .05 - p.talk * .025, (1 - dn * .13 + up * .025) * (1 + s * sin(t * 1.4 + p.seed) * .006 + p.talk * .05), 1 + dn * .05 - p.talk * .025);
        let yaw = 0;
        if (p.look && people[p.look].g.visible) { const q = people[p.look].g.position, a = Math.atan2(q.x - p.g.position.x, q.z - p.g.position.z) - p.g.rotation.y; yaw = max(-1, min(1, Math.atan2(sin(a), cos(a)))) * .75; }
        else yaw = -(p.g.rotation.y - p.face) * (.55 - dn * .3);
        p.headG.rotation.y = lerp(p.headG.rotation.y, yaw, ik); p.headG.rotation.x = dn * .42 - up * .03 + p.talk * .06;
        p.blink -= dt; if (p.blink < -.14) p.blink = 1.5 + Math.random() * 4;
        const lid = p.blink < 0 ? .1 : 1 - dn * .4; p.eyes.forEach(e => e.scale.y = lid);
      }
      if (you.g.visible) you.update(t, dt);
      if (mode === 'trio') trio.forEach(m => m.update(t, dt));
    }
    const par = calm || C.anim ? 0 : mode === 'hall' ? .5 : .1;
    api._px = lerp(api._px || 0, pointer.sx * par, .1); api._py = lerp(api._py || 0, -pointer.sy * par * .3, .1);
    cam.position.set(C.pos.x + api._px, C.pos.y + api._py, C.pos.z); cam.lookAt(C.look);
    cam.fov = frame(); cam.setViewOffset(W, H, -inset.x, (inset.b - inset.t) / 2, W, H); cam.updateProjectionMatrix();

    gl.shadowMap.needsUpdate = true;
    const mir = you.g.visible ? [you] : mode === 'trio' ? trio : null;
    if (mir && (frameNo++ % 2 === 0 || !dt)) {
      const at = mode === 'trio' ? trio[1].g.position : you.g.position;
      cube.position.set(at.x, 1.1, at.z); panels.position.set(at.x, 0, at.z); panels.rotation.y = seatOf && seatOf !== 'you' ? PI : 0;
      mir.forEach(m => m.g.visible = false); const w = wave.visible; if (seatOf && people[seatOf]) people[seatOf].g.visible = true;
      cube.update(gl, scene);
      mir.forEach(m => m.g.visible = true); wave.visible = w; if (seatOf && people[seatOf]) people[seatOf].g.visible = false;
      gl.shadowMap.needsUpdate = true;
    }
    gl.render(scene, cam);
  }

  // Drop resolution on slow phones instead of dropping frames.
  let last = performance.now(), slow = 0;
  (function loop(now) {
    requestAnimationFrame(loop);
    const raw = (now - last) / 1000; last = now; if (!(raw > 0)) return;
    if (raw < .5) { slow = lerp(slow, raw, .04); if (slow > .03 && quality > 1 && time > 3) { quality = max(1, quality - .35); slow = 0; size(); } }
    const dt = min(raw, .1); time += dt; draw(dt, time);
  })(last);
  return api;
}
