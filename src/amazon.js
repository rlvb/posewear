'use strict';
// 亚马逊服饰图：复用试穿工作台的服务商适配，在浏览器里按亚马逊规格导出。
// 主图依据服装成像要求：纯白 RGB 255,255,255、JPEG、sRGB、成人服装真人模特、
// 长边至少 1600（这里导出 2000×2000，且不超过 10000）。
// A+ 尺寸取自 SP-API 标准模块最小像素，以及 Premium A+ Module Guide（2023-05）的桌面最小像素。
(()=>{const A=window.APP,WB=window.WB;if(!A||!WB)return;
const $=s=>document.querySelector(s),esc=A.esc,toast=A.toast;
const LS=k=>{try{return JSON.parse(localStorage[k]||'null')}catch(e){return null}},SV=(k,v)=>{try{localStorage[k]=JSON.stringify(v)}catch(e){}};
const TYPES=[{id:'',zh:'不指定',en:''},{id:'top',zh:'上衣',en:'top'},{id:'shirt',zh:'衬衫',en:'shirt'},{id:'tee',zh:'T 恤',en:'T-shirt'},{id:'dress',zh:'连衣裙',en:'dress'},{id:'pants',zh:'裤子',en:'pants'},{id:'skirt',zh:'半裙',en:'skirt'},{id:'outer',zh:'外套',en:'outerwear'},{id:'knit',zh:'针织',en:'knitwear'},{id:'swim',zh:'泳装',en:'swimwear'},{id:'set',zh:'套装',en:'coordinated set'},{id:'active',zh:'运动服',en:'activewear'}];
const GENDERS=[{id:'female',zh:'女',en:'woman'},{id:'male',zh:'男',en:'man'}];
const AGES=[{id:'18-24',zh:'18–24 岁',en:'18 to 24'},{id:'25-34',zh:'25–34 岁',en:'25 to 34'},{id:'35-44',zh:'35–44 岁',en:'35 to 44'},{id:'45-54',zh:'45–54 岁',en:'45 to 54'}];
const BODIES=[{id:'petite',zh:'娇小',en:'petite adult build, shorter stature, adult proportions'},{id:'slim',zh:'纤细',en:'slim adult build'},{id:'athletic',zh:'匀称运动',en:'athletic adult build'},{id:'average',zh:'标准',en:'average adult build'},{id:'curvy',zh:'曲线',en:'curvy adult build'},{id:'plus',zh:'大码',en:'plus-size adult build, realistic proportions, garment graded to this body'}];
const SKINS=[{id:'fair',zh:'浅肤欧美',en:'fair skin and European features'},{id:'olive',zh:'橄榄肤地中海',en:'olive skin and Mediterranean features'},{id:'east',zh:'东亚',en:'East Asian features'},{id:'south',zh:'南亚',en:'South Asian features'},{id:'black',zh:'深肤非裔',en:'deep brown skin and Black features'},{id:'latine',zh:'拉丁裔',en:'Latine features and warm medium skin'},{id:'mena',zh:'中东',en:'Middle Eastern features and warm olive skin'}];
const HAIRS=[{id:'black-long',zh:'黑长直',en:'long straight black hair'},{id:'brown-wavy',zh:'棕波浪',en:'medium wavy brown hair'},{id:'blonde',zh:'金色',en:'medium blonde hair'},{id:'short',zh:'短发',en:'short neat hair'},{id:'curly',zh:'卷发',en:'natural curly hair'},{id:'up',zh:'低盘发',en:'hair in a low updo that does not cover the neckline'}];
const EPOSES=[{id:'front',zh:'正面站立',en:'standing, front view, weight even'},{id:'side',zh:'侧面站立',en:'standing in side profile'},{id:'back',zh:'背面站立',en:'standing, back view'},{id:'walk',zh:'行走',en:'walking naturally, one foot forward'},{id:'pocket',zh:'单手插兜',en:'standing, front three-quarter view, one hand relaxed at the hip or in a pocket if the garment has one'},{id:'sit',zh:'坐姿',en:'seated upright on a simple stool'}];
const SCENES=[{id:'street',zh:'街拍',en:'a clean city sidewalk in soft daylight, storefronts blurred, no readable signs or logos'},{id:'studio',zh:'影棚',en:'a fashion studio with a light grey seamless backdrop and soft key light, not pure white'},{id:'beach',zh:'海滩',en:'a bright beach, sand and a softly blurred ocean, natural sunlight, no text'},{id:'office',zh:'办公室',en:'a bright modern office with window light, shallow depth of field, no readable screens or logos'},{id:'home',zh:'居家',en:'a tidy bright living room, natural window light, neutral furniture, no text'}];
const SHOTS=[
 {id:'main',name:'主图 · 正面白底',white:true,pose:{en:'full-body front view, adult model standing straight and facing the camera, arms relaxed slightly away from the body, feet visible, not sitting, kneeling, or leaning',zh:'全身正面，成年模特挺直站立、面向镜头，双臂自然微张，脚要入画，不要坐、跪或靠'},extra:{en:'Amazon MAIN image. Pure white background only (RGB 255,255,255). No text, extra logos, watermarks, borders, props, or collage.',zh:'这是亚马逊主图。只能是纯白背景（RGB 255,255,255）。不要文字、额外标志、水印、边框、道具或拼图。'}},
 {id:'back',name:'背面',white:true,pose:{en:'full-body back view, adult model standing straight, hair kept off the garment, sleeves and hem visible',zh:'全身背面，成年模特挺直站立，头发不要挡住衣服，袖子和下摆都要看到'},extra:{en:'Pure white background (RGB 255,255,255). No text or watermark.',zh:'纯白背景（RGB 255,255,255）。不要文字或水印。'}},
 {id:'side',name:'侧面',white:true,pose:{en:'full-body true side profile, not a three-quarter view, adult model standing straight, arms slightly forward so the garment silhouette is clear',zh:'全身正侧面，不是斜侧，成年模特挺直站立，手臂略向前，衣服轮廓清楚'},extra:{en:'Pure white background (RGB 255,255,255). No text or watermark.',zh:'纯白背景（RGB 255,255,255）。不要文字或水印。'}},
 {id:'detail',name:'细节特写',white:true,pose:{en:'tight close-up of the garment being worn, centered on the most distinctive detail in the product photos (print, logo, stitching, fabric texture, or hardware). Keep that detail the same placement and scale. The face may be cropped out',zh:'服装上身的局部特写，对准商品图里最有辨识度的细节（印花、logo、缝线、面料纹理或五金）。位置和比例与商品图一致。脸可以不入画'},extra:{en:'Pure white background where the backdrop is visible. No added text.',zh:'露出的背景保持纯白。不要另加文字。'}},
 {id:'life',name:'场景图',white:false,pose:null,extra:{en:'Lifestyle frame. The garment stays the hero. No readable text, logos, or watermarks in the scene.',zh:'生活场景。衣服仍是主体。场景里不要出现可读文字、标志或水印。'}}
];
const APLUS=[
 {id:'header',group:'标准 A+',name:'页头大图',w:970,h:600,note:'Standard Header Image & Text，最小 970×600'},
 {id:'overlay',group:'标准 A+',name:'图文叠字横幅',w:970,h:300,note:'Standard Image & Text Overlay，最小 970×300'},
 {id:'single',group:'标准 A+',name:'单图（左/右）',w:300,h:300,note:'Standard Single Left/Right Image，最小 300×300'},
 {id:'sidebar',group:'标准 A+',name:'单图与侧栏',w:300,h:400,note:'Standard Single Image & Sidebar 主图，最小 300×400'},
 {id:'four',group:'标准 A+',name:'四图文字',w:220,h:200,note:'Standard Four Image & Text，最小 220×200'},
 {id:'quad',group:'标准 A+',name:'四图象限',w:135,h:135,note:'Standard Four Image Quadrant，最小 135×135'},
 {id:'compare',group:'标准 A+',name:'对比表',w:150,h:300,note:'Standard Comparison Chart，最小 150×300'},
 {id:'logo',group:'标准 A+',name:'品牌标志',w:600,h:180,note:'Standard Company Logo，最小 600×180'},
 {id:'pfull',group:'高级 A+',name:'全宽大图',w:1464,h:600,note:'Premium Full Image，桌面最小 1464×600'},
 {id:'psingle',group:'高级 A+',name:'单图配文',w:800,h:600,note:'Premium Single Image with Text，桌面最小 800×600'},
 {id:'pdual',group:'高级 A+',name:'双图',w:650,h:350,note:'Premium Dual Images，桌面最小 650×350'},
 {id:'pfour',group:'高级 A+',name:'四图',w:300,h:225,note:'Premium Four Images，桌面最小 300×225'}
];
const saved=LS('azForm')||{};
const S=Object.assign({sku:'',type:'',color:'',fabric:'',note:'',modelMode:'preset',gender:'female',age:'25-34',body:'average',skin:'fair',hair:'brown-wavy',pose:'front',scene:'street',pl:'zh',ap:'header',fit:'pad',libPose:null},saved);
S.shots=Object.assign({main:true,back:true,side:true,detail:true,life:true},saved.shots||{});
let garments=[],modelPhoto=null,results=[],busy=null,shown=false;
const find=(list,id)=>list.find(x=>x.id==id)||list[0];
const saveForm=()=>SV('azForm',{sku:S.sku,type:S.type,color:S.color,fabric:S.fabric,note:S.note,modelMode:S.modelMode,gender:S.gender,age:S.age,body:S.body,skin:S.skin,hair:S.hair,pose:S.pose,scene:S.scene,pl:S.pl,ap:S.ap,fit:S.fit,shots:S.shots,libPose:S.libPose});
function cleanSku(s){return String(s||'').trim().replace(/\s+/g,'-').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'').slice(0,80)}
function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error('图片读取失败'));i.src=src})}
function nearWhite(r,g,b){const mx=Math.max(r,g,b),mn=Math.min(r,g,b);return mn>=236&&mx-mn<=16}
function floodWhiten(img){const w=img.width,h=img.height,d=img.data,N=w*h,seen=new Uint8Array(N),qx=new Int32Array(N),qy=new Int32Array(N),orig=new Uint8ClampedArray(d);let qs=0,qe=0;
 const push=(x,y)=>{if(x<0||y<0||x>=w||y>=h)return;const p=y*w+x;if(seen[p])return;const i=p*4;if(!nearWhite(d[i],d[i+1],d[i+2]))return;seen[p]=1;qx[qe]=x;qy[qe]=y;qe++};
 for(let x=0;x<w;x++){push(x,0);push(x,h-1)}for(let y=0;y<h;y++){push(0,y);push(w-1,y)}
 while(qs<qe){const x=qx[qs],y=qy[qs];qs++;const i=(y*w+x)*4;d[i]=d[i+1]=d[i+2]=255;d[i+3]=255;push(x+1,y);push(x-1,y);push(x,y+1);push(x,y-1)}
 let tot=0,hit=0;const x0=w*.3|0,x1=w*.7|0,y0=h*.3|0,y1=h*.7|0;
 for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){tot++;if(seen[y*w+x])hit++}
 if(tot&&hit/tot>.65){d.set(orig);return false}return qe>0}
