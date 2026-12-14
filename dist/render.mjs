// Immediate-mode low-poly renderer. The scene is assembled in metres, never
// sorted by actor. GPU and software paths receive the same projected triangles.
const TAU=Math.PI*2;
export const ROOT=[0,0,0,1,0,0,0,1,0,0,0,1];
export function joint(m,x,y,z,yaw=0,pitch=0,roll=0){
  const a=Math.cos(yaw),b=Math.sin(yaw),d=Math.cos(pitch),e=Math.sin(pitch),f=Math.cos(roll),g=Math.sin(roll);
  const t=[m[0]+x*m[3]+y*m[6]+z*m[9],m[1]+x*m[4]+y*m[7]+z*m[10],m[2]+x*m[5]+y*m[8]+z*m[11],0,0,0,0,0,0,0,0,0];
  for(let i=0;i<3;i++){
    const r=m[3+i]*a-m[9+i]*b, l=m[3+i]*b+m[9+i]*a, u=m[6+i]*d+l*e;
    t[3+i]=r*f+u*g;t[6+i]=u*f-r*g;t[9+i]=l*d-m[6+i]*e;
  }
  return t;
}
function shape(contour,profile){
  const vertices=[],faces=[];
  for(const [y,k,start=0] of profile)for(const [x,z] of contour)vertices.push(x*k,y,z*k+start);
  const size=contour.length,offset=(profile.length-1)*size;
  function face(ids){
    const i=ids[0]*3,j=ids[1]*3,k=ids[2]*3;
    const ax=vertices[j]-vertices[i],ay=vertices[j+1]-vertices[i+1],az=vertices[j+2]-vertices[i+2];
    const bx=vertices[k]-vertices[i],by=vertices[k+1]-vertices[i+1],bz=vertices[k+2]-vertices[i+2];
    const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
    const len=Math.hypot(x,y,z);
    faces.push([x/len,y/len,z/len,...ids.map(v=>v*3)]);
  }
  face(contour.map((_,i)=>i).reverse());
  face(contour.map((_,i)=>offset+i));
  for(let j=0;j<offset;j+=size)for(let i=0;i<size;i++){
    const a=j+i,b=j+(i+1)%size;face([a,b,b+size,a+size]);
  }
  return {vertices,faces};
}
const circle=n=>Array.from({length:n},(_,i)=>[.5*Math.sin(TAU*(i+.5)/n),.5*Math.cos(TAU*(i+.5)/n)]);
const oct=[[.31,.5],[.5,.31],[.5,-.31],[.31,-.5],[-.31,-.5],[-.5,-.31],[-.5,.31],[-.31,.5]];
const column=[[-.5,1],[.5,1]];
const cube=shape([[.5,.5],[.5,-.5],[-.5,-.5],[-.5,.5]],column);
const round=shape(oct,column);
const post=shape(circle(8),column);
const orb=shape(circle(9),[[-.5,.42],[-.3,.9],[.12,1],[.42,.72],[.5,.36]]);
const skull=shape(oct,[[-.5,.65,.04],[-.23,.99],[.28,1],[.5,.75]]);
const cap=shape(circle(10),[[-.5,.95],[-.01,1],[.34,.82],[.5,.46]]);
const top=shape(oct,[[-.5,.9],[.24,1],[.45,.85],[.5,.54]]);
const tube=shape(circle(6),[[-.5,.83],[.4,1],[.5,.76]]);
const bag=shape(oct,[[-.5,.81],[-.39,1],[.35,1],[.5,.76]]);
const robe=shape(oct,[[-.5,1],[-.06,.95],[.39,.98],[.5,.94]]);
const yukata=shape(oct,[[-.5,.96],[-.21,1],[.28,.95],[.44,.78],[.5,.55]]);
const skirt=shape(oct,[[-.5,1],[.28,.78],[.5,.68]]);
const shapes={cube,round,post,orb,skull,cap,top,tube,bag,robe,yukata,skirt};
export function rasterizer(width,height,pixels){
  const depthBuffer=new Float32Array(width*height);
  const pixel=new Uint32Array(pixels.buffer,pixels.byteOffset,width*height);
  function tri(x0,y0,z0,x1,y1,z1,x2,y2,z2,rgb){
    let a;
    if(y1<y0){a=x0;x0=x1;x1=a;a=y0;y0=y1;y1=a;a=z0;z0=z1;z1=a}
    if(y2<y0){a=x0;x0=x2;x2=a;a=y0;y0=y2;y2=a;a=z0;z0=z2;z2=a}
    if(y2<y1){a=x2;x2=x1;x1=a;a=y2;y2=y1;y1=a;a=z2;z2=z1;z1=a}
    const yStart=Math.max(0,Math.ceil(y0-.5)),yEnd=Math.min(height,Math.ceil(y2-.5));
    if(yStart>=yEnd)return;
    const longX=(x2-x0)/(y2-y0),longZ=(z2-z0)/(y2-y0);
    const span=x1-x0-(y1-y0)*longX;
    if(Math.abs(span)<1e-5)return;
    const zx=(z1-z0-(y1-y0)*longZ)/span;
    const e01=(x1-x0)/(y1-y0),e12=(x2-x1)/(y2-y1);
    for(let y=yStart;y<yEnd;y++){
      const sy=y+.5,dy=sy-y0,xa=x0+longX*dy,xb=sy<y1?x0+(sy-y0)*e01:x1+(sy-y1)*e12;
      const xStart=Math.max(0,Math.ceil(Math.min(xa,xb)-.5)),xEnd=Math.min(width,Math.ceil(Math.max(xa,xb)-.5));
      const stop=y*width+xEnd;
      let z=z0+dy*longZ+(xStart+.5-xa)*zx;
      for(let p=y*width+xStart;p<stop;p++,z+=zx){
        if(z>depthBuffer[p]){depthBuffer[p]=z;pixel[p]=rgb}
      }
    }
  }
  return {tri,begin(){depthBuffer.fill(0);pixel.fill(0xff8d7158)},end(){},depthBuffer};
}
function gpu(gl,width,height){
  function shader(type,source){
    const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);return sh;
  }
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec3 pos; attribute vec4 col; varying vec3 c; uniform vec2 scale; void main(){c=col.rgb; gl_Position=vec4(pos.xy*scale+vec2(-1.,1.), 1.-pos.z*2.,1.);}'));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec3 c; void main(){gl_FragColor=vec4(c,1.);}'));
  gl.linkProgram(program);gl.useProgram(program);
  const buf=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  const ap=gl.getAttribLocation(program,'pos'),ac=gl.getAttribLocation(program,'col');
  gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(ac);
  gl.vertexAttribPointer(ap,3,gl.FLOAT,false,16,0);gl.vertexAttribPointer(ac,4,gl.UNSIGNED_BYTE,true,16,12);
  gl.uniform2f(gl.getUniformLocation(program,'scale'),2/width,-2/height);
  gl.enable(gl.DEPTH_TEST);gl.viewport(0,0,width,height);gl.clearColor(.34,.45,.55,1);
  const verts=new Float32Array(12*90000),colors=new Uint32Array(verts.buffer);
  let i=0;
  function tri(ax,ay,az,bx,by,bz,cx,cy,cz,color){
    verts[i++]=ax;verts[i++]=ay;verts[i++]=az;colors[i++]=color;
    verts[i++]=bx;verts[i++]=by;verts[i++]=bz;colors[i++]=color;
    verts[i++]=cx;verts[i++]=cy;verts[i++]=cz;colors[i++]=color;
  }
  return {tri,begin(){i=0;gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)},end(){
    gl.bufferData(gl.ARRAY_BUFFER,verts.subarray(0,i),gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES,0,i/4);
  },cleanup(){gl.deleteBuffer(buf);gl.deleteProgram(program)}};
}
export function projector(width,height,sink){
  const {tri}=sink;
  let cx,cy,cz,dist,sn,cs,focal,center,tilt=0;
  const temp=new Float64Array(180);
  function camera(cam){
    ({cx,cy,cz,dist,focal,center}=cam);
    sn=Math.sin(cam.pitch);cs=Math.cos(cam.pitch);tilt=cam.tilt||0;
  }
  function project(x,y,z){
    const k=focal/(dist-(y-cy)*sn-(z-cz)*cs);
    return [width*.5+(x-cx)*k,center+((z-cz)*sn-(y-cy)*cs)*k+tilt*(x-cx)*k,k];
  }
  function solid(m,kind,color,x,y,z,w,h,d){
    const {vertices:v,faces}=shapes[kind];
    const wx=m[0]+x*m[3]+y*m[6]+z*m[9]-cx;
    const wy=m[1]+x*m[4]+y*m[7]+z*m[10]-cy;
    const wz=m[2]+x*m[5]+y*m[8]+z*m[11]-cz;
    const sx=width*.5;
    let minX=width,minY=height,maxX=0,maxY=0;
    const p=temp;
    for(let i=0;i<v.length;i+=3){
      const a=v[i]*w,b=v[i+1]*h,c=v[i+2]*d;
      const X=wx+m[3]*a+m[6]*b+m[9]*c,Y=wy+m[4]*a+m[7]*b+m[10]*c,Z=wz+m[5]*a+m[8]*b+m[11]*c;
      const inv=1/Math.max(.2,dist-Y*sn-Z*cs),scale=inv*focal;
      const xx=sx+X*scale,yy=center+(Z*sn-Y*cs)*scale+tilt*X*scale;
      p[i]=xx;p[i+1]=yy;p[i+2]=inv;
      if(xx<minX)minX=xx;if(xx>maxX)maxX=xx;
      if(yy<minY)minY=yy;if(yy>maxY)maxY=yy;
    }
    if(minX>=width||minY>=height||maxX<=0||maxY<=0)return;
    for(let fi=0;fi<faces.length;fi++){
      const f=faces[fi],a=f[3],b=f[4],c=f[5];
      const ax=p[a],ay=p[a+1],az=p[a+2];
      if((p[b]-ax)*(p[c+1]-ay)-(p[c]-ax)*(p[b+1]-ay)>=-.015)continue;
      const nx=m[3]*f[0]+m[6]*f[1]+m[9]*f[2],ny=m[4]*f[0]+m[7]*f[1]+m[10]*f[2],nz=m[5]*f[0]+m[8]*f[1]+m[11]*f[2];
      const key=Math.max(0,ny*.84-nx*.43+nz*.33);
      const rim=Math.max(0,-nz*.88+ny*.22+nx*.39);
      const shade=.67+.4*key+.1*rim+.042*ny;
      const r=Math.min(255,((color>>16)&255)*shade+key*8);
      const g=Math.min(255,((color>>8)&255)*shade+key*5);
      const bl=Math.min(255,(color&255)*shade+6-key*5);
      const rgba=0xff000000|(bl<<16)|(g<<8)|r;
      for(let j=5;j<f.length;j++){
        const b=f[j-1],c=f[j];
        tri(ax,ay,az,p[b],p[b+1],p[b+2],p[c],p[c+1],p[c+2],rgba);
      }
    }
  }
  return {solid,camera,project,width,height,begin:sink.begin,end:sink.end,cleanup:sink.cleanup};
}
export function attachRenderer(canvas){
  let gl=null;
  try{gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance',failIfMajorPerformanceCaveat:true})}catch{}
  const ctx=gl?null:canvas.getContext('2d',{alpha:false});
  let renderer;
  function resize(w,h){
    const scale=Math.min(window.devicePixelRatio||1,Math.sqrt((gl?2270000:655000)/(w*h)),gl?2:1.6);
    const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
    if(renderer&&canvas.width===width&&canvas.height===height)return renderer;
    renderer?.cleanup?.();
    canvas.width=width;canvas.height=height;
    let sink;
    if(gl)sink=gpu(gl,width,height);
    else{
      const image=ctx.createImageData(width,height);
      sink=rasterizer(width,height,image.data);
      sink.end=()=>ctx.putImageData(image,0,0);
    }
    renderer=projector(width,height,sink);
    return renderer;
  }
  return {resize,hardware:!!gl};
}
