import { HEIGHT, WATER, WIDTH, mix } from './config.js';
import { seededRandom, spots } from './lake.js';

function shape(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
  ctx.fill();
}

function ellipse(ctx, x, y, a, b, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
  ctx.fill();
}

function wash(ctx, y, h, top, bottom) {
  const gradient = ctx.createLinearGradient(0, y, 0, y + h);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, y, WIDTH, h);
}

const peaks = [
  [[-50,132],[115,69],[192,88],[299,31],[327,73],[392,101],[525,41],[585,79],[664,92],[747,53],[888,69],[970,105]],
  [[-35,109],[69,57],[129,98],[198,104],[259,83],[356,127],[450,118],[539,82],[589,95],[648,126],[762,90],[830,122],[925,70],[990,101]],
  [[-35,119],[97,117],[177,149],[267,126],[364,143],[436,131],[583,124],[698,147],[835,112],[985,120]],
];

function drawPine(ctx, x, y, height, color) {
  const w = height * .16;
  shape(ctx, color, [[x,y-height],[x-w*.7,y-height*.61],[x-w*.36,y-height*.64],
    [x-w,y-height*.35],[x-w*.53,y-height*.39],[x-w*1.22,y-3],[x-1,y-4],
    [x-2,y],[x+2,y],[x+1,y-4],[x+w*1.05,y-3],[x+w*.49,y-height*.39],
    [x+w*.86,y-height*.35],[x+w*.34,y-height*.64],[x+w*.63,y-height*.61]]);
}

function landscape(ctx, spot, light, time) {
  wash(ctx, 0, WATER, light.zenith, light.horizon);
  const sunX = [638, 414, 746][spot] - 32 * Math.sin(light.phase);
  const sunY = 65 - 39 * Math.sin(Math.PI * light.phase / 3);
  ellipse(ctx, sunX, sunY, 54, 54, '#ffd9a21c');
  ellipse(ctx, sunX, sunY, 41, 41, '#ffe2ab25');
  ellipse(ctx, sunX, sunY, 27, 27, light.sun);
  const random = seededRandom(210 + spot);
  for (let i = 0; i < 22; i++) {
    const x = random() * WIDTH;
    const y = random() * 111;
    ellipse(ctx, x, y, 7 + random() * 79, .4 + random() * 1.5, '#ffdfbb42');
  }
  if (light.index !== 3) {
    ctx.strokeStyle = '#363e50';
    for (let i = 0; i < 5; i++) {
      const x = (306 + time * 13 + i * 17) % WIDTH;
      const y = 49 + i * 5 + Math.sin(i * 2) * 6;
      const lift = Math.sin(time * 5 + i) * 2 + 2;
      ctx.beginPath();
      ctx.moveTo(x - 5,y - lift);ctx.quadraticCurveTo(x - 2,y - 4,x,y);
      ctx.quadraticCurveTo(x + 3,y - 4,x + 6,y - lift);ctx.stroke();
    }
  }
  wash(ctx, WATER, HEIGHT - WATER, spots[spot].tint, '#0b323e');
  const palettes = [['#777790','#535d78','#354e61'], ['#8a7e87','#625f70','#405e61'], ['#777a90','#4d5976','#354b67']];
  peaks.forEach((ridge,i) => {
    const points = ridge.map(([x,y], j) => [x, y + Math.sin(j * 1.6) * spot * 10]);
    shape(ctx, palettes[spot][i], [...points,[1000,WATER],[-50,WATER]]);
    if (i < 2) points.slice(0,-1).forEach(([x,y], j) => {
      const [nextX,nextY] = points[j+1];
      shape(ctx, i === 0 ? '#ffd6c142' : '#b0b7c435',
        [[x,y],[nextX,nextY],[mix(x,nextX,.65),WATER-11],[mix(x,nextX,.82),mix(y,nextY,.28)]]);
    });
    ctx.save();
    ctx.translate(0,WATER * 1.63);
    ctx.scale(1,-.63);
    ctx.globalAlpha = .24;
    shape(ctx, palettes[spot][i], [...points,[1000,WATER],[-50,WATER]]);
    ctx.restore();
  });
  for (let i = 0; i < 160; i++) {
    const x = i * 6.1 + random() * 6;
    const y = WATER + 1 - Math.abs(Math.sin(x * .008)) * 5;
    const size = 6 + random() * (8 + 25 * Math.abs(Math.cos(x * .006 + spot)));
    drawPine(ctx, x,y,size, i % 3 ? '#193f48' : '#285360');
    shape(ctx, '#183f4880', [[x,y],[x-3,y+4],[x+1,y+size*.5],[x+4,y+3]]);
  }
  ctx.fillStyle = '#edd0a47a';
  ctx.fillRect(0,WATER,WIDTH,1);
  for (let i = 0; i < 230; i++) {
    const y = WATER + Math.pow(random(), 1.6) * (HEIGHT - WATER);
    const spread = (y-WATER) * .6 + 11;
    const x = (random()*WIDTH + time * spots[spot].wind * (i%7+4)) % WIDTH;
    const glint = Math.abs(sunX-x) < spread * 1.4;
    const length = (random() * 33 + 4) * (.18+(y-WATER)/100);
    const shimmer = Math.sin(time * 1.8 + i) * .5 + .5;
    ctx.fillStyle = glint ? '#f9d29d' : i % 3 ? '#8ac9b9' : '#091c31';
    ctx.globalAlpha = (glint ? .25 : .1) + shimmer * .18;
    ctx.fillRect(x,y,length, y > 270 ? 1.4 : .8);
  }
  ctx.globalAlpha = 1;
  if (light.index === 3) wash(ctx, 0, HEIGHT, '#141d3d55', '#10163236');
}

