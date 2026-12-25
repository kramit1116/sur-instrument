<!doctype html><meta charset=utf-8><canvas id=c width=320 height=240></canvas><script type=module>
import {FaceLandmarker,FilesetResolver} from '/node_modules/@mediapipe/tasks-vision/vision_bundle.mjs';
const c=document.querySelector('canvas'),g=c.getContext('2d');
// a made-up face, shaded, brow = 0..1, mouth 0..1
window.face=(brow,mouth,dx=0)=>{g.fillStyle='#8a9aa0';g.fillRect(0,0,320,240);g.save();g.translate(160+dx,120);
let r=g.createRadialGradient(-15,-20,10,0,0,95);r.addColorStop(0,'#d9a47c');r.addColorStop(.7,'#b67a52');r.addColorStop(1,'#7d4d31');
g.fillStyle='#2a1c15';g.beginPath();g.ellipse(0,-22,72,84,0,0,7);g.fill();
g.fillStyle='#a26a46';g.fillRect(-24,60,48,60);g.fillStyle=r;g.beginPath();g.ellipse(0,0,60,80,0,0,7);g.fill();
for(const s of[-1,1]){g.fillStyle='#0004';g.beginPath();g.ellipse(s*24,-16,17,10,0,0,7);g.fill();g.fillStyle='#f4efe8';g.beginPath();g.ellipse(s*24,-14,11,5.5,0,0,7);g.fill();g.fillStyle='#2a1a10';g.beginPath();g.arc(s*24,-14,5,0,7);g.fill();
g.strokeStyle='#1d120c';g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(s*12,-29-brow*9);g.quadraticCurveTo(s*25,-37-brow*11,s*38,-28-brow*7);g.stroke();g.lineWidth=2;g.beginPath();g.ellipse(s*24,-14,12,6.5,0,Math.PI,0);g.stroke();}
g.fillStyle='#0003';g.beginPath();g.moveTo(-4,-12);g.lineTo(-12,18);g.quadraticCurveTo(0,26,12,18);g.lineTo(4,-12);g.fill();g.fillStyle='#5a2f1e';for(const s of[-1,1]){g.beginPath();g.ellipse(s*5,19,3,2,0,0,7);g.fill()}
g.fillStyle='#9c4a40';g.beginPath();g.ellipse(0,42,21,6+mouth*10,0,0,7);g.fill();g.fillStyle='#3a1512';g.beginPath();g.ellipse(0,42,16,1+mouth*9,0,0,7);g.fill();g.restore();};
window.go=async()=>{const t0=performance.now();const f=await FilesetResolver.forVisionTasks('/node_modules/@mediapipe/tasks-vision/wasm');
const l=await FaceLandmarker.createFromOptions(f,{baseOptions:{modelAssetPath:'/face_landmarker.task',delegate:'CPU'},runningMode:'VIDEO',outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true});
const load=performance.now()-t0,out=[],ms=[];let t=1;
for(let i=0;i<40;i++){const b=i%10<5?0:1,m=0;face(b,m,Math.sin(i/6)*6);const a=performance.now();const r=l.detectForVideo(c,t+=33);ms.push(performance.now()-a);const s=Object.fromEntries((r.faceBlendshapes[0]?.categories??[]).map(x=>[x.categoryName,x.score]));out.push([b,+(s.browInnerUp??-1).toFixed(3),+(s.browOuterUpLeft??-1).toFixed(3)])}
for(const m of [0,1])for(let i=0;i<5;i++){face(0,m);const r=l.detectForVideo(c,t+=33);const s=Object.fromEntries((r.faceBlendshapes[0]?.categories??[]).map(x=>[x.categoryName,x.score]));if(i==4)out.push(['mouth',m,+(s.jawOpen??-1).toFixed(3)])}
ms.sort((a,b)=>a-b);return{load:Math.round(load),median:ms[20],worst:ms[39],out,png:c.toDataURL()}};
</script>
