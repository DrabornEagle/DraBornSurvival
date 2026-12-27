// Doku keskinleştirme: her karede çalışan keskinleştirme geçişinin yerine, yükleme sırasında bir kez. Yakın dört seviyenin her biri ayrı keskinleştirilir.
const VS = '#version 300 es\nvoid main(){vec2 p=vec2(float(gl_VertexID%2)*4.-1.,float(gl_VertexID/2)*4.-1.);gl_Position=vec4(p,0.,1.);}';
const FS = '#version 300 es\nprecision highp float;uniform sampler2D t;uniform int l;uniform float k;out vec4 o;void main(){ivec2 s=textureSize(t,l),p=ivec2(gl_FragCoord.xy),m=s-1;vec4 a=texelFetch(t,p,l);vec3 c=sqrt(a.rgb),b=sqrt(texelFetch(t,(p+ivec2(1,0))&m,l).rgb)+sqrt(texelFetch(t,(p+ivec2(m.x,0))&m,l).rgb)+sqrt(texelFetch(t,(p+ivec2(0,1))&m,l).rgb)+sqrt(texelFetch(t,(p+ivec2(0,m.y))&m,l).rgb);c=clamp(c+(c-b*.25)*k,0.,1.);o=vec4(c*c,a.a);}';
export class Kesin {
  static SEV = 4; pr: WebGLProgram | null = null; fb: WebGLFramebuffer | null = null; t: WebGLTexture | null = null; ul: any; uk: any;
  constructor(public gl: WebGL2RenderingContext, public S: number) {
    const sh = (k: number, s: string) => { const x = gl.createShader(k)!; gl.shaderSource(x, s); gl.compileShader(x); return x; }, a = sh(gl.VERTEX_SHADER, VS), b = sh(gl.FRAGMENT_SHADER, FS), p = gl.createProgram()!; gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); gl.deleteShader(a); gl.deleteShader(b); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl.deleteProgram(p); return; }
    this.pr = p; this.ul = gl.getUniformLocation(p, 'l'); this.uk = gl.getUniformLocation(p, 'k'); this.fb = gl.createFramebuffer(); this.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.t); gl.texStorage2D(gl.TEXTURE_2D, Math.log2(S) + 1, gl.SRGB8_ALPHA8, S, S); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  }
  /** katmanın ilk seviyelerini kendi üzerine keskinleştirir; ara resim bellekte tutulmaz */
  yaz(dst: WebGLTexture, n: number, k: number) {
    const gl = this.gl; if (!this.pr) return; gl.bindTexture(gl.TEXTURE_2D, this.t); gl.useProgram(this.pr); gl.bindVertexArray(null); for (const e of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(e); gl.colorMask(true, true, true, true); gl.uniform1f(this.uk, k); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    for (let l = 0; l < Kesin.SEV; l++) { const s = this.S >> l; gl.viewport(0, 0, s, s); gl.uniform1i(this.ul, l); for (let i = 0; i < n; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, dst, l, i); if (!i && !l && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); return; } gl.copyTexSubImage2D(gl.TEXTURE_2D, l, 0, 0, 0, 0, s, s); gl.drawArrays(gl.TRIANGLES, 0, 3); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  sil() { const gl = this.gl; gl.deleteTexture(this.t); gl.deleteFramebuffer(this.fb); gl.deleteProgram(this.pr); }
}
