import sqlite3,time,json,re,secrets,hashlib,os,base64,mimetypes
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from urllib.parse import urlsplit,parse_qs
DB=os.environ.get('CHAT_DB','chat.sqlite3'); MEDIA=os.environ.get('CHAT_MEDIA','chat-media'); os.makedirs(MEDIA,exist_ok=True); now=time.time
with sqlite3.connect(DB) as c:
 c.executescript('CREATE TABLE IF NOT EXISTS voice_calls(owner TEXT PRIMARY KEY,call TEXT UNIQUE,room TEXT,seen REAL);CREATE TABLE IF NOT EXISTS voice_mail(dest TEXT,peer TEXT,kind TEXT,sdp TEXT,sent REAL);')
 c.executescript('PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS channels(name TEXT PRIMARY KEY,kind TEXT);CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,room TEXT,nick TEXT,tag TEXT,body TEXT,t REAL);CREATE INDEX IF NOT EXISTS history ON messages(room,id);CREATE TABLE IF NOT EXISTS users(key TEXT PRIMARY KEY,nick TEXT,tag TEXT,seen REAL,status TEXT,voice TEXT,last REAL DEFAULT 0);CREATE TABLE IF NOT EXISTS limits(bucket TEXT PRIMARY KEY,t REAL,n INTEGER);');c.executemany('INSERT OR IGNORE INTO channels VALUES(?,?)',[(x,'text') for x in ['Общий','Поиск команды']]+[(x,'voice') for x in ['У спавна','Стройки','Экспедиция']])
