"""Demo-only Telegram handoff. No payments or real certificate issuance."""
import base64, json, os, re, secrets, sqlite3, time
import messages
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BOT='BetoneBarbershopApp_bot'
SITE='https://betone.64.188.65.52.sslip.io/'
DB=os.path.join(os.environ.get('STATE_DIRECTORY','.'),'gifts.sqlite3')

def api(method,data):
    endpoint='https://api.telegram.org/bot'+os.environ['BOT_TOKEN']+'/'+method
    with urlopen(Request(endpoint,json.dumps(data).encode(),{'Content-Type':'application/json'}),timeout=35) as res:
        return json.load(res)['result']

with open(os.path.join(os.path.dirname(__file__),'previews.json')) as f:
    previews=json.load(f)

def gift_content(payload):
    path,amount,code,note=json.loads(base64.urlsafe_b64decode(payload+'==='))
    if type(amount)!=int or not 1<=amount<=9007199254740991 or not isinstance(note,str) or len(note)>500:
        raise ValueError()
    if not isinstance(path,str) or not re.fullmatch(r'/upload/[\w/-]+\.(?:jpg|jpeg|png|webp)',path,re.I):
        raise ValueError()
    value=f'{amount:,}'.replace(',',' ')+' ₽'
    caption=f'Поздравляем! Вам подарили сертификат BETONE на {value}.'
    if note.strip():caption+='\n\n'+note.strip()[:400]
    caption+='\n\nДемосертификат · без списания средств'
    image=SITE+'gift-preview/'+previews[path]+'.jpg' if path in previews else None
    return caption,image

def prepared_result(key,link,caption,image):
    button={'text':'Открыть подарок в BETONE','style':'primary','url':link}
    result={'id':key,'title':'Подарок BETONE','reply_markup':{'inline_keyboard':[[button]]}}
    if image:
        result.update(type='photo',photo_url=image,thumbnail_url=image,caption=caption)
    else:
        result.update(type='article',input_message_content={'message_text':caption})
    return result

HELP = {
    'coupon_help': 'Примите купон в BETONE и выберите его при завершении демострижки. Вы получите скидку 500 ₽, а другу после вашего визита начислится купон на 500 ₽.',
    'gift_help': 'Откройте подарок и нажмите «Продолжить». Сертификат появится в профиле. Нажмите на него, чтобы увидеть штрихкод.'
}
COUPON = 'Вам подарили скидку 500 ₽ на стрижку в BETONE!'

def photo_id(image, value=None):
    if not image: return None
    with sqlite3.connect(DB) as db:
        db.execute('CREATE TABLE IF NOT EXISTS photo_ids (url TEXT PRIMARY KEY, file_id TEXT)')
        if value:
            db.execute('INSERT OR REPLACE INTO photo_ids VALUES (?,?)',(image,value))
        row=db.execute('SELECT file_id FROM photo_ids WHERE url=?',(image,)).fetchone()
        return row[0] if row else None

def deliver(uid, image, caption, label, url, coupon=False):
    key='coupon_help' if coupon else 'gift_help'
    title='Купон · 500 ₽' if coupon else 'Сертификат BETONE'
    body=caption if coupon else caption.rsplit('\n\n',1)[0]
    footer='Демокупон · скидка действует только в приложении.' if coupon else 'Демосертификат · без списания средств.'
    result=messages.send(api,uid,messages.card(image,title,body,label,url,footer,key))
    if not isinstance(result,dict):return
    photos=result.get('photo',[])
    for block in result.get('rich_message',{}).get('blocks',[]):
        if block['type']=='photo':photos=block['photo']
    if photos:
        try: photo_id(image,photos[-1]['file_id'])
        except sqlite3.Error: print('Photo cache unavailable',flush=True)

def prepare(user, result):
    def save(article):
        return api('savePreparedInlineMessage',dict(user_id=user,result=article,allow_user_chats=True))['id']
    # Inline rich media requires a Telegram file_id, never an external URL.
    image=result.get('photo_url')
    cached=photo_id(image)
    if cached or not image:
        caption=result.get('caption') or result['input_message_content']['message_text']
        blocks=[messages.heading(result['title'])]
        parts=caption.split('\n\n')
        blocks.append(dict(type='paragraph',text=parts[0]))
        if len(parts)>2:
            blocks.append(dict(type='expandable_blockquote',blocks=[dict(type='paragraph',text='\n\n'.join(parts[1:-1]))]))
        if len(parts)>1:blocks.append(dict(type='footer',text=parts[-1]))
        rich=messages.rich(cached,blocks,result['reply_markup']['inline_keyboard'])
        try:
            return save(dict(type='article',id=result['id'],title=result['title'],input_message_content=dict(rich_message=rich)))
        except HTTPError as exc:
            if exc.code not in (400,404): raise
    return save(result)

