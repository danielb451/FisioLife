"""Conteo reproducible de líneas físicas con código y COCOMO II académico.
Uso: python -m pip install pygments; python tools/cocomo.py [--original FisioLife.zip]
No cuenta dependencias, pruebas, locks, compilados ni documentación.
"""
import argparse, json, math, zipfile
from pathlib import Path
from pygments import lex
from pygments.lexers import get_lexer_for_filename
from pygments.token import Comment
ROOT = Path(__file__).resolve().parents[1]
def group(name):
    p=Path(name)
    if name.startswith('frontend/src/') and p.suffix in ('.ts','.html','.css') and p.name not in ('main.ts','index.html','app.ts'):
        return 'Frontend Angular'
    if name.startswith('backend/') and p.suffix=='.js' and not any(x in p.parts for x in ('node_modules','tests')):
        return 'Backend Express'
    if name=='database/schema.sql': return 'Base de datos'
    return None

def count(name,source):
    # Cada línea se cuenta una sola vez si contiene un token no vacío y no comentario.
    line=1; code=set()
    for typ,val in lex(source,get_lexer_for_filename(name)):
        parts=val.split('\n')
        for i,part in enumerate(parts):
            if typ not in Comment and part.strip(): code.add(line+i)
        line+=len(parts)-1
    return len(code)

def inventory(original=None):
    rows=[]
    if original:
        with zipfile.ZipFile(original) as z:
            sources=[(i.filename.removeprefix('FisioLife/'),z.read(i).decode('utf-8-sig')) for i in z.infolist() if not i.is_dir() and group(i.filename.removeprefix('FisioLife/'))]
    else:
        sources=[(p.relative_to(ROOT).as_posix(),p.read_text(encoding='utf-8-sig')) for directory in ('frontend/src','backend','database') for p in (ROOT/directory).rglob('*') if p.is_file() and group(p.relative_to(ROOT).as_posix())]
    for name,source in sorted(sources): rows.append({'file':name,'component':group(name),'loc':count(name,source)})
    return rows

def estimate(loc):
    sf=sum([4.96,3.04,2.83,3.29,4.68]); e=.91+.01*sf
    em=math.prod([1.10,1.17,.85,.88,.90,.93]); f=.28+.2*(e-.91)
    pm=2.94*(loc/1000)**e*em; tdev=3.67*pm**f
    return dict(loc=loc,ksloc=loc/1000,sf=sf,E=e,EM=em,F=f,PM=pm,TDEV=tdev,equipo=pm/tdev,costo_bs=pm*5500)

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--original');args=parser.parse_args()
    rows=inventory(); totals={k:sum(r['loc'] for r in rows if r['component']==k) for k in ('Frontend Angular','Backend Express','Base de datos')}
    projected={k:math.ceil(v*1.20) for k,v in totals.items()}
    out={'method':'Líneas físicas con código según Pygments; incluye TS, HTML, CSS, JS y SQL. Excluye comentarios y vacíos.', 'files':rows,'measured':totals,'projected_plus_20_percent':projected,'class_exercise':estimate(25000),'current_snapshot':estimate(sum(totals.values())),'project_estimate':estimate(sum(projected.values())),'sensitivity':{str(rate):estimate(sum(math.ceil(v*rate) for v in totals.values())) for rate in (1,1.2,1.4)}}
    if args.original:
        old=inventory(args.original);out['original_measured']={k:sum(r['loc'] for r in old if r['component']==k) for k in totals}
    target=ROOT/'docs/cocomo_resultados.json';target.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(json.dumps({k:v for k,v in out.items() if k!='files'},ensure_ascii=False,indent=2))
if __name__=='__main__':main()
