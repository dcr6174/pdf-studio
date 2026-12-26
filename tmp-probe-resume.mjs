import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox']});
const resume = `Priya Raman
priya.raman@example.com | +91 98765 43210

SUMMARY
Backend engineer with six years building payment services.

EXPERIENCE
Senior Engineer, PayCo 2021 - present
Built payment services in TypeScript on Node, backed by PostgreSQL.
Ran the release process and reviewed code for a team of four.
Exposed REST APIs to three product teams.

EDUCATION
B.Tech, Computer Science, NIT Trichy, 2018

SKILLS
TypeScript, Node, SQL, Docker, REST APIs, Git`;
const posting = `Senior Backend Engineer (Remote, India).
You will build and run the services behind our payments platform. We work in TypeScript on Node, deploy to Kubernetes, and expose REST APIs to three product teams.
What we ask for
- 5+ years of backend engineering experience
- Strong TypeScript and PostgreSQL
- Hands-on Kubernetes and container security
- Experience with observability tooling such as Grafana
- Stakeholder management across product and finance`;
async function run(vp, mobile, tag){
  const ctx = await b.newContext({viewport:vp, isMobile:!!mobile, hasTouch:!!mobile});
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e=>errs.push(e.message));
  await p.goto('http://localhost:5173/tools/resume-matcher', {waitUntil:'domcontentloaded'});
  await p.waitForTimeout(4000);
  console.log(tag, 'h1:', await p.locator('h1').first().innerText(), '| h1 count:', await p.locator('h1').count());
  console.log(tag, 'cta disabled before paste:', await p.getByRole('button',{name:/Check the match/}).isDisabled());
  await p.locator('#rm-resume').fill(resume);
  await p.locator('#rm-posting').fill(posting);
  await p.getByRole('button',{name:/Check the match/}).click();
  await p.waitForSelector('.rm-report',{timeout:15000});
  console.log(tag, 'score:', JSON.stringify(await p.locator('.rm-score').innerText()));
  const missing = await p.locator('.rm-missing li').allInnerTexts();
  console.log(tag, 'missing:', JSON.stringify(missing));
  const sections = await p.locator('.rm-sections li').evaluateAll(ls=>ls.map(l=>l.getAttribute('data-found')+':'+l.querySelector('b').textContent));
  console.log(tag, 'sections:', JSON.stringify(sections));
  console.log(tag, 'hscroll:', await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth));
  await p.screenshot({path:'/tmp/resume-'+tag+'.png', fullPage:true});
  console.log(tag, 'errors:', JSON.stringify(errs.slice(0,3)));
  await ctx.close();
}
await run({width:1360,height:1000}, false, '1360');
await run({width:390,height:844}, true, '390');
// PDF path on a fresh page
const ctx = await b.newContext({viewport:{width:1360,height:1000}});
const p = await ctx.newPage();
await p.goto('http://localhost:5173/tools/resume-matcher', {waitUntil:'domcontentloaded'});
await p.waitForTimeout(4000);
const [c] = await Promise.all([p.waitForEvent('filechooser',{timeout:20000}), p.getByRole('button',{name:/Read a PDF or TXT/}).click()]);
await c.setFiles('/tmp/resume.pdf');
await p.waitForTimeout(6000);
console.log('pdf status:', JSON.stringify(await p.locator('.rm-status').innerText()));
console.log('pdf resume words in textarea:', (await p.locator('#rm-resume').inputValue()).slice(0,90).replace(/\n/g,' / '));
await b.close();
