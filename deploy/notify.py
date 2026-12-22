import coupons
import gift_bot,threading
import os,json,time,hmac,messages
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import parse_qsl

token=os.environ['BOT_TOKEN']
secret=hmac.digest(b'WebAppData',token.encode(),'sha256')
shops=json.load(open('shops.json'))
def verified(raw):
    data=dict(parse_qsl(raw,keep_blank_values=True,strict_parsing=True))
    signature=data.pop('hash')
    body='\n'.join(k+'='+data[k] for k in sorted(data))
    if not hmac.compare_digest(signature,hmac.digest(secret,body.encode(),'sha256').hex()) or not -30<=time.time()-int(data['auth_date'])<=86400:
        raise ValueError()
    return int(json.loads(data['user'])['id'])
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if not self.path.startswith('/api/visit.ics?'):return self.send_error(404)
        try:
            from event_file import event
            body=event(self.path)
        except (ValueError,TypeError,OverflowError,OSError):return self.send_error(400)
        self.send_response(200)
        self.send_header('Content-Type','text/calendar; charset=utf-8')
        self.send_header('Content-Disposition','inline; filename="betone.ics"')
        self.send_header('Content-Length',str(len(body)))
        self.send_header('Cache-Control','private, no-store')
        self.end_headers()
        self.wfile.write(body)
    def log_request(self,code='-',size='-'):
        self.log_message('%s %s %s',self.command,self.path.split('?')[0],code)
    def do_POST(self):
        try:
            size=int(self.headers['Content-Length'])
            if not 0<size<=16384:raise ValueError()
            d=json.loads(self.rfile.read(size))
            if self.path=='/api/demo-gift':
                uid=verified(d['initData']) if d.get('initData') else None
                if d.get('checkReset'):
                    if not uid:raise ValueError()
                    result={'version':coupons.reset_version(gift_bot.DB,uid)}
                else:
                    result=coupons.handle(gift_bot.DB,d,uid) if d.get("coupon") else gift_bot.create(d,uid)
                if uid and d.get('coupon') and d.get('prepareInvite'):
                    try:result['prepared']=gift_bot.prepare_invite(uid,result['code'])
                    except Exception:self.log_message('Coupon preview unavailable')
                body=json.dumps(result).encode()
                self.send_response(200)
                self.send_header('Content-Type','application/json')
                self.end_headers()
                self.wfile.write(body)
                return
            uid=verified(d['initData'])
            card=messages.visit_card(gift_bot.SITE,shops,d)
        except Exception:return self.send_error(403)
        try:
            messages.send(gift_bot.api,uid,card)
        except Exception:return self.send_error(502)
        self.send_response(204)
        self.end_headers()
if __name__=='__main__':
    threading.Thread(target=gift_bot.poll,daemon=True).start()
    ThreadingHTTPServer(('127.0.0.1',18197),Handler).serve_forever()
