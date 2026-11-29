import sqlite3,time,json,re,secrets,hashlib,os
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from urllib.parse import urlsplit,parse_qs
DB=os.environ.get('CHAT_DB','chat.sqlite3'); now=time.time
with sqlite3.connect(DB) as c:
 c.executescript('PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS channels(name TEXT PRIMARY KEY,kind TEXT);CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,room TEXT,nick TEXT,tag TEXT,body TEXT,t REAL);CREATE INDEX IF NOT EXISTS history ON messages(room,id);CREATE TABLE IF NOT EXISTS users(key TEXT PRIMARY KEY,nick TEXT,tag TEXT,seen REAL,status TEXT,voice TEXT,last REAL DEFAULT 0);CREATE TABLE IF NOT EXISTS limits(bucket TEXT PRIMARY KEY,t REAL,n INTEGER);');c.executemany('INSERT OR IGNORE INTO channels VALUES(?,?)',[(x,'text') for x in ['Общий','Поиск команды']]+[(x,'voice') for x in ['У спавна','Стройки','Экспедиция']])
class Err(Exception):pass
class API(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def answer(self,n,v):
  b=json.dumps(v,ensure_ascii=False).encode();self.send_response(n);self.send_header('Access-Control-Allow-Origin','*');self.send_header('Access-Control-Allow-Headers','Content-Type, Authorization');self.send_header('Access-Control-Allow-Methods','GET, POST, OPTIONS');self.send_header('Cache-Control','no-store');self.send_header('Content-Type','application/json;charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
 def do_OPTIONS(self):self.answer(200,{})
 def run(self):
  path=urlsplit(self.path);q=parse_qs(path.query);post=self.command=='POST';p={};t=now()
  if path.path=='/health':return {'ok':True,'version':3}
  if post:
   if self.headers.get('Transfer-Encoding','').lower()=='chunked':
    body=bytearray()
    while True:
     n=int(self.rfile.readline(128).split(b';')[0].strip(),16)
     if n<0 or n+len(body)>12000:raise Err(400,'Неверный размер запроса')
     if not n:break
     body+=self.rfile.read(n);self.rfile.read(2)
    raw=bytes(body)
   else:
    n=int(self.headers.get('Content-Length',0))
    if not 0<n<=12000:raise Err(400,'Нет тела запроса: '+str(n)+' TE='+str(self.headers.get('Transfer-Encoding')))
    raw=self.rfile.read(n)
   n=len(raw)
   if not 0<n<=12000:raise Err(400,'Неверный размер запроса')
   p=json.loads(raw);assert isinstance(p,dict)
  with sqlite3.connect(DB,timeout=5) as c:
   c.execute('BEGIN IMMEDIATE');key=hashlib.sha256(('Bearer '+str(p.get('session',''))).encode()).hexdigest()
   def rate(label,period,limit):
    k=label+hashlib.sha256(self.client_address[0].encode()).hexdigest()[:20];r=c.execute('SELECT t,n FROM limits WHERE bucket=?',(k,)).fetchone();start,num=r if r and r[0]>t-period else (t,0)
    if num>=limit:raise Err(429,'Слишком часто. Попробуй позже.')
    c.execute('REPLACE INTO limits VALUES(?,?,?)',(k,start,num+1))
   if post and path.path=='/session':
    nick=p.get('nick','');
    if not re.fullmatch(r'[A-Za-z0-9_]{3,16}',nick):raise Err(400,'Сначала выбери профиль в лаунчере')
    rate('session',60,60);token=secrets.token_hex(32);tag=secrets.token_hex(3);c.execute('DELETE FROM users WHERE seen<?',(t-86400,));c.execute('INSERT INTO users VALUES(?,?,?,?,?,?,0)',(hashlib.sha256(('Bearer '+token).encode()).hexdigest(),nick,tag,t,'В сети',''));return {'token':token,'tag':tag}
   u=c.execute('SELECT nick,tag,last FROM users WHERE key=? AND seen>?',(key,t-86400)).fetchone();
   if not u:raise Err(401,'Подключись заново')
   if path.path=='/state' and post:
    room=q.get('room',['Общий'])[0];voice=q.get('voice',[''])[0];status=q.get('status',['В сети'])[0];status=status if status in ['В сети','Не беспокоить','Нет на месте','Не в сети'] else 'В сети';c.execute('UPDATE users SET seen=?,voice=?,status=? WHERE key=?',(t,voice[:40],status,key));return {'channels':c.execute('SELECT name,kind FROM channels ORDER BY rowid').fetchall(),'users':c.execute('SELECT nick,tag,status,voice FROM (SELECT *,ROW_NUMBER() OVER (PARTITION BY nick COLLATE NOCASE ORDER BY rowid DESC) AS seq FROM users WHERE seen>?) WHERE seq=1 AND (status!=? OR key=?) ORDER BY nick COLLATE NOCASE LIMIT 200',(t-35,'Не в сети',key)).fetchall(),'messages':c.execute('SELECT nick,tag,body,t FROM messages WHERE room=? ORDER BY id DESC LIMIT 100',(room,)).fetchall()[::-1]}
   room=str(p.get('room','')).strip();
   if post and path.path=='/channel':
    if not re.fullmatch(r'[\w А-Яа-яЁё-]{1,40}',room) or room.lower() in ['__proto__','constructor','prototype'] or p.get('kind') not in ['text','voice']:raise Err(400,'Используй буквы, цифры, пробел или дефис')
    if c.execute('SELECT count(*) FROM channels').fetchone()[0]>=100:raise Err(409,'Достигнут лимит каналов')
    rate('create',60,8)
    try:c.execute('INSERT INTO channels VALUES(?,?)',(room,p['kind']))
    except sqlite3.IntegrityError:raise Err(409,'Канал уже существует')
    return {'ok':True}
   if post and path.path=='/message':
    text=str(p.get('text','')).strip()
    if not 0<len(text)<=1500 or not c.execute('SELECT 1 FROM channels WHERE name=?',(room,)).fetchone():raise Err(400,'Проверь канал и длину сообщения')
    if t-u[2]<1:raise Err(429,'Подожди секунду');
    rate('messages',60,240);c.execute('UPDATE users SET last=?,seen=? WHERE key=?',(t,t,key));c.execute('INSERT INTO messages(room,nick,tag,body,t) VALUES(?,?,?,?,?)',(room,*u[:2],text,t));c.execute('DELETE FROM messages WHERE id <= (SELECT max(id)-25000 FROM messages)');return {'ok':True}
   raise Err(404,'Не найдено')
 def do_GET(self):
  try:self.answer(200,self.run())
  except Err as e:self.answer(e.args[0],{'error':e.args[1]})
  except (ValueError,TypeError,AssertionError):self.answer(400,{'error':'Неверный запрос'})
  except sqlite3.Error:self.answer(503,{'error':'Чат временно недоступен'})
 do_POST=do_GET
ThreadingHTTPServer(('0.0.0.0',int(os.environ.get('PORT','8744'))),API).serve_forever()
