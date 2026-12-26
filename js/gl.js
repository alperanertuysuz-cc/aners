// Küçük WebGL2 yardımcıları
export function glAc(cv){
  const gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
  if(!gl)return null;
  gl.hdr=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.DITHER);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  gl.bos=gl.createVertexArray();return gl;
}
const TAM=`#version 300 es
out vec2 v;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
export function prog(gl,fs,vs=TAM){
  const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const o=gl.createShader(t);gl.shaderSource(o,s.trim());gl.compileShader(o);gl.attachShader(p,o);p[t]=o;}
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error((gl.getShaderInfoLog(p[gl.FRAGMENT_SHADER])||'')+(gl.getShaderInfoLog(p[gl.VERTEX_SHADER])||'')+gl.getProgramInfoLog(p));
  const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace('[0]','');u[k]=gl.getUniformLocation(p,a.name);}
  gl.useProgram(p);let b=0;for(const k in u)if(k[0]=='t'&&k[1]>='A'&&k[1]<='Z'){gl.uniform1i(u[k],b);u['_'+k]=b++;}
  return{p,u};
}
export function doku(gl,w,h,o={}){
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,t);
  const f=o.f||gl.RGBA8;gl.texStorage2D(gl.TEXTURE_2D,o.mip?Math.floor(Math.log2(Math.max(w,h)))+1:1,f,w,h);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,o.rs?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,o.rt?gl.REPEAT:gl.CLAMP_TO_EDGE);
  return{t,w,h};
}
export function hedef(gl,w,h,f){
  const d=doku(gl,w,h,{f});d.fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,d.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,d.t,0);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return d;
}
export function sil(gl,d){if(d){gl.deleteTexture(d.t);if(d.fb)gl.deleteFramebuffer(d.fb);}}
export function resimDoku(gl,im,o={}){
  const d=doku(gl,im.width,im.height,o);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!o.pm);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  if(o.mip)gl.generateMipmap(gl.TEXTURE_2D);return d;
}
export function bagla(gl,p,ad,d){gl.activeTexture(gl.TEXTURE0+p.u['_'+ad]);gl.bindTexture(gl.TEXTURE_2D,d.t);}
// Örnek başına değişen dörtgen tamponu: her karede bütün olarak yüklenir (parça yükleme Pi sürücüsünde bekletiyor)
export class Yigin{
  constructor(gl,n,k){this.gl=gl;this.a=new Float32Array(n*k);this.k=k;this.n=n;this.b=gl.createBuffer();this.v=gl.createVertexArray();gl.bindVertexArray(this.v);gl.bindBuffer(gl.ARRAY_BUFFER,this.b);
    for(let i=0;i<k/4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,k*4,i*16);gl.vertexAttribDivisor(i,1);}gl.bindVertexArray(null);}
  ciz(n){if(!n)return;const gl=this.gl;gl.bindVertexArray(this.v);gl.bindBuffer(gl.ARRAY_BUFFER,this.b);gl.bufferData(gl.ARRAY_BUFFER,this.a.subarray(0,n*this.k),gl.STREAM_DRAW);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.bindVertexArray(gl.bos);}
}
export const tam=gl=>gl.drawArrays(gl.TRIANGLES,0,3);
