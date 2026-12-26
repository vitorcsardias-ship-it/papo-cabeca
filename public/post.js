// Acabamento da imagem: sombra de contato, brilho das luzes, fundo levemente desfocado e cor de cinema.
// q = 3 completo, 2 mais leve, 1 sem sombra de contato, 0 direto na tela (aparelhos fracos)
import * as T from './lib/three.js';
const VERT = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const DEPTH = `uniform sampler2D d; uniform mat4 inv; vec3 pos(vec2 u){ vec4 p = inv * vec4(vec3(u, texture2D(d, u).r) * 2. - 1., 1.); return p.xyz / p.w; }`;
export function createPost(R) {
  const ok = !!R.getContext().getExtension('EXT_color_buffer_float') || !!R.getContext().getExtension('EXT_color_buffer_half_float');
  const opt = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
  const pass = (u, f) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])), vertexShader: VERT, fragmentShader: 'varying vec2 v; ' + f });
  const main = new T.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: true, samples: 4 }); main.depthTexture = new T.DepthTexture(4, 4); main.depthTexture.type = T.UnsignedIntType;
  const ao = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, { ...opt, type: T.UnsignedByteType })), N = 5, down = [], up = [];
  for (let i = 0; i < N; i++) { down.push(new T.WebGLRenderTarget(4, 4, opt)); up.push(new T.WebGLRenderTarget(4, 4, opt)); }
  const mAO = pass({ d: main.depthTexture, inv: new T.Matrix4(), k: 1 }, DEPTH + `uniform float k;
    void main(){
      vec3 p = pos(v); if (p.z < -40.) { gl_FragColor = vec4(1.); return; }
      vec3 n = normalize(cross(dFdx(p), dFdy(p))); vec2 c = mod(floor(gl_FragCoord.xy), 4.); float a0 = (c.x + c.y * 4.) * .3927, o = 0.;
      for (int i = 0; i < 12; i++) { float f = (float(i) + .5) / 12., a = a0 + float(i) * 2.4; vec2 u = v + vec2(cos(a) / k, sin(a)) * f * .85 / -p.z; vec3 q = pos(u) - p; float l = dot(q, q); o += max(0., dot(q, n) - .03) / (l + .03) * smoothstep(.75, .1, l); }
      gl_FragColor = vec4(clamp(1. - o * .2, 0., 1.));
    }`);
  const mBlur = pass({ t: null, d: main.depthTexture, inv: mAO.uniforms.inv.value, s: new T.Vector2() }, DEPTH + `uniform sampler2D t; uniform vec2 s;
    void main(){ float z = pos(v).z, a = 0., w = 0.; for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) { vec2 u = v + (vec2(x, y) - 1.5) * s; float k = max(.001, 1. - abs(pos(u).z - z) * 4.); a += texture2D(t, u).r * k; w += k; } gl_FragColor = vec4(a / w); }`);
  const mDown = pass({ t: null, s: new T.Vector2(), first: 0 }, `uniform sampler2D t; uniform vec2 s; uniform float first; vec3 g(vec2 o){ return min(texture2D(t, v + o * s).rgb, vec3(12.)); }
    void main(){ vec3 c = g(vec2(0.)) * .25 + (g(vec2(1., 1.)) + g(vec2(-1., 1.)) + g(vec2(1., -1.)) + g(vec2(-1., -1.))) * .125 + (g(vec2(2., 0.)) + g(vec2(-2., 0.)) + g(vec2(0., 2.)) + g(vec2(0., -2.))) * .0625; gl_FragColor = vec4(c, 1.); }`);
  const mUp = pass({ t: null, b: null, s: new T.Vector2() }, `uniform sampler2D t, b; uniform vec2 s;
    void main(){ vec3 c = vec3(0.); for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) c += texture2D(t, v + vec2(x, y) * s).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); gl_FragColor = vec4(mix(texture2D(b, v).rgb, c / 16., .6), 1.); }`);
  const mEnd = pass({ t: main.texture, a: ao[1].texture, g: up[0].texture, f: down[0].texture, d: main.depthTexture, inv: mAO.uniforms.inv.value, focus: 9, useAO: 1, r: 1, brilho: 1, desf: .7, quente: .95 }, DEPTH + `uniform sampler2D t, a, g, f; uniform float focus, useAO, r, brilho, desf, quente;
    vec3 neutral(vec3 c){ float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < .76) return c; float d2 = .24, np = 1. - d2 * d2 / (p + d2 - .76); c *= np / p; return mix(c, vec3(np), 1. - 1. / (.15 * (p - np) + 1.)); }
    void main(){
      float z = -pos(v).z; vec3 c = texture2D(t, v).rgb; c = mix(c, texture2D(f, v).rgb, smoothstep(focus + 6., focus + 34., z) * desf);
      if (useAO > .5) { float o = texture2D(a, v).r; c *= mix(vec3(.22, .1, .1), vec3(1.), o); }
      c = mix(c, texture2D(g, v).rgb, .16); c += vec3(1., .5, .16) * .1 * brilho * exp(-length((v - vec2(-.02, .8)) * vec2(1.5, 1.3)) * 2.3); c = neutral(c * 1.24); c = mix(c, c * vec3(1.02, 1., quente), .7); c = max(c, 0.) ; c = mix(c, c * c * (3. - 2. * c), .16);
      vec2 q = (v - .5) * vec2(min(r, 1.2), 1.); c *= 1. - .42 * smoothstep(.32, .85, length(q)); c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.02);
      c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
      c += (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) - .5) / 255.; gl_FragColor = vec4(c, 1.);
    }`);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mEnd), qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  const run = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(qs, qc); };
  return {
    ok,
    size(w, h) {
      main.setSize(w, h); ao.forEach(x => x.setSize(w >> 1, h >> 1)); let a = w, b = h; for (let i = 0; i < N; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); down[i].setSize(a, b); up[i].setSize(a, b); }
      mAO.uniforms.k.value = mEnd.uniforms.r.value = w / h; mBlur.uniforms.s.value.set(2 / w, 2 / h);
    },
    tom(o) { for (const k in o) mEnd.uniforms[k].value = o[k]; },
    begin() { R.setRenderTarget(main); },
    end(cam, focus, q) {
      mAO.uniforms.inv.value.copy(cam.projectionMatrixInverse); mEnd.uniforms.focus.value = focus; mEnd.uniforms.useAO.value = q > 1 ? 1 : 0;
      if (q > 1) { run(mAO, ao[0]); mBlur.uniforms.t.value = ao[0].texture; run(mBlur, ao[1]); }
      let src = main; for (const x of down) { mDown.uniforms.t.value = src.texture; mDown.uniforms.s.value.set(1 / src.width, 1 / src.height); run(mDown, x); src = x; }
      for (let i = N - 2; i >= 0; i--) { mUp.uniforms.t.value = src.texture; mUp.uniforms.b.value = down[i].texture; mUp.uniforms.s.value.set(1 / src.width, 1 / src.height); run(mUp, up[i]); src = up[i]; }
      run(mEnd, null);
    },
  };
}
