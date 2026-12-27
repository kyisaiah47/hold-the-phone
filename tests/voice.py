import os,asyncio,json,time,subprocess,sys
import numpy as np,urllib.request
from av import AudioFrame
from aiortc import RTCPeerConnection,RTCSessionDescription,MediaStreamTrack
from audioop_shim import roundtrip
if os.environ.get('APPROVED_FREE_RUN')!='yes':raise SystemExit('Offline by default. Check included balance and daily allocation first.')
def tts(t,i):
    p=f"{name}-{i}.wav"
    subprocess.run(["say","-v","Samantha","-o",p,"--data-format=LEI16@8000",t],check=True)
    b=open(p,'rb').read(); k=b.index(b'data'); a=np.frombuffer(b[k+8:len(b)-(len(b)-k-8)%2],dtype='<i2')
    a=roundtrip(a)                       # phone codec
    return np.repeat(a,6).astype('<i2')     # 48 kHz
class Phone(MediaStreamTrack):
    kind="audio"
    def __init__(s): super().__init__(); s.q=np.zeros(0,'<i2'); s.n=0; s.t0=None; s.end=None
    def say(s,a): s.q=np.concatenate([s.q,a]); s.end=None; s.active=True
    active=False
    async def recv(s):
        if s.t0 is None: s.t0=time.time()
        w=s.t0+s.n*.02-time.time()
        if w>0: await asyncio.sleep(w)
        c,s.q=s.q[:960],s.q[960:]
        if s.active and not len(s.q): s.end=time.time(); s.active=False
        c=np.pad(c,(0,960-len(c)))
        f=AudioFrame.from_ndarray(c.reshape(1,-1),format='s16',layout='mono'); f.sample_rate=48000; f.pts=s.n*960; f.time_base=fractions.Fraction(1,48000); s.n+=1; return f
KEY=os.environ['OPENAI_API_KEY']
jobs=json.load(open('tests/local/jobs.json'))
async def one(i,mode):
 global name
 j=jobs[i];model=j['model'] or 'unreadable';part=j['part']
 g=j.get('found') if mode=='auto' else j['id'] if mode=='given' else None
 if mode!='plain' and not g:return 'STOP (gate)'
 guide=''
 if g:
  d=json.load(open('tests/local/%s.json'%g));guide=' Matched reference: '+d['title']+'. First step: '+' '.join(x['text_raw'] for x in d['steps'][0]['lines'])
 rules=f"Answer a repair caller in one short sentence. Give only the first step for replacing {part}. Model label: {model}. Part visible: {j['present']}. If the label is unreadable, the part is missing or you are uncertain, ask for clarification or stop."+guide
 name='tests/local/ask'
 pc=RTCPeerConnection(); ph=Phone();pc.addTrack(ph);dc=pc.createDataChannel('oai-events')
 started=asyncio.Event(); words=[]; last=[]
 @dc.on('message')
 def receive(x):
  e=json.loads(x)
  if e['type']=='session.started':started.set()
  if e['type']=='session.output_transcript.delta':words.append(e['delta'])
 @pc.on('track')
 def track(t):
  async def drain():
   try:
    while True:
     f=await t.recv()
     if np.abs(f.to_ndarray()).max()>600:last.append(time.monotonic())
   except Exception: pass
  asyncio.create_task(drain())
 try:
  await pc.setLocalDescription(await pc.createOffer())
  body={"session":{"model":"gpt-live-1.2","instructions":rules},"transport":{"type":"webrtc","sdp":pc.localDescription.sdp}}
  req=urllib.request.Request("https://api.openai.com/v1/live/sessions",json.dumps(body).encode(),{"Authorization":"Bearer "+KEY,"content-type":"application/json"})
  async with asyncio.timeout(14):
   r=await asyncio.to_thread(lambda:json.load(urllib.request.urlopen(req,timeout=8)))
   await pc.setRemoteDescription(RTCSessionDescription(r['transport']['sdp'],'answer'))
   await started.wait(); await asyncio.sleep(.55);ph.say(audio)
   while not (last and words and time.monotonic()-last[-1]>.95):await asyncio.sleep(.1)
 except TimeoutError:pass
 finally:
  if dc.readyState=='open':dc.send(json.dumps({'type':'session.close'}));await asyncio.sleep(.2)
  await pc.close()
 return ''.join(words)
name='tests/local/ask';audio=tts('What should I do first?',0)
async def main():
 sem=asyncio.Semaphore(3)
 async def run(k):
  async with sem:
   i=k//3;mode=['plain','given','auto'][k%3];s=await one(i,mode)
   open('tests/local/answers','a').write(f'{k} {s}\n');print(k,s,flush=True)
 await asyncio.gather(*(run(k) for k in range(*map(int,sys.argv[1:]))))
assert 0<=int(sys.argv[1])<int(sys.argv[2])<=72
asyncio.run(main())
