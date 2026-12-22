"""Create the downloadable offline walkthrough without a server or dependencies."""
from pathlib import Path
import base64,html,re,sys
root=Path(__file__).parent/'dist'
def pack(name):
 doc=(root/(name+'.html')).read_text()
 doc=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>\n'+(root/m[1]).read_text()+'\n</style>',doc)
 doc=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>\n'+(root/m[1]).read_text()+'\n</script>\n',doc)
 if name=='index':
  doc=doc.replace('data-file="layout.html"','data-inline="'+html.escape(pack('layout'),quote=True)+'"')
 for path in (root/'assets').glob('*.jpg'):
  doc=doc.replace('assets/'+path.name,'data:image/jpeg;base64,'+base64.b64encode(path.read_bytes()).decode())
 return doc
if __name__=='__main__':
 Path(sys.argv[1] if len(sys.argv)>1 else 'Apartment-22-Tour.html').write_text(pack('index'))
