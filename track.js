// Planar tracker: the printed code starts it, then the whole page (and the table around it) holds it.
// Plane units: 1 = side of the code, origin = its centre, x right, y down the page. Camera: x right, y down, z forward.
(function(G){'use strict';
const mul=(A,B)=>{const o=new Float64Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*3+j]=A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j];return o};
const inv=m=>{const a=m[4]*m[8]-m[5]*m[7],b=m[5]*m[6]-m[3]*m[8],c=m[3]*m[7]-m[4]*m[6],d=1/(m[0]*a+m[1]*b+m[2]*c);return Float64Array.of(a*d,(m[2]*m[7]-m[1]*m[8])*d,(m[1]*m[5]-m[2]*m[4])*d,b*d,(m[0]*m[8]-m[2]*m[6])*d,(m[2]*m[3]-m[0]*m[5])*d,c*d,(m[1]*m[6]-m[0]*m[7])*d,(m[0]*m[4]-m[1]*m[3])*d)};
const app=(H,x,y)=>{const w=H[6]*x+H[7]*y+H[8];return[(H[0]*x+H[1]*y+H[2])/w,(H[3]*x+H[4]*y+H[5])/w,w]};
function solve(A,b,n){for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r*n+i])>Math.abs(A[p*n+i]))p=r;if(Math.abs(A[p*n+i])<1e-14)return null;if(p!=i){for(let c=0;c<n;c++){const t=A[i*n+c];A[i*n+c]=A[p*n+c];A[p*n+c]=t}const t=b[i];b[i]=b[p];b[p]=t}
  for(let r=i+1;r<n;r++){const k=A[r*n+i]/A[i*n+i];if(k){for(let c=i;c<n;c++)A[r*n+c]-=k*A[i*n+c];b[r]-=k*b[i]}}}
  for(let i=n-1;i>=0;i--){let s=b[i];for(let c=i+1;c<n;c++)s-=A[i*n+c]*b[c];b[i]=s/A[i*n+i]}return b}
