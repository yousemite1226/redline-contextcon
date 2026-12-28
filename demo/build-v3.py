#!/usr/bin/env python3
# REDLINE demo v3: 11 slides, ~3:30. To swap in a real Meko console
# screenshot later: replace slide 9's image in presentation-v3.html,
# re-render slides-v3/slide-9.png, rerun this script.
import subprocess, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))

slides = [
 (16, ["REDLINE — the contest agents that remember every trap.",
       "Four agents, one shared Meko datapack, live on Meko Cloud."]),
 (20, ["Every night, 14 contest pages. The naive pipeline stuffs everything",
       "into every agent's prompt: 929,976 tokens, zero lessons shared."]),
 (20, ["The traps are single clauses: a fee, a wallet, your chat transcripts,",
       "a rights grab. The rulebook is retrievable datapack knowledge."]),
 (20, ["Scout, Auditor, Economist, Reviewer hand off through one datapack.",
       "Every decision cites its clause. Missing facts become ASK."]),
 (20, ["Same decisions, same 100 percent accuracy —",
       "97.2 percent fewer context tokens. Raw results in the repo."]),
 (20, ["A trap the rulebook doesn't know gets missed once, written to memory,",
       "promoted to shared knowledge — caught by a brand-new agent."]),
 (22, ["This ran live on Meko Cloud: five memories added and promoted,",
       "the lesson recalled by context_search, benchmark stored."]),
 (18, ["The app judges open: fixture mode, clearly labelled,",
       "no account needed to replay every decision."]),
 (20, ["Not a mock: the raw live-run log ships in the repo,",
       "and the console shows 7 memories, 5 collective, 1 artifact."]),
 (18, ["Conversations, memory, learning, knowledge, artifacts, traces —",
       "every part of the datapack is doing a job."]),
 (20, ["Stated plainly: deterministic agents, synthetic data, estimated tokens.",
       "REDLINE — a trap learned once is never fallen for again."]),
]

def ts(s):
    h=int(s//3600); m=int(s%3600//60); sec=s%60
    return f"{h}:{m:02d}:{sec:05.2f}"

events=[]; t=0
for dur,caps in slides:
    # split by caption length so longer lines get more reading time
    weights=[max(len(c),30) for c in caps]; total=sum(weights); cur=t
    for c,w in zip(caps,weights):
        d=dur*w/total
        events.append(f"Dialogue: 0,{ts(cur)},{ts(cur+d-0.15)},Cap,,0,0,0,,{c}")
        cur+=d
    t+=dur
ass="""[Script Info]
Title: REDLINE demo v3 captions
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Noto Sans,46,&H00FFFFFF,&H000000FF,&H00000000,&HA0000000,-1,0,0,0,100,100,0,0,3,2,0,2,120,120,44,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""+"\n".join(events)+"\n"
open("captions-v3.ass","w").write(ass)
print("total seconds",t)

n=len(slides)
inputs=[]; filters=[]
for i,(dur,_) in enumerate(slides,1):
    inputs += ["-loop","1","-t",str(dur),"-i",f"slides-v3/slide-{i}.png"]
    filters.append(f"[{i-1}:v]fps=30,format=yuv420p,fade=t=in:st=0:d=0.4,fade=t=out:st={dur-0.4}:d=0.4[v{i}]")
filters.append("".join(f"[v{i}]" for i in range(1,n+1))+f"concat=n={n}:v=1:a=0[cat]")
filters.append("[cat]subtitles=captions-v3.ass[vout]")
cmd=["ffmpeg","-y"]+inputs+["-f","lavfi","-t",str(t),"-i","anullsrc=r=48000:cl=stereo",
 "-filter_complex",";".join(filters),"-map","[vout]","-map",f"{n}:a",
 "-c:v","libx264","-preset","medium","-crf","20","-r","30","-c:a","aac","-b:a","64k",
 "-movflags","+faststart","redline-demo-v3.mp4"]
subprocess.run(cmd,check=True)
print("done")
