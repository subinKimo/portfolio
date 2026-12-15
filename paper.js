// Hero: a paper plane flies in, opens into a flat poster, and on scroll
// gets crumpled up and bounces off the screen.
import * as THREE from 'three';

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const hero = document.querySelector('.hero');
const cv = document.getElementById('paper');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !window.gsap;

// ── the poster, drawn with real type ──
async function drawPoster() {
  await Promise.all([
    document.fonts.load('400 200px Tanker'),
    document.fonts.load('700 30px "Space Mono"'),
    document.fonts.load('600 40px "Inter Tight"'),
    document.fonts.load('900 60px "Pretendard Variable"'),
  ]).catch(() => {});
  const W = 1500, H = 2000, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#D4FF2A'; g.fillRect(0, 0, W, H);
  // paper grain
  const im = g.getImageData(0, 0, W, H), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(im, 0, 0);

  const M = 80, ink = '#0C0C0C', lime = '#D4FF2A';
  const mono = (sz) => `700 ${sz}px "Space Mono"`;
  g.fillStyle = ink; g.textBaseline = 'alphabetic';

  // crop marks in the corners
  g.lineWidth = 3; g.strokeStyle = ink;
  for (const [x, y] of [[40, 40], [W - 40, 40], [40, H - 40], [W - 40, H - 40]]) {
    g.beginPath(); g.moveTo(x - 22, y); g.lineTo(x + 22, y); g.moveTo(x, y - 22); g.lineTo(x, y + 22); g.stroke();
    g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.stroke();
  }

  // top row
  g.font = mono(30);
  g.fillText('(PORTFOLIO)', M, 130);
  g.textAlign = 'center'; g.fillText('№ 2026', W / 2, 130);
  g.textAlign = 'right'; g.fillText('SEOUL / KR', W - M, 130); g.textAlign = 'left';
  g.fillRect(M, 152, W - M * 2, 4);

  // the name, as big as the sheet allows
  const big = (txt, y, width, x = M) => {
    g.font = '400 100px Tanker';
    const size = 100 * width / g.measureText(txt).width;
    g.font = `400 ${size}px Tanker`;
    const m = g.measureText(txt);
    g.fillText(txt, x, y + m.actualBoundingBoxAscent);
    return y + m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  };
  let y = big('KIM', 190, W - M * 2) + 24;
  y = big('SUBIN', y, W - M * 2) + 34;

  // black band with the job title knocked out
  const bandH = 220;
  g.fillRect(0, y, W, bandH);
  g.fillStyle = lime;
  g.font = '400 100px Tanker';
  let size = 100 * (W - M * 2) / g.measureText('UX/UI DESIGNER').width;
  g.font = `400 ${size}px Tanker`;
  const mt = g.measureText('UX/UI DESIGNER');
  const th = mt.actualBoundingBoxAscent + mt.actualBoundingBoxDescent;
  const sc = Math.min(1, (bandH - 60) / th);
  g.font = `400 ${size * sc}px Tanker`;
  g.fillText('UX/UI DESIGNER', M, y + (bandH + th * sc) / 2 - mt.actualBoundingBoxDescent * sc);
  g.fillStyle = ink;
  y += bandH + 50;

  // bottom: barcode, a few lines, the Korean name
  let bx = M;
  for (let i = 0; i < 46; i++) { const w = [3, 3, 6, 9][(i * 7 + (i >> 2)) % 4]; if (i % 3 !== 1) g.fillRect(bx, y, w, 130); bx += w + 5; }
  g.font = mono(22); g.fillText('KS-2016-2026', M, y + 165);
  g.font = mono(28);
  g.fillText('LG APPS', 620, y + 30);
  g.fillText('DODAM', 620, y + 72);
  g.fillText('PETMON', 620, y + 114);
  g.fillText('THINQ', 620, y + 156);
  g.textAlign = 'right';
  g.font = '900 120px "Pretendard Variable"';
  g.fillText('김수빈', W - M, y + 150);
  g.textAlign = 'left';

  // a round sticker slapped on at an angle
  g.save();
  g.translate(W - 290, 820); g.rotate(-.21);
  g.beginPath(); g.arc(0, 0, 190, 0, Math.PI * 2); g.fillStyle = ink; g.fill();
  g.strokeStyle = lime; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 172, 0, Math.PI * 2); g.stroke();
  g.fillStyle = lime; g.font = mono(26); g.textAlign = 'center';
  const ring = '• OPEN TO WORK • OPEN TO WORK ';
  for (let i = 0; i < ring.length; i++) {
    g.save(); g.rotate(i / ring.length * Math.PI * 2); g.fillText(ring[i], 0, -140); g.restore();
  }
  g.font = '400 150px Tanker'; g.fillText('10Y', 0, 48);
  g.restore();
  g.textAlign = 'left';
  return c;
}

