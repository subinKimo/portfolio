// Hero: a paper plane glides in and hovers; scrolling flies it to the centre,
// opens it into a poster and creases it a little.
import * as THREE from 'three';

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const hero = document.querySelector('.hero');
const cv = document.getElementById('paper');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !window.gsap;

import { drawPoster } from './poster.js?v=12182130';

// wide screens get a landscape sheet, phones and tall screens a portrait one
const isLand = () => innerWidth > 860 && innerWidth / innerHeight > 1.1;
let LAND = isLand();
const poster = await drawPoster(undefined, LAND);

function fallback() {
  cv.remove();
  const img = new Image(); img.src = poster.toDataURL('image/jpeg', .9);
  img.className = 'poster-still'; img.alt = '';
  hero.appendChild(img);
}

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { renderer = null; }
if (!renderer || still) { renderer?.dispose(); fallback(); }
else start();

function start() {
  const MAXPX = 3840 * 2160;   // never more than a 4K screen's worth of pixels
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
  camera.position.z = 10;

  let PW = LAND ? 4 : 3, PH = LAND ? 3 : 4;
  const tex = new THREE.CanvasTexture(poster);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const u = {
    uMap: { value: tex }, uSize: { value: new THREE.Vector2(PW, PH) },
    uPlane: { value: 1 }, uCrumple: { value: 0 }, uCrease: { value: 0 }, uTime: { value: 0 },
    uHits: { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, 0)) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      uniform vec2 uSize; uniform float uPlane, uCrumple, uCrease, uTime; uniform vec3 uHits[8];
      varying vec2 vUv; varying vec3 vPos; varying float vIn; varying vec2 vP;
      vec3 m289(vec3 x){return x-floor(x*(1./289.))*289.;} vec4 m289(vec4 x){return x-floor(x*(1./289.))*289.;}
      vec4 perm(vec4 x){return m289(((x*34.)+1.)*x);} vec4 tis(vec4 r){return 1.79284291400159-.85373472095314*r;}
      float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
        vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;
        vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
        i=m289(i);vec4 p=perm(perm(perm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
        float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
        vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
        vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
        vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
        vec4 nr=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=nr.x;p1*=nr.y;p2*=nr.z;p3*=nr.w;
        vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
        return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}

      // folded dart: centre crease is the keel, the sides become wings, the top a nose
      vec3 plane(vec2 p){
        // a dart: the centre third folds down into a keel, the rest opens into wings
        // that widen toward the tail; the top of the sheet closes into a sharp nose
        float s=p.x/(uSize.x*.5), t=p.y/uSize.y+.5, a=abs(s), sg=sign(s);
        // classic dart, like the reference: broad flat triangular wings, and a keel
        // that is a sharp triangle: nothing at the nose, deepest at the tail
        float span=1.-t;                                  // 0 at the nose, 1 at the tail
        float k=.22, x, z;
        float y=(t-.5)*uSize.y*.98;
        float depth=.78*span;
        if(a<k){ float f=a/k; x=sg*(.015+.2*f)*span; z=-depth*(1.-f); }   // the two body halves open into a V
        else {
          float w=(a-k)/(1.-k);
          x=sg*(.215*span+w*1.75*span);
          z=w*.1*span;                                     // wings almost flat, a touch of V
        }
        z+=sin(y*2.2-uTime*10.)*.012*span;
        return vec3(x,y,z);
      }
      // shots: each hit (x, y on the sheet, strength) crumples the paper around it and punches a dent
      float hitC(vec2 p){ float k=0.; for(int i=0;i<8;i++){ vec3 h=uHits[i]; vec2 d=p-h.xy; k+=h.z*exp(-dot(d,d)/.55); } return k; }
      float dent(vec2 p){ float k=0.; for(int i=0;i<8;i++){ vec3 h=uHits[i]; vec2 d=p-h.xy; k+=h.z*exp(-dot(d,d)/.08); } return k; }
      vec3 shape(vec2 p,float c){
        vec3 sheet=vec3(p,0.);
        float a=abs(p.x/(uSize.x*.5));
        sheet.z-=uCrease*.12*(1.-min(a/.3,1.));
        vec3 base=mix(sheet,plane(p),uPlane);
        // crumpled, not rolled up: the sheet keeps its poster shape, draws in a little
        // at the edges and folds up and down
        vec3 mid=base*(1.-.28*c);
        mid.xy+=vec2(snoise(vec3(p*.5,3.)),snoise(vec3(p*.5,9.)))*.22*c;
        mid.z+=(snoise(vec3(p*.55,.4))*.75+snoise(vec3(p*1.3,2.))*.25)*.85*c;
        float hc=hitC(p);
        mid.z+=(snoise(vec3(p*1.4,5.))*.6+snoise(vec3(p*3.,7.))*.25)*.35*hc - dent(p)*.12;
        return mid;
      }
      vec2 h2(vec2 q){ return fract(sin(vec2(dot(q,vec2(127.1,311.7)),dot(q,vec2(269.5,183.3))))*43758.5453); }
      // crumpled paper is many flat facets with sharp creases: sample the shape on a
      // jittered triangle lattice and interpolate linearly inside each triangle
      vec3 facets(vec2 p,float c){
        vec2 cell=uSize/vec2(14.,19.);
        vec2 q=(p+uSize*.5)/cell, i=floor(q), f=fract(q);
        vec2 A=i, C=i+1., B; vec3 w;
        if(f.x>f.y){ B=i+vec2(1.,0.); w=vec3(1.-f.x,f.x-f.y,f.y); }
        else { B=i+vec2(0.,1.); w=vec3(1.-f.y,f.y-f.x,f.x); }
        vec2 pA=(A+(h2(A)-.5)*.55)*cell-uSize*.5, pB=(B+(h2(B)-.5)*.55)*cell-uSize*.5, pC=(C+(h2(C)-.5)*.55)*cell-uSize*.5;
        return w.x*shape(pA,c)+w.y*shape(pB,c)+w.z*shape(pC,c);
      }
      void main(){
        vUv=uv; vec2 p=position.xy; vP=p;
        float ak=abs(p.x/(uSize.x*.5));
        vIn=uPlane*(1.-smoothstep(.0,.22,ak))*smoothstep(.0,.3,.5-p.y/uSize.y);   // body halves, deeper toward the tail
        float c=uCrumple;
        vec3 pos=(c+hitC(p))>.001?mix(shape(p,c),facets(p,c),smoothstep(0.,.12,c)):shape(p,0.);
        vec4 mv=modelViewMatrix*vec4(pos,1.);
        vPos=mv.xyz; gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap; uniform float uPlane; uniform vec3 uHits[8]; varying vec2 vUv; varying vec3 vPos; varying float vIn; varying vec2 vP;
      void main(){
        // bullet holes, flat comic style: a see-through hole, thin black spikes bursting out of it,
        // and broken rings round it, all in the poster's own black ink
        float ink=0.;
        for(int i=0;i<8;i++){
          vec3 h=uHits[i]; if(h.z<.01) continue;
          vec2 d=vP-h.xy; float a=atan(d.y,d.x), l=length(d), sd=float(i)*1.7+.3, sz=h.z;
          float r=.1*sz*(1.+.07*sin(a*5.+sd)+.05*abs(fract(a*2.2+sd)*2.-1.));
          if(l<r) discard;
          for(int k=0;k<9;k++){                                       // spikes: thin, tapering, uneven lengths
            float fk=float(k), ang=sd+fk*.698+.25*sin(sd*3.+fk*1.9);
            vec2 dir=vec2(cos(ang),sin(ang)); float along=dot(d,dir), side=abs(d.x*dir.y-d.y*dir.x);
            float L=r*(1.45+1.2*fract(sin(sd*12.9+fk*78.2)*437.5)), t=clamp((along-r*.7)/(L-r*.7),0.,1.);
            float w=.016*sz*(1.-t);
            if(along>r*.7 && along<L) ink=max(ink,1.-smoothstep(w*.6,w,side));
          }
          for(int k=0;k<2;k++){                                       // broken rings: three arcs each, thick in the middle
            float R=r*(1.5+.38*float(k)), seg=fract((a+sd*(1.+float(k)))/6.2832*3.);
            float on=step(seg,.58)*sin(clamp(seg/.58,0.,1.)*3.1416);
            float w=.0065*sz*on;
            ink=max(ink,(1.-smoothstep(w*.5,w,abs(l-R)))*step(.05,on));
          }
        }
        vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
        if(dot(n,-vPos)<0.) n=-n;                         // light both sides of the paper
        vec3 L=normalize(vec3(-.45,.6,1.));
        float d=max(dot(n,L),0.);
        vec3 col;
        if(gl_FrontFacing) col=texture2D(uMap,vUv).rgb;
        else {
          // the back of an old sheet: the print showing through mirrored and soft,
          // the front's stains and wear seen through the paper, and its own grain
          vec2 bu=vec2(1.-vUv.x,vUv.y);
          vec3 thru=texture2D(uMap,bu,2.5).rgb;
          float ink=1.-clamp(dot(thru,vec3(.3,.6,.1))/.85,0.,1.);
          float gr=fract(sin(dot(floor(vUv*900.),vec2(12.9898,78.233)))*43758.5453);
          col=vec3(.79,.93,.2)*(1.-.2*ink)*(.94+.1*gr);
          col=mix(col,thru*vec3(.95,.97,.9),.12);
        }
        col*=1.-.55*vIn;                                   // shade inside the open fold
        // matte paper: soft light when flat, a little more contrast between faces as a plane
        float key=mix(.64+.34*d, .5+.5*d, uPlane);      // matte: never brighter than the paper itself
        col=mix(col,vec3(.04),ink);
        gl_FragColor=vec4(col*key,1.);
      }`,
  });


  // ── space: stars of different sizes that twinkle, a few big ones, and shooting stars ──
  const N = 1600, sp = new Float32Array(N * 3), sc0 = new Float32Array(N * 3), ssz = new Float32Array(N), sph = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    sp[i * 3] = (Math.random() - .5) * 40; sp[i * 3 + 1] = (Math.random() - .5) * 26; sp[i * 3 + 2] = -41 + Math.random() * 40;
    const lime = Math.random() < .1, b = .6 + Math.random() * .4;
    sc0[i * 3] = lime ? .83 * b : b; sc0[i * 3 + 1] = b; sc0[i * 3 + 2] = lime ? .16 * b : b;
    const big = Math.random() < .03;
    ssz[i] = big ? 3 + Math.random() * 2.5 : .6 + Math.pow(Math.random(), 3) * 1.6;
    sph[i] = Math.random() * 6.283;
  }
  const sg2 = new THREE.BufferGeometry();
  sg2.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  sg2.setAttribute('color', new THREE.BufferAttribute(sc0, 3));
  sg2.setAttribute('size', new THREE.BufferAttribute(ssz, 1));
  sg2.setAttribute('phase', new THREE.BufferAttribute(sph, 1));
  const starMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPx: { value: Math.min(devicePixelRatio, 2) } },
    vertexShader: `attribute float size; attribute float phase; uniform float uTime; uniform float uPx; varying vec3 vC; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv;
        float tw = .55 + .45 * sin(uTime * (1.2 + fract(phase) * 2.5) + phase * 7.);
        vA = tw * smoothstep(-50., -35., mv.z) * smoothstep(-11., -15., mv.z); vC = color;
        gl_PointSize = size * uPx * (42. / -mv.z) * (.8 + .4 * tw); }`,
    fragmentShader: `varying vec3 vC; varying float vA;
      void main(){ vec2 q = gl_PointCoord - .5; float d = length(q);
        float core = smoothstep(.5, .0, d); float cross = max(0., 1. - abs(q.x) * 14.) * smoothstep(.5,.0,abs(q.y)) + max(0., 1. - abs(q.y) * 14.) * smoothstep(.5,.0,abs(q.x));
        float a = (pow(core, 3.) + cross * .35) * vA; if (a < .01) discard; gl_FragColor = vec4(vC * a, a); }`,
    vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const stars = new THREE.Points(sg2, starMat);
  scene.add(stars);
  // shooting stars: thin streaks that fade out at the tail
  const shots = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([1, 1, 1, 0, 0, 0]), 3));
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    l.visible = false; scene.add(l); shots.push({ l, life: 0, next: 1 + k * 2.3 + Math.random() * 2 });
  }
  const fireShot = (o) => {
    const z = -6 - Math.random() * 10, spread = (8 - z) * .5;
    o.p = new THREE.Vector3((Math.random() - .2) * spread * 1.6, spread * (.3 + Math.random() * .5), z);
    const ang = Math.PI + .35 + Math.random() * .5; o.d = new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0).multiplyScalar(spread * (1.4 + Math.random()));
    o.len = spread * (.15 + Math.random() * .12); o.life = 1; o.l.visible = true;
  };
  const tickShots = (dt) => {
    for (const o of shots) {
      if (o.life <= 0) { o.next -= dt; if (o.next <= 0) { fireShot(o); o.next = 2.5 + Math.random() * 4; } continue; }
      o.life -= dt * 1.4; o.p.addScaledVector(o.d, dt);
      const tail = o.p.clone().addScaledVector(o.d.clone().normalize(), -o.len);
      const pa = o.l.geometry.attributes.position.array; pa.set([o.p.x, o.p.y, o.p.z, tail.x, tail.y, tail.z]);
      o.l.geometry.attributes.position.needsUpdate = true;
      const fade = Math.sin(Math.max(o.life, 0) * Math.PI); o.l.geometry.attributes.color.array.set([fade, fade, fade * .9, 0, 0, 0]);
      o.l.geometry.attributes.color.needsUpdate = true;
      if (o.life <= 0) o.l.visible = false;
    }
  };
  let lastY = scrollY, warp = 0;

  let geo = new THREE.PlaneGeometry(PW, PH, LAND ? 200 : 150, LAND ? 150 : 200);
  const mesh = new THREE.Mesh(geo, mat);
  const fly = new THREE.Group(), tilt = new THREE.Group(), out = new THREE.Group();
  fly.add(mesh); tilt.add(fly); out.add(tilt); scene.add(out);


  let visW = 1, visH = 1, scale = 1, G = .22;
  const size = () => {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(MAXPX / Math.max(1, w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    visW = visH * camera.aspect;
    // the opened poster at its biggest (fully grown, before the crease) keeps clear of the menu above
    // and leaves about 11% each side, so on phones it no longer runs off the edges
    const bar = document.querySelector('.bar'), top = (bar ? bar.offsetHeight : 80) + 12;
    const fit = Math.min(visW * .78 / PW, visH * Math.max(.5, 1 - 2 * top / h) / PH);
    scale = Math.min(1.45, visW * .84 / PW, visH * .72 / PH, fit);
    G = Math.max(0, Math.min(.22, fit / scale - 1));
    // tall phones: the screen is much taller than the poster, so when the hero scrolls away the empty
    // starfield under it is long; let the work section come up over most of that empty part
    const posterPx = PH * scale * (1 + G) / visH * h;
    document.documentElement.style.setProperty('--pull', (h > w * 1.3 ? Math.max(0, Math.round((h - posterPx) / 2 - 56)) : 0) + 'px');
    tilt.scale.setScalar(scale);
  };
  size();
  // window resized: refit right away; if the screen turned from wide to tall (or back), redraw the sheet the other way round
  let rq, busy = false;
  const onResize = () => {
    cancelAnimationFrame(rq);
    rq = requestAnimationFrame(async () => {
      size();
      const L = isLand();
      if (L === LAND || busy) return;
      busy = true; LAND = L;
      const img = await drawPoster(undefined, LAND);
      PW = LAND ? 4 : 3; PH = LAND ? 3 : 4;
      tex.image = img; tex.needsUpdate = true;
      u.uSize.value.set(PW, PH);
      const old = geo; geo = new THREE.PlaneGeometry(PW, PH, LAND ? 200 : 150, LAND ? 150 : 200);
      mesh.geometry = geo; old.dispose();
      size(); busy = false;
      if (isLand() !== LAND) onResize();
    });
  };
  addEventListener('resize', onResize);
  // the pinned hero is only re-measured once ScrollTrigger has refreshed: fit again then
  window.ScrollTrigger?.addEventListener('refresh', () => size());

  // ── intro: the plane flies in on a curve, then opens flat ──
  // p = where it is on the curve: the load carries it in a little, scrolling does the rest
  const f = { p: 0, auto: 0, s: 0, t: 0 };
  // a quadratic curve: in low from the bottom left, a lift, then a glide into the centre
  // a new route on every visit: side, height, depth, bend and where the loop happens
  const rr = (a, b) => a + Math.random() * (b - a);
  const RT = { dir: Math.random() < .5 ? -1 : 1, sy: rr(-.3, .35), sz: rr(-11, -6), by: rr(-.45, .1), bz: rr(-4, -1.5), bx: rr(.12, .32) };
  const pts = () => [new THREE.Vector3(RT.dir * visW * .95, visH * RT.sy, RT.sz), new THREE.Vector3(RT.dir * visW * RT.bx, visH * RT.by, RT.bz), new THREE.Vector3(0, .1, 0)];
  const path = t => { const [a, b, e] = pts(), m = 1 - t; return a.multiplyScalar(m * m).add(b.multiplyScalar(2 * m * t)).add(e.multiplyScalar(t * t)); };
  // its direction, worked out from the curve itself so it never snaps at the end
  const tangent = t => { const [a, b, e] = pts(); return b.clone().sub(a).multiplyScalar(2 * (1 - t)).add(e.sub(b).multiplyScalar(2 * t)); };
  const qFly = new THREE.Quaternion(), qFlat = new THREE.Quaternion(), mBasis = new THREE.Matrix4(), qBank = new THREE.Quaternion();
  // roller-coaster loop: between L0 and L1 on the curve the plane goes once round a vertical circle
  const L0 = rr(.42, .5), L1 = L0 + rr(.3, .36), R = rr(.9, 1.35);
  const theta = p => { const x = Math.min(Math.max((p - L0) / (L1 - L0), 0), 1); return Math.PI * 2 * x * x * (3 - 2 * x); };
  const pos = p => { const th = theta(p); return path(p).add(new THREE.Vector3(-RT.dir * R * Math.sin(th), R * (1 - Math.cos(th)), 0)); };
  const placeFly = () => {
    f.p = f.s;
    fly.position.copy(pos(f.p));
    const air = u.uPlane.value;
    // nose along the real path (loop included); wing tops face the loop's centre, so it rides inside it upside down at the top
    const h = .002, p0 = Math.max(f.p - h, 0), p1 = Math.min(f.p + h, 1);
    const fwd = pos(p1).sub(pos(p0)); if (fwd.lengthSq() < 1e-10) fwd.copy(tangent(f.p)); fwd.normalize();
    const th = theta(f.p);
    const up = new THREE.Vector3(RT.dir * Math.sin(th), Math.cos(th), .45).normalize();
    up.sub(fwd.clone().multiplyScalar(up.dot(fwd))).normalize();
    const side = new THREE.Vector3().crossVectors(fwd, up);
    mBasis.makeBasis(side, fwd, up);
    qFly.setFromRotationMatrix(mBasis);
    qBank.setFromAxisAngle(new THREE.Vector3(0, 1, 0), .15 * Math.sin(f.p * 9 + f.t * 1.3));
    qFly.multiply(qBank);
    fly.quaternion.slerpQuaternions(qFlat, qFly, air);
    // far away it is small; it grows as it comes close
    const sf = Math.min(.4 + .65 * f.p, 1);
    fly.scale.setScalar(1 - (1 - sf) * air);
  };
  placeFly();
  // the plane starts out of view, so the browser only built its shader the moment it first flew in:
  // a 3-4 s freeze on a first visit. Build it now, in the background where the browser allows it.
  // until it is ready the plane is simply not drawn (it is still off screen at first), so nothing waits on it
  let planeReady = !renderer.compileAsync;
  renderer.compileAsync?.(scene, camera).then(() => { planeReady = true; }, () => { planeReady = true; });
  // nothing on screen at first but space: the plane waits out of view until the scroll
  // the hint fades in with CSS: a gsap fade-in here made the scroll fade-out below read opacity 0
  // as its start, so the hint never went away
  gsap.from('.bar', { opacity: 0, duration: 1, delay: .8 });

  // scroll: it flies to the centre, opens into the poster, then creases a little
  const st = { c: 0 };
  // pinned story, about half its old length (visitors found the 380% flight slow): loop-the-loop flight → unfold → grow → slight crease → hold
  const dive = { k: 0 }, grow = { g: 0 };
  gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: '+=200%', pin: true, scrub: .8 } })
    .to(f, { s: 1, duration: .62, ease: 'none' }, 0)
    .to(u.uPlane, { value: 0, duration: .12, ease: 'power2.inOut' }, .6)
    .to(grow, { g: 1, duration: .1, ease: 'power2.out' }, .7)
    .to(u.uCrease, { value: .5, duration: .1 }, .82)
    .to(st, { c: 1, duration: .12, ease: 'none' }, .82)
    .to({}, { duration: .06 }, .94);
  gsap.fromTo('.hint', { opacity: 1 }, { opacity: 0, ease: 'none', immediateRender: false, scrollTrigger: { start: 0, end: () => innerHeight * .1, scrub: true } });   // plain page scroll: with the hero as trigger it started only after the pinned story

  // shots: once the plane has opened into the poster, a click (or tap) on it punches a dent where it lands
  // and crumples the paper around it, cartoon-style; stop shooting and it slowly smooths back out
  // where on the sheet a shot lands: render the bent sheet once, 1 pixel under the pointer, writing
  // each fragment's flat sheet position, so the hole goes exactly where the shot was seen to land
  const pickMat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: mat.vertexShader,
    fragmentShader: 'varying vec2 vP; void main(){ gl_FragColor = vec4(vP, 1., 1.); }' });
  const pickRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.FloatType }), px = new Float32Array(4);
  // build the pick shader and the shooting-star lines now too, so the first click or star doesn't stall
  if (renderer.compileAsync) {
    mesh.material = pickMat; renderer.compileAsync(out, camera, scene).catch(() => {}); mesh.material = mat;
    shots.forEach(o => { o.l.visible = true; }); renderer.compileAsync(scene, camera).catch(() => {}); shots.forEach(o => { o.l.visible = false; });
  }
  const pick = (cx, cy) => {
    const r = cv.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) return null;
    const keep = renderer.getClearAlpha(), kc = new THREE.Color(); renderer.getClearColor(kc);
    camera.setViewOffset(r.width, r.height, x, y, 1, 1);
    mesh.material = pickMat; renderer.setRenderTarget(pickRT); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(out, camera);
    renderer.readRenderTargetPixels(pickRT, 0, 0, 1, 1, px);
    renderer.setRenderTarget(null); renderer.setClearColor(kc, keep); mesh.material = mat; camera.clearViewOffset();
    return px[3] > .5 ? { x: px[0], y: px[1] } : null;
  };
  const hits = Array.from({ length: 8 }, () => ({ x: 0, y: 0, s: 0 })); let hitN = 0, lastHit = -9, kick = 0;
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || matchMedia('(hover: none)').matches) return;   // phones and tablets: no shooting
    if (u.uPlane.value > .15 || e.button > 0 || e.target.closest('a,button,dialog,input')) return;
    const hr = hero.getBoundingClientRect(); if (hr.bottom < innerHeight * .5) return;
    const lp = pick(e.clientX, e.clientY); if (!lp) return;
    const h = hits[hitN++ % hits.length]; h.x = lp.x; h.y = lp.y; h.s = 0;
    gsap.to(h, { s: 1, duration: .45, ease: 'back.out(3)' });
    lastHit = performance.now(); kick = 1;
  });
  const tickHits = (dt) => {
    const idle = (performance.now() - lastHit) / 1000;
    hits.forEach((h, i) => { if (idle > 2) h.s = Math.max(0, h.s - dt * .4); u.uHits.value[i].set(h.x, h.y, h.s); });
    kick *= .86;
  };

  // pointer: the poster leans a little toward the cursor
  const ptr = { x: 0, y: 0 };
  addEventListener('pointermove', e => { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5; });

  // nothing is drawn once the hero has scrolled away: it kept the phone's GPU busy down at Contact
  let heroOn = true;
  new IntersectionObserver(e => { heroOn = e[0].isIntersecting; }).observe(hero);
  gsap.ticker.add((t, dt) => {
    if (!heroOn) { lastY = scrollY; return; }
    u.uTime.value = t;
    // stars drift toward us; a scroll gives them a burst of speed
    const dy = Math.abs(scrollY - lastY); lastY = scrollY;
    warp += (Math.min(dy * .02, 1.2) - warp) * .08;
    const v = (.012 + warp * .25) * dt / 16;
    starMat.uniforms.uTime.value = t; tickShots(Math.min(dt / 1000, .05));
    const pa = sg2.attributes.position.array;
    for (let i = 2; i < pa.length; i += 3) { pa[i] += v; if (pa[i] > -1) pa[i] -= 40; }
    sg2.attributes.position.needsUpdate = true;
    stars.rotation.z = t * .01 + ptr.x * .05; stars.rotation.x = ptr.y * .04;
    f.t = t; placeFly(); mesh.visible = planeReady; tickHits(Math.min(dt / 1000, .05));
    u.uCrumple.value = st.c * .26;
    const k = dive.k, calm = 1 - Math.min(k * 2, 1);
    out.rotation.z = -st.c * .12 * calm;
    out.rotation.x = -st.c * .35 * calm;
    // aim at the top lines of type while closing in, then fly through them
    out.position.set(0, st.c * .25 * calm - k * 1.3 * tilt.scale.x, k * 9.6);
    out.scale.setScalar((1 + grow.g * G) * (1 - st.c * .1 * calm));
    tilt.rotation.y += ((ptr.x * .3) - tilt.rotation.y) * .06;
    tilt.rotation.x += ((ptr.y * .2) - tilt.rotation.x) * .06;
    tilt.position.set((Math.random() - .5) * kick * .08, (Math.random() - .5) * kick * .08, -kick * .15);
    renderer.render(scene, camera);
  });
}
