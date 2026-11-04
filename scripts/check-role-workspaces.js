async page => {
 await page.unrouteAll({behavior:'wait'});
 const source=await page.request.get('http://localhost:5050/api/scholarships?pageSize=50');
 if(!source.ok()) throw new Error('Live catalog unavailable');
 const catalog=await source.json();
 if(catalog.items.filter(s=>['tes','tdp','odsp','dost-ug'].includes(s.programCode)).some(s=>!s.deadlineAt)) throw new Error('Original catalog deadlines missing');
 let role='Student'; const progress={}; const inquiries=[]; const id='247c7193-731a-42eb-9654-4da268ff11ba'; let pending=0;
 const json=(route,data,status=200)=>route.fulfill({status,json:data});
 await page.route('**/api/auth/me',r=>json(r,{authenticated:true,id:'layout-check',email:'layout-check@example.invalid',roles:[role]}));
 await page.route('**/api/profile/eligibility',r=>json(r,{answers:{currentlyEnrolled:true},screening:{items:catalog.items.map(s=>({scholarshipId:s.id,status:s.programCode==='dost-ug'?'possibleMismatch':'possibleMatch',checks:[]}))}}));
 await page.route('**/api/notifications/unread-count',r=>json(r,0));
 await page.route('**/api/tracked',r=>json(r,[]));
 await page.route('**/api/security/csrf',r=>json(r,{token:'layout-check'}));
 await page.route('**/api/requirements/*',async r=>{
   if(r.request().method()==='PATCH') {pending++; const data=r.request().postDataJSON(); await new Promise(resolve=>setTimeout(resolve,650)); Object.assign(progress,data.items); pending--; await r.fulfill({status:204});}
   else await json(r,{...progress});
 });
 await page.route('**/api/questions*',r=>{
   if(r.request().method()==='POST') {const body=r.request().postDataJSON();const q={...body,id,status:'Open',reply:null,createdAtUtc:new Date().toISOString(),repliedAtUtc:null,scholarshipName:catalog.items.find(s=>s.id===body.scholarshipId).name};inquiries.push(q);return json(r,q,201);}
   return json(r,{items:inquiries,total:inquiries.length,page:1,pageSize:10});
 });
 await page.route('**/api/questions/*',r=>json(r,inquiries.find(q=>q.id===new URL(r.request().url()).pathname.split('/').pop())));
 await page.route('**/api/osas/questions*',r=>json(r,{items:inquiries,total:inquiries.length,page:1,pageSize:10}));
 await page.route('**/api/osas/questions/**',r=>{
   const parts=new URL(r.request().url()).pathname.split('/');const q=inquiries.find(q=>q.id===parts[4]);
   if(r.request().method()==='POST'){q.reply=r.request().postDataJSON().reply;q.status='Answered';q.repliedAtUtc=new Date().toISOString();return r.fulfill({status:204});}
   return json(r,q);
 });
 await page.setViewportSize({width:1440,height:1000});await page.goto('http://localhost:5173/scholarships');
 await page.getByRole('button',{name:'Preview Tertiary Education Subsidy (TES)',exact:true}).waitFor();
 if(await page.getByRole('button',{name:/^Preview DOST/}).count())throw new Error('Known mismatch was not filtered');
 const first=await page.getByRole('region',{name:'Scholarship search results'}).getByRole('button',{name:/^Preview /}).first().getAttribute('aria-label');
 if(!first.includes('Tertiary Education Subsidy'))throw new Error('Nearest deadline is not first');
 const panel=page.getByLabel('Scholarship preview',{exact:true});
 const headings=await panel.locator('h3').allTextContents();
 if(headings[0]!=='About this program'||headings[1]!=='How to apply')throw new Error('Program content is not at the top');
 if(await panel.getByRole('link',{name:/Check eligibility|View eligibility profile/}).count())throw new Error('Eligibility button remains');
 if(await page.locator('.workspace-sidebar').count())throw new Error('Sidebar remains');
 await page.screenshot({path:'output/playwright/live-scholarships-topbar.png',fullPage:true});
 const boxes=panel.getByRole('checkbox');await boxes.first().check();
 await page.waitForTimeout(170);if(!pending)throw new Error('Slow save was not started');
 if(await boxes.nth(1).isDisabled())throw new Error('Other boxes disabled during save');
 await boxes.nth(1).check();await boxes.nth(2).check();
 await page.waitForTimeout(1500);
 if(Object.values(progress).filter(Boolean).length!==3)throw new Error('Batch progress did not save');
 await panel.getByRole('link',{name:'Ask the scholarship office',exact:true}).click();
 await page.getByRole('dialog',{name:'Ask the scholarship office',exact:true}).waitFor();
 await page.waitForFunction(expected=>document.getElementById('question-scholarship')?.value===expected,catalog.items.find(s=>s.programCode==='tes').id);
 await page.getByLabel('Subject',{exact:true}).fill('Enrollment documents');await page.getByLabel('Question',{exact:true}).fill('Which enrollment certificate should I request?');
 await page.getByRole('button',{name:'Send question',exact:true}).click();await page.getByRole('heading',{name:'Enrollment documents',exact:true}).waitFor();
 await page.getByRole('link',{name:'Back to questions',exact:true}).click();
 await page.getByRole('columnheader',{name:'Inquiry ID',exact:true}).waitFor();
 if(await page.locator('#main-content form').count())throw new Error('Inline question form remains');
 const tableStyle=await page.locator('.inquiry-table').evaluate(el=>getComputedStyle(el).borderRadius);if(tableStyle!=='0px')throw new Error('Table rounded');
 await page.screenshot({path:'output/playwright/questions-table-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'output/playwright/questions-table-mobile.png',fullPage:true});
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('Mobile page overflow');
 await page.setViewportSize({width:1440,height:1000});role='Osas';await page.goto('http://localhost:5173/osas/questions');
 await page.getByRole('navigation',{name:'OSAS Officer navigation',exact:true}).waitFor();
 await page.getByRole('link',{name:/^Open inquiry INQ-/}).first().click();await page.getByLabel('Office response',{exact:true}).fill('Request a current certificate of enrollment from the registrar.');await page.getByRole('button',{name:'Send response',exact:true}).click();
 await page.getByRole('region',{name:'Scholarship office response',exact:true}).getByText('Request a current certificate of enrollment from the registrar.',{exact:true}).waitFor();
 role='Student';await page.goto('http://localhost:5173/app/questions/'+id);await page.getByRole('region',{name:'Scholarship office response',exact:true}).getByText('Request a current certificate of enrollment from the registrar.',{exact:true}).waitFor();
 await page.screenshot({path:'output/playwright/inquiry-thread.png',fullPage:true});
}
