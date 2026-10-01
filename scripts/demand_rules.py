"""Pure extraction and conservative duplicate-grouping rules."""
import re, hashlib

def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()[:24]

def specifications(text, txn):
    """Conservative single-value/range extraction from the request, never summary columns."""
    result={}
    text=text.lower().replace('–','-').replace('—','-')
    number=r'(\d[\d,]*(?:\.\d+)?)'
    # Require the word budget, a K/M scale and a single unambiguous amount/range.
    pattern=r'\bbudget\s*[:|=-]?\s*(?:of\s+|up to\s+|max(?:imum)?\s*:?\s*|around\s+)?(?:php\s*|₱\s*|p\s*)?'+number+r'\s*([km])?\s*(?:-\s*(?:php\s*|₱\s*)?'+number+r'\s*([km]))?'
    matches=list(re.finditer(pattern,text))
    if len(matches)==1:
        m=matches[0];a,unit,b,unit2=m.groups();unit=unit or unit2
        trailing=text[m.end():m.end()+30]
        if unit and not re.match(r'\s*(?:/|per\s*|a\s+)(?:sq|sqm|m2|day|night|week|year)',trailing) and not re.search(r'\b(?:daily|nightly|weekly|yearly|annual)\b',text):
            value=float(b.replace(',','') if b else a.replace(',',''))*(1000 if (unit2 or unit)=='k' else 1000000)
            if (txn=='For Sale' and value>=100000) or (txn=='For Lease' and 1000<=value<=10000000):
                result['budgetMax']=value
                result['budgetBasis']='sale-total' if txn=='For Sale' else 'monthly'
    area=list(re.finditer(number+r'\s*(?:-\s*'+number+r'\s*)?(?:sqm|sq\.?\s*m\.?|square meters)\b',text))
    if len(area)==1 and not re.search(r'\b(?:lot area|floor area|covered area|la\s*:|fa\s*:|ha|hectare)\b',text):
        m=area[0];a=float(m.group(1).replace(',',''));b=float(m.group(2).replace(',','')) if m.group(2) else a
        if 5<=a<=b<=100000:
            prefix=text[max(0,m.start()-18):m.start()]
            result['areaMin']=a if not re.search(r'(?:up to|max(?:imum)?)\s*$',prefix) else 0
            if not re.search(r'(?:at least|min(?:imum)?)\s*$',prefix): result['areaMax']=b
    beds=[]
    for m in re.finditer(r'\b([1-9])\s*(?:-\s*([1-9]))?\s*(?:br|bedrooms?|beds?)\b',text):
        beds.extend(range(int(m.group(1)),int(m.group(2) or m.group(1))+1))
    if re.search(r'\bstudio\b',text): beds.append(0)
    if beds: result['beds']=sorted(set(beds))
    furnishing=[('Fully furnished',r'fully furnished'),('Semi furnished',r'semi[- ]furnished'),('Unfurnished',r'unfurnished')]
    found=[name for name,pat in furnishing if re.search(r'\b'+pat+r'\b',text) and not re.search(r'(?:not|no)\s+'+pat,text)]
    if len(found)==1 and not re.search(r'\b(?:or|either|any)\b.{0,20}furnish',text): result['furnishing']=found[0]
    return result


def group_requirements(rows):
    groups=[]
    for record,text,author in sorted(rows,key=lambda r:(-len(r[1]),r[0]['report'],r[0]['ref'])):
        exact=[g for g in groups if g['text']==text and g['segment']==record['segment'] and g['txn']==record['transaction'] and (not author or not g['author'] or author==g['author'])]
        prefix=[g for g in groups if len(text)>=120 and len(text.split())>=18 and g['text'].startswith(text+' ') and g['segment']==record['segment'] and g['txn']==record['transaction'] and (not author or not g['author'] or author==g['author'])]
        matches=exact or prefix
        if len(matches)==1:
            g=matches[0];basis='exact-text' if exact else 'long-prefix'
            if author and not g['author']: g['author']=author
        else:
            ambiguity=('|ambiguous|'+record['report']+'|'+record['ref']) if len(matches)>1 else ''
            g={'text':text,'author':author,'segment':record['segment'],'txn':record['transaction'],'id':digest(record['segment']+'|'+record['transaction']+'|'+author+'|'+text+ambiguity)};groups.append(g);basis='standalone'
        record['key']=g['id'];record['dedupBasis']=basis
    return rows
