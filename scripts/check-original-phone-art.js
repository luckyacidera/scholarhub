async page => {
  await page.unrouteAll({behavior:'wait'});
  await page.setViewportSize({width:1600,height:1600});
  await page.emulateMedia({reducedMotion:'reduce'});
  const results=[];
  for(const variant of ['landing','login']) for(const theme of ['light','dark']) {
    await page.goto(`http://localhost:5173/${variant==='landing'?'':'login'}`);
    await page.evaluate(theme=>localStorage.setItem('scholarhub-demo-theme',theme),theme);
    await page.reload();
    const figure=page.locator('.public-phone-art'); await figure.waitFor();
    await figure.evaluate(node=>{node.style.maxWidth='none';node.style.width='1122px';});
    await page.locator(`.public-phone-art__theme--${theme} image`).first().evaluate(async node=>{
      const href=node.getAttribute('href');const image=new Image();image.src=href;await image.decode();
    });
    const box=await figure.boundingBox();
    if(Math.abs(box.width-1122)>1||Math.abs(box.height-1402)>1)throw Error(`${variant} ${theme}: artwork aspect ratio shifted`);
    await figure.screenshot({path:`output/playwright/reconstructed-${variant}-${theme}.png`});
    results.push(`${variant}-${theme}`);
  }
  await page.evaluate(()=>localStorage.removeItem('scholarhub-demo-theme'));
  await page.goto('http://localhost:5173/login');
  return {rendered:results};
}
