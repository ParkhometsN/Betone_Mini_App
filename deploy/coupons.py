"""Simulated visits only. No credit or redemption at a real branch."""
import hashlib, re, secrets, sqlite3
from contextlib import closing

def handle(path, data, telegram_id):
    uid = 'tg:'+str(telegram_id)
    if not telegram_id:
        guest = data['guest']
        if not re.fullmatch('[a-f0-9-]{36}',guest): raise ValueError()
        uid = 'demo:'+hashlib.sha256(guest.encode()).hexdigest()
    with closing(sqlite3.connect(path)) as db, db:
        db.execute('CREATE TABLE IF NOT EXISTS members (uid TEXT PRIMARY KEY, code TEXT UNIQUE, inviter TEXT, used INTEGER DEFAULT 0, rewards INTEGER DEFAULT 0)')
        db.execute('CREATE TABLE IF NOT EXISTS completed (uid TEXT, visit TEXT, discount INTEGER, PRIMARY KEY(uid,visit))')
        db.execute('CREATE TABLE IF NOT EXISTS spent (uid TEXT, kind TEXT)')
        db.execute('CREATE TABLE IF NOT EXISTS redeemed (uid TEXT, kind TEXT, PRIMARY KEY(uid,kind))')
        db.execute('BEGIN IMMEDIATE')
        db.execute('INSERT OR IGNORE INTO members(uid,code) VALUES(?,?)',(uid,secrets.token_urlsafe(18)))
        code, inviter, used, rewards = db.execute('SELECT code,inviter,used,rewards FROM members WHERE uid=?',(uid,)).fetchone()
        first = not db.execute('SELECT 1 FROM completed WHERE uid=? LIMIT 1',(uid,)).fetchone()
        result = {'code':code}
        if data.get('invite'):
            row=db.execute('SELECT uid FROM members WHERE code=?',(data['invite'],)).fetchone()
            if not row or row[0]==uid or used or (inviter and inviter!=row[0]):
                result['error']='Приглашение недоступно или уже использовано.'
            else:
                inviter=row[0]
                db.execute('UPDATE members SET inviter=? WHERE uid=?',(inviter,uid))
        if data.get('visit'):
            visit=str(data['visit'])
            if not visit.isdigit(): raise ValueError()
            previous=db.execute('SELECT discount FROM completed WHERE uid=? AND visit=?',(uid,visit)).fetchone()
            if previous:
                result['discount']=previous[0]
            else:
                choice=data['choice']
                haircut=bool(re.search('стрижк',data['service'],re.I))
                amount=data['amount']
                if type(amount)!=int or amount<1: raise ValueError()
                discount=0
                if choice=='first' and first:
                    discount=(amount+2)//5
                elif choice=='friend' and haircut and inviter and not used:
                    used=1
                    discount=min(500,amount)
                    db.execute('UPDATE members SET used=1 WHERE uid=?',(uid,))
                    db.execute('UPDATE members SET rewards=rewards+1 WHERE uid=?',(inviter,))
                elif choice=='reward' and rewards>0:
                    rewards-=1
                    discount=min(500,amount)
                    db.execute('UPDATE members SET rewards=? WHERE uid=?',(rewards,uid))
                elif choice!='none':
                    return {'error':'Купон недоступен. Обновите профиль и выберите другой вариант.'}
                if choice!='none':
                    db.execute('INSERT INTO spent VALUES (?,?)',(uid,choice))
                db.execute('INSERT INTO completed VALUES(?,?,?)',(uid,visit,discount))
                result['discount']=discount
                first=False
        result['redeemed']=[r[0] for r in db.execute('SELECT kind FROM redeemed WHERE uid=? UNION ALL SELECT kind FROM spent WHERE uid=?',(uid,uid))]
        return dict(result,first=first,friend=bool(inviter and not used),rewards=rewards)

def reset_version(path,user,message_id=None):
    """Only private Telegram commands may advance this account's reset marker."""
    uid='tg:'+str(user)
    with closing(sqlite3.connect(path)) as db, db:
        db.execute('CREATE TABLE IF NOT EXISTS resets (uid TEXT PRIMARY KEY, version INTEGER)')
        db.execute('BEGIN IMMEDIATE')
        row=db.execute('SELECT version FROM resets WHERE uid=?',(uid,)).fetchone()
        version=row[0] if row else 0
        if message_id is None or message_id<=version:return version
        tables={r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        for table in ('members','completed','redeemed','spent'):
            if table in tables:db.execute('DELETE FROM '+table+' WHERE uid=?',(uid,))
        if 'members' in tables:
            db.execute("UPDATE members SET inviter='removed' WHERE inviter=?",(uid,))
        if 'gift_owners' in tables:
            db.execute('DELETE FROM gifts WHERE id IN (SELECT id FROM gift_owners WHERE uid=?)',(uid,))
            db.execute('DELETE FROM gift_owners WHERE uid=?',(uid,))
        db.execute('INSERT OR REPLACE INTO resets VALUES(?,?)',(uid,message_id))
        return message_id
