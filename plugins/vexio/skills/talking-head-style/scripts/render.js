const { chromium } = require('playwright');
const fsx=require('fs');
const M=n=>{const f=`/home/user/th1/matte_s/${String(n).padStart(5,'0')}.png`;return fsx.existsSync(f)?'file://'+f:null;};
const fs=require('fs'); const path=require('path');
(async()=>{
  const [a,b,outDir]=[+process.argv[2],+process.argv[3],process.argv[4]||'frames2'];
  fs.mkdirSync(outDir,{recursive:true});
  const br=await chromium.launch({args:['--allow-file-access-from-files']});
  const pg=await br.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
  pg.on('pageerror',e=>console.error('PAGEERR',e.message));
  await pg.goto('file:///home/user/th1/overlay.html'); await pg.evaluate(()=>window.ready);
  for(let n=a;n<b;n++){
    const t=n/30; const plate=`file:///home/user/th1/plate2/${String(n).padStart(5,'0')}.jpg`;
    await pg.evaluate(([u,t,n,m])=>window.frame(u,t,n,m),[plate,t,n,M(n)]);
    await pg.screenshot({path:path.join(outDir,String(n).padStart(5,'0')+'.jpg'),type:'jpeg',quality:93});
  }
  await br.close();
})();
