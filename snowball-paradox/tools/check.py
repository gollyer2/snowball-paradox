"""Validate all routes in the shipped simulator, then audit the simulation trace."""
from pathlib import Path
import json,subprocess
root=Path(__file__).resolve().parents[1]
def check():
    source="""
import {levels} from './src/levels.ts'
import {routes,advance} from './tests/routes.mjs'
import {Loop} from './src/loop.ts'
let results=[]
for (let [i,lvl] of levels.entries()) {
 const l=new Loop(lvl)
 const runs=[]
 for(let route of routes[i]){
 while(l.state==='rolling')advance(l,route)
 runs.push({path:l.path.map(p=>[p.x,p.y]),state:l.state,tick:l.tick,seen:l.net.seen})
 l.record()
 }
 results.push({lvl,runs})
}
console.log(JSON.stringify(results))
"""
    data=json.loads(subprocess.check_output(['node','--input-type=module','-e',source],cwd=root))
    assert len(data)==32 and len(set(d['lvl']['name'] for d in data))==32
    for d in data:
        level,runs=d['lvl'],d['runs']
        n=len(level['sensors'])
        assert 2<=len(runs)<=7
        assert all('power' not in f or -1<=f['power']<n for f in level['floors']+level['machines'])
        assert all(f['x']>=0 and 0<f['w']<=1280-f['x']-f.get('distance',0) for f in level['floors'])
        for i,run in enumerate(runs):
            last=i==len(runs)-1
            assert run['state']==('won' if last else 'end')
            assert len(run['path'])==run['tick']+1<=601
            assert all(0<x<1280 and 0<y<720 for x,y in run['path'])
        assert all(t>0 for t in runs[-1]['seen'])
        print(level['name'],len(runs)-1,'echoes, tick',runs[-1]['tick'])
if __name__=='__main__':check()
