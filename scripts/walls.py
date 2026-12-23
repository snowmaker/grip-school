"""Four wrapping PBR materials for the street frontages.
RG contains tangent-space X/Y, B albedo and A mortar / paint weathering.
Height fields are millimetres. The brushwork and cut courses use local
measurements in metres that match the texture pitches in src/walls.js.
"""
from pathlib import Path
import numpy as np
from PIL import Image

N = 1024
rng = np.random.default_rng(324105)
store = Path('work/surfaces')
store.mkdir(exist_ok=True,parents=True)
y,x = np.indices((N,N),dtype=np.float32)
def tile(w,h=None):
    if h is None:h=w
    a=rng.standard_normal((h,w),dtype=np.float32)
    t=Image.fromarray(np.pad(a,2,mode='wrap'))
    return np.asarray(t.resize((N,N),Image.Resampling.BICUBIC,box=(2,2,w+2,h+2)))
def step(a,b,c):
    t=np.clip((c-a)/(b-a),0,1)
    return t*t*(3-2*t)
def u8(x):
    return np.clip(x+.5,0,255).astype(np.uint8)
panels=[]
def output(tag,w,h,height,light,wash,tint):
    dx=(np.roll(height,1,1)-np.roll(height,-1,1))*(N/(w*2000))
    dy=(np.roll(height,1,0)-np.roll(height,-1,0))*(N/(h*2000))
    mag=np.sqrt(1+dx**2+dy**2)
    normal=u8(np.stack([127.5+dx*127.5/mag,127.5+dy*127.5/mag,light,wash],axis=2))
    normal.tofile(store/(tag+'.raw'))
    # Uniform preview light at a low angle.
    lit=.45+.56*np.maximum(0,(.67+dx*.56+dy*.49)/mag)
    color=light[:,:,None]*np.asarray(tint,dtype=np.float32)
    soft=np.clip(wash[:,:,None]/255,0,1)
    color+=(np.array([207.,200.,181.])-color)*soft
    preview=u8((color*lit[:,:,None]))
    image=Image.fromarray(preview[::-1].copy())
    panels.append(image.resize((560,560),Image.Resampling.LANCZOS))
    print(tag,w,h,round(float(mag.max()),3),round(float(light.mean()),1))
def stonework(clay):
    # Each stretcher has its own colour, sanding pressure and chipped lip.
    columns,rows=(16,40) if clay else (4,8)
    sx,sy=N/columns,N/rows
    large=tile(8);chip=tile(64);pock=tile(266)
    grit=tile(N);sand=tile(571)
    wobble=.67*chip+.19*pock+.04*grit
    u=y+.45*tile(9)+wobble*(.63 if clay else .37)
    row=np.floor(u/sy).astype(int)
    v=x+row*(sx/2)+tile(28)*.76+tile(430)*.168
    col=np.floor(v/sx).astype(int)
    idx=(row%rows,col%columns)
    def block():return rng.standard_normal((rows,columns),dtype=np.float32)[idx]
    a=(.5-np.abs((u/sy)%1-.5))*sy
    b=(.5-np.abs((v/sx)%1-.5))*sx
    joint=1.24+.18*block() if clay else 1.43+.22*block()
    fault=step(1.4,2.5,pock)*1.42+step(1.33,2.55,chip)*1.73
    edge=(a+b-np.sqrt((a-b)**2+5))*.5-joint-fault*.67
    brick=step(-.3,1.43,edge)
    bevel=step(-1.4,1.91,edge)
    body=tile(114,36)+.57*tile(197,323)
    centre=step(0,9,a)*step(0,8,b)
    void=step(1.92,2.78,sand+.38*pock)
    height=(bevel*(4.25+block()*.733) + chip*.292 + brick*body*.314+
            pock*.19 + sand*.188 + grit*.13 - fault*.621-void*1.625)
    grime=tile(76,4)*.96+large
    lum=block()*(17.1 if clay else 7.7)+chip*3.83+grime*2.44
    lum+=(grit*4.38+body*3.16+sand*5.04-void*35.3-pock*3.66)
    if clay:
        lum+=193+centre*8.1
        tint=(1.,.611,.454)
    else:
        lum+=224+centre*3.3
        tint=(1.,.931,.824)
    lum-=step(.92,.09,bevel)*(52 if clay else 81)
    wash=np.clip((1-brick)*(.52 if clay else .328)+step(1.68,2.94,grime)*.18,0,1)
    lum+=step(1.192,2.81,tile(24))*(7 if clay else 4)
    output('redbrick' if clay else 'ashlar',3.52,3.2,height,lum,wash*255,tint)
def plaster():
    grit=tile(996);sand=tile(654);pock=tile(257);body=tile(80)
    clouds=tile(8);dust=tile(53,5);repair=tile(4)
    trowel=step(.22,.714,body+.384*tile(38,88)+.475*tile(157))
    pores=step(1.83,2.83,sand+.34*pock)
    age=step(.8,2.96,repair*.38+clouds+dust*.42)
    height=.32*sand+.22*grit+.236*body+.55*pock+.9*clouds+1.25*trowel-pores*1.43
    value=231+grit*4.61+sand*3.82+body*2.9+pock*4.2-22*age-dust*3.635-pores*25.81
    output('plaster',2.56,2.56,height,value,age*44,(1.,.897,.739))
def siding():
    lines=20
    thickness=N/lines
    cloud=tile(9);pane=tile(16,70);grain=tile(8,816);rays=tile(38,910)
    grain2=tile(54,398);thin=tile(981);spray=tile(456)
    u=(y+tile(5,24)*.253+thin*.024+pane*.053)/thickness
    line=np.floor(u).astype(int)%lines
    board=rng.standard_normal(lines,dtype=np.float32)[line]
    depth=u%1
    bevel=step(0,.054,depth)
    growth=grain*.65+rays*.526+thin*.48+grain2*.416
    wear=step(1.456,2.866,growth+.83*pane)*step(.54,.94,tile(35))
    height=14.1*(1-depth)*bevel+growth*.179+.175*spray+grain2*.137+board*.175-.412*wear
    # Recessed circular nail heads, alternating which side catches the sun.
    strike=(x+line*5.21)%128
    nail=np.hypot(strike-62,(depth-.27)*thickness)
    cup=step(2.22,1.48,nail)
    head=step(1.38,1.04,nail)
    height+=head*1.71-cup*1.91
    value=233+board*4.43+growth*4.83+grain2*2.62+cloud*3.14+spray*2.3-22*wear
    value-=91*step(.94,1.016,depth)+step(.041,0,depth)*43
    value+=head*39-cup*54
    output('siding',3.584,2.86,height,value,wear*117,(.651,.822,.782))
stonework(True);stonework(False);plaster();siding()
proof=Image.new('RGB',(1120,1120))
for i,panel in enumerate(panels):proof.paste(panel,(560*(i%2),560*(i//2)))
proof.save(store/'walls.jpg',quality=95)