function contentBox(d,w,h){let minx=w,miny=h,maxx=-1,maxy=-1;const step=Math.max(1,Math.floor(Math.max(w,h)/700));
 for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){const i=(y*w+x)*4;if(d[i]<250||d[i+1]<250||d[i+2]<250){if(x<minx)minx=x;if(y<miny)miny=y;if(x>maxx)maxx=x;if(y>maxy)maxy=y}}
 if(maxx<0)return{x:0,y:0,w,h};const pad=Math.round(Math.max(w,h)*.01);
 return{x:Math.max(0,minx-pad),y:Math.max(0,miny-pad),w:Math.min(w,maxx+pad)-Math.max(0,minx-pad)+1,h:Math.min(h,maxy+pad)-Math.max(0,miny-pad)+1}}
function cornerWhite(img){const w=img.width,h=img.height,d=img.data,pts=[[2,2],[w-3,2],[2,h-3],[w-3,h-3],[w>>1,2],[w>>1,h-3],[2,h>>1],[w-3,h>>1]];
 return pts.every(([x,y])=>{const i=(Math.max(0,y)*w+Math.max(0,x))*4;return d[i]===255&&d[i+1]===255&&d[i+2]===255})}
function jpegFrom(canvas,maxBytes,q0){let q=q0;const once=q=>new Promise(r=>canvas.toBlob(r,'image/jpeg',q));
 return (async()=>{let blob=await once(q);for(let i=0;i<7&&blob&&blob.size>maxBytes;i++){q=Math.max(.5,q-.07);blob=await once(q)}return blob})()}
