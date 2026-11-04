async page => {
  await page.unrouteAll({behavior:'wait'});
  const sizes = [{name:'desktop',width:1440,height:900},{name:'tablet',width:820,height:1000},{name:'mobile',width:390,height:844}];
  const results=[];
  for(const size of sizes) for(const theme of ['light','dark']) for(const route of ['landing','login']) {
    await page.setViewportSize({width:size.width,height:size.height});
    await page.goto(`http://localhost:5173/${route==='landing'?'':'login'}`);
    await page.evaluate(theme=>localStorage.setItem('scholarhub-demo-theme',theme),theme);
    await page.reload();
    const art=page.locator('.public-phone-art');
    await art.waitFor({state:route==='login'&&size.name==='mobile'?'attached':'visible'});
    await page.locator(`.public-phone-art__theme--${theme} image`).first().evaluate(async node=>{const image=new Image();image.src=node.getAttribute('href');await image.decode();});
    const state=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,theme:document.querySelector('.public-phone-art')?.getAttribute('data-theme'),images:[...document.querySelectorAll(`.public-phone-art__theme--${document.querySelector('.public-phone-art')?.getAttribute('data-theme')} image`)].map(node=>node.getAttribute('href')),artVisible:getComputedStyle(document.querySelector('.public-phone-art')?.closest('aside')??document.querySelector('.public-phone-art')).display!=='none'}));
    if(state.overflow)throw Error(`${route} ${theme} ${size.name}: horizontal overflow`);
    if(state.theme!==theme)throw Error(`${route} ${theme} ${size.name}: incorrect artwork theme`);
    if(!state.images.some(src=>src?.includes(`${route}-reference-${theme}.png`)))throw Error(`${route} ${theme} ${size.name}: reference asset missing`);
    if(route==='login'&&size.name==='mobile'&&state.artVisible)throw Error('Login artwork visible on mobile');
    if(route==='login'&&size.name!=='mobile'&&!state.artVisible)throw Error('Login artwork hidden on tablet/desktop');
    const filename=`output/playwright/${route}-${theme}-${size.name}.png`;
    if(route==='landing') await page.locator('.landing-hero').screenshot({path:filename});
    else await page.screenshot({path:filename});
    results.push(`${route}-${theme}-${size.name}`);
  }
  await page.setViewportSize({width:390,height:844});await page.goto('http://localhost:5173/register');
  if(await page.locator('aside').isVisible())throw Error('Sign-up artwork visible on mobile');
  await page.evaluate(()=>localStorage.removeItem('scholarhub-demo-theme'));
  await page.goto('http://localhost:5173/login');
  return {passed:results};
}
