import re,sys
d='/home/user/team-electronic-imagenes/kiosco-fundas/'
h=open(d+'src/index.html').read()
css=open(d+'src/style.css').read(); js=open(d+'src/app.js').read(); logo=open(d+'src/logo.svg').read(); qr=open(d+'src/vendor-qr.js').read()
prod='--produccion' in sys.argv
h=h.replace('/*CSS*/',css).replace('/*JS*/',js).replace('<!--LOGO-->',logo).replace('/*QR*/',qr)
h=h.replace('<!--NOINDEX-->','' if prod else '<meta name="robots" content="noindex">')
import os;os.makedirs(d+'dist',exist_ok=True)
open(d+'dist/index.html','w').write(h);print(len(h.encode()))

# página del celu para pasar fotos a la pantalla del local
import re as _re
drive=_re.search(r'drive: "([^"]*)"',js).group(1)
sub=open(d+'src/subir.html').read().replace('/*DRIVE*/',drive)
open(d+'dist/subir.html','w').write(sub);print('subir',len(sub.encode()))