async function processImage(srcBlob,opt){opt=opt||{};const white=!!opt.white,size=opt.size||2000,fill=opt.fill==null?0.85:opt.fill,maxBytes=opt.maxBytes||10*1024*1024,url=URL.createObjectURL(srcBlob);
 try{const img=await loadImg(url),sw=img.naturalWidth,sh=img.naturalHeight,src=document.createElement('canvas');src.width=sw;src.height=sh;
  const sx=src.getContext('2d',{willReadFrequently:true});sx.drawImage(img,0,0);let whitened=false;
  if(white){const id=sx.getImageData(0,0,sw,sh);whitened=floodWhiten(id);sx.putImageData(id,0,0)}
  const out=document.createElement('canvas');out.width=size;out.height=size;const ox=out.getContext('2d',{willReadFrequently:true});ox.fillStyle='#ffffff';ox.fillRect(0,0,size,size);
  let ratio=fill;
  if(white){const id=sx.getImageData(0,0,sw,sh),box=contentBox(id,sw,sh),s=Math.min(size*fill/box.w,size*fill/box.h),dw=box.w*s,dh=box.h*s;ratio=Math.max(dw,dh)/size;
   ox.drawImage(src,box.x,box.y,box.w,box.h,(size-dw)/2,(size-dh)/2,dw,dh)}
  else{const s=Math.max(size/sw,size/sh),dw=sw*s,dh=sh*s;ox.drawImage(src,(size-dw)/2,(size-dh)/2,dw,dh);ratio=1}
  const id=white?sx.getImageData(0,0,sw,sh):null,bgOk=white&&whitened&&id&&cornerWhite(id);
  const blob=await jpegFrom(out,maxBytes,.92);
  const checks=white?checklist({blob,bgOk,whitened,ratio,size}):null;
  return{blob,w:size,h:size,rawW:sw,rawH:sh,checks,white}}
 finally{URL.revokeObjectURL(url)}}
function checklist(o){const mb=o.blob.size<10*1024*1024,items=[
 {k:'bg',cls:o.bgOk?'ok':'warn',t:o.bgOk?'纯白背景 RGB 255,255,255':'背景未全部压成纯白（浅色衣服可能和背景连在一起），请目视确认'},
 {k:'sq',cls:'ok',t:'正方形 1:1'},
 {k:'px',cls:'ok',t:o.size+'×'+o.size+'，长边 ≥ 1600，可缩放'},
 {k:'jpg',cls:o.blob.type=='image/jpeg'?'ok':'bad',t:'JPEG'},
 {k:'srgb',cls:'ok',t:'sRGB（浏览器画布导出）'},
 {k:'mb',cls:mb?'ok':'bad',t:mb?'文件小于 10 MB':'文件超过 10 MB'},
 {k:'fill',cls:o.ratio>=.82?'ok':'warn',t:'主体长边约为画面的 '+Math.round(o.ratio*100)+'%（目标 85%）'},
 {k:'eye',cls:'warn',t:'请目视确认：无文字、水印、边框；成人装为站立正面模特'}
 ];return items}
