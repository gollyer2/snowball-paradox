"""Build the itch archive and a separate offline, double-clickable HTML edition."""
import base64,re,json,zipfile,subprocess
from pathlib import Path
from check import check,root
check()
dist=root/'dist'
assets=dist/'assets'
def uri(path,kind):
    return 'data:'+kind+';base64,'+base64.b64encode(path.read_bytes()).decode()
with zipfile.ZipFile(root/'SNOWBALL-PARADOX.zip','w',zipfile.ZIP_DEFLATED) as z:
    for f in sorted(dist.rglob('*')):
        if f.is_file():z.write(f,f.relative_to(dist).as_posix())
    assert 'index.html' in z.namelist()
html=(dist/'index.html').read_text(encoding='utf8')
js,=assets.glob('*.js')
css,=assets.glob('*.css')
text=css.read_text(encoding='utf8')
for font in assets.glob('*.woff*'):
    text=re.sub(r'url\([\x22\x27]?[^)]*?'+re.escape(font.name)+r'[\x22\x27]?\)',lambda m:'url('+uri(font,'font/'+font.suffix[1:])+')',text)
embedded={f.stem:uri(f,'image/png') for f in dist.glob('*.png')}
embedded.update({f.stem:uri(f,'image/webp') for f in dist.glob('*.webp')})
embedded['crest']=uri(dist/'crest.svg','image/svg+xml')
html=re.sub(r'<script[^>]+src="[^"]+"[^>]*></script>','',html)
html=re.sub(r'<link[^>]+stylesheet[^>]*>',lambda m:'<style>'+text+'</style>',html)
html=html.replace('./crest.svg',embedded['crest'])
code=js.read_text(encoding='utf8').replace('</script','<\\/script')
licenses='\n'.join(f.read_text(encoding='utf8') for f in dist.glob('*LICENSE.txt'))
html=html.replace('</body>','<script type="application/json" id="licenses">'+json.dumps(licenses)+'</script><script>window.embedded='+json.dumps(embedded)+'</script><script type="module">'+code+'</script></body>')
(root/'SNOWBALL-PARADOX.html').write_text(html,encoding='utf8')
print('Built standalone HTML and itch ZIP.')
