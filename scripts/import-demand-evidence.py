"""Read supplied reports; publish only anonymous structured requirement evidence.

Usage: python scripts/import-demand-evidence.py REPORT_DIRECTORY SEPTEMBER_29_PDF
Original posts, authors and contacts never enter the generated website data.
"""
import sys, re, json, hashlib, unicodedata, collections
from pathlib import Path
import openpyxl
import pdfplumber
from demand_rules import specifications, group_requirements

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(sys.argv[1])
LATEST = Path(sys.argv[2])

def key(value):
    return re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFKD', str(value or '')).encode('ascii', 'ignore').decode().lower()).strip()

def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()[:24]

def has(text, term):
    return (' '+key(term)+' ') in (' '+key(text)+' ')

def clean(value):
    value = re.sub(r'\(cid:\d+\)', ' ', str(value or '')).replace('\n', ' ')
    value = re.split(r'View (?:more|\d+)|Reply\s+Share|See translation|Source signal:', value, flags=re.I)[0]
    return re.sub(r'\s+', ' ', value).strip()

projects = (ROOT/'lib/project-names.js').read_text(encoding='utf8').split('`')[1].replace('\n','').split('|')
projects += ['Two Serendra','One Serendra','Garden Towers','Park Terraces','Proscenium','Forbes Park','Bel Air','San Lorenzo','Ayala Alabang','Greenmeadows']
places = ['BGC','Bonifacio Global City','Makati','Taguig','Quezon City','QC','Manila','Pasig','Mandaluyong','Caloocan','Valenzuela','Navotas','Malabon','Paranaque','Las Pinas','Pasay','Muntinlupa','Alabang','San Juan','Marikina','Cavite','Laguna','Bulacan','Rizal','Pampanga','Antipolo','Cainta','Taytay','Angono','Bacoor','Imus','Carmona','Silang','San Pedro','Santa Rosa','Tagaytay','Baguio','Batangas','Cebu','Davao','Tarlac','Pangasinan','Zambales','Bataan','Palawan','La Union','Binondo','Rockwell','McKinley','CAMANAVA']
aliases = {'QC':'Quezon City','Bonifacio Global City':'BGC','Paranaque':'Parañaque','Las Pinas':'Las Piñas'}

def names(text, vocabulary):
    # Avoid giving points for explicit exclusions and nearby landmarks.
    result=[]
    for name in vocabulary:
        if not has(text,name): continue
        if re.search(r'(?:not|no|except|excluding|exclude|near|nearby|beside|facing)\s+(?:in\s+)?'+re.escape(name),text,re.I): continue
        result.append(aliases.get(name,name))
    return sorted(set(result))

def segment(value):
    s=key(value)
    if 'warehouse' in s: return 'Warehouse'
    if 'condo' in s: return 'Condo'
    if 'house' in s and 'lot' in s: return 'House & Lot'
    if 'apartment' in s or s in ['house','staff house','residential unit']: return 'House / Apartment'
    if 'lot' in s or 'land' in s: return 'Lot / Land'
    if 'building' in s: return 'Building'
    if 'office' in s: return 'Office'
    if 'commercial' in s or 'retail' in s: return 'Commercial'
    if 'resort' in s: return 'Resort'
    if 'island' in s: return 'Island'
    return 'Other'

def intent(text):
    buy=bool(re.search(r'\b(wtb|want(?:ed)? to buy|looking to (?:buy|purchase)|lf.{0,85}for sale|looking for.{0,85}for sale)\b',text,re.I))
    lease=bool(re.search(r'\b(wtl|wtr|want(?:ed)? to (?:lease|rent)|looking to (?:lease|rent)|lf.{0,85}(?:lease|rent)|looking for.{0,85}(?:lease|rent))\b',text,re.I))
    return 'Multiple' if buy and lease else 'For Sale' if buy else 'For Lease' if lease else 'Unknown'


rows=[];audit=[]
def add(report, ref, text, typ, transaction=None, author='', established=None):
    text=clean(text)
    if len(key(text))<20: return
    txn=transaction or intent(text)
    # Require an actual sourcing request. Listings that ask for tenants are supply.
    demand=bool(re.search(r'\b(lf|wtb|wtl|wtr|looking for|looking to|want(?:ed)? to|need(?:ed)?|requirement|property wanted)\b',text,re.I))
    supply=bool(re.search(r'^\W*(?:for (?:sale|lease)|warehouse for rent|spacious .{0,30}for rent)',text,re.I))
    if not demand or supply:
        audit.append({'report':report,'ref':ref,'reason':'No clear demand request / supply advertisement'});return
    if txn not in ['For Sale','For Lease']:
        audit.append({'report':report,'ref':ref,'reason':'Unclear or mixed transaction intent'});return
    seg=segment(typ)
    if established: seg=established['segment']
    if seg in ['Other','Multi-asset demand']:
        audit.append({'report':report,'ref':ref,'reason':'Unmapped property type'});return
    loc=names(re.sub(r'metro\s+manila','',text,flags=re.I),places)
    proj=names(text,projects)
    # Keep only specific names, not generic developer/family names.
    proj=[p for p in proj if key(p) not in ['serendra','avida','dmci','sm']]
    specs=specifications(text,txn)
    if seg not in ['Condo','House & Lot','House / Apartment']:
        specs.pop('beds',None)
        specs.pop('furnishing',None)
    # Bundled requests for different units/projects must not cross-combine specs.
    if len(proj)>1 and len(re.findall(r'\b\d\s*(?:br|bedrooms?)\b',text,re.I))>1:
        specs={}
    record={'report':report,'ref':ref,'segment':seg,'transaction':txn,'places':loc,'projects':proj,**specs}
    rows.append((record,key(text),key(author)))

