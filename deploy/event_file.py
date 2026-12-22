import base64, datetime, json, re
from urllib.parse import urlsplit

def event(url):
    query=urlsplit(url).query
    if not re.fullmatch(r'[A-Za-z0-9_-]{1,6000}',query):
        raise ValueError()
    start,created,service,master,shop,address,total=json.loads(base64.urlsafe_b64decode(query+'==='))
    def stamp(ms):
        return datetime.datetime.fromtimestamp(ms/1000,datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    def escape(text):
        if not isinstance(text,str) or not text or len(text)>1500 or not text.replace(chr(160),' ').replace(chr(8239),' ').isprintable():
            raise ValueError()
        return re.sub(r'([\\,;])',r'\\\1',text)
    if type(start)!=int or type(created)!=int or not 0<created<=start<4102444800000:
        raise ValueError()
    service,master,shop,address,total=map(escape,(service,master,shop,address,total))
    lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//BETONE//Demo//RU','CALSCALE:GREGORIAN','BEGIN:VEVENT',
        f'UID:{created}-{start}@betone.demo','DTSTAMP:'+stamp(created),'DTSTART:'+stamp(start),'DTEND:'+stamp(start+3600000),
        f'SUMMARY:{service} · {master} · BETONE (демо)','LOCATION:'+address,
        f'DESCRIPTION:Филиал: {shop}\\nМастер: {master}\\nУслуги: {service}\\nСумма: {total}\\nДемозапись без брони.',
        'END:VEVENT','END:VCALENDAR','']
    return '\r\n'.join('\r\n '.join(re.findall('.{1,35}',line)) for line in lines).encode()
