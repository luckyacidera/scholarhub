async page => {
 await page.unrouteAll({behavior:'wait'});
 const payload=await (await page.request.get('http://localhost:5050/api/scholarships?pageSize=4')).json();
 const stages=['preparing','submitted','waiting','approved'];let tracked=payload.items.map((item,i)=>({scholarshipId:item.id,stage:stages[i],changedAt:new Date().toISOString()}));
 await page.route('**/api/auth/me',r=>r.fulfill({json:{authenticated:true,id:'ui-check',roles:['Student']}}));
 await page.route('**/api/security/csrf',r=>r.fulfill({json:{token:'test-only'}}));
 await page.route(url=>url.pathname==='/api/tracked',r=>r.fulfill({json:tracked}));
 await page.route(url=>url.pathname.startsWith('/api/tracked/')&&url.pathname!=='/api/tracked/scholarships',async r=>{const id=new URL(r.request().url()).pathname.split('/').pop();const body=r.request().postDataJSON();tracked=tracked.map(item=>item.scholarshipId===id?{...item,stage:body.stage}:item);await r.fulfill({status:204});});
 await page.route(url=>url.pathname==='/api/tracked/scholarships',r=>{const stage=new URL(r.request().url()).searchParams.get('stage');const items=payload.items.filter(item=>tracked.some(t=>t.scholarshipId===item.id&&(stage==='all'||t.stage===stage)));return r.fulfill({json:{items,page:1,pageSize:12,total:items.length}});});
 await page.route('**/api/profile/eligibility',r=>r.fulfill({json:{answers:null,screening:null}}));
 await page.route('**/api/requirements/*',r=>r.fulfill({json:{}}));
 await page.route('**/api/notifications/unread-count',r=>r.fulfill({json:0}));
 await page.goto('http://localhost:5173/login');await page.evaluate(()=>localStorage.setItem('scholarhub-demo-theme','dark'));
 await page.setViewportSize({width:1440,height:1000});await page.goto('http://localhost:5173/app/tracked');
 await page.getByRole('combobox',{name:'Tracking progress'}).click();
 const list=page.getByRole('listbox',{name:'Tracking stages'});await list.waitFor();
 if(await list.getByRole('option').count()!==4)throw Error('Missing tracking stages');
 const colors=await list.evaluate(node=>({bg:getComputedStyle(node).backgroundColor,text:getComputedStyle(node).color}));
 if(colors.bg==='rgb(255, 255, 255)')throw Error('Dark menu is white');
 await page.screenshot({path:'output/playwright/tracking-dark-desktop.png'});
 await list.getByRole('option',{name:'Approved',exact:true}).click();
 await page.getByRole('combobox',{name:'Tracking progress'}).filter({hasText:'Approved'}).waitFor();
 for(const stage of stages){await page.getByLabel('Tracking status',{exact:true}).selectOption(stage);const expected=tracked.filter(t=>t.stage===stage).length;await page.waitForFunction(expected=>document.querySelector('[aria-label="Scholarship search results"]')?.querySelectorAll('li').length===expected,expected);}
 await page.getByLabel('Tracking status',{exact:true}).selectOption('all');
 await page.setViewportSize({width:390,height:900});await page.getByRole('button',{name:/^Preview /}).first().click();
 await page.getByRole('combobox',{name:'Tracking progress'}).click();await list.waitFor();
 const box=await list.boundingBox();if(box.x<0||box.x+box.width>391)throw Error('Tracking menu overflows');
 await page.screenshot({path:'output/playwright/tracking-dark-mobile.png'});
 await page.unrouteAll({behavior:'wait'});
 await page.emulateMedia({colorScheme:'light'});await page.goto('file:///D:/scholarhub-fullstack/output/deadline-email-preview.html');await page.screenshot({path:'output/playwright/deadline-email-modern.png',fullPage:true});
 await page.emulateMedia({colorScheme:'dark'});await page.goto('file:///D:/scholarhub-fullstack/output/inquiry-email-preview.html');await page.screenshot({path:'output/playwright/inquiry-email-dark.png',fullPage:true});
 await page.goto('http://localhost:5173/login');await page.evaluate(()=>{localStorage.removeItem('scholarhub-demo-theme');});await page.reload();
 return {passed:true,colors};
}