class Err(Exception):pass
class API(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def answer(self,n,v):
  b=json.dumps(v,ensure_ascii=False).encode();self.send_response(n);self.send_header('Access-Control-Allow-Origin','*');self.send_header('Access-Control-Allow-Headers','Content-Type, Authorization');self.send_header('Access-Control-Allow-Methods','GET, POST, OPTIONS');self.send_header('Cache-Control','no-store');self.send_header('Content-Type','application/json;charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
 def do_OPTIONS(self):self.answer(200,{})
 def run(self):
  path=urlsplit(self.path);q=parse_qs(path.query);post=self.command=='POST';p={};t=now()
  if path.path=='/health':return {'ok':True,'version':5}
  if path.path.startswith('/media/') and not post:
   name=path.path.rsplit('/',1)[-1]
   if not re.fullmatch(r'[a-f0-9]{32}\.(png|jpg|gif|webp)',name):raise Err(404,'Не найдено')
   file=os.path.join(MEDIA,name)
   if not os.path.isfile(file):raise Err(404,'Не найдено')
   self.send_response(200);self.send_header('Content-Type',{'jpg':'image/jpeg'}.get(name.rsplit('.',1)[-1],'image/'+name.rsplit('.',1)[-1]));self.send_header('Content-Length',str(os.path.getsize(file)));self.send_header('Cache-Control','public, max-age=86400, immutable');self.end_headers();self.wfile.write(open(file,'rb').read());return None
  if post:
   if self.headers.get('Transfer-Encoding','').lower()=='chunked':
    body=bytearray()
    while True:
     n=int(self.rfile.readline(128).split(b';')[0].strip(),16)
     if n<0 or n+len(body)>3000000:raise Err(400,'Неверный размер запроса')
     if not n:break
     body+=self.rfile.read(n);self.rfile.read(2)
    raw=bytes(body)
   else:
    n=int(self.headers.get('Content-Length',0))
    if not 0<n<=3000000:raise Err(400,'Нет тела запроса: '+str(n)+' TE='+str(self.headers.get('Transfer-Encoding')))
    raw=self.rfile.read(n)
   n=len(raw)
   if not 0<n<=3000000:raise Err(400,'Неверный размер запроса')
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
   if post and path.path.startswith('/voice/'):
    call=str(p.get('call',''));room=str(p.get('room',''));action=path.path[7:]
    c.execute('DELETE FROM voice_calls WHERE seen<?',(t-35,));c.execute('DELETE FROM voice_mail WHERE sent<?',(t-35,))
    if action=='join':
     if not c.execute("SELECT 1 FROM channels WHERE name=? AND kind='voice'",(room,)).fetchone():raise Err(400,'Нет такой голосовой комнаты')
     if c.execute('SELECT count(*) FROM voice_calls WHERE room=? AND owner!=?',(room,key)).fetchone()[0]>=8:raise Err(409,'В комнате уже 8 участников')
     call=secrets.token_hex(16);c.execute('INSERT OR REPLACE INTO voice_calls VALUES(?,?,?,?)',(key,call,room,t));return {'call':call,'iceServers':json.loads(os.getenv('VOICE_ICE_SERVERS','[{"urls":"stun:stun.l.google.com:19302"}]'))}
    if not c.execute('SELECT 1 FROM voice_calls WHERE owner=? AND call=? AND room=?',(key,call,room)).fetchone():raise Err(409,'Голосовое подключение завершено')
    if action=='leave':
     c.execute('DELETE FROM voice_calls WHERE owner=?',(key,));return {'ok':True}
    if action=='poll':
     c.execute('UPDATE voice_calls SET seen=? WHERE owner=?',(t,key));others=[r[0] for r in c.execute('SELECT call FROM voice_calls WHERE room=? AND call!=?',(room,call))];rows=c.execute('SELECT peer,kind,sdp FROM voice_mail WHERE dest=? ORDER BY rowid',(call,)).fetchall();c.execute('DELETE FROM voice_mail WHERE dest=?',(call,));return {'peers':others,'signals':[r for r in rows if r[0] in others]}
    dest=p.get('to');kind=p.get('type');sdp=p.get('sdp');
    if action!='signal' or kind not in ('offer','answer') or not isinstance(sdp,str) or len(sdp)>20000 or not isinstance(dest,str) or not c.execute('SELECT 1 FROM voice_calls WHERE call=? AND room=?',(dest,room)).fetchone():raise Err(400,'Некорректный адресат или сигнал')
    if c.execute('SELECT count(*) FROM voice_mail WHERE dest=?',(dest,)).fetchone()[0]>=64:raise Err(429,'Слишком много сигналов')
    c.execute('INSERT INTO voice_mail VALUES(?,?,?,?,?)',(dest,call,kind,sdp,t));return {'ok':True}
   if path.path=='/upload' and post:
    data=str(p.get('data',''));mime=str(p.get('type',''));name=str(p.get('name','image'))[:120]
    allowed={'image/png':'png','image/jpeg':'jpg','image/gif':'gif','image/webp':'webp'}
    if mime not in allowed or not data.startswith('data:'+mime+';base64,'):raise Err(400,'Поддерживаются PNG, JPG, GIF и WebP')
    try:blob=base64.b64decode(data.split(',',1)[1],validate=True)
    except Exception:raise Err(400,'Повреждённое изображение')
    if not blob or len(blob)>2*1024*1024:raise Err(413,'Максимальный размер файла — 2 МБ')
    ext=allowed[mime]
    if not ((mime=='image/png' and blob.startswith(b'\x89PNG\r\n\x1a\n')) or (mime=='image/jpeg' and blob.startswith(b'\xff\xd8\xff')) or (mime=='image/gif' and blob[:6] in (b'GIF87a',b'GIF89a')) or (mime=='image/webp' and blob[:4]==b'RIFF' and blob[8:12]==b'WEBP')):raise Err(400,'Формат содержимого не совпадает с типом файла')
    ident=secrets.token_hex(16);open(os.path.join(MEDIA,ident+'.'+ext),'wb').write(blob);return {'url':'/media/'+ident+'.'+ext,'name':name}
   if path.path=='/state' and post:
    room=q.get('room',['Общий'])[0];voice=q.get('voice',[''])[0];status=q.get('status',['В сети'])[0];status=status if status in ['В сети','Не беспокоить','Нет на месте','Не в сети'] else 'В сети';c.execute('UPDATE users SET seen=?,voice=?,status=? WHERE key=?',(t,voice[:40],status,key));return {'channels':c.execute('SELECT name,kind FROM channels ORDER BY rowid').fetchall(),'users':c.execute('SELECT nick,tag,status,voice FROM (SELECT *,ROW_NUMBER() OVER (PARTITION BY nick COLLATE NOCASE ORDER BY rowid DESC) AS seq FROM users WHERE seen>?) WHERE seq=1 AND status!=? ORDER BY nick COLLATE NOCASE LIMIT 200',(t-35,'Не в сети')).fetchall(),'messages':c.execute('SELECT nick,tag,body,t FROM messages WHERE room=? ORDER BY id DESC LIMIT 100',(room,)).fetchall()[::-1]}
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
    if not 0<len(text)<=3000 or (text.startswith('[[mao-image:') and not re.fullmatch(r'\[\[mao-image:/media/[a-f0-9]{32}\.(?:png|jpg|gif|webp)\|[^\]]{1,120}\]\](?:\n.{0,1500})?',text,re.S)) or not c.execute('SELECT 1 FROM channels WHERE name=?',(room,)).fetchone():raise Err(400,'Проверь канал и длину сообщения')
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
