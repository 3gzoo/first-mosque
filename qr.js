importScripts('jsQR.js');
onmessage=e=>{const{id,g,w,h}=e.data,o=new Uint8ClampedArray(g);let r=null;const q=jsQR(o,w,h,{inversionAttempts:'dontInvert'});if(q&&/first-mosque/.test(q.data)){const l=q.location;r=[l.topLeftCorner,l.topRightCorner,l.bottomRightCorner,l.bottomLeftCorner].map(p=>[p.x,p.y])}postMessage({id,r})};
