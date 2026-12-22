"""Private demo notifications. Never send a second message after an ambiguous timeout."""
from datetime import datetime, timezone, timedelta
from html import escape
from urllib.error import HTTPError
import re
import time

MONTHS = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split()
DAYS = 'понедельник вторник среда четверг пятница суббота воскресенье'.split()

def money(value):
    return f'{value:,}'.replace(',', ' ') + ' ₽'

def rich(photo, blocks, buttons):
    content = []
    if photo:
        content.append(dict(type='photo', photo=dict(type='photo', media=photo)))
    content.extend(blocks)
    content.extend(dict(type='buttons', align='center', buttons=row) for row in buttons)
    return dict(blocks=content, skip_entity_detection=True)

def heading(text):
    return dict(type='paragraph', text=dict(type='bold', text=text))

def card(photo, title, body, label, url, footer='', help_key=None):
    buttons = [[dict(text=label, style='primary', web_app=dict(url=url))]]
    if help_key:
        buttons.append([dict(text='Как это работает?', callback_data=help_key)])
    blocks = [heading(title), dict(type='paragraph', text=body)]
    if footer:
        blocks.append(dict(type='footer', text=footer))
    caption = f'<b>{escape(title)}</b>\n\n{escape(body)}'
    if footer:
        caption += '\n\n' + escape(footer)
    return photo, caption, buttons, blocks

def reset_card(site):
    return card(site+'reset-betone.jpg', 'Демоаккаунт сброшен',
                'Купоны обновлены. Откройте BETONE заново, чтобы удалить с устройства демозаписи, сертификаты и настройки уведомлений.',
                'Открыть BETONE', site)

def visit_card(site, shops, data):
    shop=shops[data['branch']]
    master=data['master']
    names=data['names']
    tier=data['tier']
    date=data['time']/1000
    if not time.time()-30<date<time.time()+7*86400 or not 1<=len(names)<=40 or tier not in (0,1,2):
        raise ValueError()
    if master!='Любой мастер' and not any(p['name']==master for p in shop['team']):
        raise ValueError()
    dt=datetime.fromtimestamp(date,timezone(timedelta(hours=3)))
    when=f'{dt.day} {MONTHS[dt.month-1]}, {DAYS[dt.weekday()]} · {dt:%H:%M} МСК'
    total=0
    variable=False
    services=[]
    for name in names:
        price=shop['rates'][name][tier]
        low=int(re.search(r'\d+',re.sub(r'\s','',price))[0])
        total+=low
        variable |= bool(re.search('от|до',price,re.I))
        services.append('• '+escape(name)+(' — '+escape(price)+' ₽' if len(names)>1 else ''))
    person='Любой свободный мастер' if master=='Любой мастер' else 'Мастер · '+escape(master)
    header=(f'<b>BETONE · {escape(shop["title"])}</b>\n'
            f'{escape(shop["address"])}\n\n<b>{when}</b>\n{person}\n\n')
    footer=('\n\n<b>Итого '+('от ' if variable else '')+money(total)+'</b>\n\n'
            '<i>Демозапись · время в филиале не забронировано.</i>')
    while services and len((header+'\n'.join(services)+footer).encode('utf-16-le'))>1850:
        services.pop()
    if len(services)<len(names):
        services.append(f'Ещё услуг в записи · {len(names)-len(services)}')
    lat,lon=shop['coords']
    buttons=[[{'text':'Моя запись','style':'primary','web_app':{'url':site+'?visit='+str(int(data['time']))}},
              {'text':'Маршрут ↗','url':f'https://yandex.ru/maps/?rtext=~{lat},{lon}&rtt=auto'}]]
    def cell(text, align='left'):
        return dict(text=text, align=align, valign='middle')
    rows = [[cell(name), cell(shop['rates'][name][tier]+' ₽', 'right')] for name in names]
    rows.append([cell('Итого'), cell(('от ' if variable else '')+money(total), 'right')])
    blocks = [heading(when), dict(type='paragraph',text=f'BETONE · {shop["title"]}\n{shop["address"]}'),
              dict(type='paragraph',text='Любой свободный мастер' if master=='Любой мастер' else 'Мастер · '+master),
              dict(type='table',is_compact=True,is_striped=True,cells=rows),
              dict(type='footer',text='Демозапись · время в филиале не забронировано.')]
    return site+shop['image'].lstrip('/'),header+'\n'.join(services)+footer,buttons,blocks

def send(api, uid, card):
    photo,caption,buttons,blocks=card
    try:
        return api('sendRichMessage',dict(chat_id=uid,rich_message=rich(photo,blocks,buttons)))
    except HTTPError as exc:
        if exc.code not in (400,404): raise
        print('Telegram rejected rich card, using standard format', flush=True)
    common={'chat_id':uid,'parse_mode':'HTML','reply_markup':{'inline_keyboard':buttons}}
    if photo:
        try:
            return api('sendPhoto',dict(common,photo=photo,caption=caption))
        except HTTPError as exc:
            if exc.code!=400:raise
    return api('sendMessage',dict(common,text=caption))
