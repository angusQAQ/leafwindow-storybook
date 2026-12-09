#!/usr/bin/env python3
"""Azure Speech fixed-file production. Auditions by default; never prints keys."""
import argparse,os,json,pathlib,hashlib,urllib.request,urllib.error,re,sys
from xml.sax.saxutils import escape
ROOT=pathlib.Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--all',action='store_true');p.add_argument('--approved-auditions',action='store_true');p.add_argument('--dry-run',action='store_true');args=p.parse_args()
if args.all and not args.approved_auditions:p.error('請先由使用者聽核試音，再使用 --all --approved-auditions。')
clips=json.loads((ROOT/'audio/clips.json').read_text());voices=json.loads((ROOT/'audio/voices.json').read_text());overrides={}
if (ROOT/'audio/pronunciation-overrides.json').exists():overrides=json.loads((ROOT/'audio/pronunciation-overrides.json').read_text())
if not args.all:clips=[c for c in clips if c['id'] in ['s0-0','s1-1','s2-0','w:花','w:草','w:葉','w:苗','w:芽','w:藏','s8-1','s9-1','s3-2']]
if args.dry_run:print(json.dumps(clips,ensure_ascii=False,indent=2));sys.exit()
key=os.environ.get('AZURE_SPEECH_KEY');region=os.environ.get('AZURE_SPEECH_REGION')
if not key or not region:sys.exit('請在本機設定 AZURE_SPEECH_KEY 和 AZURE_SPEECH_REGION，再製作試音。請勿把金鑰貼到聊天或網站檔案內。')
if not re.fullmatch('[a-z0-9]+',region):sys.exit('區域名稱格式不正確。')
folder=ROOT/'audio'/('final' if args.all else 'auditions');folder.mkdir(exist_ok=True)
manifest=json.loads((ROOT/'audio/manifest.json').read_text()) if args.all else {}
for clip in clips:
 text=overrides.get(clip['id'],escape(clip['text']))
 ssml=f'<speak version="1.0" xml:lang="zh-HK"><voice name="{voices[clip["voice"]]}"><prosody rate="-12%">{text}</prosody></voice></speak>'
 req=urllib.request.Request(f'https://{region}.tts.speech.microsoft.com/cognitiveservices/v1',data=ssml.encode(),headers={'Ocp-Apim-Subscription-Key':key,'Content-Type':'application/ssml+xml','X-Microsoft-OutputFormat':'audio-24khz-48kbitrate-mono-mp3','User-Agent':'LeafWindowStorybook'})
 try:
  with urllib.request.urlopen(req,timeout=45) as r:audio=r.read()
 except urllib.error.HTTPError as e:sys.exit(f'Azure 回傳 HTTP {e.code}；請檢查帳戶、區域與用量。')
 name=hashlib.sha256(clip['id'].encode()).hexdigest()[:16]+'.mp3';(folder/name).write_bytes(audio);manifest[clip['id']]={'file':f'audio/{folder.name}/{name}','text':clip['text'],'voice':voices[clip['voice']]}
 print('已製作',clip['id'])
(folder/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
if args.all:(ROOT/'audio/manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
else:print('試音保存在 audio/auditions，尚未加入學生閱讀網站。請聽核後再批次製作。')