function reeds(ctx, spot, time) {
  const random = seededRandom(804 + spot);
  const count = [31, 114, 16][spot];
  for (let i=0; i<count; i++) {
    const right = i % 2;
    const x = right ? WIDTH - random() * (spot === 1 ? 180 : 36) : random() * 90;
    const y = 320 + random() * 114;
    const h = 11 + random() * 68;
    const lean = Math.sin(time + i) * 3 + (right ? -11 : 10);
    const tint = ['#234c49','#54725a','#96865c'][i % 3];
    shape(ctx,tint,[[x-3,y],[x+lean,y-h],[x+2,y+1]]);
    if (i%4===0) ellipse(ctx,x+lean,y-h,2.4,8,'#a38b52');
  }
}

export function drawFish(ctx, fish, x, y, scale, angle = 0, silhouette = false) {
  const { kind } = fish;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(scale,scale);
  const fin = silhouette ? '#103640' : kind.fin;
  const body = silhouette ? '#174651' : kind.color;
  shape(ctx,fin,[[37,0],[65,-24],[61,-5],[69,17],[39,9]]);
  shape(ctx,fin,[[-21,-9],[-8,-kind.form-12],[13,-kind.form-6],[28,-8]]);
  shape(ctx,fin,[[3,7],[26,26],[33,8]]);
  const sheen = ctx.createLinearGradient(0,-kind.form,0,kind.form);
  sheen.addColorStop(0,fin);
  sheen.addColorStop(.52,body);
  sheen.addColorStop(1,silhouette ? '#1b5961' : '#ffe8b3');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.moveTo(-48,3);
  ctx.bezierCurveTo(-41,-kind.form-9,13,-kind.form-8,44,-4);
  ctx.bezierCurveTo(49,14,-21,kind.form+9,-48,3);
  ctx.fill();
  ctx.strokeStyle = fin;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-25,-13); ctx.quadraticCurveTo(-17,0,-30,13); ctx.stroke();
  if (!silhouette) {
    if (kind.pattern === 'bars') {
      for (let i = 0; i < 4; i++) shape(ctx,fin,[[-15+i*12,-kind.form*.79],[-8+i*12,-kind.form*.71],[-4+i*11,9],[ -10+i*11,1]]);
    } else {
      for (let i = 0; i < 17; i++) ellipse(ctx,-14+i%6*9, (i%5-2)*4, kind.pattern==='lantern'?3:1.6, 1.8,fin);
    }
  }
  ellipse(ctx,-34,-4,5,5,'#fff0bc');
  ellipse(ctx,-35,-4,2.8,2.9,'#142c33');
  if (kind.pattern === 'whisker') shape(ctx,fin,[[-42,7],[-66,17],[-52,7]]);
  ctx.restore();
}

