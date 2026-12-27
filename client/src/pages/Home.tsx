import { useLayoutEffect, useRef, useState } from "react";
import { Activity, Atom, ChevronRight, CircleHelp, Flame, Pause, Play, RotateCcw, SkipForward, Zap } from "lucide-react";
import "./Home.css";
import { getWalkthroughStep, walkthroughSteps, type Mode } from "./walkthrough";

type Tip = { title: string; text: string; x: number; y: number } | null;
type Pools = { atp: number; nadh: number; fadh2: number; pyruvate: number; oxygen: number; nad: number };
const W = 1200, H = 675;
const explanations: Record<string, string> = {
  "Glucose · 6C": "Six-carbon sugar entering glycolysis in the cytoplasm. It is phosphorylated using 2 ATP before it can split.",
  "Hexose bisphosphate · 6C": "Phosphorylated glucose (6C) formed using 2 ATP → 2 ADP + Pi. It then splits into two 3-carbon triose phosphates.",
  "Triose phosphate · 3C": "Three-carbon sugar phosphate. Oxidation of each TP reduces NAD⁺ → NADH and drives substrate-level ATP formation.",
  "Pyruvate · 3C": "Three-carbon end product of glycolysis. Aerobically it enters the mitochondrial matrix; anaerobically it regenerates NAD⁺.",
  "Acetyl-CoA · 2C": "Two-carbon acetyl group carried by coenzyme A, formed in the link reaction from pyruvate (3C) with loss of CO₂.",
  "Citrate · 6C": "Six-carbon compound formed when acetyl-CoA (2C) joins oxaloacetate (4C), releasing coenzyme A. First Krebs-cycle intermediate.",
  "5C intermediate · α-ketoglutarate": "Five-carbon Krebs intermediate formed after citrate loses CO₂ and reduces NAD⁺ → NADH (first decarboxylation).",
  "4C compound · Succinyl-CoA → Malate": "Four-carbon compounds of the second half of the Krebs cycle. This stage loses the second CO₂, reduces NAD⁺, makes ATP, then reduces FAD → FADH₂.",
  "Oxaloacetate · 4C": "Four-carbon Krebs-cycle acceptor regenerated at 9 o'clock. It joins acetyl-CoA to restart the cycle.",
  "CO₂": "Carbon dioxide released by decarboxylation in the link reaction and Krebs cycle (4 CO₂ per glucose in the Krebs cycle).",
  "ATP": "Energy-carrying molecule. Glycolysis nets 2 ATP; the Krebs cycle makes 2 ATP per glucose; most ATP comes from oxidative phosphorylation.",
  "NADH": "Reduced electron carrier from glycolysis, the link reaction and the Krebs cycle. It donates electrons at Complex I.",
  "FADH₂": "Reduced carrier made in the Krebs cycle (FAD → FADH₂). It donates electrons at Complex II, downstream of Complex I.",
  "O₂": "Terminal electron acceptor at Complex IV: ½O₂ + 2e⁻ + 2H⁺ → H₂O. Without O₂ the whole chain backs up and stalls.",
  "Complex I": "NADH dehydrogenase. NADH docks here (NADH → NAD⁺ + H⁺ + 2e⁻) and the energy pumps H⁺ into the intermembrane space.",
  "Complex II": "Succinate dehydrogenase. FADH₂ docks here (FADH₂ → FAD + 2H⁺ + 2e⁻). Electrons enter the chain at CoQ without pumping H⁺ here.",
  "Ubiquinone (CoQ)": "Mobile lipid-soluble electron carrier in the inner membrane collecting electrons from Complexes I and II for Complex III.",
  "Complex III": "Cytochrome bc₁ complex. Passes electrons to cytochrome c and pumps H⁺ into the intermembrane space.",
  "Cytochrome c": "Mobile peripheral protein on the intermembrane-space side carrying electrons from Complex III to Complex IV.",
  "Complex IV": "Cytochrome c oxidase. Passes electrons to O₂, forming water with matrix protons, and pumps H⁺ into the intermembrane space.",
  "ATP synthase": "Rotary enzyme spanning the inner membrane: H⁺ flowing down its gradient spins the F₀ rotor and F₁ head, driving ADP + Pi → ATP.",
  "H⁺ proton": "Protons pumped into the intermembrane space build an electrochemical gradient. Their flow through ATP synthase drives ATP synthesis (chemiosmosis).",
  "H₂O": "Water formed at Complex IV when O₂ accepts electrons and protons: ½O₂ + 2e⁻ + 2H⁺ → H₂O.",
  "Lactate · 3C": "Anaerobic end product in human/animal cells: pyruvate (3C) + NADH → lactate (3C) + NAD⁺. No CO₂ is released; NAD⁺ regeneration keeps glycolysis running.",
  "Ethanol · 2C": "Anaerobic end product in yeast/plants: pyruvate (3C) + NADH → ethanol (2C) + CO₂ (1C) + NAD⁺. The CO₂ appears as bubbles.",
  "Transport protein": "Active-transport protein carrying pyruvate (3C) from the cytoplasm across the inner mitochondrial membrane into the matrix for the link reaction.",
  "ADP + Pi": "Low-energy substrates phosphorylated to ATP — in glycolysis/Krebs by substrate-level phosphorylation, and at ATP synthase by chemiosmosis.",
  "NAD⁺": "Oxidized carrier regenerated when NADH donates electrons at Complex I. If O₂ is absent, NAD⁺ runs out and aerobic stages stall.",
  "e⁻ electron": "High-energy electrons from NADH/FADH₂ travelling along the electron transport chain, losing energy to pump protons.",
};

