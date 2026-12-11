# Vietnamese narration via edge-tts through the session proxy → <id>.wav + dur.json
import asyncio, json, os, subprocess, sys, wave
import edge_tts
lines = json.load(open(sys.argv[1])); out = sys.argv[2]
voice = os.environ.get("VOICE", "vi-VN-NamMinhNeural"); rate = os.environ.get("RATE", "-8%")
proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
F = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08"   # trim the edges only; keep pauses inside the line
async def main():
    dur = {}
    for l in lines:
        mp3 = f"{out}/{l['id']}.mp3"; wav = f"{out}/{l['id']}.wav"
        await edge_tts.Communicate(l.get("say", l["text"]), voice, rate=rate, proxy=proxy).save(mp3)
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",mp3,"-ar","24000","-ac","1","-af",f"{F},areverse,{F},areverse",wav],check=True)
        w = wave.open(wav); dur[l["id"]] = round(w.getnframes()/w.getframerate(), 3)
    json.dump(dur, open(f"{out}/dur.json","w"), indent=1); print(dur)
asyncio.run(main())