async function frameImage(srcBlob,tw,th,fit,maxBytes){const url=URL.createObjectURL(srcBlob);
 try{const img=await loadImg(url),c=document.createElement('canvas');c.width=tw;c.height=th;const x=c.getContext('2d');x.fillStyle='#ffffff';x.fillRect(0,0,tw,th);
  const s=fit=='cover'?Math.max(tw/img.naturalWidth,th/img.naturalHeight):Math.min(tw/img.naturalWidth,th/img.naturalHeight),dw=img.naturalWidth*s,dh=img.naturalHeight*s;
  x.drawImage(img,(tw-dw)/2,(th-dh)/2,dw,dh);const blob=await jpegFrom(c,maxBytes||2*1024*1024,.9);return{blob,w:tw,h:th}}
 finally{URL.revokeObjectURL(url)}}
function modelDesc(en){const g=find(GENDERS,S.gender),a=find(AGES,S.age),b=find(BODIES,S.body),k=find(SKINS,S.skin),h=find(HAIRS,S.hair);
 if(en)return`an adult ${g.en}, age range ${a.en}, ${b.en}, ${k.en}, ${h.en}. Always an adult with adult proportions. Neutral expression, looking at the camera unless the shot is a back or detail view.`;
 return`一位成年人，${g.zh}，${a.zh}，${b.zh}，${k.zh}，${h.zh}。必须是成年人的身材比例。表情自然；除了背面和特写，视线朝向镜头。`}
function metaLine(en){const t=find(TYPES,S.type),bits=[];if(t.en)bits.push(en?'type '+t.en:'品类'+t.zh);if(S.color.trim())bits.push((en?'color ':'颜色')+S.color.trim());if(S.fabric.trim())bits.push((en?'fabric ':'面料')+S.fabric.trim());if(S.note.trim())bits.push((en?'seller note: ':'卖家备注：')+S.note.trim());return bits.join(en?'; ':'；')}
function refLine(c,en){const p=[];let i=1;
 if(c.model){p.push(en?`Image ${i} is the model photo. Keep this adult's face, hair, skin tone, and body.`:`第 ${i} 张是模特照片，保持这个成年人的脸、发型、肤色和身材。`);i++}
 if(c.garm){const a=i,b=i+c.garm-1,span=c.garm>1?(en?`Images ${a}–${b} are`:`第 ${a}–${b} 张是`):(en?`Image ${a} is`:`第 ${a} 张是`);
  p.push(en?`${span} the seller's own product photo${c.garm>1?'s':''} of the garment (flat lay, ghost mannequin, hanger, or white background; front, back, or detail).`:`${span}卖家自己的商品图（平铺、隐形人台、挂拍或白底，可能是正面、背面或细节）。`);i+=c.garm}
 if(c.pose)p.push(en?`Image ${i} is a pose sketch. Use it only for body posture. Never draw sketch lines, joint dots, or guide marks.`:`第 ${i} 张是姿势线稿，只取身体姿态，不要画出线条、关节点或辅助线。`);
 return p.join(en?' ':'')}
function shotText(shot,en){if(shot.id=='life'){const pose=find(EPOSES,S.pose),scene=find(SCENES,S.scene),lib=S.libPose&&A.ITEMS[S.libPose.k];
  const poseBit=lib?(en?`follow the pose sketch; if it is unclear, ${pose.en}`:`跟着姿势线稿；看不清时就${pose.zh}`):(en?pose.en:pose.zh);
  return(en?`Lifestyle photograph, ${poseBit}, ${scene.en}. ${shot.extra.en}`:`生活方式照片，${poseBit}，${scene.zh}。${shot.extra.zh}`)}
 return(en?shot.pose.en+'. '+shot.extra.en:shot.pose.zh+'。'+shot.extra.zh)}
function buildPrompt(shot,c){const en=S.pl=='en',meta=metaLine(en),L=[];
 if(en){L.push('Amazon apparel listing photo for the US and EU marketplace. '+refLine(c,true));
  L.push('Garment fidelity is mandatory. The product photos are the only source of truth. Reproduce the garment exactly: same design, color, print, pattern scale, logo placement, trims, stitching, neckline, sleeves, length, and fit. Do not redesign, recolor, add graphics, remove details, or move a logo. Do not copy the hanger, ghost mannequin, flat-lay pose, or the original background. Put only this garment on the model.');
  L.push(c.model?'Model: the adult in the model photo. Do not change the person.':'Model: '+modelDesc(true));
  if(meta)L.push('Product facts from the seller: '+meta+'. These facts only identify the garment. They never override the product photos.');
  L.push('Shot: '+shotText(shot,true));
  L.push('Photorealistic catalog photo, sharp focus on the garment, natural drape and stitching. Square frame. No extra people, no text, no watermark, no border, no collage.');}
 else{L.push('亚马逊美国站 / 欧洲站的服装商品图。'+refLine(c,false));
  L.push('必须忠实还原服装。商品参考图是唯一依据。款式、颜色、印花、图案比例、logo 位置、包边、缝线、领口、袖型、衣长和版型都要与商品图一致。不要重新设计、改色、添加图案、删掉细节或移动 logo。不要把衣架、人台、平铺姿势或原背景画进去。只把这件衣服穿到模特身上。');
  L.push(c.model?'模特：用模特照片里的那个成年人，不要换成别人。':'模特：'+modelDesc(false));
  if(meta)L.push('卖家提供的信息：'+meta+'。这些信息只用来确认是哪一件衣服，不能推翻商品图。');
  L.push('本张：'+shotText(shot,false));
  L.push('写实商品摄影，衣服清楚，垂坠和缝线自然。正方形构图。不要多余的人、文字、水印、边框或拼图。')}
 return L.join('\n')}