function dock(ctx) {
  shape(ctx,'#0b2b32a0',[[0,384],[257,336],[325,353],[348,381],[290,410],[0,410]]);
  for (const [x,y] of [[67,400],[213,365],[287,327],[313,349]]) {
    ctx.fillStyle = '#252e31'; ctx.fillRect(x,y,9,39);
    ctx.fillStyle = '#a57a51'; ctx.fillRect(x+1,y,3,32);
  }
  shape(ctx,'#554435',[[0,380],[273,309],[326,344],[180,410],[0,410]]);
  for (let n=0; n<12; n++) {
    const a=n/12, b=(n+.93)/12;
    shape(ctx,['#91704e','#aa8256','#b99062','#82644b'][n%4],
      [[mix(-65,273,a),mix(393,310,a)],[mix(126,325,a),mix(440,343,a)],
       [mix(126,325,b),mix(440,343,b)],[mix(-65,273,b),mix(393,310,b)]]);
  }
  const grain = seededRandom(47);
  for (let i=0;i<70;i++) {
    const across=grain(), along=grain();
    const x=mix(mix(-65,126,across),mix(273,325,across),along);
    const y=mix(mix(393,440,across),mix(310,343,across),along);
    ctx.strokeStyle=i%3 ? '#483c3555' : '#ffe1a760';
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+3+grain()*7,y+3);ctx.stroke();
  }
  ctx.strokeStyle='#d4ae70';
  ctx.beginPath(); ctx.moveTo(0,377);ctx.lineTo(273,310);ctx.lineTo(325,343);ctx.stroke();
}

function rod(ctx, bend) {
  const tip = { x: 389 + bend * 34, y: 174 + bend * 53 };
  shape(ctx,'#152831',[[205,288],[221,287],[223,313],[232,334],[218,337],[208,321],[201,340],[185,342],[192,329]]);
  shape(ctx,'#8a4838',[[198,244],[220,243],[231,267],[220,294],[195,297],[189,267]]);
  shape(ctx,'#b0694b',[[198,247],[206,249],[206,278],[199,284],[193,272]]);
  ellipse(ctx,207,232,9,12,'#b9855a');
  ellipse(ctx,204,222,12,7,'#24373b');
  ellipse(ctx,212,226,17,3,'#283b3e');
  shape(ctx,'#d0935b',[[190,266],[198,268],[196,285],[191,288]]);
  ctx.lineCap='round';
  ctx.strokeStyle='#172e34'; ctx.lineWidth=9;
  ctx.beginPath(); ctx.moveTo(207,253);ctx.lineTo(226,264);ctx.lineTo(245,250);ctx.stroke();
  ctx.strokeStyle='#e9b876'; ctx.lineWidth=3.2;
  ctx.beginPath();ctx.moveTo(229,266);ctx.quadraticCurveTo(305,143 + bend*13,tip.x,tip.y);ctx.stroke();
  ctx.lineCap='butt';
  return tip;
}

function ripple(ctx,x,y,r,alpha) {
  ctx.globalAlpha = Math.max(0,alpha);
  ctx.strokeStyle = '#e6f5cf';
  ctx.lineWidth = 1.5;
  ctx.beginPath();ctx.ellipse(x,y,r,r*.25,0,0,Math.PI*2);ctx.stroke();
  ctx.globalAlpha = 1;
}

function splash(ctx,x,y,time,strength) {
  for(let i=0;i<19;i++) {
    const life=(time*(.75+i%3*.12)+i*.193)%1;
    const spread=(i-9)*5*life*strength;
    ellipse(ctx,x+spread,y-Math.sin(life*Math.PI)*(10+i%5*6)*strength,
      1+(1-life)*2.1, .8+(1-life)*1.2, i%3 ? '#c0f4e1' : '#fff0bf');
  }
}