function homog(s,d){const A=new Float64Array(64),b=new Float64Array(8);for(let i=0;i<4;i++){const[x,y]=s[i],[u,v]=d[i];A.set([x,y,1,0,0,0,-u*x,-u*y],i*16);b[i*2]=u;A.set([0,0,0,x,y,1,-v*x,-v*y],i*16+8);b[i*2+1]=v}const h=solve(A,b,8);return h&&Float64Array.of(...h,1)}
const rot=(w,R)=>{const a=Math.hypot(...w);if(a<1e-12)return R;const[x,y,z]=w.map(v=>v/a),c=Math.cos(a),s=Math.sin(a),k=1-c;return mul([c+x*x*k,x*y*k-z*s,x*z*k+y*s,y*x*k+z*s,c+y*y*k,y*z*k-x*s,z*x*k-y*s,z*y*k+x*s,c+z*z*k],R)};
const ortho=R=>{let a=[R[0],R[3],R[6]],b=[R[1],R[4],R[7]];const n=v=>{const l=Math.hypot(...v);return v.map(q=>q/l)};a=n(a);const d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2];b=n(b.map((v,i)=>v-d*a[i]));const c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];return Float64Array.of(a[0],b[0],c[0],a[1],b[1],c[1],a[2],b[2],c[2])};
const UNIT=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
function pyramid(g,w,h){const P=[{d:g,w,h}];for(let l=1;l<4;l++){const p=P[l-1],W=p.w>>1,H=p.h>>1,d=new Uint8Array(W*H),s=p.d,q=p.w;for(let y=0,o=0;y<H;y++)for(let x=0,i=y*2*q;x<W;x++,i+=2)d[o++]=(s[i]+s[i+1]+s[i+q]+s[i+q+1]+2)>>2;P.push({d,w:W,h:H})}return P}
// the exact flat mapping of this picture, without assuming a lens
function freeH(m,H){let h=Float64Array.from(H,v=>v/H[8]);for(let it=0;it<3;it++){const A=new Float64Array(64),b=new Float64Array(8);for(const q of m){const x=q[0],y=q[1],w=h[6]*x+h[7]*y+1,u=(h[0]*x+h[1]*y+h[2])/w,v=(h[3]*x+h[4]*y+h[5])/w,eu=q[2]-u,ev=q[3]-v,k=q[4]/(1+(eu*eu+ev*ev)/.5),J=[[x/w,y/w,1/w,0,0,0,-u*x/w,-u*y/w],[0,0,0,x/w,y/w,1/w,-v*x/w,-v*y/w]];for(let a=0;a<2;a++){const j=J[a],e=a?ev:eu;for(let i=0;i<8;i++){b[i]+=k*j[i]*e;for(let l=0;l<8;l++)A[i*8+l]+=k*j[i]*j[l]}}}const d=solve(A,b,8);if(!d)return null;for(let i=0;i<8;i++)h[i]+=d[i]}return h}
const R=4,D=2*R+1,B=D+2,T=new Float32Array(B*B),GX=new Float32Array(D*D),GY=new Float32Array(D*D),TT=new Float32Array(D*D);
class Tracker{
  constructor(w,h,f){this.w=w;this.h=h;this.f=f||.8*Math.max(w,h);this.fi=400;this.cx=w/2;this.cy=h/2;this.ok=false;this.reset()}
  reset(){this.views=[];this.kf=[];this.pts=[];this.nq=0;this.pose=null;this.ok=false;this.bad=0;this.vel=null}
  H(p=this.pose){const{R:r,t}=p,f=this.f,a=this.cx,b=this.cy;return Float64Array.of(f*r[0]+a*r[6],f*r[1]+a*r[7],f*t[0]+a*t[2],f*r[3]+b*r[6],f*r[4]+b*r[7],f*t[1]+b*t[2],r[6],r[7],t[2])}
  fromH(H){const f=this.f,k=i=>[(H[i]-this.cx*H[i+6])/f,(H[i+3]-this.cy*H[i+6])/f,H[i+6]];let a=k(0),b=k(1),c=k(2),s=2/(Math.hypot(...a)+Math.hypot(...b));if(c[2]<0)s=-s;a=a.map(v=>v*s);b=b.map(v=>v*s);
    return{R:ortho([a[0],b[0],0,a[1],b[1],0,a[2],b[2],0]),t:c.map(v=>v*s)}}
  // m: [X,Y,u,v,weight]; robust pose from matches
  fit(m,p,it,s0,cal){let{R:r,t}=p;t=[...t];const n=cal?7:6;let A,cost=0;for(let k=0;k<it;k++){A=new Float64Array(n*n);const b=new Float64Array(n),c=Math.max(1.2,s0*Math.pow(.6,k));cost=0;
      for(const q of m){const x=r[0]*q[0]+r[1]*q[1]+t[0],y=r[3]*q[0]+r[4]*q[1]+t[1],z=r[6]*q[0]+r[7]*q[1]+t[2];if(z<.1)continue;const iz=1/z,f=this.f,xx=x*iz,yy=y*iz,eu=q[2]-f*xx-this.cx,ev=q[3]-f*yy-this.cy,e=(eu*eu+ev*ev)/(c*c*9);if(e>=1){cost+=1;continue}const w=(1-e)*(1-e)*q[4];cost+=e;
        const J=[[-f*xx*yy,f*(1+xx*xx),-f*yy,f*iz,0,-f*xx*iz,xx*f],[-f*(1+yy*yy),f*xx*yy,f*xx,0,f*iz,-f*yy*iz,yy*f]];
        for(let a=0;a<2;a++){const j=J[a],E=a?ev:eu;for(let i=0;i<n;i++){b[i]+=w*j[i]*E;for(let l=i;l<n;l++)A[i*n+l]+=w*j[i]*j[l]}}}
      for(let i=0;i<n;i++){for(let l=0;l<i;l++)A[i*n+l]=A[l*n+i];A[i*n+i]*=1.0001;A[i*n+i]+=1e-6}
      if(cal){const e=new Float64Array(7);e[6]=1;const v=solve(A.slice(),e,7);if(!v)return null;const d=solve(A.slice(),b.slice(),7);return d&&{df:d[6],v:v[6]}}
      const d=solve(A,b,n);if(!d)return null;r=rot([d[0],d[1],d[2]],r);const w3=[d[0],d[1],d[2]];
      // left perturbation turns the translation too
      const q=rot(w3,[1,0,0,0,1,0,0,0,1]);t=[q[0]*t[0]+q[1]*t[1]+q[2]*t[2]+d[3],q[3]*t[0]+q[4]*t[1]+q[5]*t[2]+d[4],q[6]*t[0]+q[7]*t[1]+q[8]*t[2]+d[5]];if(Math.abs(d[3])+Math.abs(d[4])+Math.abs(d[5])<1e-6&&k>2)break}
    return t[2]>.2?{R:ortho(r),t}:null}
  // search one map point in level l of the new picture, starting where the pose puts it
  seek(P,l,pt,H,HI,Rk){const k=pt.k,c=app(H,pt.x,pt.y);if(c[2]<=0)return null;const s=1/(1<<l),im=P[l],u0=(c[0]+.5)*s-.5,v0=(c[1]+.5)*s-.5;if(u0<R+2||v0<R+2||u0>im.w-R-3||v0>im.h-R-3)return null;
    // template: the stored picture seen from the present place
    const a=app(Rk,c[0],c[1]),b=app(Rk,c[0]+1,c[1]),d=app(Rk,c[0],c[1]+1),sc=Math.sqrt(Math.abs((b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])))*(1<<l);let q=Math.max(0,Math.min(3,Math.round(Math.log2(Math.max(.01,sc)))));if(sc<.35||sc>14)return null;
    const K=k.P[q],qs=1/(1<<q),kw=K.w,kd=K.d;let o=0;const st=1<<l;for(let y=-R-1;y<=R+1;y++)for(let x=-R-1;x<=R+1;x++){const X=c[0]+x*st,Y=c[1]+y*st,W=Rk[6]*X+Rk[7]*Y+Rk[8],U=((Rk[0]*X+Rk[1]*Y+Rk[2])/W+.5)*qs-.5,V=((Rk[3]*X+Rk[4]*Y+Rk[5])/W+.5)*qs-.5;if(!(U>=0&&V>=0&&U<kw-1.01&&V<K.h-1.01))return null;const i=U|0,j=V|0,fx=U-i,fy=V-j,n=j*kw+i;T[o++]=(kd[n]*(1-fx)+kd[n+1]*fx)*(1-fy)+(kd[n+kw]*(1-fx)+kd[n+kw+1]*fx)*fy}
    let xx=0,xy=0,yy=0,mt=0;o=0;for(let y=1;y<=D;y++)for(let x=1;x<=D;x++,o++){const i=y*B+x,gx=(T[i+1]-T[i-1])/2,gy=(T[i+B]-T[i-B])/2;GX[o]=gx;GY[o]=gy;TT[o]=T[i];mt+=T[i];xx+=gx*gx;xy+=gx*gy;yy+=gy*gy}mt/=D*D;const det=xx*yy-xy*xy,tr=xx+yy,mn=tr/2-Math.sqrt(Math.max(0,tr*tr/4-det));if(mn<D*D*3)return null;
    let vt=0,mgx=0,mgy=0;for(let i=0;i<D*D;i++){TT[i]-=mt;vt+=TT[i]*TT[i];mgx+=GX[i];mgy+=GY[i]}mgx/=D*D;mgy/=D*D;
    let u=u0,v=v0,ncc=0,g=1;const id=im.d,iw=im.w,lim=l==3?5:l==2?4:3;for(let k=0;k<9;k++){if(u<R+1||v<R+1||u>iw-R-2||v>im.h-R-2)return null;const i=Math.floor(u),j=Math.floor(v),fx=u-i,fy=v-j,A=(1-fx)*(1-fy),Bq=fx*(1-fy),C=(1-fx)*fy,E=fx*fy;let bx=0,by=0,mi=0,vi=0,cr=0,o=0;
      for(let y=-R;y<=R;y++){let n=(j+y)*iw+i-R;for(let x=-R;x<=R;x++,n++,o++){const z=id[n]*A+id[n+1]*Bq+id[n+iw]*C+id[n+iw+1]*E;mi+=z;vi+=z*z;cr+=z*TT[o];bx+=z*GX[o];by+=z*GY[o]}}
      mi/=D*D;vi-=mi*mi*D*D;ncc=cr/Math.sqrt(vi*vt+1e-6);g=Math.max(.3,Math.min(3,Math.sqrt(vi/(vt+1e-6))));
      let tx=0,ty=0;for(let i=0;i<D*D;i++){tx+=TT[i]*GX[i];ty+=TT[i]*GY[i]}
      const ex=tx-(bx-mi*mgx*D*D)/g,ey=ty-(by-mi*mgy*D*D)/g,dx=(yy*ex-xy*ey)/det,dy=(xx*ey-xy*ex)/det;u+=dx;v+=dy;if(Math.abs(u-u0)>lim||Math.abs(v-v0)>lim)return null;if(dx*dx+dy*dy<4e-4)break}
    if(ncc<(l?.7:.8))return null;return[pt.x,pt.y,(u+.5)*st-.5,(v+.5)*st-.5,ncc>.92?1:.5]}
  choose(H){ // the stored pictures nearest to the present view, and up to 70 well spread points
    const c=app(H,0,0),j=q=>{const M=q.length?q:0;return M};const sz=h=>{const a=UNIT.map(p=>app(h,p[0]*3,p[1]*3));return a};const now=sz(H);
    for(const k of this.kf){const a=sz(k.H),e=(p,i,l)=>[p[i][0]-p[l][0],p[i][1]-p[l][1]];let d=0;for(const[i,l]of[[0,2],[1,3]]){const x=e(now,i,l),y=e(a,i,l);d+=Math.abs(Math.log(Math.hypot(...x)/Math.hypot(...y)))+.6*Math.abs(Math.atan2(x[0]*y[1]-x[1]*y[0],x[0]*y[0]+x[1]*y[1]))}k.d=d}
    const vis=[];for(const p of this.pts){const a=app(H,p.x,p.y);if(a[2]>0&&a[0]>8&&a[1]>8&&a[0]<this.w-8&&a[1]<this.h-8){p.u=a[0];p.v=a[1];vis.push(p)}}
    this.vis=vis.length;vis.sort((a,b)=>(a.k.d+a.miss*.15)-(b.k.d+b.miss*.15));const cell=new Map,out=[];for(const lim of[1,2,4]){for(const p of vis){if(out.length>=70)break;if(p.in==this.n)continue;const q=(p.u/30|0)+'_'+(p.v/30|0),n=cell.get(q)||0;if(n<lim){cell.set(q,n+1);p.in=this.n;out.push(p)}}}return out}
  feed(P,n){this.n=n;this.P=P;const back=!this.pose;if(back){if(!this.kf.length)return false;this.rl=((this.rl||0)+1)%this.kf.length;this.pose=this.fromH(this.kf[this.rl].H);this.vel=null;this.bad=5} // looking for a place it has already seen
    let p=this.pose;const last=p;
    if(this.vel){p={R:ortho(mul(this.vel.R,p.R)),t:[0,1,2].map(i=>this.vel.R[i*3]*p.t[0]+this.vel.R[i*3+1]*p.t[1]+this.vel.R[i*3+2]*p.t[2]+this.vel.t[i])}}
    const cand=this.choose(this.H(p));let m=[],tried=0,good=0,inl=[];
    for(let l=3;l>=0;l--){const H=this.H(p),HI=inv(H),RK=new Map;m=[];tried=0;for(const q of cand){let r=RK.get(q.k);if(!r)RK.set(q.k,r=mul(q.k.H,HI));if(l==0)tried++;const z=this.seek(P,l,q,H,HI,r);if(z){z.p=q;m.push(z)}else if(l==0)q.miss=Math.min(8,q.miss+1)}
      if(m.length>=(l?6:8)){const r=this.fit(m,p,l?6:10,l?6*(1<<l)/2:2.5);if(r)p=r}}
    const H=this.H(p);let sx=0,sy=0,qx=0,qy=0;for(const z of m){const a=app(H,z[0],z[1]),e=Math.hypot(a[0]-z[2],a[1]-z[3]);if(e<1.8){good++;inl.push(z);sx+=z[2];sy+=z[3];qx+=z[2]*z[2];qy+=z[3]*z[3];z.p.miss=Math.max(0,z.p.miss-1);z.p.hit++}else z.p.miss+=1.5}
    this.pts=this.pts.filter(q=>q.miss<7);const spread=good?Math.sqrt(Math.max(0,qx/good-(sx/good)**2))+Math.sqrt(Math.max(0,qy/good-(sy/good)**2)):0;
    this.good=good;this.tried=tried;const ok=good>=(back?16:8)&&good>(back?.5:.28)*tried&&spread>22;
    if(!ok){this.bad++;this.vel=null;if(this.bad>5){this.ok=false;this.pose=null}else this.pose=last;return false}
    if(this.bad==0){const r=mul(p.R,[last.R[0],last.R[3],last.R[6],last.R[1],last.R[4],last.R[7],last.R[2],last.R[5],last.R[8]]);this.vel={R:r,t:[0,1,2].map(i=>p.t[i]-r[i*3]*last.t[0]-r[i*3+1]*last.t[1]-r[i*3+2]*last.t[2])}}
    this.bad=0;this.pose=p;this.ok=true;
    const free=good>.6*tried&&good>26&&spread>70?freeH(inl,H):null;if(n%6==0&&free){const V=this.views;if(V.length<30)V.push({H:free});else V[Math.floor(n*7/6)%30]={H:free};this.flatten()}
    const mv=this.vel?Math.hypot(app(H,0,0)[0]-app(this.H(last),0,0)[0],app(H,0,0)[1]-app(this.H(last),0,0)[1]):0;
    if(good>.75*tried&&mv<5&&n-(this.lk||0)>6&&(this.vis<45||Math.min(...this.kf.map(k=>k.d))>.42)){this.add(P,free||this.H());this.lk=n}
    return true}
  // relabel the plane: every view of a true flat page must be a rigid view (this also gives the lens)
  relabel(C){const CI=inv(C),H0=mul(this.H(),CI);for(const p of this.pts){const a=app(C,p.x,p.y);p.x=a[0];p.y=a[1]}for(const k of this.kf)k.H=mul(k.H,CI);for(const v of this.views)v.H=mul(v.H,CI);if(this.snap&&this.snap.H)this.snap.H=mul(this.snap.H,CI);
    const m=[];for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){const a=app(H0,x*.8,y*.8);m.push([x*.8,y*.8,a[0],a[1],1])}const r=this.fit(m,this.pose,6,60);if(r)this.pose=r}
  flatten(){const V=this.views;if(V.length<4)return;const long=Math.max(this.w,this.h),cx=this.cx,cy=this.cy,f0=this.f;
    const res=q=>{const C=inv([1+q[0],q[1],0,0,1,0,q[2],q[3],1]),f=f0*Math.exp(q[4]),o=[];for(const v of V){const H=mul(v.H,C),k=i=>[(H[i]-cx*H[i+6])/f,(H[i+3]-cy*H[i+6])/f,H[i+6]],a=k(0),b=k(1),A=a[0]*a[0]+a[1]*a[1]+a[2]*a[2],B=b[0]*b[0]+b[1]*b[1]+b[2]*b[2];o.push((a[0]*b[0]+a[1]*b[1]+a[2]*b[2])*2/(A+B)/.02,(A-B)/(A+B)/.02)}
      for(let i=0;i<4;i++)o.push(q[i]/(i<2?.03:.01));o.push(Math.log(f/(.8*long))/.09);return o};
    const q=[0,0,0,0,0];for(let it=0;it<2;it++){const r0=res(q),J=q.map((_,i)=>{const p=q.slice();p[i]+=1e-5;return res(p).map((v,k)=>(v-r0[k])/1e-5)}),A=new Float64Array(25),b=new Float64Array(5),w=r0.map(v=>Math.abs(v)>2?2/Math.abs(v):1);for(let i=0;i<5;i++){for(let j=0;j<5;j++)for(let k=0;k<w.length;k++)A[i*5+j]+=w[k]*J[i][k]*J[j][k];for(let k=0;k<w.length;k++)b[i]-=w[k]*J[i][k]*r0[k]}const d=solve(A,b,5);if(!d)return;for(let i=0;i<5;i++)q[i]+=d[i]}
    const g=.35,c=q.map(v=>v*g);if(!c.every(isFinite)||Math.abs(c[2])+Math.abs(c[3])>.05)return;this.f=Math.min(1.6*long,Math.max(.6*long,f0*Math.exp(c[4])));this.relabel([1+c[0],c[1],0,0,1,0,c[2],c[3],1])}
  // a new stored picture with its points
  add(P,H){const k={P,H,d:0},HI=inv(H),L=P[1],w=L.w,h=L.h,d=L.d,N=20,occ=new Set;for(const p of this.pts){const a=app(H,p.x,p.y);occ.add((a[0]/14|0)+'_'+(a[1]/14|0))}let got=0;
    for(let cy=8;cy+N<h-8;cy+=N/2)for(let cx=8;cx+N<w-8;cx+=N/2){let best=60,bx,by;for(let y=cy;y<cy+N/2;y+=1)for(let x=cx;x<cx+N/2;x+=1){let xx=0,yy=0,xy=0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const o=(y+j)*w+x+i,gx=d[o+1]-d[o-1],gy=d[o+w]-d[o-w];xx+=gx*gx;yy+=gy*gy;xy+=gx*gy}const t=(xx+yy)/2,s=t-Math.sqrt(t*t-xx*yy+xy*xy);if(s>best*25){best=s/25;bx=x;by=y}}
      if(bx==null)continue;const u=bx*2+.5,v=by*2+.5;if(occ.has((u/14|0)+'_'+(v/14|0)))continue;const X=app(HI,u,v);if(Math.hypot(X[0],X[1])>9||app(H,X[0],X[1])[2]<=0)continue;occ.add((u/14|0)+'_'+(v/14|0));this.pts.push({x:X[0],y:X[1],k,miss:0,hit:0});got++}
    if(got||!this.kf.length){this.kf.push(k);if(this.kf.length>14){const o=this.kf.splice(1,1)[0];this.pts=this.pts.filter(p=>p.k!=o)}}}
  // no code: stand on any patterned floor or table. up = the direction of the sky in the camera, uv = where the finger touched
  stand(P,up,u,v,dist=13){let d=[(u-this.cx)/this.f,(v-this.cy)/this.f,1];const L=Math.hypot(...d);d=d.map(q=>q/L);let n=up&&up.map(q=>-q/Math.hypot(...up));if(!n||n[0]*d[0]+n[1]*d[1]+n[2]*d[2]<.2){n=[0,.64,.77]}
    let x=[1-n[0]*n[0],-n[0]*n[1],-n[0]*n[2]];const l=Math.hypot(...x);x=x.map(q=>q/l);const y=[n[1]*x[2]-n[2]*x[1],n[2]*x[0]-n[0]*x[2],n[0]*x[1]-n[1]*x[0]];
    this.reset();this.gen=(this.gen||0)+1;this.pose={R:Float64Array.of(x[0],y[0],n[0],x[1],y[1],n[1],x[2],y[2],n[2]),t:d.map(q=>q*dist)};this.nq=9;this.add(P,this.H());this.ok=this.pts.length>=14;if(!this.ok)this.reset();return this.ok}
  // corners of the code (small-picture pixels) found in stored frame s={P,H(or null)}
  code(c,s){if(!this.pose||!s.H||s.gen!=this.gen){const H=homog(UNIT,c);if(!H)return false;let p=this.fromH(H),m=c.map((q,i)=>[...UNIT[i],...q,1]);p=this.fit(m,p,15,40)||p;
      if(this.kf.length&&(this.tries=(this.tries||0)+1)<4){this.pose=p;this.vel=null;this.bad=2;return'again'}
      this.reset();this.tries=0;this.gen=(this.gen||0)+1;this.pose=p;this.add(s.P,this.H(p));this.nq=1;return'new'}
    this.tries=0;const HI=inv(s.H),o=c.map(q=>app(HI,q[0],q[1])),e=Math.max(...o.map((q,i)=>Math.hypot(q[0]-UNIT[i][0],q[1]-UNIT[i][1])));this.err=e;
    if(e>.5){this.off=(this.off||0)+1;if(this.off>1){this.off=0;this.pose=null;this.kf=[];return this.code(c,s)}return false}this.off=0;
    this.nq++;const g=Math.max(e>.07?.35:.05,1/(this.nq+1));let C;if(this.nq<7)C=homog(o,o.map((q,i)=>[q[0]+g*(UNIT[i][0]-q[0]),q[1]+g*(UNIT[i][1]-q[1])]));
    else{const mx=(o[0][0]+o[1][0]+o[2][0]+o[3][0])/4,my=(o[0][1]+o[1][1]+o[2][1]+o[3][1])/4;let a=0,b=0,d=0;o.forEach((q,i)=>{const x=q[0]-mx,y=q[1]-my,[u,v]=UNIT[i];a+=x*u+y*v;b+=x*v-y*u;d+=x*x+y*y});a=1+g*(a/d-1);b=g*b/d;C=[a,-b,-g*mx,b,a,-g*my,0,0,1]}if(!C)return false;
    this.relabel(C);return'fix'}
}
G.Track={Tracker,pyramid,app,inv,mul};
})(typeof window=='undefined'?module.exports:window);