function selectedShots(){return SHOTS.filter(s=>S.shots[s.id]!==false)}
function fileName(sku,shot,pt){return sku+'.'+(shot.id=='main'?'MAIN':'PT'+String(pt).padStart(2,'0'))+'.jpg'}
function assignNames(sku,list){let pt=1;return list.map(s=>({shot:s,name:fileName(sku,s,s.id=='main'?0:pt++)}))}
const kb=n=>n>=1024*1024?(n/1024/1024).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
function dl(blob,name){if(window.X&&X.dl)return X.dl(blob,name);const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2500)}
function paintStatus(){const ok=WB.hasKey();$('#azDot').className='dot'+(ok?' on':'');$('#azProv').textContent=ok?WB.providerLabel():'未配置 API';$('#azOnb').hidden=ok}
function chipRow(list,key,cur){return list.map(x=>`<button type="button" class="chip ${cur==x.id?'on':''}" data-azk="${key}" data-azv="${x.id}">${esc(x.zh)}</button>`).join('')}
function paint(){const skuEl=$('#azSku');if(document.activeElement!==skuEl)skuEl.value=S.sku;
 const type=$('#azType');if(!type.options.length)type.innerHTML=TYPES.map(t=>`<option value="${t.id}">${esc(t.zh)}</option>`).join('');
 if(document.activeElement!==type)type.value=S.type;
 if(document.activeElement!==$('#azColor'))$('#azColor').value=S.color;
 if(document.activeElement!==$('#azFabric'))$('#azFabric').value=S.fabric;
 if(document.activeElement!==$('#azNote'))$('#azNote').value=S.note;
 $('#azGarm').innerHTML=garments.map((g,i)=>`<div class="az-thumb"><img src="${g.url}" alt="商品图 ${i+1}"><button type="button" data-azrm="g" data-i="${i}" aria-label="移除商品图">×</button></div>`).join('');
 $('#azDrop').hidden=garments.length>=6;$('#azDrop').classList.toggle('mini',garments.length>0);
 $$az('[data-azmm]').forEach(b=>b.classList.toggle('on',b.dataset.azmm==S.modelMode));
 $('#azPreset').hidden=S.modelMode!='preset';$('#azPhoto').hidden=S.modelMode!='photo';
 $('#azPreset').innerHTML=[['性别',GENDERS,'gender'],['年龄',AGES,'age'],['身材',BODIES,'body'],['肤色',SKINS,'skin'],['发型',HAIRS,'hair']].map(([lab,list,key])=>`<div class="az-k">${lab}</div><div class="chips">${chipRow(list,key,S[key])}</div>`).join('');
 $('#azFace').innerHTML=modelPhoto?`<div class="pp"><img src="${modelPhoto.url}" alt="模特照"><small>${modelPhoto.w}×${modelPhoto.h}</small><button type="button" class="x" data-azrm="m" aria-label="移除模特照">×</button></div>`:'';
 $('#azPoses').innerHTML=chipRow(EPOSES,'pose',S.pose);
 const lib=S.libPose&&A.ITEMS[S.libPose.k];
 $('#azPoseLib').innerHTML=S.libPose?`<div class="pick pose"><img src="${lib?lib.angles[S.libPose.ai||0].t:''}" alt=""><div><b>${esc(lib?A.title(lib):'姿势库')}</b><small>场景图会带上这张线稿</small></div><button type="button" class="rmx" data-azrm="p" aria-label="移除姿势">×</button></div>`:'';
 $('#azScenes').innerHTML=chipRow(SCENES,'scene',S.scene);
 $$az('[data-azpl]').forEach(b=>b.classList.toggle('on',b.dataset.azpl==S.pl));
 $$az('[data-azfit]').forEach(b=>b.classList.toggle('on',b.dataset.azfit==S.fit));
 const shots=selectedShots();$('#azShots').innerHTML=SHOTS.map(s=>`<button type="button" class="chip ${S.shots[s.id]!==false?'on':''}" data-azshot="${s.id}" aria-pressed="${S.shots[s.id]!==false}">${esc(s.name)}</button>`).join('');
 $('#azEst').textContent=`将生成 ${shots.length} 张`;
 const miss=[!garments.length&&'商品图',!shots.length&&'至少一种图'].filter(Boolean);
 $('#azHint').textContent=miss.length?'还缺：'+miss.join('、'):(WB.hasKey()?'每张大约半分钟':'未配置 Key，可先离线演示');
 $('#azGo').disabled=!!busy||!!miss.length;$('#azDemo').disabled=!!busy||!!miss.length;
 const named=namedResults();
 const ap=find(APLUS,S.ap);$('#azApNote').textContent=ap.note+'。导出正好是这个像素，JPEG，单个小于 2 MB。';
 $('#azAp').innerHTML=groupOptions(APLUS);$('#azAp').value=S.ap;
 $('#azApSrc').innerHTML=named.length?named.map((r,i)=>`<option value="${i}">${esc(r.file)} · ${esc(r.label)}</option>`).join(''):'<option value="">先生成图片</option>';
 const has=results.length>0;$('#azZip').disabled=!has||!!busy;$('#azApDl').disabled=!has||!!busy;$('#azApZip').disabled=!has||!!busy;
 const mainShot=SHOTS.find(s=>s.id=='main');
 const counts=promptCounts(mainShot);
 $('#azPrompt').value=buildPrompt(mainShot,counts);
 paintStatus();paintOut();saveForm()}
