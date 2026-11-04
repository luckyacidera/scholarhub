async page => {
 await page.unrouteAll({behavior:'wait'});
 const all=await (await page.request.get('http://localhost:5050/api/announcement-threads?pageSize=50')).json();
 if(all.total!==34)throw new Error('Expected database scholarship channels');
 const target=all.items.find(item=>item.name==='Tertiary Education Subsidy (TES)');
 await page.route('**/api/auth/me',route=>route.fulfill({json:{authenticated:true,id:'announcement-check',email:'announcement-check@example.invalid',roles:['Student']}}));
 await page.route('**/api/tracked',route=>route.fulfill({json:[]}));
 await page.route('**/api/notifications/unread-count',route=>route.fulfill({json:0}));
 await page.setViewportSize({width:1440,height:1000});await page.goto('http://localhost:5173/announcements');
 await page.getByRole('heading',{name:all.items[0].name,exact:true}).waitFor();
 await page.getByRole('log',{name:'Scholarship announcements',exact:true}).getByText('No announcements yet',{exact:true}).waitFor();
 const header=page.getByRole('region',{name:'Announcement thread for '+all.items[0].name,exact:true}).locator('header');
 if(await header.locator('dt').allTextContents().then(labels=>labels.join('|')!=='Applications open|Deadline'))throw new Error('Extra header details remain');
 if(await page.getByText('Notice details',{exact:true}).count()||await page.getByText('What to confirm',{exact:true}).count()||await page.getByText('Suggested next steps',{exact:true}).count())throw new Error('Old detail sections remain');
 await page.screenshot({path:'output/playwright/announcements-database-empty.png'});
 // Populated feed fixture is confined to this test browser. No announcements are inserted into the live database.
 const messages=Array.from({length:25},(_,i)=>({id:'message-'+i,title:'Enrollment update '+String(i+1).padStart(2,'0'),provider:'OSAS scholarship office',body:i===5?'Request the enrollment certificate from the registrar.':'Review the scholarship office instructions for the current intake. Updates for this scholarship are collected in this shared channel.',officialUrl:'https://example.invalid/source',publishedAt:new Date(Date.UTC(2026,10,1,8+i)).toISOString(),likeCount:0,likedByMe:false}));
 await page.route(url=>url.pathname===`/api/announcement-threads/${target.id}/messages`,route=>{
   const url=new URL(route.request().url());const search=(url.searchParams.get('search')||'').toLowerCase();const number=Number(url.searchParams.get('page')||1);const size=20;
   const matching=messages.filter(item=>(item.title+' '+item.body).toLowerCase().includes(search)).slice().reverse();
   return route.fulfill({json:{items:matching.slice((number-1)*size,number*size),page:number,pageSize:size,total:matching.length}});
 });
 await page.route('**/api/security/csrf',route=>route.fulfill({json:{token:'announcement-check'}}));
 await page.route('**/api/announcements/*/like',route=>{
   const id=new URL(route.request().url()).pathname.split('/')[3];const message=messages.find(item=>item.id===id);const liked=route.request().postDataJSON().liked;
   if(message.likedByMe!==liked)message.likeCount+=liked?1:-1;message.likedByMe=liked;
   return route.fulfill({json:{likeCount:message.likeCount,likedByMe:liked}});
 });
 await page.goto('http://localhost:5173/announcements?selected='+target.id);
 const log=page.getByRole('log',{name:'Scholarship announcements',exact:true});await log.getByRole('article',{name:'Enrollment update 25',exact:true}).waitFor();
 if(!(await log.evaluate(el=>el.scrollHeight>el.clientHeight&&el.scrollHeight-el.clientHeight-el.scrollTop<5)))throw new Error('Thread is not independently scrollable at its latest update');
 const like=log.getByRole('button',{name:'Like announcement: Enrollment update 25',exact:true});await like.click();
 await log.getByRole('button',{name:'Unlike announcement: Enrollment update 25',exact:true}).waitFor();
 await page.reload();await log.getByRole('button',{name:'Unlike announcement: Enrollment update 25',exact:true}).waitFor();await page.getByRole('button',{name:'Open announcements for '+all.items[0].name,exact:true}).waitFor();
 await page.screenshot({path:'output/playwright/announcement-thread-desktop.png'});
 await page.getByRole('button',{name:'Search this thread',exact:true}).click();
 await page.getByRole('textbox',{name:'Search announcements in this scholarship',exact:true}).fill('registrar');
 await page.getByText('1 matching announcements',{exact:true}).waitFor();
 if(await log.getByRole('article').count()!==1)throw new Error('Thread search did not filter all history');
 await page.getByRole('button',{name:'Close thread search',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('[role="log"]')?.querySelectorAll('article').length===20);
 await log.evaluate(el=>{el.scrollTop=0;});await page.getByRole('button',{name:'Earlier announcements',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('[role="log"]')?.querySelectorAll('article').length===25);
 if(!(await log.evaluate(el=>el.scrollTop>0)))throw new Error('Older messages did not preserve the reading position');
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'output/playwright/announcement-thread-mobile.png',fullPage:true});
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('Mobile horizontal overflow');
 const bounds=await log.boundingBox();if(bounds.y+bounds.height>844)throw new Error('Mobile thread bottom is clipped');
 await page.getByRole('button',{name:'Back to scholarships',exact:true}).click();
 await page.getByRole('region',{name:'Scholarship announcement channels',exact:true}).waitFor();
 await page.getByRole('button',{name:'More scholarships',exact:true}).click();
 await page.getByRole('button',{name:'Open announcements for '+target.name,exact:true}).waitFor();
 await page.getByRole('button',{name:'Open announcements for '+target.name,exact:true}).click();
 await log.getByRole('button',{name:'Unlike announcement: Enrollment update 25',exact:true}).waitFor();
 await page.unrouteAll({behavior:'wait'});
 await page.goto('http://localhost:5173/announcements');
}