history=json.loads((ROOT/'lib/demand-history.json').read_text(encoding='utf8'))['reports']
for report in history:
    wb=openpyxl.load_workbook(SOURCE/report['source'],read_only=True,data_only=True)
    originals={}
    if 'All Leads (Data)' in wb:
        for n,row in enumerate(list(wb['All Leads (Data)'].values)[1:],2):
            if row[3]=='Client Requirement': originals[digest(key(row[1])+'|'+key(row[9]))]=(n,row[1],row[9])
    else:
        for n,row in enumerate(list(wb['Client Requirements'].values)[1:],2): originals[digest(key(row[13])+'|'+key(row[14]))]=(n,row[13],row[14])
    for r in report['records']:
        n,author,text=originals[r['key']]
        add(report['label'],f'Row {n}',text,r['segment'],r['transaction'],author,r)
    wb.close()

wb=openpyxl.load_workbook(SOURCE/'September_7_2026_Weekly_Sales_Opportunity_Report.xlsx',read_only=True,data_only=True)
for n,r in enumerate(list(wb['Demand Post Log'].values)[4:],5):
    if not r[0]: continue
    # Extract intent from the excerpt; source summaries contain cross-post pollution.
    add('Sep 7',f'Demand Post Log row {n}',r[20],r[7],author=r[5])
wb.close()
wb=openpyxl.load_workbook(SOURCE/'Facebook_Groups_Property_leads_sept_21_to_25 _2026.xlsx',read_only=True,data_only=True)
review={r['id']:r for r in json.loads((ROOT/'lib/demand-sept25.json').read_text(encoding='utf8'))['records']}
for r in list(wb['2. Unique Client Demand'].values)[1:]:
    if r[0] in review:
        old=review[r[0]];add('Sep 25',r[0],r[4],old['segment'],old['transaction'],established=old)
wb.close()

for label,path in [('Sep 21',SOURCE/'CBD_Weekly_Real_Estate_Demand_Report_September_15-21_2026_FINAL.pdf'),('Sep 29',LATEST)]:
    with pdfplumber.open(path) as pdf:
        for page_no,page in enumerate(pdf.pages,1):
            if page_no<3: continue
            tables=page.extract_tables()
            for table in tables:
                if len(table[0])==7 and table[0][0]=='ID':
                    for r in table[1:]:
                        if not r[0] or not r[5]: continue
                        add(label,f'p{page_no} {r[0]}',r[5],r[1],{'Buy':'For Sale','Lease':'For Lease'}.get(clean(r[3])))
                elif label=='Sep 29' and len(table[0])==6 and 'UNVERIFIED' in str(table[0][0]):
                    text=str(table[1][0]);req=text.split('Requirement:',1)[-1].split('Source signal:')[0]
                    add(label,f'p{page_no} priority '+re.search(r'(\d+)\.',table[0][0]).group(1),req,table[2][2],{'Buy':'For Sale','Lease':'For Lease'}.get(table[2][1]))
                elif label=='Sep 21' and len(table[0])==1 and 'UNVERIFIED' in str(table[0][0]) and len(table)>1:
                    text=table[1][0];req=text.split('Requirement:',1)[-1].split('Source signal:')[0]
                    header=table[0][0];typ=next((x for x in ['Warehouse','House & Lot','Lot / Land','Commercial','Office','Condo'] if x in header),'Condo' if re.search(r'\dBR|Serendra|McKinley',header) else 'Other')
                    add(label,f'p{page_no} priority '+re.search(r'(\d+)\.',header).group(1),req,typ,'For Sale' if ' Buy ' in header else 'For Lease')

# Conservative grouping: exact request text or a long exact prefix from a truncated
# report. Never merge by name, location or shared specifications alone.
# First assign complete-text groups; ambiguous prefixes are not merged transitively.
group_requirements(rows)

safe=[r for r,_,_ in rows]
safe.sort(key=lambda r:(r['report'],r['ref']))
data={'version':1,'method':'Exact normalized request text; compatible known authors; unique long-prefix matches for truncated reports. Identity is a requirement group, never verified client identity. Ambiguous identities remain separate.','records':safe,'excluded':audit,'summaryOnly':['Sep 14']}
(ROOT/'lib/demand-evidence.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps({'observations':len(safe),'groups':len(set(r['key'] for r in safe)),'excluded':len(audit),'reports':dict(collections.Counter(r['report'] for r in safe)),'specifications':{k:sum(k in r for r in safe) for k in ['budgetMax','areaMin','beds','furnishing']}}))
