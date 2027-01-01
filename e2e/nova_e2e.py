"""Webbläsartest av hela NOVA. Starta `npm run build && npm run preview -- --port 4173` först.
Kräver: pip install playwright && playwright install chromium"""
import os, sys
os.makedirs("e2e/shots", exist_ok=True)
from playwright.sync_api import sync_playwright
import re, json
U='http://localhost:4173/'
errs=[]; res=[]
def ok(n,c): res.append((n,bool(c))); print(('OK   ' if c else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch()
    c=b.new_context(viewport={'width':1360,'height':900},locale='sv-SE',timezone_id='Europe/Stockholm',accept_downloads=True)
    g=c.new_page(); g.set_default_timeout(6000)
    g.on('console',lambda m: errs.append(m.text) if m.type in('error','warning') else None); g.on('pageerror',lambda e: errs.append('PE '+str(e)))
    def step(n,f):
        try: ok(n,f())
        except Exception as e:
            g.screenshot(path='e2e/shots/fail-'+n[:12].replace(' ','_')+'.png'); ok(n+' :: '+str(e).split('\n')[0][:160],False); g.keyboard.press('Escape'); g.keyboard.press('Escape')
    g.goto(U); g.get_by_label('Vad heter du?').fill('Pelle'); g.get_by_text('Utforska med exempeldata').click()
    g.wait_for_selector('text=Dagens uppgifter')
    for r in ['','inbox','tasks','tasks/kanban','projects','goals','calendar','habits','notes','focus','analytics','settings']:
        g.goto(U+'#/'+r); g.wait_for_timeout(350); g.screenshot(path=f'e2e/shots/{r.replace("/","-") or "overview"}.png')
    def t1():
        g.goto(U+'#/tasks'); g.keyboard.press('Escape'); g.locator('h1').click(); g.keyboard.press('c')
        g.get_by_label('Titel').fill('E2E-uppgift'); g.get_by_role('combobox',name='Projekt',exact=True).select_option(label='Varumärke'); g.get_by_placeholder('Lägg till deluppgift').fill('steg 1'); g.keyboard.press('Enter'); g.keyboard.press('Control+Enter')
        g.wait_for_selector('dialog',state='detached'); return g.get_by_text('E2E-uppgift').count()==1
    step('skapa uppgift med kortkommando',t1)
    def t2():
        g.get_by_text('E2E-uppgift').click(); g.get_by_label('Titel').fill('E2E ändrad'); g.keyboard.press('Escape')
        w=g.get_by_text('ändringar som inte är sparade').is_visible(); g.get_by_role('button',name='Spara',exact=True).click(); g.wait_for_selector('dialog',state='detached')
        return w and g.get_by_text('E2E ändrad').count()==1
    step('redigera och varning för osparat',t2)
    def prog():
        g.goto(U+'#/projects'); return int(re.search(r'(\d+) %',g.locator('a.card',has_text='Varumärke').inner_text()).group(1))
    def t3():
        a=prog(); g.goto(U+'#/tasks'); g.get_by_label('Markera som klar: E2E ändrad').click(); z=prog(); print('   ',a,'->',z); return z>a
    step('klar uppgift höjer projektet',t3)
    def t4(): g.reload(); g.goto(U+'#/tasks/completed'); return g.get_by_text('E2E ändrad').count()==1
    step('data kvar efter omladdning',t4)
    def t5():
        g.goto(U+'#/tasks/kanban'); g.wait_for_timeout(200); g.locator('div[draggable=true]',has_text='Boka tandläkartid').drag_to(g.locator('section[aria-label="Pågår"]'),target_position={'x':80,'y':20}); g.wait_for_timeout(100); return g.locator('section[aria-label="Pågår"]').get_by_text('Boka tandläkartid').count()==1
    step('dra kort på tavlan',t5)
    def t6():
        g.get_by_text('E2E ändrad').click(); g.get_by_role('button',name='Radera').click(); gone=g.get_by_text('E2E ändrad').count()==0; g.get_by_role('button',name='Ångra').click(); return gone and g.get_by_text('E2E ändrad').count()==1
    step('radera och ångra',t6)
    def t7():
        g.keyboard.press('Control+k'); g.get_by_role('dialog').get_by_role('combobox').fill('fri frakt'); x=g.get_by_role('option',name='Idéer till lanseringen').count()
        g.get_by_role('dialog').get_by_role('combobox').fill('Webbutiken'); g.keyboard.press('Enter'); g.wait_for_url('**/projects/*'); return x==1
    step('global sök i text och navigering',t7); g.wait_for_timeout(200); g.screenshot(path='e2e/shots/project.png')
    def t8():
        g.goto(U+'#/projects'); g.get_by_text('Nytt projekt').first.click(); g.get_by_label('Projektnamn').fill('E2E-projekt'); g.get_by_label('Lansera min webbutik').check(); g.get_by_role('button',name='Spara',exact=True).click()
        g.locator('a.card',has_text='E2E-projekt').click(); g.get_by_role('button',name='Arkivera').click(); g.goto(U+'#/projects'); a=g.locator('a.card',has_text='E2E-projekt').count(); g.get_by_role('button',name='Arkiv').click(); return a==0 and g.get_by_text('E2E-projekt').count()==1
    step('projekt: skapa, koppla mål, arkivera',t8)
    def t9():
        g.goto(U+'#/goals'); g.get_by_text('Spara en buffert').click(); g.get_by_label('Uppdatera nuvarande värde').fill('30000'); g.wait_for_timeout(700); g.screenshot(path='e2e/shots/goal.png'); return g.get_by_text('Du är framme.').is_visible()
    step('mål: uppdatera värde',t9)
    def t10():
        g.get_by_label(re.compile('^Notiser')).first.click(); r=g.get_by_text('Målet är uppnått').count(); g.get_by_text('Markera alla som lästa').click(); g.wait_for_timeout(200); g.screenshot(path='e2e/shots/notices.png'); g.keyboard.press('Escape'); return r>=1 and g.get_by_role('button',name='Notiser',exact=True).count()>=1
    step('notis när målet nås, markera lästa',t10)
    def t11():
        g.goto(U+'#/calendar'); g.get_by_role('button',name='Ny händelse').click(); g.get_by_label('Titel').fill('E2E-möte'); g.get_by_label('Starttid').fill('15:00'); e=g.get_by_label('Sluttid').input_value(); g.get_by_role('button',name='Spara',exact=True).click(); m=g.get_by_text('E2E-möte').count()
        g.get_by_role('button',name='Vecka',exact=True).click(); g.wait_for_timeout(200); g.screenshot(path='e2e/shots/week.png'); g.get_by_role('button',name='Dag',exact=True).click(); return e=='16:00' and m==1 and g.get_by_text('E2E-möte').count()==1
    step('kalender: skapa och visa månad/vecka/dag',t11)
    def t12():
        g.goto(U+'#/habits'); x=g.get_by_role('checkbox',name=re.compile('^Läsa 20 minuter')).last; a=x.get_attribute('aria-checked'); x.click(); return a!=x.get_attribute('aria-checked')
    step('vana: bocka av',t12)
    def t13():
        g.goto(U+'#/notes'); g.locator('body').click(position={'x':900,'y':700}); g.keyboard.press('n'); g.get_by_label('Titel').fill('E2E-anteckning'); g.keyboard.press('Enter'); g.keyboard.type('hej hej'); g.goto(U+'#/focus'); g.wait_for_timeout(100); g.reload(); g.goto(U+'#/notes'); g.get_by_text('E2E-anteckning').click(); return g.get_by_label('Text').input_value()=='hej hej'
    step('anteckning sparas direkt när man byter sida',t13)
    def t14():
        g.goto(U+'#/inbox'); g.get_by_label('Ny post i inkorgen').fill('E2E-inkorg'); g.keyboard.press('Enter'); g.get_by_label('Flytta till projekt').first.select_option(label='Webbutiken'); return g.get_by_text('Flyttad till Webbutiken').is_visible()
    step('inkorg: fånga och flytta till projekt',t14)
    def t15():
        g.goto(U+'#/focus'); g.get_by_role('button',name='Starta').click(); g.wait_for_timeout(400); g.screenshot(path='e2e/shots/focusrun.png'); g.evaluate("()=>{const s=JSON.parse(localStorage['nova-focus']);s.endsAt=Date.now()+1500;s.startedAt=Date.now()-1498500;localStorage['nova-focus']=JSON.stringify(s)}"); g.reload(); g.goto(U+'#/tasks'); return g.get_by_text('25 fokusminuter sparade').is_visible(timeout=1) or (g.wait_for_selector('text=25 fokusminuter sparade') is not None)
    step('fokuspass sparas på annan sida efter omladdning',t15)
    def t16():
        g.goto(U+'#/settings')
        with g.expect_download() as d: g.get_by_role('button',name='Ladda ned kopia').click()
        d.value.save_as('e2e/shots/backup.json'); n=len(json.load(open('e2e/shots/backup.json'))['data']['tasks'])
        g.get_by_role('button',name='Återställ').last.click(); g.get_by_role('button',name='Radera allt').click(); g.get_by_text('Börja med ett tomt').click(); g.wait_for_selector('text=Inget kvar att göra idag'); g.screenshot(path='e2e/shots/empty.png')
        g.goto(U+'#/settings'); g.locator('input[type=file]').set_input_files('e2e/nova_e2e.py'); bad=g.get_by_text('inte en säkerhetskopia').is_visible() or g.wait_for_selector('text=inte en säkerhetskopia')
        g.locator('input[type=file]').set_input_files('e2e/shots/backup.json'); g.get_by_role('button',name='Ersätt').click(); g.wait_for_selector('text=Importen är klar'); g.goto(U+'#/tasks/all'); return n>20 and bad and g.get_by_text('E2E ändrad').count()==1
    step('export, återställning, fel fil och import',t16)
    def t17():
        g.goto(U+'#/settings'); g.get_by_label('Språk',exact=True).select_option('en'); a=g.get_by_role('heading',name='Settings').count(); g.get_by_label('Theme',exact=True).select_option('light'); g.wait_for_timeout(200); g.goto(U+'#/'); g.wait_for_timeout(300); g.screenshot(path='e2e/shots/light-en.png'); g.goto(U+'#/settings'); g.get_by_label('Language',exact=True).select_option('sv'); g.get_by_label('Tema',exact=True).select_option('dark'); return a==1
    step('språk och tema',t17)
    def t18():
        g.goto(U+'#/'); g.get_by_role('button',name='Anpassa').click(); g.get_by_label('Dölj Dagens kalender').click(); g.wait_for_timeout(200); g.reload(); g.wait_for_selector('text=Dagens uppgifter'); a=g.get_by_role('heading',name='Dagens kalender').count(); g.get_by_role('button',name='Anpassa').click(); g.get_by_role('button',name='Återställ').click(); g.wait_for_timeout(200); print('   ',a); return a==0 and g.get_by_role('heading',name='Dagens kalender').count()==1
    step('dölj widget och återställ layout',t18)
    def t19():
        h=c.new_page(); h.goto(U+'#/tasks'); h.get_by_label('Snabblägg till uppgift').fill('Från flik två'); h.keyboard.press('Enter'); g.goto(U+'#/tasks'); g.wait_for_timeout(400); h.close(); return g.get_by_text('Från flik två').count()==1
    step('två flikar håller synk',t19)
    # kontrast + mobil
    st=c.storage_state(indexed_db=True)
    m=b.new_context(viewport={'width':375,'height':780},device_scale_factor=2,has_touch=True,is_mobile=True,locale='sv-SE',timezone_id='Europe/Stockholm',storage_state=st).new_page()
    m.on('console',lambda x: errs.append('M '+x.text) if x.type=='error' else None); m.on('pageerror',lambda e: errs.append('MPE '+str(e)))
    m.goto(U); m.wait_for_timeout(600)
    for r in ['','inbox','tasks','tasks/kanban','projects','goals','calendar','habits','notes','focus','analytics','settings']:
        m.goto(U+'#/'+r); m.wait_for_timeout(350); m.screenshot(path=f'e2e/shots/m-{r.replace("/","-") or "overview"}.png')
        w=m.evaluate("()=>{const e=document.querySelector('main');return [e.scrollWidth,e.clientWidth]}")
        if w[0]>w[1]: ok('mobil bredd '+r+str(w),False)
    m.goto(U+'#/projects'); m.locator('a.card').first.click(); m.wait_for_timeout(300); m.screenshot(path='e2e/shots/m-project.png'); m.goto(U+'#/notes'); m.get_by_text('Idéer till lanseringen').click(); m.wait_for_timeout(300); m.screenshot(path='e2e/shots/m-note.png')
    m.get_by_role('button',name='Meny').click(); m.wait_for_timeout(300); m.screenshot(path='e2e/shots/m-menu.png'); m.get_by_role('link',name='Kalender').click(); ok('mobilmeny',m.url.endswith('calendar'))
    m.get_by_label('Ny uppgift').click(); m.wait_for_timeout(300); m.screenshot(path='e2e/shots/m-task.png')
    b.close()
print('ERR',len(errs)); [print('  ',e[:300]) for e in dict.fromkeys(errs)]
if errs or not all(k for _, k in res): sys.exit(1)