export function paintLake(ctx, state, target, light) {
  const { time, spot, cast, fight, landing } = state;
  landscape(ctx,spot,light,time);
  for (let i=0; i<7; i++) {
    const x = 340+(i*117+Math.sin(time*.8+i)*43)%575;
    const y = 194+i*24+Math.sin(time+i)*6;
    ctx.globalAlpha = .28;
    drawFish(ctx,state.school[(i+spot*2)%state.school.length],x,y,.21+i*.018,0,true);
    ctx.globalAlpha = 1;
  }
  reeds(ctx,spot,time);
  dock(ctx);
  const tip=rod(ctx, fight ? .65 + fight.tension*.45 : state.charge ? -.55 : 0);
  if (fight || cast) {
    let x=fight?.x ?? cast.x, y=fight?.y ?? cast.y;
    if (cast?.air > 0) {
      const flight=1-cast.air/.46;
      x=mix(tip.x,cast.x,flight);
      y=mix(tip.y,cast.y,flight)-Math.sin(Math.PI*flight)*112;
    }
    ctx.strokeStyle='#f9edcc';ctx.lineWidth=fight?1.9:1.25;
    ctx.beginPath();ctx.moveTo(tip.x,tip.y);
    ctx.quadraticCurveTo(mix(tip.x,x,.7),mix(tip.y,y,.36)+(fight?16*(1-fight.tension):30),x,y);
    ctx.stroke();
    if (fight) {
      for(let i=0;i<3;i++) ripple(ctx,x+36,y+10,11+(time*49+i*19)%62,.55-i*.12);
      splash(ctx,x+22,y+3,time,1.35);
      const scale=.92+Math.min(fight.fish.size/15,.28);
      const angle=-.22+Math.sin(time*8)*.22;
      drawFish(ctx,fight.fish,x+48*scale*Math.cos(angle),y+48*scale*Math.sin(angle)-3,scale,angle);
    } else {
      const dip=cast.bite>0?6:Math.sin(time*5)*1.5;
      if (cast.air<=0) {
        ripple(ctx,x,y,6+(cast.age*31)%36,cast.bite>0?.95:.50);
        ripple(ctx,x,y,12+(cast.age*24+18)%45,.39);
        if (cast.age<.49) splash(ctx,x,y,cast.age,.76);
        if(cast.visitor) {
          ctx.globalAlpha=.64;
          drawFish(ctx,cast.visitor,x+Math.max(22,122-cast.inspect*39),y+11+cast.sink*5,.42,0,true);
          ctx.globalAlpha=1;
        }
      }
      ellipse(ctx,x,y+dip,4.5,5,'#f17a50');
      ellipse(ctx,x,y+dip-2,3,3,'#fff2c6');
      if (cast.bite>0) {
        ellipse(ctx,x,y-28,12,12,'#f5c482');
        ctx.fillStyle='#243b3c';ctx.font='bold 18px Georgia';ctx.textAlign='center';ctx.fillText('!',x,y-22);
      }
    }
  } else if (!landing) {
    ripple(ctx,target.x,target.y,12+Math.sin(time*4)*3,.9);
    ripple(ctx,target.x,target.y,23,.55);
    ellipse(ctx,target.x,target.y,2,2,'#ffe5a4');
    ctx.strokeStyle='#ffe5a4';
    ctx.beginPath();
    ctx.moveTo(target.x-28,target.y);ctx.lineTo(target.x-19,target.y);
    ctx.moveTo(target.x+19,target.y);ctx.lineTo(target.x+28,target.y);
    ctx.stroke();
  }
  if (landing) {
    const amount=1-landing.left/1.08;
    const x=mix(355,278,amount), y=mix(340,326,amount)-Math.sin(amount*Math.PI)*81;
    ctx.strokeStyle='#e7c88b';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(240,319);ctx.lineTo(281,342);ctx.stroke();
    ellipse(ctx,291,341,27,9,'#b6d8b58c');
    drawFish(ctx,landing.fish,x,y,.69,-.35+amount);
    splash(ctx,x,354,time,.65);
  }
}
