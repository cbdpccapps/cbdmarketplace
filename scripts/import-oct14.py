"""Import reviewed anonymous evidence; never publish source contacts or posts."""
import json, sys, hashlib, collections
from pathlib import Path
from demand_rules import specifications
root=Path(__file__).resolve().parents[1]
source=json.loads(Path(sys.argv[1]).read_text(encoding='utf8'))
byid={int(r['ID'].split('-')[1]):r for r in source['records']}
# Reviewed total budgets, intent, geography and project aliases. Ambiguous bundles
# remain in the review inventory instead of cross-combining unrelated specs.
rows='''545|Condo|Lease|80000|Rockwell|Proscenium,Joya,Edades
1359|Commercial|Sale|125000000|Pasig|
1547|House & Lot|Lease|400000|Alabang|Ayala Alabang
1847|Warehouse|Sale|10000000|Bulacan,Meycauayan|
1934|Condo|Lease|30000|Taguig|Acacia Estates
2237|House & Lot|Sale|20000000|Quezon City|
2345|Condo|Lease|190000|BGC|West Gallery Place,East Gallery Place
2365|Condo|Sale|18000000|Rockwell|Joya,Manansala,Hidalgo Place
2478|Condo|Lease|180000|BGC|The Seasons
2673|Condo|Lease|40000||Midori
3314|Condo|Sale|14000000|BGC|Verve,Maridien
3644|Condo|Lease|55000|BGC|Bellagio,One McKinley
3764|Condo|Sale|20000000|Ayala Avenue|
3944|Condo|Lease|50000|Salcedo,Legazpi|
3984|Condo|Lease|100000|BGC|
3988|Condo|Lease|80000|BGC|Bellagio
4011|Condo|Lease|45000|BGC|
4099|Condo|Lease|40000|Malate|
4352|Office|Lease|150000|BGC,Taguig|
4427|Lot / Land|Sale|500000000||Corinthian,Whiteplains,Dasmarinas,Urdaneta,San Lorenzo,Magallanes
4675|Condo|Sale|50000000|BGC|One McKinley,Serendra,East Gallery Place,West Gallery Place,Maridien,8 Forbes,Uptown Parksuites,Park Triangle
5014|Condo|Lease|100000|BGC|Two Serendra
5034|Condo|Lease|160000|BGC|Park Triangle,Uptown Ritz
5090|Condo|Lease|80000|BGC|Serendra
5159|Condo|Lease|35000|BGC|
5348|House / Apartment|Lease|150000|Makati,Malate|
5630|Condo|Lease|25000|Makati|Red Residences
6985|Warehouse|Sale|100000000|North Caloocan,Valenzuela|
7399|House & Lot|Lease|85000|Daang Hari|
7521|Condo|Lease|300000|BGC|East Gallery Place
7525|Condo|Lease|150000|BGC|West Gallery Place,East Gallery Place
7527|Condo|Lease|300000|BGC|East Gallery Place
7574|Condo|Lease|85000|BGC|
7710|Condo|Lease|25000|Makati,Mandaluyong,San Juan,Pasay,Pasig,BGC|
8132|Condo|Lease|250000|Salcedo,Legazpi|Two Roxas Triangle,Park Terraces,Garden Towers,The Residences at Greenbelt,Forbes Tower
8149|Condo|Lease|150000|Makati|
8575|Condo|Lease|80000|BGC|
9384|Lot / Land|Lease|250000|Metro Manila|
9953|Condo|Lease|50000|BGC|Avida Towers 34th,Park Triangle
10158|Lot / Land|Sale|1500000|Carmona,Biñan|
10372|Condo|Sale|19000000|BGC|Two Serendra
10374|Condo|Sale|55000000|BGC|One Serendra
10484|House & Lot|Lease|250000|Makati|Bel Air,San Lorenzo,Magallanes'''
records=[]
for line in rows.splitlines():
    id,segment,txn,budget,places,projects=line.split('|'); r=byid[int(id)]
    text=r['Client requirement text']; transaction='For '+txn
    specs=specifications(text,transaction); specs.pop('budgetMax',None); specs.pop('budgetBasis',None)
    # Land/floor area and minima are manually preserved where clear.
    if int(id) in [1547,2365,5348,6985,8575,9384,10158,4427]:
        specs.pop('areaMin',None); specs.pop('areaMax',None)
    if int(id)==2365: specs['areaMin']=60
    if int(id)==5348: specs['areaMin']=200
    if int(id)==8575: specs['areaMin']=50
    if int(id)==9384: specs.update(areaMin=1000,areaMax=1500)
    if int(id)==10158: specs.update(areaMin=70,areaMax=100)
    if int(id)==4427: specs['areaMin']=500
    record=dict(key=hashlib.sha256(text.encode()).hexdigest()[:24],report='Oct 14',ref=r['ID'],segment=segment,transaction=transaction,places=list(filter(None,places.split(','))),projects=list(filter(None,projects.split(','))),dedupBasis='reviewed-post-group',budgetMax=int(budget),budgetBasis='monthly' if txn=='Lease' else 'sale-total',**specs)
    records.append(record)
counts=dict(collections.Counter(r['segment'] for r in records))
screening=[{'label':k,'count':v} for k,v in collections.Counter(r['Readiness'] for r in source['records']).items()]
data={'report':dict(label='Oct 14',coverage='Oct 5–14',start='2026-10-05',end='2026-10-14',source='fb_group_posts_20261014_083128.csv',datasetKey='oct14-reviewed-2026',dateBasis='User-supplied reporting window; individual post dates unavailable',posts=10496,opportunities=len(records),unit='Reviewed ranking requirements (not verified buyers)',counts=counts,chart=[{'label':k,'count':v} for k,v in counts.items()],places={},projects={},records=records),'screening':screening,'retainedGroups':260,'sourceOccurrences':340,'repeatsCollapsed':80,'rankingRequirements':len(records),'heldGroups':260-len(records),'sourceSha256':'daf48771e2f406df9cde504f3a88a91656ff82ab897c7853753e170695227842'}
(root/'lib/demand-oct14.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps({'ranking':len(records),'held':data['heldGroups']}))