function drawScene(canvas: HTMLCanvasElement, state: { playing: boolean; oxygen: boolean; mode: Mode; speed: number; step: number; walkthroughActive: boolean; pools: Pools; tip: (tip: Tip) => void; setPools: (v: Pools) => void; }) {
  const ctx = canvas.getContext("2d"); if (!ctx) return () => {};
  let raf = 0, last = 0, t = 0, frame = 0, lastTipKey = "", redraw: () => void = () => {};
  let pools = { ...state.pools }, mouse = { x: -10, y: -10 };
  const anaerobic = state.mode !== "aerobic";
  const mitoDim = anaerobic ? 0.45 : 1;
  const scale = () => { const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.width * H / W * dpr); ctx.setTransform(dpr * r.width / W, 0, 0, dpr * r.width / W, 0, 0); };
  scale(); const ro = new ResizeObserver(() => { scale(); redraw(); }); ro.observe(canvas);
  const rr = (x:number,y:number,w:number,h:number,r:number,color:string,stroke?:string) => {ctx!.beginPath();ctx!.roundRect(x,y,w,h,r);ctx!.fillStyle=color;ctx!.fill();if(stroke){ctx!.strokeStyle=stroke;ctx!.lineWidth=1.5;ctx!.stroke();}};
  const text = (s:string,x:number,y:number,size=13,color="#dcefe7",weight="500",align:CanvasTextAlign="left") => {ctx!.font=`${weight} ${size}px Inter, ui-sans-serif, system-ui`;ctx!.fillStyle=color;ctx!.textAlign=align;ctx!.fillText(s,x,y);};
  const glowDot = (x:number,y:number,r:number,color:string,glow=12) => {ctx!.save();ctx!.shadowBlur=glow;ctx!.shadowColor=color;ctx!.fillStyle=color;ctx!.beginPath();ctx!.arc(x,y,r,0,Math.PI*2);ctx!.fill();ctx!.restore();};
  const line = (pts:number[][],color:string,width=2,alpha=1) => {ctx!.save();ctx!.globalAlpha=alpha;ctx!.strokeStyle=color;ctx!.lineWidth=width;ctx!.lineCap="round";ctx!.lineJoin="round";ctx!.beginPath();pts.forEach(([x,y],i)=>i?ctx!.lineTo(x,y):ctx!.moveTo(x,y));ctx!.stroke();ctx!.restore();};
  const hit:( [number,number,number,number,string,string][] )=[];
  const track=(x:number,y:number,w:number,h:number,title:string)=>hit.push([x,y,w,h,title,explanations[title]||"Hover to learn more about this component of cell respiration."]);
  const chain=(x:number,y:number,n:number,color:string,s=1)=>{for(let j=0;j<n;j++){const bx=x-(n-1)*8*s+j*16*s; if(j)line([[bx-8*s,y],[bx-2*s,y]],"#ffe9b0",3*s,.95);glowDot(bx,y,5*s,j%2?"#7bf1d3":color,14);}};
  const molLabel=(x:number,y:number,label:string,n:number,color:string,sub?:string,w=150)=>{
    rr(x-w/2,y-20,w,sub?34:24,12,"rgba(24,10,28,.88)","rgba(255,214,140,.5)");
    text(label,x,y-5,label.length>24?12:label.length>18?13:14,"#ffffff","800","center");
    if(sub) text(sub,x,y+9,10,"#ffd9a8","700","center");
    chain(x,y+22,n,color,.9);
    track(x-w/2,y-20,w,sub?52:42,label);
  };
  const badge=(x:number,y:number,label:string,color:string)=>{ctx!.save();ctx!.shadowBlur=18;ctx!.shadowColor=color;ctx!.fillStyle="#1c1030";ctx!.strokeStyle=color;ctx!.lineWidth=2;ctx!.beginPath();ctx!.roundRect(x-37,y-17,74,34,17);ctx!.fill();ctx!.stroke();ctx!.restore();text(label,x,y+5,14,"#ffffff","900","center");track(x-39,y-19,78,38,label);};
  const arrowHead=(x:number,y:number,angle:number,color:string)=>{ctx!.save();ctx!.translate(x,y);ctx!.rotate(angle);ctx!.fillStyle=color;ctx!.shadowColor=color;ctx!.shadowBlur=12;ctx!.beginPath();ctx!.moveTo(-9,-7);ctx!.lineTo(8,0);ctx!.lineTo(-9,7);ctx!.closePath();ctx!.fill();ctx!.restore();};

  const frameDraw=(now:number, scheduleNext=true)=>{
    const dt=Math.min((now-last)/1000,.04);last=now;
    if(state.playing){
      t+=dt*state.speed;
      if(anaerobic){
        pools.atp=Math.max(8,Math.min(70,pools.atp+dt*1.2));
        pools.nadh=Math.max(10,pools.nadh-dt*1.5);
        pools.fadh2=Math.max(0,pools.fadh2-dt*4);
        pools.pyruvate=Math.min(85,pools.pyruvate+dt*1.5);
        pools.oxygen=Math.max(0,pools.oxygen-dt*3);
        pools.nad=Math.min(100,pools.nad+dt*2);
      } else if(!state.oxygen){
        pools.atp=Math.max(0,pools.atp-dt*4);
        pools.nadh=Math.min(100,pools.nadh+dt*1.2);
        pools.fadh2=Math.min(100,pools.fadh2+dt*1.2);
        pools.pyruvate=Math.max(20,pools.pyruvate-dt*1.2);
        pools.oxygen=Math.max(0,pools.oxygen-dt*8);
        pools.nad=Math.max(0,pools.nad-dt*4);
      } else {
        pools.atp=Math.min(100,pools.atp+dt*2.2);
        pools.nadh=Math.max(25,Math.min(92,pools.nadh+Math.sin(t*.7)*dt*2));
        pools.fadh2=Math.max(20,Math.min(88,pools.fadh2+Math.cos(t*.6)*dt*2));
        pools.pyruvate=Math.max(18,Math.min(85,pools.pyruvate+Math.sin(t*.5+1)*dt*1.6));
        pools.oxygen=Math.min(100,pools.oxygen+dt*1.5);
        pools.nad=Math.min(100,pools.nad+dt*1.2);
      }
      if(frame%12===0)state.setPools({...pools});
    }
    frame++;ctx!.clearRect(0,0,W,H);hit.length=0;

    // Upper zone background: cytoplasm (left) + mitochondrial matrix (right), amber/crimson
    const bg=ctx!.createLinearGradient(0,0,0,675);
    bg.addColorStop(0,"#7a2410");bg.addColorStop(.44,"#8a2c14");bg.addColorStop(.45,"#3b1d5e");bg.addColorStop(.62,"#43236b");bg.addColorStop(.63,"#241547");bg.addColorStop(1,"#1d1138");
    ctx!.fillStyle=bg;ctx!.fillRect(0,0,W,H);
    // mitochondrial outer boundary hint (right upper)
    ctx!.save();ctx!.globalAlpha=.55*mitoDim;ctx!.strokeStyle="#ffb37a";ctx!.lineWidth=3;ctx!.setLineDash([10,7]);ctx!.beginPath();ctx!.roundRect(448,18,738,286,26);ctx!.stroke();ctx!.restore();
    text("CYTOPLASM  ·  GLYCOLYSIS",24,29,16,"#ffe9c9","900");
    text("MITOCHONDRIAL MATRIX  ·  LINK & KREBS",466,29,15,"#ffe1f2","900");
    if(anaerobic) text("MITOCHONDRION DIMMED — ANAEROBIC MODE",466,50,12,"#ffb3c8","800");

    // Live molecule pools top-right
    rr(862,12,326,92,14,"rgba(24,10,28,.92)","#8a5aa8");text("LIVE MOLECULE POOLS",878,32,14,"#f3e6ff","900");
    ([["ATP",pools.atp,"#ffb020"],["NADH",pools.nadh,"#22d3ee"],["FADH₂",pools.fadh2,"#2dd4ff"],["Pyruvate",pools.pyruvate,"#34d399"],["O₂",pools.oxygen,"#f472b6"],["NAD⁺",pools.nad,"#a78bfa"]] as const).forEach(([name,val,color],i)=>{
      const x=878+(i%2)*152,y=44+Math.floor(i/2)*21;
      text(String(name),x,y+9,12,"#ffffff","800");
      rr(x+58,y,56,8,4,"#3b2a52");rr(x+58,y,56*(Number(val)/100),8,4,String(color));
      text(`${Math.round(Number(val))}%`,x+142,y+9,12,"#ffffff","800","right");
    });

    // --- Glycolysis flow (left) ---
    molLabel(160,88,"Glucose · 6C",6,"#34d399",undefined,170);
    text("2 ATP → 2 ADP + Pi",160,138,12,"#ffd166","800","center");
    molLabel(160,166,"Hexose bisphosphate · 6C",6,"#fbbf24","phosphorylated 6C",210);
    line([[160,200],[160,216]],"#ffe9b0",3);arrowHead(160,220,Math.PI/2,"#ffe9b0");
    text("lysis: splits in two",160,234,11,"#ffe9c9","700","center");
    // Two TP under one pill (two chains)
    rr(55,246,210,24,12,"rgba(24,10,28,.88)","rgba(255,214,140,.5)");text("2 × Triose phosphate · 3C",160,262,13,"#ffffff","800","center");track(55,246,210,52,"Triose phosphate · 3C");
    chain(128,282,3,"#34d399",.9);chain(192,282,3,"#34d399",.9);
    text("each TP oxidized: NAD⁺ → NADH",160,306,11,"#7dd3fc","800","center");
    if(state.mode==="aerobic"){
      rr(55,314,210,24,12,"rgba(24,10,28,.88)","rgba(255,214,140,.5)");text("2 × Pyruvate · 3C",160,330,13,"#ffffff","800","center");track(55,314,210,42,"Pyruvate · 3C");
      chain(128,350,3,"#34d399",.9);chain(192,350,3,"#34d399",.9);
      text("net per glucose: 2 ATP · 2 NADH · 2 pyruvate",160,366,11,"#d1fae5","700","center");
      ctx!.save();ctx!.setLineDash([6,5]);ctx!.lineWidth=3;ctx!.strokeStyle="#f9a8d4";ctx!.beginPath();ctx!.moveTo(268,322);ctx!.quadraticCurveTo(330,250,378,190);ctx!.stroke();ctx!.restore();
      arrowHead(384,186,-.9,"#f9a8d4");
      rr(252,272,132,28,14,"rgba(24,10,28,.88)","#f9a8d4");text("transport protein",318,290,11,"#ffffff","800","center");track(252,272,132,28,"Transport protein");
    } else if(state.mode==="lactate"){
      rr(55,314,210,24,12,"rgba(24,10,28,.88)","rgba(255,214,140,.5)");text("2 × Pyruvate · 3C",160,330,13,"#ffffff","800","center");track(55,314,210,42,"Pyruvate · 3C");
      chain(128,350,3,"#34d399",.9);chain(192,350,3,"#34d399",.9);
      text("pyruvate + NADH → lactate + NAD⁺",160,360,12,"#fbcfe8","800","center");
      molLabel(160,382,"Lactate · 3C",3,"#f472b6",undefined,170);
    } else {
      rr(55,314,210,24,12,"rgba(24,10,28,.88)","rgba(255,214,140,.5)");text("2 × Pyruvate · 3C",160,330,13,"#ffffff","800","center");track(55,314,210,42,"Pyruvate · 3C");
      chain(128,350,3,"#34d399",.9);chain(192,350,3,"#34d399",.9);
      text("pyruvate + NADH → ethanol + CO₂ + NAD⁺",160,360,12,"#fed7aa","800","center");
      molLabel(160,382,"Ethanol · 2C",2,"#fb923c","+ CO₂ (1C)",170);
      for(let i=0;i<6;i++){const bx=272+((i*37+t*24)%80),by=420-((t*36+i*44)%110);ctx!.beginPath();ctx!.arc(bx,by,5+(i%2)*2,0,Math.PI*2);ctx!.strokeStyle="#fed7aa";ctx!.lineWidth=2;ctx!.stroke();text("CO₂",bx,by+4,10,"#ffedd5","800","center");}
      track(272,310,80,110,"CO₂");
    }
    // small carrier dots drifting in cytoplasm (no label overlap)
    if(pools.nadh>2){const x=300+((t*36)%70),y=96+((t*22)%70);glowDot(x,y,5,"#22d3ee",14);}

    // --- Link reaction (matrix, centre-left) ---
    ctx!.save();ctx!.globalAlpha=mitoDim;
    molLabel(470,96,"Pyruvate · 3C",3,"#34d399",undefined,160);
    text("−CO₂ · NAD⁺ → NADH · +CoA",470,140,12,"#fde68a","800","center");
    line([[470,148],[470,164]],"#ffe9b0",3);arrowHead(470,168,Math.PI/2,"#ffe9b0");
    molLabel(470,194,"Acetyl-CoA · 2C",2,"#fbbf24",undefined,160);
    // CO2 from link
    glowDot(572,100+Math.sin(t*2)*4,8,"#fb923c",18);text("CO₂",572,84,13,"#ffedd5","800","center");track(557,85,32,32,"CO₂");
    ctx!.restore();
    if(anaerobic){text("LINK PAUSED (ANAEROBIC)",470,240,12,"#f9a8d4","800","center");}
    else if(!state.oxygen){text("LINK STALLED — NAD⁺ DEPLETED (O₂ OFF)",470,240,12,"#fca5a5","800","center");}

    ctx!.save();ctx!.setLineDash([6,5]);ctx!.lineWidth=3;ctx!.strokeStyle="#fde68a";ctx!.beginPath();ctx!.moveTo(552,194);ctx!.quadraticCurveTo(650,180,736,150);ctx!.stroke();ctx!.restore();arrowHead(742,148,-.5,"#fde68a");
    // --- Krebs cycle wheel (clockwise) centre-right ---
    const cx=822,cy=202,rad=76;
    ctx!.save();ctx!.globalAlpha=mitoDim;
    ctx!.setLineDash([5,7]);ctx!.lineDashOffset=-t*12;ctx!.strokeStyle="#f9a8d4";ctx!.lineWidth=2;ctx!.beginPath();ctx!.arc(cx,cy,rad,0,Math.PI*2);ctx!.stroke();ctx!.restore();
    // clockwise arrows: top -> right -> bottom -> left
    ctx!.save();ctx!.strokeStyle="#fda4af";ctx!.lineWidth=3;ctx!.shadowColor="#fb7185";ctx!.shadowBlur=10;ctx!.setLineDash([8,6]);ctx!.lineDashOffset=-t*16;ctx!.beginPath();ctx!.ellipse(cx,cy,rad,rad*.82,0,0,Math.PI*2);ctx!.stroke();ctx!.restore();
    for(const a of [-Math.PI/4,Math.PI/4,3*Math.PI/4,5*Math.PI/4]){const px=cx+rad*Math.cos(a),py=cy+rad*.82*Math.sin(a),dx=-rad*Math.sin(a),dy=rad*.82*Math.cos(a);arrowHead(px,py,Math.atan2(dy,dx),"#fecdd3");}
    const krebsStalled = anaerobic || !state.oxygen;
    const kAlpha = krebsStalled? .45 : 1;
    ctx!.save();ctx!.globalAlpha=kAlpha*mitoDim;
    // 12 o'clock Citrate 6C
    molLabel(cx,cy-rad,"Citrate · 6C",6,"#34d399","acetyl-CoA 2C + oxaloacetate 4C",190);
    // 3 o'clock 5C
    molLabel(cx+rad+88,cy,"5C intermediate · α-ketoglutarate",5,"#2dd4bf","−CO₂ · NAD⁺ → NADH",196);
    // 6 o'clock 4C
    molLabel(cx,cy+rad+22,"4C compound · Succinyl-CoA → Malate",4,"#a3e635","−CO₂ · NADH · 1 ATP",210);
    // 9 o'clock Oxaloacetate 4C
    molLabel(cx-rad-88,cy,"Oxaloacetate · 4C",4,"#34d399","FADH₂ + NADH · regenerated",186);
    ctx!.restore();
    // CO2 beads at decarboxylations
    if(!krebsStalled){glowDot(cx+118,cy-82,7,"#fb923c",16);text("CO₂",cx+118,cy-68,12,"#ffedd5","800","center");track(cx+103,cy-96,32,32,"CO₂");glowDot(cx+125,cy+68,7,"#fb923c",16);text("CO₂",cx+125,cy+54,12,"#ffedd5","800","center");track(cx+110,cy+48,32,32,"CO₂");}
    // live counter per glucose
    text(krebsStalled?"KREBS":"KREBS CYCLE",cx,cy-14,13,"#ffe4e6","900","center");
    text(krebsStalled?"STALLED":"per glucose (2 turns)",cx,cy+2,10,"#fecdd3","700","center");
    text(krebsStalled?"(no O₂ / anaerobic)":"4 CO₂ · 6 NADH",cx,cy+18,11,"#ffffff","800","center");
    text(krebsStalled?"":"2 FADH₂ · 2 ATP",cx,cy+33,11,"#ffffff","800","center");
    track(cx-70,cy-28,140,68,"Krebs Cycle Counter");
    // fix explanation fallback for counter title
    explanations["Krebs Cycle Counter"]="Per glucose, two turns of the Krebs cycle release 4 CO₂, reduce 6 NAD⁺ → NADH, 2 FAD → FADH₂, and make 2 ATP by substrate-level phosphorylation.";

    // --- Middle zone: inner membrane / cristae ---
    // membrane band y 410-500
    rr(0,408,W,98,0,anaerobic?"#2e1a3d":"#4c1d95");
    rr(16,410,470,26,8,"rgba(24,10,28,.92)","#8b5cf6");text("INNER MEMBRANE · CRISTAE · ETC",26,428,13,"#e9d5ff","900");
    const centers=[130,250,380,510,640,770,900,1045];
    for(let row=0;row<2;row++)for(let i=0;i<58;i++){const x=i*21+10;if(centers.some(c=>Math.abs(c-x)<52))continue;const y=row?492:442;glowDot(x,y,6,"#c4b5fd",9);line([[x,y+(row?-5:5)],[x,y+(row?-34:34)]],"#8b7bb8",3,.85);glowDot(x,y+(row?-34:34),4,"#a78bfa",5);}

    // electron route line
    const ex=[130,250,380,510,640,770,900];
    for(let i=0;i<ex.length-1;i++)line([[ex[i],462],[ex[i+1],462]], anaerobic||!state.oxygen?"#67e8f9":"#22d3ee",3,(anaerobic||!state.oxygen)?.25:.5);
    // complexes drawn by generic node shapes with distinct colours
    const drawComplex=(x:number,label:string,color:string,fill:string,title:string,sub:string)=>{
      ctx!.save();ctx!.globalAlpha=anaerobic?.55:1;ctx!.shadowBlur=18;ctx!.shadowColor=color;ctx!.fillStyle=fill;ctx!.strokeStyle=color;ctx!.lineWidth=2;
      ctx!.beginPath();ctx!.moveTo(x-26,432);ctx!.bezierCurveTo(x-34,448,x-24,478,x-28,496);ctx!.bezierCurveTo(x-10,504,x-8,482,x,482);ctx!.bezierCurveTo(x+8,482,x+10,504,x+28,496);ctx!.bezierCurveTo(x+24,478,x+34,448,x+26,432);ctx!.bezierCurveTo(x+10,424,x-10,424,x-26,432);ctx!.fill();ctx!.stroke();ctx!.restore();
      glowDot(x,462,5,color,14);
      rr(x-56,506,112,22,11,"rgba(24,10,28,.92)",color);text(label,x,521,11,"#ffffff","900","center");
      track(x-56,424,112,104,title);
      if(sub)text(sub,x,404,10,"#e9d5ff","800","center");
    };
    // CoQ oval
    const drawCoQ=(x:number)=>{
      ctx!.save();ctx!.globalAlpha=anaerobic?.55:1;ctx!.shadowBlur=16;ctx!.shadowColor="#facc15";const g=ctx!.createLinearGradient(x-18,452,x+18,472);g.addColorStop(0,"#a16207");g.addColorStop(.5,"#fde047");g.addColorStop(1,"#ca8a04");ctx!.fillStyle=g;ctx!.strokeStyle="#fef08a";ctx!.lineWidth=2;ctx!.beginPath();ctx!.ellipse(x,462,18,10,.15,0,Math.PI*2);ctx!.fill();ctx!.stroke();ctx!.restore();
      rr(x-56,506,112,22,11,"rgba(24,10,28,.92)","#facc15");text("Ubiquinone (CoQ)",x,521,11,"#ffffff","900","center");track(x-56,444,112,84,"Ubiquinone (CoQ)");
    };
    drawComplex(130,"Complex I","#22d3ee","#164e63","Complex I","");
    drawComplex(250,"Complex II","#38bdf8","#1e3a5f","Complex II","");
    drawCoQ(380);
    drawComplex(510,"Complex III","#e879f9","#701a75","Complex III","");
    // Cytochrome c peripheral (above membrane right side)
    ctx!.save();ctx!.globalAlpha=anaerobic?.55:1;ctx!.shadowBlur=16;ctx!.shadowColor="#fb7185";ctx!.fillStyle="#881337";ctx!.strokeStyle="#fda4af";ctx!.lineWidth=2;ctx!.beginPath();ctx!.ellipse(640,448,22,13,-.2,0,Math.PI*2);ctx!.fill();ctx!.stroke();ctx!.restore();glowDot(640,448,5,"#ffe4e6",12);
    rr(584,506,112,22,11,"rgba(24,10,28,.92)","#fb7185");text("Cytochrome c",640,521,11,"#ffffff","900","center");track(584,430,112,98,"Cytochrome c");
    drawComplex(770,"Complex IV","#f472b6","#831843","Complex IV","½O₂ + 2e⁻ + 2H⁺ → H₂O");
    // O2 badge near Complex IV
    if(state.oxygen && !anaerobic){badge(770,540,"O₂","#f472b6");}
    // ATP synthase mushroom at 1045
    ctx!.save();ctx!.globalAlpha=anaerobic?.6:1;ctx!.translate(1045,452);
    const spinning = !anaerobic && state.oxygen;
    ctx!.save();ctx!.rotate(spinning?t*1.9:0);ctx!.shadowBlur=20;ctx!.shadowColor="#ffb020";ctx!.fillStyle="#92400e";ctx!.strokeStyle="#fcd34d";ctx!.lineWidth=2;
    for(let i=0;i<6;i++){ctx!.save();ctx!.rotate(i*Math.PI/3);ctx!.beginPath();ctx!.ellipse(0,-24,13,23,0,0,Math.PI*2);ctx!.fill();ctx!.stroke();ctx!.restore();}
    ctx!.restore();
    ctx!.beginPath();ctx!.moveTo(1032,472);ctx!.lineTo(1058,472);ctx!.lineTo(1053,500);ctx!.lineTo(1037,500);ctx!.closePath();ctx!.fillStyle="#d97706";ctx!.fill();
    glowDot(1045,504,12,"#fcd34d",18);ctx!.restore();
    rr(989,506,112,22,11,"rgba(24,10,28,.92)","#fbbf24");text("ATP synthase",1045,521,11,"#ffffff","900","center");track(989,420,112,108,"ATP synthase");
    text("F₀ rotor + F₁ head (matrix)",1045,404,10,"#fde68a","800","center");

    // electron particles along chain
    if(!anaerobic && state.oxygen){
      const p=(t*110)%6,i=Math.floor(p),f=p-i;const x1=ex[i],x2=ex[i+1];badge(x1+(x2-x1)*f,462,"e⁻","#22d3ee");
      // NADH docking at CI, FADH2 at CII
      badge(130,390+Math.sin(t*2)*2,"NADH","#22d3ee");
      badge(250,390+Math.cos(t*2)*2,"FADH₂","#2dd4ff");
    } else if(!anaerobic && !state.oxygen){
      // backed-up electrons: static glowing dots crowding chain
      ex.forEach((x,i)=>{glowDot(x,462,6,"#22d3ee",16);if(i%2===0)text("e⁻",x,450,11,"#a5f3fc","900","center");});
      text("⚠ ELECTRONS BACK UP — NO TERMINAL ACCEPTOR",520,404,12,"#fca5a5","900","center");
    }
    // proton pumping at I, III, IV (matrix -> IMS, downward in our layout: matrix is above, IMS below)
    if(!anaerobic && state.oxygen){
      [130,510,770].forEach((x,ci)=>{for(let i=0;i<3;i++){const y=438+((t*70+i*36+ci*14)%44);badge(x+(i-1)*16,y,"H⁺","#e879f9");}});
    }
    // H2O at complex IV
    if(!anaerobic && state.oxygen){badge(842,380,"H₂O","#7dd3fc");}

    // --- Lower zone: intermembrane space gradient ---
    text("INTERMEMBRANE SPACE  ·  H⁺ ELECTROCHEMICAL GRADIENT",24,552,15,"#f0abfc","900");
    const protonCount = anaerobic? 6 : !state.oxygen? Math.max(4,Math.round(10+pools.nadh*.08)) : Math.min(38,Math.round(16+pools.atp*.22));
    for(let i=0;i<protonCount;i++){const x=80+(i*89)%1060,y=566+((i*29+Math.sin(t*2+i)*10)%78);const bx=x+Math.sin(t*3+i)*7,by=y+Math.cos(t*2.2+i)*5;glowDot(bx,by,4.5,"#e879f9",13);if(i%5===0)text("H⁺",bx,by+5,12,"#fae8ff","900","center");}
    track(24,540,600,105,"H⁺ proton");
    if(!anaerobic && state.oxygen){
      // H+ rushing through ATP synthase downward to matrix (visual: from IMS up through synthase)
      for(let i=0;i<3;i++){const y=540-((t*80+i*34)%70);badge(1045,y,"H⁺","#e879f9");}
      badge(938,428,"ATP","#ffb020");
    }
    if(anaerobic) text("Gradient collapsed — fermentation only · net 2 ATP per glucose",600,600,13,"#f9a8d4","800","center");
    if(!anaerobic && !state.oxygen) text("O₂ OFF: pumping halted · ATP synthase stopped · NAD⁺/FAD depleted · Krebs & link stalled",600,600,13,"#fca5a5","800","center");

    // legend footer in canvas
    rr(24,624,760,34,10,"rgba(24,10,28,.92)","#6b4a8a");
    ([["#34d399","carbon atoms"],["#ffb020","ATP"],["#22d3ee","NADH / e⁻"],["#e879f9","H⁺ proton"],["#f472b6","O₂ → H₂O"],["#fb923c","CO₂"]] as const).forEach(([c,l],i)=>{const x=42+i*122;glowDot(x,641,3,c);text(l,x+8,645,10,"#e9d5ff","600");});
    if(state.mode==="lactate"){rr(800,622,376,38,11,"rgba(60,10,40,.92)","#f472b6");text("Lactate fermentation · no CO₂",988,645,12,"#fbcfe8","800","center");}
    else if(state.mode==="ethanol"){rr(800,622,376,38,11,"rgba(60,30,5,.92)","#fb923c");text("Ethanol fermentation · CO₂ released",988,645,12,"#ffedd5","800","center");}
    else if(!state.oxygen){rr(800,622,376,38,11,"rgba(60,10,20,.92)","#f87171");text("O₂ OFF — chain stalled · glycolysis only",988,645,12,"#fecaca","800","center");}

    // walkthrough halo
    if(state.walkthroughActive && state.step>=0){
      const focusPoints: [number,number][] = [[160,140],[160,290],[470,150],[822,202],[510,462],[1045,462],[160,382],[770,462]];
      const [fx,fy]=focusPoints[state.step] ?? [822,202];
      const halo=ctx!.createRadialGradient(fx,fy,14,fx,fy,150);halo.addColorStop(0,"rgba(255,220,150,.22)");halo.addColorStop(.55,"rgba(255,180,120,.09)");halo.addColorStop(1,"rgba(255,180,120,0)");
      ctx!.save();ctx!.globalCompositeOperation="screen";ctx!.fillStyle=halo;ctx!.beginPath();ctx!.ellipse(fx,fy,150,112,0,0,Math.PI*2);ctx!.fill();ctx!.restore();
      ctx!.save();ctx!.strokeStyle="rgba(255,230,170,.5)";ctx!.lineWidth=2;ctx!.beginPath();ctx!.ellipse(fx,fy,92,66,0,0,Math.PI*2);ctx!.stroke();ctx!.restore();
    }
    const found=[...hit].reverse().find(([x,y,w,h])=>mouse.x>=x&&mouse.x<=x+w&&mouse.y>=y&&mouse.y<=y+h);const tipKey=found?`${found[4]}:${Math.round(mouse.x/10)}:${Math.round(mouse.y/10)}`:"";if(tipKey!==lastTipKey){lastTipKey=tipKey;state.tip(found?{title:found[4],text:found[5],x:mouse.x,y:mouse.y}:null);}
    if(state.playing && scheduleNext)raf=requestAnimationFrame(frameDraw);
  };
  redraw=()=>frameDraw(performance.now(),false);
  redraw();
  if(state.playing)raf=requestAnimationFrame(frameDraw);
  const move=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();mouse={x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*W/r.width};if(!state.playing)redraw();};
  canvas.addEventListener("pointermove",move);canvas.addEventListener("pointerleave",()=>{mouse={x:-10,y:-10};state.tip(null);});
  return ()=>{cancelAnimationFrame(raf);ro.disconnect();canvas.removeEventListener("pointermove",move);};
}

