# python3 browser-test.py [pasta node_modules/three]  (requer playwright + chromium)
import asyncio,sys,os,functools,threading,http.server,socketserver
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));TH=sys.argv[1] if len(sys.argv)>1 else None
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript'}
    def log_message(s,*a):pass
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));srv.daemon_threads=True
threading.Thread(target=srv.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{srv.server_address[1]}/'
async def main():
    async with async_playwright() as p:
        
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        cx=await b.new_context(viewport={'width':520,'height':640},service_workers='block');errs=[]
        await cx.add_init_script("localStorage['bruma-tut']='1'")  # sem tutorial neste roteiro
        if TH:
            await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',lambda r:r.fulfill(path=os.path.join(TH,r.request.url.split('three@0.160.0/')[1]),content_type='text/javascript',headers={'Access-Control-Allow-Origin':'*'}))
        await cx.route('**/peerjs.min.js',lambda r:r.fulfill(path=ROOT+'/testes/fake-peer.js',content_type='text/javascript'))
        async def page():
            g=await cx.new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:m.type=='error' and errs.append(m.text));return g
        d=await page();await d.goto(U+'diagnostico-modelos.html');os.makedirs('/tmp/shots',exist_ok=True)
        for k in range(6):
            await d.evaluate('window.ready=null')
            if k:await d.select_option('#sp',str(k))
            else:await d.reload()
            await d.wait_for_function(f'window.ready==={k}',timeout=90000)
            assert not await d.inner_text('#err'),await d.inner_text('#err')
            for clip in ['Idle','Walk','Run','Attack','Death']:
                await d.select_option('#an',clip)
                t={'Idle':0,'Walk':.3,'Run':.3,'Attack':.4,'Death':.999}[clip]
                await d.evaluate('document.querySelector("#pl").textContent==="Pausar"&&document.querySelector("#pl").click()')
                low=await d.evaluate(f'''async()=>{{const {{measure}}=await import('./js/models.js');const c=diag.c;c.play('{clip}',{{instant:true,restart:true}});const a=c.A['{clip}'];a.time=a.getClip().duration*{t};diag.d.pivot.position.y=c.update(0);const b=measure(diag.d.pivot);return b.min.y/(b.max.y-b.min.y)}}''')
                await d.wait_for_timeout(500)
                await d.locator('#v').screenshot(path=f'/tmp/shots/{k}_{clip}.png')
                print(k,clip,'base',round(low,2))
        print('diagnóstico ok')
        h=await page();await h.goto(U+'index.html?debug');await h.select_option('#q','low');await h.click('#criar');await h.wait_for_function('window.bruma&&bruma().W',timeout=60000)
        await h.wait_for_function('window.bruma&&bruma().W',timeout=60000);await h.click('#panel-more')  # a sala só aparece no painel aberto
        await h.wait_for_function("document.querySelector('#st').textContent.includes('Sala ')",timeout=60000);code=(await h.inner_text('#st')).split('Sala ')[1][:6]
        g=await page();await g.goto(U+'index.html?debug');await g.fill('#cod',code);await g.click('#entrar')
        for pg in (h,g):await pg.wait_for_function('window.bruma&&bruma().meshes.filter(m=>m&&m.o.userData.d).length==2',timeout=120000)
        print('dois jogadores com modelos carregados')
        # todas as espécies perto: confere o carregamento sob demanda
        await h.evaluate('()=>{const{W}=bruma(),p=W.p[0];W.a.forEach((a,i)=>{a.x=p.x+(i%5)*9-18;a.z=p.z+25+(i/5|0)*9})}')
        for pg in (h,g):await pg.wait_for_function('bruma().ai.filter(o=>o&&o.o.userData.d).length>=15',timeout=180000)
        print('15 animais carregados nos dois')
        await h.evaluate("()=>{const{W}=bruma(),p=W.p[0];W.a.forEach((a,i)=>{if(i!=0&&i!=5){a.x=430;a.z=i*9}});Object.assign(W.a[0],{x:p.x,z:p.z+22,r:0,hu:95,st:100,cool:0});Object.assign(W.a[5],{x:p.x,z:p.z+34,r:3.14})}")
        J="(()=>{const a=bruma().W.a;return [a[0].s,a[0].tg,a[5].s,a[5].h|0,a[0].x|0,a[0].z|0]})()";seen=[set(),set()]
        for _ in range(120):
            for n,pg in enumerate((h,g)):
                v=await pg.evaluate(J)
                if v[0] in ('Stalking','Chasing','Attacking','Feeding'):seen[n].add('caca')
                if v[2] in ('Fleeing','Alert','Dead'):seen[n].add('presa')
            if all(len(x)==2 for x in seen):break
            await h.wait_for_timeout(500)
        print('estado final',v,seen);assert all(len(x)==2 for x in seen)
        await g.screenshot(path='/tmp/shots/caca.png');print('IA: predador caça, presa reage, visto nos dois')
        same=[await pg.evaluate('bruma().world.fingerprint()') for pg in (h,g)];assert same[0]==same[1],same;print('mesma ilha nos dois aparelhos',same[0])
        await h.evaluate("()=>{const{W}=bruma();W.time=.8;W.wx='tempestade';W.next=999;W.rain=1;W.cloud=1}")
        await g.wait_for_function("bruma().W.wx=='tempestade'&&bruma().W.rain>.9&&bruma().W.time>.79",timeout=30000);print('clima e horário sincronizados')
        await g.eval_on_selector('#q2',"e=>{e.value='high';e.dispatchEvent(new Event('change'))}")
        assert await g.evaluate('bruma().world.fingerprint()')==same[0];print('qualidade gráfica diferente, mesmo mundo')
        x0=await h.evaluate('bruma().W.p[1].x+","+bruma().W.p[1].z');await g.keyboard.down('KeyD')
        await h.wait_for_function(f'(bruma().W.p[1].x+","+bruma().W.p[1].z)!="{x0}"',timeout=30000);await g.keyboard.up('KeyD');print('movimento do convidado validado')
        await g.click('[data-a=map]');assert await g.is_visible('#map');await g.wait_for_timeout(1500);await g.screenshot(path='/tmp/shots/mapa.png');await g.click('#map');assert not await g.is_visible('#map');print('mapa abre e fecha')
        await h.evaluate('()=>{const{W}=bruma();W.a.forEach(a=>{a.x=480;a.z=0});W.p[1].h=100}')
        await h.evaluate('()=>{const{W}=bruma(),p=W.p[1];Object.assign(W.a[0],{x:p.x+1,z:p.z,h:0,m:60});W.a.slice(1).forEach(a=>{a.x=480;a.z=0});p.f=40}')
        await g.wait_for_function('bruma().W.a[0].h===0');await g.click('[data-a=use]')
        for pg in (h,g):await pg.wait_for_function('bruma().W.a[0].m<45&&bruma().W.p[1].f>60',timeout=30000)
        print('refeição sincronizada')
        for act,clip in (('atk','Attack'),('run','Run')):
            if act=='run':await g.keyboard.down('KeyW')
            await g.click(f'[data-a={act}]')
            for pg in (h,g):await pg.wait_for_function(f"bruma().meshes[1].o.userData.c.cur.startsWith('{clip}')",timeout=30000,polling=50)
            print(clip,'sincronizado')
        await g.keyboard.up('KeyW');await h.evaluate('bruma().W.p[1].h=0')
        for pg in (h,g):await pg.wait_for_function("bruma().meshes[1].o.userData.c.cur=='Death'",timeout=30000)
        print('morte sincronizada')
        await g.reload();await g.fill('#cod',code);await g.click('#entrar')
        await g.wait_for_function("window.bruma&&bruma().meshes[1]?.o.userData.c?.cur=='Death'",timeout=120000);print('reconexão mantém a morte')
        await h.screenshot(path='/tmp/shots/jogo.png')
        await g.close();await h.evaluate("bruma().W.time=.6");await h.wait_for_timeout(2500);await h.reload();await h.click('#retomar')
        await h.wait_for_function('window.bruma&&bruma().W&&bruma().W.time>=.6&&bruma().W.v===8',timeout=60000);print('retomar sala mantém horário e mundo')
        print('erros:',errs[:5]);await b.close();assert not errs
asyncio.run(main())
