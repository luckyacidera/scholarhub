async page => {
 await page.unrouteAll({behavior:'wait'});
 await page.route('**/api/auth/me',r=>r.fulfill({json:{authenticated:true,id:'ui-check',roles:['Student']}}));
 await page.route('**/api/tracked',r=>r.fulfill({json:[]}));
 await page.route('**/api/notifications/unread-count',r=>r.fulfill({json:0}));
 await page.route(url=>url.pathname==='/api/questions',r=>r.fulfill({json:{items:[],page:1,pageSize:10,total:0}}));
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:900});await page.goto('http://localhost:5173/app/questions?compose=1');
  const field=page.getByRole('combobox',{name:'Scholarship'});await field.click();
  await page.getByRole('option').first().waitFor();
  const sizes=await page.getByRole('listbox',{name:'Scholarships'}).evaluate(node=>({width:node.getBoundingClientRect().width,field:document.getElementById('question-scholarship').getBoundingClientRect().width,overflow:document.querySelector('dialog').scrollWidth>document.querySelector('dialog').clientWidth}));
  if(sizes.width>sizes.field+1||sizes.overflow)throw Error('Dropdown overflows modal');
  await field.fill('DOST');await page.getByRole('option').filter({hasText:'DOST'}).first().waitFor();
  await page.screenshot({path:`output/playwright/inquiry-combobox-${width}.png`});
  await page.getByRole('option').filter({hasText:'DOST'}).first().click();
  if(await field.getAttribute('aria-expanded')!=='false')throw Error('Dropdown did not close');
  if(!(await field.inputValue()).includes('DOST'))throw Error('Selection failed');
 }
 await page.unrouteAll({behavior:'wait'});await page.goto('http://localhost:5173/login');return {passed:true};
}