function groupOptions(list){let g='',h='';for(const m of list){if(m.group!=g){if(g)h+='</optgroup>';g=m.group;h+=`<optgroup label="${esc(g)}">`}h+=`<option value="${m.id}">${esc(m.name)} ${m.w}×${m.h}</option>`}return h+'</optgroup>'}
function promptCounts(shot){return{model:S.modelMode=='photo'&&modelPhoto?1:0,garm:garments.length,pose:shot&&shot.id=='life'&&S.libPose?1:0}}
function $$az(s){return $('#amazon').querySelectorAll(s)}
function namedResults(){const sku=cleanSku(S.sku)||'SKU';let pt=1;return results.map(r=>{const shot=SHOTS.find(s=>s.id==r.id);return Object.assign({},r,{file:fileName(sku,shot,shot.id=='main'?0:pt++)})})}
function paintOut(){const box=$('#azOut');if(!results.length){box.innerHTML='<div class="az-empty"><b>结果会显示在这里</b><p>上传商品图后点「生成整套」。主图会放在纯白方图里，并在旁边核对尺寸和白底。</p></div>';return}
 const named=namedResults(),main=named.find(r=>r.id=='main'),rest=named.filter(r=>r.id!='main');
 const card=r=>`<article class="az-card" data-shot="${r.id}" data-file="${esc(r.file)}"><img src="${r.url}" alt="${esc(r.label)}" width="${r.w}" height="${r.h}"><div class="az-cap"><b>${esc(r.label)}</b><small>${esc(r.file)} · ${r.w}×${r.h} · ${kb(r.blob.size)}${r.demo?' · 演示':''}</small><button type="button" class="sm" data-azdl="${r.id}">下载</button></div></article>`;
 const check=main&&main.checks?`<ul class="az-check" id="azCheck">${main.checks.map(c=>`<li class="${c.cls}">${esc(c.t)}</li>`).join('')}</ul>`:'';
 box.innerHTML=(main?`<div class="az-mainrow">${card(main)}${check}</div>`:'')+(rest.length?`<div class="az-grid">${rest.map(card).join('')}</div>`:'');}
