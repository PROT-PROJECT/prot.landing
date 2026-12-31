/* PROT landing: the attendance beacon.
   1) #beacon: the real device (72 x 72 x 22 mm) drawn in 3D by one shader, no library; it sways by itself and turns by dragging.
      Without WebGL2 the still picture under the canvas stays.
   2) step 03 of the process: --- beacon, app, calendar --- one phase at a time, in the card, the phone and the list together. */
(function () {
  'use strict';
  var root = document.documentElement;

  /* ---------- the flow in step 03 ---------- */
  var start = document.getElementById('start'), phase = 0, flowT = 0;
  function setPhase(n) { phase = n; if (start) start.setAttribute('data-bf', n); }
  function play() {                                          /* from the first phase; the last one rests a little longer */
    clearTimeout(flowT); setPhase(0);
    (function next() { flowT = setTimeout(function () { setPhase((phase + 1) % 3); next(); }, phase === 2 ? 2600 : 1700); })();
  }
  function stop() { clearTimeout(flowT); }
  window.IBeacon = { play: play, draw: null };
  if (start && window.IntersectionObserver) {
    new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) play(); else stop(); }).observe(start);
  }

  /* ---------- the device ---------- */
  var box = document.querySelector('.bc-view'), cv = box && box.querySelector('canvas');
  if (!cv) return;
  var gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return;

  var VS = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  /* one unit is 36 mm: the body is 2 x 2 x .61 */
  var FS = '#version 300 es\nprecision highp float;out vec4 o;uniform vec2 res;uniform mat3 rot;uniform sampler2D logo;' +
    'const float H=.3055,RC=.27,E=.055,F=.27;' +
    'float sq(vec2 p){vec2 q=abs(p)-(1.-RC);return length(max(q,0.))+min(max(q.x,q.y),0.)-RC;}' +
    'float map(vec3 p){float s=sq(p.xy);vec2 w=vec2(s,abs(p.z)-H)+E;' +
    ' float d=min(max(w.x,w.y),0.)+length(max(w,0.))-E;' +
    ' d=max(d,-max(abs(p.z)-.034,-(s+.045)));' +             /* the groove around the side */
    ' if(p.x>0.)d=min(d,max(max(s+.008,abs(p.z)-.048),max(abs(p.y)-.15,.8-p.x)));' + /* the power switch in it */
    ' return d;}' +
    'vec3 nor(vec3 p){vec2 e=vec2(.0015,-.0015);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}' +
    'float line(float d,float w,float px){return 1.-smoothstep(w,w+px,abs(d));}' +
    'bool fine;vec4 ray(vec2 at){vec2 uv=(at*2.-res)/min(res.x,res.y);' +
    ' vec3 ro=vec3(0.,0.,5.4),rd=normalize(vec3(uv*F,-1.));' +
    ' vec3 ro2=ro*rot,rd2=rd*rot;float px=2.*F/min(res.x,res.y);' +
    ' ' +
    ' vec3 k0=(-vec3(1.03,1.03,.335)-ro2)/rd2,k1=(vec3(1.03,1.03,.335)-ro2)/rd2,a0=min(k0,k1),a1=max(k0,k1);' + /* only rays that meet the box around it */
    ' float t=max(max(a0.x,a0.y),a0.z),far=min(min(a1.x,a1.y),a1.z);if(far<t)return vec4(0.);float cov=0.,d=0.,best=1e3,bt=t;bool hit=false;' +
    ' for(int i=0;i<110;i++){d=map(ro2+rd2*t);if(d<best){best=d;bt=t;}if(d<.0006){hit=true;break;}t+=d*.75;if(t>far)break;}' +
    ' if(!hit){cov=1.-smoothstep(0.,px*bt*1.3,best);if(cov<.004)return vec4(0.);t=bt;}else cov=1.;' +
    ' vec3 p=ro2+rd2*t,n=nor(p);px*=t;float s=sq(p.xy);fine=abs(p.z)<.06+px*4.;float face=max(abs(dot(n,rd2)),.15);float ap=px/face;' +
    ' vec3 c=vec3(.965,.967,.972);float gloss=1.;' +
    ' if(abs(p.z)<.05&&s<-.004){' +
    '  bool sw=p.x>.8&&abs(p.y)<.15&&s>-.02;' +
    '  if(sw){c=vec3(.80,.81,.83);float m=min(line(p.z,.024,px),1.);' +
    '   float bar=line(p.z,.004,px)*step(abs(p.y-.07),.03);float ring=line(length(vec2(p.z,p.y+.07))-.024,.004,px);c=mix(c,vec3(.42,.43,.46),max(bar,ring));}' +
    '  else{c=vec3(.60,.61,.64);gloss=.2;}' +
    ' }else if(p.z>H-.03&&s<-.05){' +
    '  float r=length(p.xy);' +
    '  c*=1.-.20*line(s+.075,.004,ap);' +
    '  if(r>.33&&s<-.10){float N=56.,st=6.28318/N;float v=log(r/.33)/(st*.8);float row=floor(v);' +
    '   float a=atan(p.y,p.x)/st+.5*mod(row,2.);vec2 g=vec2(fract(a)-.5,(fract(v)-.5)*.8)*st*r;' +
    '   float cell=st*r,rad=cell*mix(.20,.29,smoothstep(.33,1.1,r));float q=length(g);' +
    '   float hole=1.-smoothstep(rad-ap*.7,rad+ap*.7,q);' +
    '   hole*=1.-smoothstep(-.125,-.105,s);' +
    '   vec3 hc=mix(vec3(.50,.51,.54),vec3(.74,.75,.77),smoothstep(-rad,rad,-g.y));' +
    '   c=mix(c,hc,hole);gloss=mix(1.,.1,hole);}' +
    '  c*=1.-.16*line(r-.305,.006,ap);' +
    '  if(r<.30){c=vec3(.985);vec2 L=vec2(p.x/.52+.5,.5-p.y/.1027);' +
    '   if(L.x>0.&&L.x<1.&&L.y>0.&&L.y<1.){vec4 k=textureGrad(logo,L,vec2(ap/.52,0.)*.7,vec2(0.,ap/.1027)*.7);c=mix(c,k.rgb,k.a);}}' +
    ' }else if(p.z<-H+.03&&s<-.05){c=mix(c,vec3(.76,.77,.79),smoothstep(-.215-ap,-.215,s)*(1.-smoothstep(-.075-ap,-.075,s)));c*=1.-.14*line(s+.215,.004,ap);}' +
    ' vec3 nv=rot*n;vec3 key=normalize(vec3(-.35,.6,.95));float df=max(dot(nv,key),0.);' +
    ' float sky=.5+.5*nv.y;vec3 h=normalize(key-rd);' +
    ' float fr=pow(1.-max(dot(nv,-rd),0.),3.);' +
    ' vec3 lit=vec3(.60,.607,.625)+.17*sky+.36*df;' +
    ' lit+=vec3(.075,.02,.012)*max(dot(nv,normalize(vec3(.9,-.35,.1))),0.);' + /* the stage is coral: a little of it comes back */
    ' c=c*lit+gloss*(.10*pow(max(dot(nv,h),0.),60.)+.05*fr);' +
    ' c=min(c,1.);return vec4(c*cov,cov);}' +
    /* the thin groove gets four more rays, the rest is smooth with one */
    'void main(){fine=false;vec2 q=gl_FragCoord.xy;o=ray(q);if(fine)o=(ray(q+vec2(.125,.375))+ray(q+vec2(-.375,.125))+ray(q+vec2(-.125,-.375))+ray(q+vec2(.375,-.125)))*.25;}';

  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { if (window.console) console.warn('beacon', gl.getProgramInfoLog(pr)); return; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(pr, 'a'));
  gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  var uRes = gl.getUniformLocation(pr, 'res'), uRot = gl.getUniformLocation(pr, 'rot');

  function size() {
    var k = Math.min(window.devicePixelRatio || 1, 2), w = Math.min(1000, Math.round(cv.clientWidth * k));
    if (w && cv.width !== w) { cv.width = cv.height = w; }
  }
  function draw(yaw, pitch) {
    var a = Math.sin(yaw), b = Math.cos(yaw), c = Math.sin(pitch), d = Math.cos(pitch);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(uRes, cv.width, cv.height);
    gl.uniformMatrix3fv(uRot, false, [b, c * a, -d * a, 0, d, c, a, -c * b, d * b]); /* pitch after yaw, by columns */
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return cv;
  }

  var img = new Image(), seen = false, raf = 0, lost = false;
  var yaw = -0.6, pitch = 0.34, vy = 0, hold = false, px = 0, py = 0, rest = 0, t0 = 0, last = 0;
  function frame(now) {
    raf = 0;
    if (!seen || lost) return;
    var dt = Math.min(50, now - last || 16); last = now;
    if (!hold) {
      if (Math.abs(vy) > 0.0001) { yaw += vy * dt; vy *= Math.pow(0.995, dt); rest = now; }
      else if (now - rest > 1200) {                          /* back to the slow sway, by the shortest way round */
        t0 += dt;
        var to = -0.12 + 0.62 * Math.sin(t0 / 2100 - 0.9), k = 1 - Math.pow(0.9985, dt);
        var gap = Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw));
        yaw += gap * k; pitch += (0.3 + 0.08 * Math.sin(t0 / 2900) - pitch) * k;
      }
    }
    size(); draw(yaw, pitch);
    raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && seen && !lost) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  cv.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button) return;
    hold = true; vy = 0; px = e.clientX; py = e.clientY; box.classList.add('is-drag');
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  });
  cv.addEventListener('pointermove', function (e) {
    if (!hold) return;
    var dx = (e.clientX - px) * 0.0105;
    yaw += dx; vy = vy * 0.6 + dx / 16 * 0.4;
    pitch = Math.max(-0.7, Math.min(0.9, pitch + (e.clientY - py) * 0.008));
    px = e.clientX; py = e.clientY;
  });
  function up() { if (!hold) return; hold = false; rest = performance.now(); vy = Math.max(-0.006, Math.min(0.006, vy)); box.classList.remove('is-drag'); }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('webglcontextlost', function () { lost = true; box.classList.remove('is-live'); });

  img.onload = function () {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 256;
    c.getContext('2d').drawImage(img, 0, 0, 1024, 256);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    size(); draw(yaw, pitch);
    box.classList.add('is-live');
    window.IBeacon.draw = draw;
    if (!window.IntersectionObserver) { seen = true; wake(); return; }
    new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; wake(); }).observe(box);
  };
  img.src = 'images/wordmark-dark.webp';
})();