def help_reply(query):
    text=HELP.get(query.get('data'))
    answer=dict(callback_query_id=query['id'])
    if text:
        blocks=[messages.heading('Условия купона' if query['data']=='coupon_help' else 'Как получить подарок'),
                dict(type='paragraph',text=text),dict(type='footer',text='Деморежим · в филиале не действует.')]
        try:
            api('sendRichMessage',dict(ephemeral_message_parameters=answer,rich_message=messages.rich(None,blocks,[])))
        except HTTPError:
            answer.update(text=text,show_alert=True)
    api('answerCallbackQuery',answer)

def create(data,user):
    payload=data['payload']
    if not re.fullmatch('[A-Za-z0-9_-]{1,4800}',payload): raise ValueError()
    caption,image=gift_content(payload)
    key=secrets.token_urlsafe(18)
    with sqlite3.connect(DB) as db:
        db.execute('CREATE TABLE IF NOT EXISTS gifts (id TEXT PRIMARY KEY, payload TEXT, expiry INTEGER)')
        db.execute('CREATE TABLE IF NOT EXISTS gift_owners (id TEXT PRIMARY KEY, uid TEXT)')
        db.execute('DELETE FROM gift_owners WHERE id IN (SELECT id FROM gifts WHERE expiry < ?)',(time.time(),))
        if user:db.execute('INSERT INTO gift_owners VALUES (?,?)',(key,'tg:'+str(user)))
        db.execute('DELETE FROM gifts WHERE expiry < ?', (time.time(),))
        db.execute('INSERT INTO gifts VALUES (?,?,?)',(key,payload,int(time.time())+30*86400))
    link='https://t.me/'+BOT+'?start=gift_'+key
    result={'link':link}
    if user:
        article=prepared_result(key,link,caption,image)
        try:
            result['prepared']=prepare(user,article)
        except Exception: pass
    return result

def prepare_invite(user,code):
    link='https://t.me/'+BOT+'?start=invite_'+code
    result=prepared_result(secrets.token_urlsafe(18),link,
        COUPON+'\n\nДемокупон · только в приложении.',SITE+'coupon-500.jpg')
    result['title']='Купон BETONE'
    result['reply_markup']['inline_keyboard'][0][0]['text']='Получить купон'
    return prepare(user,result)

def reply(message):
    if message['chat']['type']!='private': return
    if message.get('text','').strip().lower() in ('/clear','/clear@'+BOT.lower()):
        import coupons
        uid=message['chat']['id']
        if message.get('from',{}).get('id')!=uid:return
        coupons.reset_version(DB,uid,message['message_id'])
        messages.send(api,uid,messages.reset_card(SITE))
        return
    uid=message['chat']['id']
    if message.get('text','').strip().lower() in ('/start','/start@'+BOT.lower()):
        return messages.send(api,uid,messages.card(SITE+'shop0.jpg','BETONE Barbershop',
            'Выберите барбершоп, сравните цены и найдите мастера. Купоны и сертификаты доступны в профиле.',
            'Открыть BETONE',SITE,'Деморежим · без бронирования и оплаты.'))
    invite=re.fullmatch(r'/start(?:@\w+)? invite_([\w-]{24})',message.get('text',''))
    if invite:
        return deliver(uid,SITE+'coupon-500.jpg',COUPON,'Получить купон',SITE+'?invite='+invite[1],True)
    match=re.fullmatch(r'/start(?:@\w+)? gift_([\w-]{24})',message.get('text',''))
    if not match:return
    with sqlite3.connect(DB) as db:
        row=db.execute('SELECT payload FROM gifts WHERE id=? AND expiry>?',(match[1],time.time())).fetchone()
    if not row:return
    caption,image=gift_content(row[0])
    deliver(uid,image,caption,'Открыть подарок в BETONE',SITE+'?gift='+row[0])

def poll():
    offset=0
    while True:
        try:
            updates=api('getUpdates',{'offset':offset,'timeout':25,'allowed_updates':['message','callback_query']})
            for update in updates:
                offset=update['update_id']+1
                if 'callback_query' in update:help_reply(update['callback_query'])
                elif 'message' in update:reply(update['message'])
        except Exception:
            print('Telegram polling failed',flush=True)
            time.sleep(10)