async function addFiles(files,kind){const list=[...files].filter(f=>/^image\//.test(f.type));if(!list.length)return toast('请选择图片文件');
 for(const f of list){if(kind=='g'&&garments.length>=6){toast('最多 6 张商品图');break}const u=URL.createObjectURL(f);
  try{const r=await WB.toJpeg(u,kind=='g'?2048:1536);const item={blob:r.blob,url:URL.createObjectURL(r.blob),name:f.name,w:r.w,h:r.h};if(kind=='g')garments.push(item);else{if(modelPhoto)URL.revokeObjectURL(modelPhoto.url);modelPhoto=item;S.modelMode='photo'}}
  catch(e){toast('无法读取这张图片')}finally{URL.revokeObjectURL(u)}}paint()}
async function usePortrait(it){try{const r=await WB.toJpeg(it.m||it.i,1536);if(modelPhoto)URL.revokeObjectURL(modelPhoto.url);modelPhoto={blob:r.blob,url:URL.createObjectURL(r.blob),name:A.title(it),w:r.w,h:r.h};S.modelMode='photo';paint();toast('已用作模特照')}catch(e){toast('人像加载失败')}}
function demoCanvas(shot){const w=768,h=1152,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
 if(shot.white){x.fillStyle='#f4f4f4';x.fillRect(0,0,w,h)}else{const g=x.createLinearGradient(0,0,0,h);const sky={street:'#c5d4e8',studio:'#d9d9d9',beach:'#9fd4ee',office:'#e7e2d8',home:'#f0e6d8'}[S.scene]||'#d5d5d5';g.addColorStop(0,sky);g.addColorStop(1,'#8d8d8d');x.fillStyle=g;x.fillRect(0,0,w,h)}
 const shirt=S.color.trim()?null:'#1d4e89';x.fillStyle='#c68642';x.beginPath();x.arc(384,210,58,0,Math.PI*2);x.fill();x.fillStyle='#3b2414';x.beginPath();x.arc(384,188,62,Math.PI,0);x.fill();
 x.fillStyle=shirt||'#1d4e89';if(shot.id=='detail'){x.fillStyle='#f4f4f4';x.fillRect(0,0,w,h);x.fillStyle='#1d4e89';x.fillRect(160,280,448,620);x.strokeStyle='#f2c14e';x.lineWidth=18;x.strokeRect(300,460,160,120)}
 else{x.fillRect(250,270,268,390);x.fillStyle='#f2c14e';x.fillRect(340,330,70,54);x.fillStyle='#222';x.fillRect(280,650,70,420);x.fillRect(420,650,70,420);if(shot.id=='back'){x.fillStyle='#12365f';x.fillRect(270,300,220,300)}}
 return new Promise(r=>c.toBlob(r,'image/jpeg',.92))}
async function poseBlob(){if(!S.libPose)return null;const it=A.ITEMS[S.libPose.k];if(!it)return null;const src=it.angles[S.libPose.ai||0].i,res=await fetch(src);if(!res.ok)throw Error('姿势图下载失败');const u=URL.createObjectURL(await res.blob());try{return(await WB.toJpeg(u,1280)).blob}finally{URL.revokeObjectURL(u)}}
async function run(demo){if(busy)return;if(!garments.length)return toast('请先上传商品图');const shots=selectedShots();if(!shots.length)return toast('请至少选一种图');
 if(!demo&&!WB.hasKey()){toast('请先配置 API，或用离线演示');return WB.openCfg()}
 const ac=new AbortController();busy=ac;$('#azErr').hidden=true;$('#azBusy').hidden=false;results.forEach(r=>URL.revokeObjectURL(r.url));results=[];paint();
 const sku=cleanSku(S.sku)||'SKU',named=assignNames(sku,shots);let done=0;const errs=[];
 const setProg=t=>{$('#azStage').textContent=t;$('#azProg').style.transform=`scaleX(${Math.max(.04,(done+.2)/shots.length)})`};
 try{setProg(demo?'正在做演示图…':'正在准备商品图…');const pose=(!demo&&shots.some(s=>s.id=='life'&&S.libPose))?await poseBlob():null;
  const jobs=named.map((n,idx)=>({n,idx}));let q=0;
  const one=async()=>{while(q<jobs.length&&!ac.signal.aborted){const job=jobs[q++];const shot=job.n.shot;setProg((demo?'演示':'正在生成')+` ${shot.name}（${done+1}/${shots.length}）`);
   try{let raw;const counts={model:S.modelMode=='photo'&&modelPhoto?1:0,garm:garments.length,pose:shot.id=='life'&&pose?1:0};const prompt0=buildPrompt(shot,counts);const soft=!demo&&WB.neutralOn();const prompt=soft?WB.neutralize(prompt0,S.pl):prompt0;
    if(demo)raw=await demoCanvas(shot);
    else{const imgs=[];if(counts.model)imgs.push(modelPhoto.blob);garments.forEach(g=>imgs.push(g.blob));if(pose&&shot.id=='life')imgs.push(pose);
     const ctrl=new AbortController(),tm=setTimeout(()=>ctrl.abort(),window.__TMO||180000),on=()=>ctrl.abort();ac.signal.addEventListener('abort',on);
     try{const r=await WB.generate(imgs,prompt,{signal:ctrl.signal,aspect:'1:1'});raw=r.blob}finally{clearTimeout(tm);ac.signal.removeEventListener('abort',on)}}
    const processed=await processImage(raw,{white:shot.white,size:2000,fill:.85});
    const rec={id:shot.id,label:shot.name,file:job.n.name,url:URL.createObjectURL(processed.blob),blob:processed.blob,raw,w:processed.w,h:processed.h,checks:processed.checks,demo:!!demo,prompt};
    results.push(rec);if(!demo)WB.remember({t:Date.now()+Math.random(),prov:WB._cfg.prov,model:WB.providerLabel(),prompt,mode:'amazon',label:shot.name,before:garments[0].blob,after:processed.blob}).catch(()=>{});
    paintOut()}
   catch(e){if(e.name=='AbortError')throw e;errs.push(shot.name+'：'+(e.zh||e.message||e))}
   finally{done++;$('#azProg').style.transform=`scaleX(${done/shots.length})`}}};
  await Promise.all(Array.from({length:Math.min(demo?shots.length:2,shots.length)},one));
  if(ac.signal.aborted)throw Object.assign(Error('abort'),{name:'AbortError'});
  results.sort((a,b)=>SHOTS.findIndex(s=>s.id==a.id)-SHOTS.findIndex(s=>s.id==b.id));
  if(errs.length){$('#azErr').hidden=false;$('#azErr').innerHTML='<b>'+(results.length?'部分图片没生成':'生成失败')+'</b><p>'+esc(errs.join('\n')).replace(/\n/g,'<br>')+'</p>'}
  if(results.length)toast(demo?`演示完成 ${results.length} 张，未调用模型`:`完成 ${results.length} 张`);
 }catch(e){if(e.name=='AbortError')toast('已取消');else{$('#azErr').hidden=false;$('#azErr').innerHTML='<b>生成失败</b><p>'+esc(e.zh||e.message||String(e))+'</p>'}}
 finally{busy=null;$('#azBusy').hidden=true;paint()}}
async function exportZip(){const sku=cleanSku(S.sku);if(!sku)return toast('请先填写 SKU，再导出');if(!results.length)return toast('还没有图片');
 if(!window.makeZip)return toast('打包组件没加载');const out=namedResults().map(r=>({name:r.file,blob:r.blob}));
 const zip=await makeZip(out);dl(zip,sku+'.zip');toast('已打包 '+out.length+' 张')}
async function exportAp(all){const sku=cleanSku(S.sku)||'SKU';if(!results.length)return toast('还没有图片');const src=results[+$('#azApSrc').value]||results[0];
 if(all){if(!window.makeZip)return;const files=[];for(const m of APLUS){const im=await frameImage(src.raw,m.w,m.h,S.fit,2*1024*1024);files.push({name:sku+'.APLUS.'+m.id+'.jpg',blob:im.blob})}
  dl(await makeZip(files),sku+'-aplus.zip');toast('已打包 '+files.length+' 张 A+ 图');return}
 const m=find(APLUS,S.ap),im=await frameImage(src.raw,m.w,m.h,S.fit,2*1024*1024);dl(im.blob,sku+'.APLUS.'+m.id+'.jpg');toast(m.name+' '+im.w+'×'+im.h)}
function onClick(e){const t=e.target.closest('button');if(!t||!t.closest('#amazon'))return;
 if(t.dataset.azmm){S.modelMode=t.dataset.azmm;paint()}
 else if(t.dataset.azk){S[t.dataset.azk]=t.dataset.azv;paint()}
 else if(t.dataset.azshot){const id=t.dataset.azshot;const on=S.shots[id]===false;S.shots[id]=on?true:false;if(!selectedShots().length){S.shots[id]=true;toast('至少留一种图')}paint()}
 else if(t.dataset.azpl){S.pl=t.dataset.azpl;paint()}
 else if(t.dataset.azfit){S.fit=t.dataset.azfit;paint()}
 else if(t.dataset.azrm=='g'){const i=+t.dataset.i;URL.revokeObjectURL(garments[i].url);garments.splice(i,1);paint()}
 else if(t.dataset.azrm=='m'){URL.revokeObjectURL(modelPhoto.url);modelPhoto=null;paint()}
 else if(t.dataset.azrm=='p'){S.libPose=null;paint()}
 else if(t.dataset.azdl){const r=namedResults().find(x=>x.id==t.dataset.azdl);if(r)dl(r.blob,r.file)}
}
function bind(){if(shown)return;shown=true;
 $('#azType').innerHTML=TYPES.map(t=>`<option value="${t.id}">${t.zh}</option>`).join('');
 $('#amazon').addEventListener('click',onClick);
 $('#amazon').addEventListener('input',e=>{const id=e.target.id;if(id=='azSku')S.sku=e.target.value;if(id=='azColor')S.color=e.target.value;if(id=='azFabric')S.fabric=e.target.value;if(id=='azNote')S.note=e.target.value;if(id=='azSku'||id=='azColor'||id=='azFabric'||id=='azNote'){saveForm();$('#azPrompt').value=buildPrompt(SHOTS[0],promptCounts(SHOTS[0]))}});
 $('#amazon').addEventListener('change',e=>{if(e.target.id=='azType'){S.type=e.target.value;paint()}if(e.target.id=='azAp'){S.ap=e.target.value;const m=find(APLUS,S.ap);$('#azApNote').textContent=m.note+'。导出正好是这个像素，JPEG，单个小于 2 MB。';saveForm()}});
 $('#azGFile').onchange=e=>{addFiles(e.target.files,'g');e.target.value=''};
 $('#azFaceFile').onchange=e=>{addFiles(e.target.files,'m');e.target.value=''};
 const drop=$('#azDrop');['dragenter','dragover'].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.add('over')}));
 ['dragleave','drop'].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.remove('over')}));
 drop.addEventListener('drop',e=>addFiles(e.dataTransfer.files,'g'));
 drop.addEventListener('keydown',e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();$('#azGFile').click()}});
 $('#azPickFace').onclick=async()=>{const it=await WB.choose('portrait');if(it)usePortrait(it)};
 $('#azPickPose').onclick=async()=>{const it=await WB.choose('pose');if(!it)return;S.libPose={k:it.k,ai:it.ai||0};if(!A.ITEMS[it.k])await A.load('pose').catch(()=>{});paint();toast('场景图会参考这个姿势')};
 $('#azGo').onclick=()=>run(false);$('#azDemo').onclick=()=>run(true);$('#azStop').onclick=()=>busy&&busy.abort();
 $('#azCfg').onclick=WB.openCfg;$('#azOnbGo').onclick=WB.openCfg;$('#azZip').onclick=exportZip;$('#azApDl').onclick=()=>exportAp(false);$('#azApZip').onclick=()=>exportAp(true);
 document.addEventListener('paste',e=>{if(!document.body.classList.contains('amz'))return;if(/^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName))return;const fs=[...e.clipboardData.files].filter(f=>/^image\//.test(f.type));if(fs.length)addFiles(fs,'g')});
 addEventListener('wb-cfg',()=>{if(document.body.classList.contains('amz'))paintStatus()});
}
async function show(){bind();if(S.libPose&&!A.ITEMS[S.libPose.k])await A.load('pose').catch(()=>{});paint()}
window.AZ={show,processImage,frameImage,buildPrompt,cleanSku,fileName,checklist,get results(){return results},get state(){return S},_shots:SHOTS,_aplus:APLUS};
if(document.body.classList.contains('amz'))show();
})();