export default function Home() {
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const [playing,setPlaying]=useState(true),[oxygen,setOxygen]=useState(true),[mode,setMode]=useState<Mode>("aerobic"),[speed,setSpeed]=useState(1),[step,setStep]=useState(-1),[walkthroughActive,setWalkthroughActive]=useState(false),[tip,setTip]=useState<Tip>(null);
  const [pools,setPools]=useState<Pools>({atp:55,nadh:52,fadh2:40,pyruvate:45,oxygen:80,nad:60});
  useLayoutEffect(()=>{if(!canvasRef.current)return;return drawScene(canvasRef.current,{playing,oxygen,mode,speed,step,walkthroughActive,pools,tip:setTip,setPools});},[playing,oxygen,mode,speed,step,walkthroughActive]);
  const goToStep=(next:number)=>{const config=getWalkthroughStep(next);setPlaying(config.autoPlay??false);setWalkthroughActive(true);setStep(config.index);setMode(config.mode);setOxygen(config.oxygen);};
  const exitWalkthrough=()=>{setWalkthroughActive(false);setStep(-1);};
  const reset=()=>{setPlaying(true);setOxygen(true);setMode("aerobic");setSpeed(1);setStep(-1);setWalkthroughActive(false);setPools({atp:55,nadh:52,fadh2:40,pyruvate:45,oxygen:80,nad:60});};
  const walkthrough=()=>walkthroughActive?goToStep(step+1):goToStep(0);
  const modeLabel = mode==="aerobic"?"Aerobic respiration":mode==="lactate"?"Anaerobic · Lactate":"Anaerobic · Ethanol";
  return <main className="lab-page">
    <header className="masthead"><a className="brand" href="#top" aria-label="MitoLab home"><span className="brand-mark"><Atom size={21}/></span><span>mito<span className="brand-light">lab</span><small>IB BIOLOGY · TOPIC C1.2</small></span></a><div className="header-note"><span className="live-dot"/> CELL RESPIRATION, IN MOTION <span className="assessment">FIRST ASSESSMENT 2025</span></div></header>
    <section className="intro" id="top"><div><div className="eyebrow"><Flame size={14}/> THE MITOCHONDRION LAB</div><h1>Follow the <em>electrons.</em><br/>Count the ATP.</h1><p>Watch glucose be oxidized step by step — glycolysis, the link reaction and the Krebs cycle feeding the electron transport chain, until oxygen turns electrons into water and protons into ATP.</p></div><div className="intro-stamp"><span>02</span><div>GLUCOSE<br/>TO ATP</div><Zap size={20}/></div></section>
    <section className="console" aria-label="Cell respiration simulation"><div className="console-top"><div className="console-title"><span className="status-pip"/><div><strong>MITOCHONDRION / LIVE SIMULATION</strong><small>Three zones · one continuous oxidation</small></div></div><div className="mode-switch" role="group" aria-label="Respiration mode"><button className={mode==="aerobic"?"selected":""} onClick={()=>setMode("aerobic")}>Aerobic</button><button className={mode==="lactate"?"selected":""} onClick={()=>setMode("lactate")}>Lactate</button><button className={mode==="ethanol"?"selected":""} onClick={()=>setMode("ethanol")}>Ethanol</button></div></div>
      <div className="canvas-wrap"><canvas ref={canvasRef} aria-label="Animated cell respiration simulation. Hover over a molecule or protein complex to learn its role." />{tip&&<div className="canvas-tip" style={{left:`${Math.min(78,Math.max(2,tip.x/W*100))}%`,top:`${Math.min(73,Math.max(4,tip.y/H*100))}%`}}><b>{tip.title}</b><span>{tip.text}</span></div>}</div>
      {walkthroughActive&&<div className="walkthrough-card" role="region" aria-label="Cell respiration walkthrough step"><div className="walkthrough-copy"><span>STEP {step+1} OF {walkthroughSteps.length} · {modeLabel.toUpperCase()} · O₂ {oxygen?"ON":"OFF"}</span><strong>{walkthroughSteps[step]?.title}</strong><p>{walkthroughSteps[step]?.text}</p></div><div className="walkthrough-actions"><button onClick={()=>goToStep(step-1)} disabled={step===0}>Previous</button><button className="walkthrough-next" onClick={()=>step===walkthroughSteps.length-1?exitWalkthrough():goToStep(step+1)}>{step===walkthroughSteps.length-1?"Finish":"Next"} <ChevronRight size={13}/></button><button className="walkthrough-exit" onClick={exitWalkthrough}>Exit Walkthrough</button></div></div>}
      <div className="toolbar"><button className="play-button" onClick={()=>setPlaying(!playing)}>{playing?<Pause size={15}/>:<Play size={15}/>} {playing?"Pause":"Play"}</button><button onClick={walkthrough}><SkipForward size={15}/> {walkthroughActive?"Next step":"Walkthrough"}</button><label className="speed-control"><span>Speed</span><input type="range" min="0.35" max="2" step="0.05" value={speed} onChange={e=>setSpeed(+e.target.value)}/><b>{speed.toFixed(1)}×</b></label><button className={`oxygen-toggle ${oxygen?"on":"off"}`} onClick={()=>setOxygen(!oxygen)} aria-label="Toggle oxygen diagnostic">{oxygen?"O₂ ON":"O₂ OFF"}</button><button className="reset-button" onClick={reset} aria-label="Reset simulation"><RotateCcw size={15}/><span>Reset</span></button></div>
    </section>
    <section className="below"><div className="flow-note"><div className="note-icon"><Activity size={18}/></div><div><span className="eyebrow">THE BIG PICTURE</span><p><b>Glycolysis</b> nets 2 ATP in the cytoplasm. <b>Pyruvate oxidation and the Krebs cycle</b> release CO₂ and load NADH/FADH₂. The <b>electron transport chain</b> uses O₂ to build a proton gradient — and ATP synthase spends it to make most of the cell's ATP.</p></div></div><div className="stoich"><span className="eyebrow">PER GLUCOSE, FULLY OXIDIZED</span><strong>6 CO₂ <i>→</i> ~32 ATP</strong><small>2 ATP glycolysis · 2 ATP Krebs · rest oxidative phosphorylation</small></div></section>
    <section className="creator-signoff" aria-label="Author credit"><div className="signoff-rule"/><div className="signoff-giraffe"><img src="/assets/ms-joyce-ho.gif" alt="Animated giraffe signature"/><span>Created by<br/><b>Ms. Joyce Ho</b></span></div><div className="signoff-caption">MITOLAB · IB BIOLOGY 2025</div></section>
    <footer><span>MITOLAB <i>·</i> IB BIOLOGY 2025</span><span><CircleHelp size={13}/> Hover over the diagram to explore each component</span></footer>
  </main>;
}
