"""Original 120 BPM cue. Synths, drums and UI sounds generated from scratch."""
import wave
import numpy as np
sr = 44100
mix = np.zeros((102 * sr, 2), np.float32)
rng = np.random.default_rng(34)
tau = 2 * np.pi
sin = np.sin

def place(start, signal, pan=0):
    i = round(start*sr)
    buf = mix[i:i+len(signal)]
    buf += signal[:len(buf), None] * np.sqrt([1-pan, 1+pan])

def time(n):
    return np.arange(round(sr*n))/sr

def note(start, pitch, length, volume, pan=0, kind="keys"):
    t = time(length)
    f = tau * 440 * 2**((pitch-69)/12)
    x = t*f
    if kind == "pad":
        tone=(sin(x)+sin(1.003*x)+.35*sin(2*x))/2 * np.minimum(1,t/.28)*np.minimum(1,(length-t)/.73)
    elif kind == "bass":
        tone = (sin(x)+.26*sin(2*x)+.11*sin(3*x))*np.exp(-1.4*t)*np.minimum(1,t*50)
    else:
        tone = sin(x+.88*np.exp(-12*t)*sin(2*x))+.14*sin(2.004*x)
        tone *= np.exp((-3 if kind=="keys" else -6)*t)*np.minimum(1,t*200)
    place(start,volume*tone*np.minimum(1,(length-t)*25),pan)

def ping(at, n, volume=.13):
    for delay,level,pan in [(0,1,-.18),(.375,.26,.6),(.75,.12,-.6)]:
        note(at+delay,n,1.0,volume*level,pan,"bell")

def noise(at, length, volume, pan=0, rise=False):
    t=time(length)
    h=rng.normal(0,1,len(t)+1)
    env=np.exp(-6*(length-t if rise else t)/length)
    place(at,np.diff(h)*env*volume,pan)

def kick(at):
    t=time(.46)
    place(at,.5*sin(tau*(53*t+3.4*(1-np.exp(-t*33))))*np.exp(-9*t))
    noise(at,.019,.032)

def clap(at):
    t=time(.16)
    place(at,.12*sin(tau*188*t)*np.exp(-30*t))
    for off in [0,.011,.021]:
        noise(at+off,.16,.046,off*42-.45)

# Clock ticks, keyboard, and an unresolved opening chord
for i in range(15):
    noise(i/2,.045,.058,(-1)**i*.25)
    note(i/2,84-i%2*7,.06,.055,kind="bell")
for n in [38,57,60,64]: note(0,n,7.9,.058,kind='pad')
for t in [1,1.13,1.22,1.39,1.49,3.7,4.05,4.2,6.1,6.22]:
    noise(t,.06,.071,-.3)
    note(t,53,.047,.055)
for transition in [8,12,20,24,29.5,36,45,60,72,78,88,96]:
    noise(transition-.55,.55,.029,.1,True)
    noise(transition,.55,.024,-.1)

# Warm electric keys, syncopated bass and a repeating three-note signal
harmony=[(38,[53,57,60,64]),(34,[53,57,60,62]),(41,[53,57,60,67]),(36,[52,55,60,62])]
for position in range(44):
    at=8+2*position
    # A six-bar interlude, resolving back to the session picker.
    bar=position if at<36 else position-6
    root,keys=harmony[bar%4]
    sparse=at<12 or at in [30,32,34,50,52,78,80,94]
    for j,key in enumerate(keys):
        note(at+j*.016,key,2.54,.043,(j-1.5)*.36,'pad')
        for off in [0, .76, 1.5] if not sparse else [0]:
            note(at+off+j*.009,key,1.37,.074 if off==0 else .044,(j-1.5)*.28)
    if not sparse:
        for off in [0,.88,1.5] if bar%2 else [0,.75,1.26]:
            kick(at+off)
            note(at+off+.035,root,.42,.19,kind='bass')
        for off in [.5,1.5]: clap(at+off)
        for step in range(8):
            noise(at+step*.25+.01*(step%2),.12 if step%2 else .06,.015 if step%2 else .006,(-1)**step*.42)
    if 30<=at<36: continue
    if bar%4 in (0,2) or 60<=at<72:
        for off,k in zip([0,.38,.76,1.26],([2,3,1,0] if bar%4==0 else [1,2,3,2])):
            ping(at+off,keys[k]+12,.085)
    elif bar%4==3:
        for off,k in [(.74,2),(1,3),(1.5,1)]: ping(at+off,keys[k]+12,.086)
# Let a soft electric piano answer the voice at the end of each phrase.
for start,melody in [(10,[69,72,74]),(18,[67,69,65]),(26,[69,72,76]), (38,[69,72,76]),
                     (48,[67,69,72]),(62,[72,69,67]),(70,[69,72,74]),
                     (76,[69,67,65]),(86,[65,67,69]),(94,[72,69,65])]:
    for i,pitch in enumerate(melody):
        beat=start+[0,.75,1.25][i]
        note(beat,pitch,1.45,.084,-.23)
        note(beat+.375,pitch,1,.025,.39)

# Soft motor sound for the two 120 ms pulses of each stage-one wake cycle.
for at in [32.4,33.12,34.19,34.91]:
    t=time(.12)
    place(at,.21*(sin(tau*151*t)+.31*sin(tau*302*t))*sin(np.pi*t/.12)**.7)
for moment in [8,20,26.68,35.35,53,69,81,88,96]:
    ping(moment,81,.127)
    ping(moment+.185,86,.117)
for j,key in enumerate([41,53,57,60,64,67]):
    note(96+.045*j,key,5.95-.05*j,.09,(j-3)*.22,'pad')
    note(96+.045*j,key,3,.093)
ping(98,79)
ping(98.375,81)
ping(98.75,84)
mix[-2*sr:]*=np.linspace(1,0,2*sr)[:,None]
with wave.open('public/score.wav','wb') as audio:
    audio.setparams((2,2,sr,0,'NONE',''))
    audio.writeframes((np.tanh(mix*1.48)*28700).astype('<i2').tobytes())
