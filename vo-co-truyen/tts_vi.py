# Vietnamese narration via edge-tts through the session proxy. Outputs <id>.wav + dur.json (like core/tts/tts_zh.py).
import asyncio, json, os, subprocess, sys, wave
import edge_tts
lines = json.load(open(sys.argv[1])); out = sys.argv[2]
voice = os.environ.get("VOICE", "vi-VN-NamMinhNeural"); rate = os.environ.get("RATE", "-8%")
proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
os.makedirs(out, exist_ok=True)
async def one(l):
    mp3 = f"{out}/{l['id']}.mp3"
    await edge_tts.Communicate(l["text"], voice, rate=rate, proxy=proxy).save(mp3)
    wav = f"{out}/{l['id']}.wav"
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",mp3,"-ar","24000","-ac","1",
        "-af","silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=1:stop_threshold=-45dB:stop_duration=0.3",wav],check=True)
    w = wave.open(wav); return l["id"], w.getnframes()/w.getframerate()
async def main():
    dur = {}
    for l in lines:
        k, d = await one(l); dur[k] = round(d, 3); print(k, dur[k])
    json.dump(dur, open(f"{out}/dur.json","w"), indent=1)
asyncio.run(main())
