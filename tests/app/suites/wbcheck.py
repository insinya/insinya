# every student's term grades, final and remark: the app vs the official workbook recalculated by LibreOffice
# usage: wbcheck.py <app.json> <outdir> <workbook.xlsx>... (class sheets in the order the files were saved)
import json, openpyxl, subprocess, os, sys
appf, out, files = sys.argv[1], sys.argv[2], sys.argv[3:]
os.makedirs(out, exist_ok=True)
subprocess.run(['soffice','-env:UserInstallation=file:///tmp/lo_deep','--headless','--convert-to','xlsx','--outdir',out]+files,capture_output=True,timeout=1800)
app=json.load(open(appf)); SH=[]
for f in files:
    wb=openpyxl.load_workbook(os.path.join(out,os.path.basename(f)),data_only=True)
    SH+=[(wb,x) for x in wb.sheetnames if ('GS - '+x) in wb.sheetnames and not x.startswith('Subject #')]
subs=SH
n=0; bad=[]; shn=[0]; shbad=[]; named=[0]
if len(subs)<len(app): bad.append('workbook has %d class sheets, app has %d classes'%(len(subs),len(app)))
for i,c in enumerate(app[:len(subs)]):
    wb,nm0=subs[i]; sub=wb[nm0]; gs=wb['GS - '+nm0]
    for sx,(g0,s0) in enumerate([(14,10),(55,51)]):
        for j,s in enumerate(c['rows'][sx]):
            r=g0+j; row=[gs.cell(r,k).value for k in range(1,13)]
            want=s['g']; nm=c['b']+' / '+s['n']['last']+', '+s['n']['first']
            n+=1
            if row[1]!=s['n']['last'] or row[3]!=s['n']['first']: bad.append('%s name row %d: %r'%(nm,r,row[1:4]))
            note=' | '.join(s.get('note') or [])
            def num(x): return None if (x is None or isinstance(x,str)) else float(x)
            def eq(a,b): return (a is None)==(b is None) and (a is None or abs(a-b)<1e-9)
            def fv(x): return 'no grade' if x is None else '%.2f'%x
            for t in range(4):
                v=num(row[6+t]); w=want['t'][t]; n+=1
                sv=num(sub.cell(s0+j,[50,95,140,185][t]).value); n+=1
                if s.get('sh') is not None:
                    shn[0]+=1
                    if not eq(sv,s['sh'][t]): shbad.append('%s term %d: file %r, forecast %r'%(nm,t+1,sv,s['sh'][t]))
                if not eq(v,sv): bad.append('%s term %d: grade sheet %r but class sheet %r'%(nm,t+1,v,sv))
                if not eq(v,w):
                    tn=['Prelim','Midterm','Semi-final','Final'][t]
                    if (tn+': write') in note and ('the file gives '+fv(v)) in note.split(tn+': write')[1].split(' | ')[0]: named[0]+=1
                    else: bad.append('%s term %d: workbook %r app %r, not named (%s)'%(nm,t+1,v,w,note or 'no note'))
            n+=2
            fin=num(row[10])
            if not eq(fin,want['fin']):
                if 'Final grade: write' in note: named[0]+=1
                else: bad.append('%s final %r vs %r, not named'%(nm,row[10],want['fin']))
            elif (row[11] or '')!=(want['rem'] or ''): bad.append('%s remark %r vs %r'%(nm,row[11],want['rem']))
# any formula error on the grade sheets that are submitted (the class sheets of the official template show #DIV/0!
# wherever a part has no items yet, even when blank, so those are not counted)
errs=[]
for wb,x in subs:
    for ws in (wb['GS - '+x],):
        for row in ws.iter_rows():
            for cell in row:
                if isinstance(cell.value,str) and cell.value.strip() in ('#DIV/0!','#VALUE!','#REF!','#NAME?','#N/A','#NUM!','#NULL!','Err:502','Err:504','Err:508','Err:522'):
                    errs.append('%s!%s %s'%(ws.title,cell.coordinate,cell.value))
print(json.dumps({'named':named[0],'shn':shn[0] if shn[0] else None,'shbad':shbad[:6],'cells':n,'bad':bad[:12],'nbad':len(bad),'errs':errs[:8],'nerr':len(errs)}))
