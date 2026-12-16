// Draws the coast for any moment between 1984 and 2026 on the graphics card.
// Every 10 m pixel holds a code; a short table gives its state in 1984 and the year(s) it changed.
const QUAD = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;

const COMMON = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D; precision highp usampler2DArray;
uniform usampler2DArray tiles; uniform usampler2D histories; uniform int index[128];
uniform ivec4 grid;          // width, height, columns, tile size
uniform vec2 centre, size;   // map metres, canvas pixels
uniform float mpp;           // metres per canvas pixel
uniform vec2 years;          // earlier, later
out vec4 colour;
uvec3 history(ivec2 q){
  // beyond the studied box the coast simply runs on north-east and south-west
  if(q.y<0) return uvec3(q.x>5215-q.y*4/5?1u:0u,0u,0u);
  if(q.x<0||q.y>=grid.y) return uvec3(q.y>4953+(190-q.x)*4/5?1u:0u,0u,0u);
  q=min(q,grid.xy-1);
  int i=index[(q.y/grid.w)*grid.z+q.x/grid.w];
  int c=i<0?-1-i:int(texelFetch(tiles,ivec3(q%grid.w,i),0).r);
  return texelFetch(histories,ivec2(c,0),0).rgb;
}
float landAt(uvec3 h,float y){
  float s=float(h.r);
  if(h.g>0u) s=mix(s,1.-float(h.r),clamp(y-float(h.g)+1.,0.,1.));
  if(h.b>0u) s=mix(s,float(h.r),clamp(y-float(h.b)+1.,0.,1.));
  return s;
}
vec2 place(){ vec2 f=gl_FragCoord.xy; f.y=size.y-f.y; return (centre+(f-size*.5)*mpp)/10.; }
`;
const MASK = COMMON + `void main(){ colour=vec4(landAt(history(ivec2(floor(place()))),years.y)); }`;
const BLUR = `#version 300 es
precision highp float; uniform sampler2D img; uniform vec2 dir; out vec4 colour;
void main(){ ivec2 s=textureSize(img,0); vec2 uv=gl_FragCoord.xy/vec2(s); float a=0.,w=0.;
 for(int i=-8;i<=8;i++){ float g=exp(-float(i*i)/26.); a+=g*texture(img,uv+dir*float(i)/vec2(s)).r; w+=g; } colour=vec4(a/w); }`;
const DRAW = COMMON + `
uniform sampler2D halo; uniform vec3 sea,shallow,land,gain,loss,ramp[8]; uniform float stops[8]; uniform bool two; uniform float fresh;
vec3 made(float y){ vec3 c=ramp[0]; for(int i=1;i<8;i++) c=mix(c,ramp[i],clamp((y-stops[i-1])/(stops[i]-stops[i-1]),0.,1.)); return c; }
// colour and land share of one 10 m pixel
vec4 pixel(ivec2 q){
  uvec3 h=history(q); float b=landAt(h,years.y);
  if(two){
    float a=landAt(h,years.x);
    if(a>b) return vec4(mix(land,loss,a-b),a);
    return vec4(mix(land,gain,b-a),b);
  }
  vec3 c=land; float g=float(h.r==0u?h.g:h.b);
  if(g>0.&&years.y>g-1.){ c=made(g); c=mix(c,vec3(1.),fresh*(1.-smoothstep(0.,2.2,years.y-g))*step(years.y,2025.99)); }
  return vec4(c,b);
}
void main(){
  vec2 q=place(); float n=mpp/10.; vec3 c=vec3(0.); float w=0.;
  if(n>1.){
    int k=int(clamp(ceil(n),2.,4.));
    for(int i=0;i<k;i++) for(int j=0;j<k;j++){ vec4 s=pixel(ivec2(floor(q+((vec2(i,j)+.5)/float(k)-.5)*n))); c+=s.rgb*s.a; w+=s.a; }
    c/=max(w,1e-4); w/=float(k*k);
  } else {
    // quadratic B-spline over 3 x 3 pixels: round shores instead of stairs
    ivec2 o=ivec2(floor(q)); vec2 f=fract(q);
    vec3 X=vec3(.5*(1.-f.x)*(1.-f.x),.75-(f.x-.5)*(f.x-.5),.5*f.x*f.x), Y=vec3(.5*(1.-f.y)*(1.-f.y),.75-(f.y-.5)*(f.y-.5),.5*f.y*f.y);
    for(int i=0;i<3;i++) for(int j=0;j<3;j++){ vec4 s=pixel(o+ivec2(i-1,j-1)); float m=X[i]*Y[j]*s.a; c+=s.rgb*m; w+=m; }
    c/=max(w,1e-4); w=smoothstep(.5-n*.6-.02,.5+n*.6+.02,w);
  }
  float s=texture(halo,gl_FragCoord.xy/size).r;
  vec3 water=mix(sea,shallow,smoothstep(0.,.75,s));
  colour=vec4(mix(water,c,w),1.);
}`;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export class Film {
  constructor(canvas, meta, bytes) {
    this.canvas = canvas; this.meta = meta; this.bytes = bytes; this.look = null;
    const gl = this.gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) throw new Error("no WebGL2");
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener("webglcontextrestored", () => { this.lost = false; this.setup(); this.restored?.(); });
    this.setup();
  }
  program(src) {
    const gl = this.gl, p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, QUAD], [gl.FRAGMENT_SHADER, src]]) {
      const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(p, s); p.log = () => gl.getShaderInfoLog(s);
    }
    gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(p.log() || gl.getProgramInfoLog(p));
    const cache = {};
    return { p, at: (n) => (cache[n] ??= gl.getUniformLocation(p, n)) };
  }
  setup() {
    const gl = this.gl, m = this.meta;
    this.mask = this.program(MASK); this.blur = this.program(BLUR); this.main = this.program(DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const plain = (target) => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(target, k, v); };
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture()); plain(gl.TEXTURE_2D_ARRAY);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.R8UI, m.tile, m.tile, m.layers, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, this.bytes);
    const table = new Uint16Array(256 * 4);
    for (let i = 0; i * 3 < m.table.length; i++) table.set(m.table.slice(i * 3, i * 3 + 3), i * 4);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); plain(gl.TEXTURE_2D);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16UI, 256, 1, 0, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, table);
    this.small = [0, 1].map(() => {
      const tex = gl.createTexture(), fb = gl.createFramebuffer();
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex); plain(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return { tex, fb };
    });
    this.sw = 0;
  }
  common(prog, cam, years, w, h, mpp) {
    const gl = this.gl, m = this.meta; gl.useProgram(prog.p);
    gl.uniform1i(prog.at("tiles"), 0); gl.uniform1i(prog.at("histories"), 1);
    gl.uniform1iv(prog.at("index"), Int32Array.from({ length: 128 }, (_, i) => m.index[i] ?? -1));
    gl.uniform4i(prog.at("grid"), m.width, m.height, m.cols, m.tile);
    gl.uniform2f(prog.at("centre"), cam.x, cam.y); gl.uniform2f(prog.at("size"), w, h);
    gl.uniform1f(prog.at("mpp"), mpp); gl.uniform2f(prog.at("years"), ...years);
  }
  draw(cam, years, two) {
    if (this.lost) return;
    const gl = this.gl, dpr = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(cam.w * dpr)), h = Math.max(1, Math.round(cam.h * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    const sw = Math.ceil(cam.w / 4), sh = Math.ceil(cam.h / 4);
    gl.activeTexture(gl.TEXTURE2);
    if (this.sw !== sw || this.sh !== sh) {
      this.sw = sw; this.sh = sh;
      for (const s of this.small) {
        gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, sw, sh, 0, gl.RED, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, s.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.tex, 0);
      }
    }
    const pass = (fb, vw, vh) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, vw, vh); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    this.common(this.mask, cam, years, sw, sh, (cam.s * cam.w) / sw); pass(this.small[0].fb, sw, sh);
    gl.useProgram(this.blur.p); gl.uniform1i(this.blur.at("img"), 2);
    gl.bindTexture(gl.TEXTURE_2D, this.small[0].tex); gl.uniform2f(this.blur.at("dir"), 1, 0); pass(this.small[1].fb, sw, sh);
    gl.bindTexture(gl.TEXTURE_2D, this.small[1].tex); gl.uniform2f(this.blur.at("dir"), 0, 1); pass(this.small[0].fb, sw, sh);
    gl.bindTexture(gl.TEXTURE_2D, this.small[0].tex);
    const m = this.main, k = this.look; this.common(m, cam, years, w, h, (cam.s * cam.w) / w);
    gl.uniform1i(m.at("halo"), 2); gl.uniform1i(m.at("two"), two ? 1 : 0); gl.uniform1f(m.at("fresh"), k.fresh);
    for (const n of ["sea", "shallow", "land", "gain", "loss"]) gl.uniform3fv(m.at(n), hex(k[n]));
    gl.uniform3fv(m.at("ramp"), k.ramp.flatMap((r) => hex(r[1]))); gl.uniform1fv(m.at("stops"), k.ramp.map((r) => r[0]));
    pass(null, w, h);
  }
}
