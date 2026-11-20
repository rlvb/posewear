const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const FX=path.join(__dirname,'fixtures')+'/',SS=path.join(__dirname,'screenshots')+'/';
fs.mkdirSync(SS,{recursive:true});
function jpegSize(buf){
  if(buf[0]!==0xFF||buf[1]!==0xD8)throw Error('not jpeg');
  let o=2;
  while(o+8<buf.length){
    if(buf[o]!==0xFF){o++;continue}
    const m=buf[o+1];
    if(m===0xD8||m===0xD9||m===0x01){o+=2;continue}
    if(m>=0xD0&&m<=0xD7){o+=2;continue}
    const len=buf.readUInt16BE(o+2);
    if(m>=0xC0&&m<=0xC3)return{h:buf.readUInt16BE(o+5),w:buf.readUInt16BE(o+7)};
    o+=2+len;
  }
  throw Error('no sof');
}
function unzip(buf){
  const files=[];let o=0;
  while(o+30<=buf.length&&buf.readUInt32LE(o)===0x04034b50){
    const method=buf.readUInt16LE(o+8),size=buf.readUInt32LE(o+18),nameLen=buf.readUInt16LE(o+26),extra=buf.readUInt16LE(o+28);
    const name=buf.slice(o+30,o+30+nameLen).toString('utf8');
    const start=o+30+nameLen+extra;
    if(method!==0)throw Error('compressed '+name);
    files.push({name,data:buf.slice(start,start+size)});
    o=start+size;
  }
  return files;
}
(async()=>{
  const U=process.env.U||'http://localhost:8787';
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/local/bin/google-chrome'});
  const R=[],errs=[];
  const ok=(n,v,extra)=>{R.push((v?'PASS ':'FAIL ')+n+(extra?' — '+extra:''));if(!v)errs.push(n)};
  const c=await b.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
  const p=await c.newPage();
  p.on('pageerror',e=>errs.push('page '+e.message));
  await p.addInitScript(()=>{localStorage.setItem('introX','1');localStorage.setItem('annAnime','1')});
  await p.goto(U+'/');
  await p.waitForFunction(()=>window.AZ&&document.querySelector('#azSku'),null,{timeout:15000});
  ok('default tab',await p.evaluate(()=>APP.st.tab=='amazon'&&location.hash==='#amazon'));
  ok('chinese ui',await p.evaluate(()=>document.body.innerText.includes('上传商品图')&&document.body.innerText.includes('生成整套')));
  ok('18 hidden from nav',await p.evaluate(()=>!document.querySelector('.tools #adultSw')&&!!document.querySelector('#cfgNav')));
  await p.screenshot({path:SS+'az-home.png'});
  await p.fill('#azSku','TEE-001');
  await p.selectOption('#azType','tee');
  await p.fill('#azColor','藏青');
  await p.fill('#azFabric','棉');
  await p.fill('#azNote','左胸小标，衣长盖住臀');
  await p.setInputFiles('#azGFile',FX+'person.png');
  await p.waitForFunction(()=>document.querySelectorAll('#azGarm img').length==1);
  ok('prompt fidelity',await p.evaluate(()=>/商品参考图是唯一依据/.test(document.querySelector('#azPrompt').value)&&/藏青/.test(document.querySelector('#azPrompt').value)));
  await p.click('[data-azpl=en]');
  ok('prompt en',await p.evaluate(()=>/only source of truth/.test(document.querySelector('#azPrompt').value)));
  await p.click('[data-azpl=zh]');
  await p.click('[data-azshot=side]');
  await p.screenshot({path:SS+'az-form.png'});
  await p.click('#azDemo');
  await p.waitForFunction(()=>document.querySelectorAll('#azOut .az-card').length>=4&&document.querySelector('#azCheck'),null,{timeout:30000});
  const info=await p.evaluate(()=>{
    const img=document.querySelector('[data-shot=main] img');
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
    const x=c.getContext('2d');x.drawImage(img,0,0);
    const px=x.getImageData(0,0,1,1).data;
    const edge=x.getImageData(img.naturalWidth-1,img.naturalHeight-1,1,1).data;
    return{w:img.naturalWidth,h:img.naturalHeight,corner:[...px].slice(0,3),edge:[...edge].slice(0,3),
      files:[...document.querySelectorAll('#azOut [data-file]')].map(e=>e.dataset.file),
      checks:[...document.querySelectorAll('#azCheck li')].map(li=>li.className+'|'+li.textContent)};
  });
  ok('main 2000',info.w==2000&&info.h==2000,info.w+'x'+info.h);
  ok('corner white',info.corner.join(',')=='255,255,255'&&info.edge.join(',')=='255,255,255',info.corner.join(','));
  ok('names',JSON.stringify(info.files)==JSON.stringify(['TEE-001.MAIN.jpg','TEE-001.PT01.jpg','TEE-001.PT02.jpg','TEE-001.PT03.jpg']),info.files.join(' '));
  ok('no side file',!info.files.some(f=>/侧面/.test(f))&&info.files.length==4);
  ok('checklist',info.checks.some(t=>t.startsWith('ok|')&&t.includes('纯白背景'))&&info.checks.some(t=>t.startsWith('ok|')&&t.includes('1:1'))&&info.checks.some(t=>t.includes('2000×2000'))&&info.checks.some(t=>t.startsWith('warn|')&&t.includes('目视')),info.checks.map(t=>t.split('|')[0]).join(','));
  await p.screenshot({path:SS+'az-result.png'});
  const [zipDl]=await Promise.all([p.waitForEvent('download'),p.click('#azZip')]);
  const zipPath=SS+'TEE-001.zip';await zipDl.saveAs(zipPath);
  const files=unzip(fs.readFileSync(zipPath));
  ok('zip names',files.map(f=>f.name).join(',')=='TEE-001.MAIN.jpg,TEE-001.PT01.jpg,TEE-001.PT02.jpg,TEE-001.PT03.jpg',files.map(f=>f.name).join(','));
  const dims=files.map(f=>({name:f.name,...jpegSize(f.data),n:f.data.length}));
  ok('zip jpeg 2000',dims.every(d=>d.w==2000&&d.h==2000),JSON.stringify(dims));
  fs.writeFileSync(SS+'TEE-001-listing.txt',files.map(f=>f.name+'\t'+jpegSize(f.data).w+'x'+jpegSize(f.data).h+'\t'+f.data.length+' bytes').join('\n')+'\n');
  const [ap]=await Promise.all([p.waitForEvent('download'),p.click('#azApZip')]);
  const apPath=SS+'TEE-001-aplus.zip';await ap.saveAs(apPath);
  const apFiles=unzip(fs.readFileSync(apPath));
  const want={header:[970,600],overlay:[970,300],single:[300,300],sidebar:[300,400],four:[220,200],quad:[135,135],compare:[150,300],logo:[600,180],pfull:[1464,600],psingle:[800,600],pdual:[650,350],pfour:[300,225]};
  const got={};apFiles.forEach(f=>{const id=f.name.split('.')[2];got[id]=jpegSize(f.data)});
  ok('aplus count',apFiles.length==Object.keys(want).length,String(apFiles.length));
  ok('aplus sizes',Object.entries(want).every(([id,wh])=>got[id]&&got[id].w==wh[0]&&got[id].h==wh[1]),JSON.stringify(got));
  fs.appendFileSync(SS+'TEE-001-listing.txt','\nA+\n'+apFiles.map(f=>f.name+'\t'+jpegSize(f.data).w+'x'+jpegSize(f.data).h).join('\n')+'\n');
  await p.click('#cfgNav');
  await p.waitForFunction(()=>!document.querySelector('#cfg').hidden);
  ok('18 in settings',await p.evaluate(()=>!!document.querySelector('#cfg #adultSw')));
  await p.screenshot({path:SS+'az-settings.png'});
  await p.click('#cfgX');
  // real provider, stubbed image
  const p2=await c.newPage();
  const hits=[];
  await p2.route(/api\.openai\.com|\/api\/proxy/,route=>{
    const body=route.request().postData()||'';
    hits.push({url:route.request().url(),body});
    const img=fs.readFileSync(FX+'mk1.png').toString('base64');
    return route.fulfill({status:200,headers:{'content-type':'application/json','access-control-allow-origin':'*'},body:JSON.stringify({data:[{b64_json:img}]})});
  });
  await p2.addInitScript(()=>{localStorage.setItem('wbCfg',JSON.stringify({prov:'openai',key:'sk-test',base:'',model:'',field:'image[]',proto:'edits',proxy:false}));localStorage.setItem('introX','1');localStorage.removeItem('azForm')});
  await p2.goto(U+'/#amazon');
  await p2.waitForFunction(()=>window.AZ);
  await p2.fill('#azSku','LIVE-9');
  await p2.setInputFiles('#azGFile',FX+'person.png');
  await p2.waitForFunction(()=>!document.querySelector('#azGo').disabled);
  for(const id of ['back','side','detail','life']){const b=p2.locator(`[data-azshot=${id}].on`);if(await b.count())await b.click()}
  await p2.click('#azGo');
  await p2.waitForFunction(()=>document.querySelector('[data-shot=main] img')&&document.querySelector('#azBusy').hidden,null,{timeout:30000});
  const hit=hits[0]||{url:'',body:''};
  const promptOk=/唯一依据/.test(hit.body)||Buffer.from(hit.body,'latin1').includes(Buffer.from('唯一依据'));
  ok('api called',hits.length==1&&/images\/edits/.test(hit.url)&&promptOk,'hits '+hits.length+' '+hit.url);
  ok('api export',await p2.evaluate(()=>{const i=document.querySelector('[data-shot=main] img');return i.naturalWidth==2000&&i.naturalHeight==2000&&document.querySelector('[data-file]').dataset.file=='LIVE-9.MAIN.jpg'}));
  await p2.screenshot({path:SS+'az-api.png'});
  // galleries still open
  await p.click('[data-tab=pose]');
  ok('pose still works',await p.waitForFunction(()=>APP.st.tab=='pose'&&document.querySelector('#grid .card'),null,{timeout:15000}).then(()=>true).catch(()=>false));
  console.log(R.join('\n'));
  if(errs.length)console.log('errs',errs);
  await b.close();
  if(R.some(l=>l.startsWith('FAIL'))||errs.length)process.exit(1);
})().catch(e=>{console.error(e);process.exit(1)});