const poster = await drawPoster();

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
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
  camera.position.z = 10;

  const PW = 3, PH = 4;
  const tex = new THREE.CanvasTexture(poster);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const u = {
    uMap: { value: tex }, uSize: { value: new THREE.Vector2(PW, PH) },
    uPlane: { value: 1 }, uCrumple: { value: 0 }, uCrease: { value: 0 }, uTime: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      uniform vec2 uSize; uniform float uPlane, uCrumple, uCrease, uTime;
      varying vec2 vUv; varying vec3 vPos;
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
        float nose=smoothstep(0.,.18,1.-t);
        float span=(1.-t)*.9+.04;
        float k=.34, x, z;
        float y=(t-.5)*uSize.y*.95;
        float keel=.62*nose;
        if(a<k){ float f=a/k; x=sg*(.02+f*.03)*nose; z=-keel*(1.-f); }
        else { float w=(a-k)/(1.-k); x=sg*(.05*nose+w*uSize.x*.6*span); z=w*w*.12+w*.3*span; }
        z+=sin(y*2.2-uTime*10.)*.022*span;
        return vec3(x,y,z);
      }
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
        vUv=uv; vec2 p=position.xy;
        float c=uCrumple;
        vec3 pos=c>.001?mix(shape(p,c),facets(p,c),smoothstep(0.,.12,c)):shape(p,0.);
        vec4 mv=modelViewMatrix*vec4(pos,1.);
        vPos=mv.xyz; gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap; varying vec2 vUv; varying vec3 vPos;
      void main(){
        vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
        vec3 L=normalize(vec3(-.45,.6,1.));
        float d=max(dot(n,L),0.);
        float sp=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),48.)*.22;
        vec3 col=gl_FrontFacing?texture2D(uMap,vUv).rgb:vec3(.8,.95,.2);
        gl_FragColor=vec4(col*(.46+.72*d)+sp,1.);
      }`,
  });

  const geo = new THREE.PlaneGeometry(PW, PH, 150, 200);
  const mesh = new THREE.Mesh(geo, mat);
  const fly = new THREE.Group(), tilt = new THREE.Group(), out = new THREE.Group();
  fly.add(mesh); tilt.add(fly); out.add(tilt); scene.add(out);

  // soft shadow that shows up when the ball hits the floor
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const sg = sc.getContext('2d'), gr = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  sg.fillStyle = gr; sg.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, opacity: 0, depthWrite: false }));
  scene.add(shadow);

  let visW = 1, visH = 1, scale = 1;
  const size = () => {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    visW = visH * camera.aspect;
    scale = Math.min(1, visW * .84 / PW, visH * .72 / PH);
    tilt.scale.setScalar(scale);
  };
  size(); addEventListener('resize', size);

  // ── intro: the plane flies in on a curve, then opens flat ──
  const f = { p: 0 };
  // a quadratic curve: in low from the bottom left, a lift, then a glide into the centre
  const pts = () => [new THREE.Vector3(-visW * .8, -visH * .35, 2.5), new THREE.Vector3(-visW * .42, -visH * .32, 1.2), new THREE.Vector3(0, .1, 0)];
  const path = t => { const [a, b, e] = pts(), m = 1 - t; return a.multiplyScalar(m * m).add(b.multiplyScalar(2 * m * t)).add(e.multiplyScalar(t * t)); };
  // its direction, worked out from the curve itself so it never snaps at the end
  const tangent = t => { const [a, b, e] = pts(); return b.clone().sub(a).multiplyScalar(2 * (1 - t)).add(e.sub(b).multiplyScalar(2 * t)); };
  const qFly = new THREE.Quaternion(), qFlat = new THREE.Quaternion(), mBasis = new THREE.Matrix4(), qBank = new THREE.Quaternion();
  const placeFly = () => {
    fly.position.copy(path(f.p));
    const air = u.uPlane.value;
    // nose along the flight path, wing tops facing up and a little toward us, keel hanging below
    const fwd = tangent(f.p).normalize();
    const up = new THREE.Vector3(0, 1, .7).normalize();
    up.sub(fwd.clone().multiplyScalar(up.dot(fwd))).normalize();
    const side = new THREE.Vector3().crossVectors(fwd, up);
    mBasis.makeBasis(side, fwd, up);
    qFly.setFromRotationMatrix(mBasis);
    qBank.setFromAxisAngle(new THREE.Vector3(0, 1, 0), .22 * Math.sin(f.p * 7));
    qFly.multiply(qBank);
    fly.quaternion.slerpQuaternions(qFlat, qFly, air);
    fly.scale.setScalar(1 - .45 * air);
  };
  placeFly();
  gsap.timeline({ delay: .2 })
    .to(f, { p: 1, duration: 2.3, ease: 'power2.inOut', onUpdate: placeFly })
    .to(u.uPlane, { value: 0, duration: 1.4, ease: 'expo.inOut', onUpdate: placeFly }, '-=.25')
    .to(u.uCrease, { value: 1, duration: .6 }, '<')
    .to(u.uCrease, { value: .35, duration: 1.2, ease: 'power2.out' })
    .from('.bar, .hint', { opacity: 0, duration: 1 }, 2.2);

  // ── scroll: crumple, then bounce out to the right ──
  const st = { c: 0, q: 0 };
  gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: '+=140%', pin: true, scrub: .8 } })
    .to(st, { c: 1, duration: .38, ease: 'power2.in' })
    .to(st, { q: 1, duration: .62, ease: 'none' });
  gsap.to('.hint', { opacity: 0, scrollTrigger: { trigger: hero, start: 'top top', end: '+=15%', scrub: true } });

  // pointer: the poster leans a little toward the cursor
  const ptr = { x: 0, y: 0 };
  addEventListener('pointermove', e => { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5; });

  gsap.ticker.add(t => {
    u.uTime.value = t;
    u.uCrumple.value = st.c;
    const ground = -visH / 2 + 1.5 * scale + .2;
    const q = st.q;
    const y = q > 0 ? ground * (1 - Math.abs(Math.cos(q * Math.PI * 3.3)) * Math.pow(1 - q, 1.4)) : 0;
    out.position.set(q * (visW / 2 + 2.4), y, 0);
    out.rotation.z = -q * 11 - st.c * .6;
    out.rotation.x = st.c * .4;
    const lean = 1 - st.c;
    tilt.rotation.y += ((ptr.x * .35) * lean - tilt.rotation.y) * .06;
    tilt.rotation.x += ((ptr.y * .25) * lean - tilt.rotation.x) * .06;
    const air = Math.max(0, out.position.y - ground);
    shadow.position.set(out.position.x, ground - .9 * scale, -1);
    shadow.scale.setScalar(scale * (1.1 - Math.min(air, 2) * .2));
    shadow.material.opacity = q > 0 ? Math.max(0, .55 - air * .2) : 0;
    renderer.render(scene, camera);
  });
}
