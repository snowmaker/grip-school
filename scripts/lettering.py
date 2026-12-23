"""Build the two original alphabets for Grip School.

Use Python with fonttools, brotli and shapely. The source strokes use a baseline
at y=0 and 100 units per em. The ordinary HTML build reads prebuilt WOFF2 files.
"""
from pathlib import Path
import math,random,sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.basePen import BasePen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from shapely.geometry import LineString,Polygon,box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
root=Path(__file__).resolve().parent.parent
class Samples(BasePen):
    def __init__(self):
        super().__init__(None)
        self.lines=[]
    def _moveTo(self,p):
        self.lines.append([p])
    def _lineTo(self,p):
        self.lines[-1].append(p)
    def _curveToOne(self,b,c,d):
        a=self.lines[-1][-1]
        for j in range(1,15):
            t=j/14
            self._lineTo(tuple((1-t)**3*a[k]+3*(1-t)**2*t*b[k]+3*(1-t)*t*t*c[k]+t**3*d[k] for k in [0,1]))
    def _closePath(self):
        self._lineTo(self.lines[-1][0])
hand={
'A':'M0 0 Q13 37 32 74 Q38 61 50 -1 M7 26 Q23 30 47 28',
'B':'M6 -1 L8 70 M2 65 C47 86 57 52 15 38 C64 50 52 0 2 2',
'C':'M48 60 C45 83 5 69 3 29 C1 -4 28 -9 48 12',
'D':'M5 0 Q7 29 6 67 M0 68 C59 81 73 11 4 1',
'E':'M46 69 L7 68 L5 0 Q21 3 44 2 M6 36 L36 38',
'F':'M47 71 Q27 72 7 68 L4 -1 M6 36 L36 38',
'G':'M51 60 C42 83 4 68 3 24 C1 -12 40 -3 49 24 L49 5 M28 29 L55 31',
'H':'M7 69 L4 0 M53 71 L49 -1 M1 36 Q31 37 55 39',
'I':'M6 69 L39 71 M23 70 L20 1 M1 1 L40 3',
'J':'M15 70 L48 72 M39 69 C40 16 38 -1 18 1 Q3 1 1 16',
'K':'M7 69 L4 1 M51 71 Q20 42 7 34 M19 41 Q27 29 52 1',
'L':'M8 71 L4 1 Q29 3 46 3',
'M':'M2 0 L9 70 Q16 57 31 24 Q43 45 59 71 L62 0',
'N':'M4 0 Q5 40 9 69 L49 0 Q51 42 55 73',
'O':'M30 69 C5 68 -10 4 22 1 C55 -3 70 71 28 69',
'P':'M5 0 L7 69 M2 65 C64 89 58 29 9 33',
'Q':'M29 71 C-2 68 -7 0 23 0 C58 0 68 73 26 70 M31 19 Q40 6 60 -7',
'R':'M4 0 L7 69 M2 65 C65 89 53 29 8 34 M21 35 C34 20 37 5 52 0',
'S':'M47 60 C34 87 -13 55 18 40 C84 16 28 -15 2 10',
'T':'M0 68 Q25 72 56 71 M28 68 Q25 32 25 -2',
'U':'M7 71 C1 23 -3 0 21 0 C47 0 47 32 52 72',
'V':'M4 70 Q10 25 19 0 L54 72',
'W':'M3 70 L13 0 Q25 20 37 55 Q38 29 48 0 Q59 26 73 73',
'X':'M5 68 Q25 35 49 0 M51 72 Q31 45 0 0',
'Y':'M3 69 Q11 53 23 33 L55 71 M23 33 L21 0',
'Z':'M6 68 L49 70 Q9 13 2 2 L48 4',
'a':'M38 38 C35 55 4 46 4 13 C4 -13 34 5 39 43 Q33 1 44 2',
'b':'M5 0 Q6 48 12 74 M7 22 C22 57 45 53 42 30 Q38 1 7 2',
'c':'M38 35 C37 55 6 45 4 19 Q2 -11 39 8',
'd':'M40 37 C31 56 5 41 4 14 C3 -8 28 -4 38 34 M46 74 Q36 14 38 0',
'e':'M6 22 C45 26 42 52 23 44 C3 38 -5 2 17 1 Q28 0 40 9',
'f':'M7 -21 Q11 12 17 49 C21 80 36 78 40 67 M0 42 L35 44',
'g':'M39 39 C24 58 5 35 4 14 C3 -9 32 1 40 39 C34 -2 34 -34 9 -24 Q3 -22 2 -16',
'h':'M4 0 L11 74 M5 18 C26 58 43 54 38 29 Q33 -3 44 3',
'i':'M8 44 Q4 15 6 1 M11 65 L11 62',
'j':'M18 46 Q18 -35 -7 -22 M21 65 L21 62',
'k':'M4 1 Q6 35 11 75 M38 46 L6 18 M20 29 Q26 11 44 0',
'l':'M11 74 Q-1 4 10 0',
'm':'M6 43 L4 1 C9 32 33 65 32 35 L29 3 C39 40 60 60 58 31 Q54 0 62 2',
'n':'M5 44 L4 1 Q33 70 38 33 Q34 0 43 2',
'o':'M23 45 C5 45 -6 2 16 1 C39 -2 54 48 21 45',
'p':'M9 43 L3 -25 M8 25 C24 53 46 52 41 25 Q34 -3 9 4',
'q':'M41 38 C21 62 -5 20 7 4 Q22 -9 40 31 M43 45 Q33 -7 35 -23',
'r':'M7 44 Q6 23 4 1 C10 30 20 48 35 43',
's':'M35 38 C29 53 2 41 11 29 C18 24 38 21 31 9 Q24 -4 2 5',
't':'M18 65 Q0 -14 29 5 M1 41 L34 44',
'u':'M7 45 C-3 -11 17 -11 36 29 M39 46 Q33 1 41 1',
'v':'M4 44 Q9 6 15 1 Q33 25 41 47',
'w':'M4 46 Q3 17 11 1 L33 40 Q32 8 42 0 Q54 16 65 46',
'x':'M5 42 Q26 11 39 0 M39 46 Q19 24 0 0',
'y':'M5 45 Q2 -31 40 40 M41 44 C32 1 35 -29 4 -23',
'z':'M7 43 L39 44 Q15 17 2 0 L36 4',
'0':'M24 69 C0 66 -6 1 18 1 C45 0 53 74 21 69 M11 19 L33 51',
'1':'M2 51 Q14 59 23 69 L19 1 M4 1 L35 2',
'2':'M2 53 C10 78 46 78 42 54 Q38 33 2 0 L47 3',
'3':'M4 62 C40 86 58 54 17 38 C76 42 36 -20 2 7',
'4':'M31 72 L1 22 L50 24 M39 51 L36 -1',
'5':'M43 69 L12 67 L7 37 C57 57 53 -16 2 5',
'6':'M42 70 Q7 60 5 24 C2 -13 42 -1 42 21 C44 48 14 40 6 23',
'7':'M2 68 L49 70 Q31 41 14 1 M15 32 L41 34',
'8':'M24 37 C-6 51 9 72 27 70 C46 68 48 50 24 37 C-3 23 -5 -4 24 1 C51 6 39 28 24 37',
'9':'M38 46 C45 82 9 74 5 51 C0 22 36 33 40 61 Q39 23 12 -1',
'.':'M7 2 L7 4',',':'M9 5 L3 -9',':':'M6 4 L6 6 M8 35 L8 37',
"'":'M9 72 L6 55','!':'M10 69 L7 22 M5 4 L5 2','?':'M4 53 C6 77 44 77 41 54 C38 36 19 42 20 21 M19 4 L19 2',
'-':'M4 24 L31 26','–':'M3 25 L55 27','—':'M5 25 L79 27','·':'M7 27 L7 29','/':'M1 -7 L33 75',
'+':'M1 29 L44 31 M23 53 L22 7','=':'M2 38 L43 39 M2 23 L41 24','(':'M19 73 Q-11 33 12 -11',')':'M7 72 Q28 40 2 -10',
'%':'M3 1 L60 70 M17 67 C4 67 -1 42 11 42 C24 42 29 67 16 67 M48 28 C36 28 33 1 46 1 C60 1 62 28 48 28',
'&':'M51 2 C16 30 5 67 27 69 C52 73 40 43 15 33 C-15 16 8 -14 32 8 L53 35',
'#':'M4 42 L52 44 M1 22 L50 23 M22 66 L12 0 M41 66 L31 0',
'°':'M16 72 C2 74 0 53 13 52 C31 51 31 73 16 72',
'“':'M9 68 L5 58 M22 68 L18 58','”':'M9 68 L5 58 M22 68 L18 58',
'✓':'M3 26 L17 9 Q31 37 56 62','×':'M4 42 L35 9 M4 8 L36 41'
}
hand['’']=hand['‘']=hand["'"]
hand['−']=hand['-']

def stroke(lines,letter,penWidth=4.45,handwritten=True):
    shape=[]
    seed=random.Random(ord(letter)+118)
    drift=seed.uniform(-1,1) if handwritten else 0
    for i,pts in enumerate(lines):
        width=penWidth*(seed.uniform(.94,1.08) if handwritten else 1)
        xy=[]
        for x,y in pts:
            if handwritten:
                xy.append((x+.144*y+math.sin((x+y)*.097+i)*.42,y+drift+math.sin(y*.135+i)*.21))
            else:
                xy.append((x,y))
        path=LineString(xy)
        shape.append(path.buffer(width/2,quad_segs=4,join_style=1 if handwritten else 2,cap_style=1 if handwritten else 2,mitre_limit=1.92))
    return unary_union(shape).simplify(.081)
def build(name,designs,out,penWidth,script=False):
    fb=FontBuilder(1000,isTTF=True)
    def key(c):
        return 'uni%04X'%ord(c)
    glyphs={'.notdef':TTGlyphPen(None).glyph(),'space':TTGlyphPen(None).glyph()}
    metrics={'.notdef':(500,0),'space':(256 if script else 242,0)}
    charmap={32:'space',160:'space'}
    for letter,spec in designs.items():
        path=Samples()
        if isinstance(spec,str):
            parse_path(spec,path)
            shape=stroke(path.lines,letter,penWidth,script)
        else:shape=spec
        minX,minY,maxX,maxY=shape.bounds
        pad=(4 if letter not in 'il.·' else 6) if script else 4
        advance=maxX-minX+pad*2
        p=TTGlyphPen(None)
        for contour in ([shape] if shape.geom_type=='Polygon' else shape.geoms):
            c=orient(contour,sign=-1.0)
            for ring in [c.exterior,*c.interiors]:
                chain=[]
                for x,y in list(ring.coords)[:-1]:
                    xy=(round((x-minX+pad)*10),round(y*10))
                    if not chain or xy!=chain[-1]:chain.append(xy)
                if len(chain)<3:continue
                p.moveTo(chain[0])
                for point in chain[1:]:p.lineTo(point)
                p.closePath()
        glyphs[key(letter)]=p.glyph()
        metrics[key(letter)]=(round(advance*10),round(pad*10))
        charmap[ord(letter)]=key(letter)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(charmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    ascent,descent=(840,-310) if script else (850,-150)
    fb.setupHorizontalHeader(ascent=ascent,descent=descent)
    fb.setupNameTable(dict(familyName=name,styleName='Regular',uniqueFontIdentifier='Grip School '+name,fullName=name,psName=name.replace(' ',''),copyright='Grip School. Original lettering drawn in code for Car 27.'))
    fb.setupOS2(sTypoAscender=ascent,sTypoDescender=descent,usWinAscent=ascent,usWinDescent=-descent)
    fb.setupPost()
    fb.font.recalcTimestamp=False
    fb.font['head'].created=fb.font['head'].modified=3859574400
    fb.font.save(root/'work'/(out+'.ttf'))
    fb.font.flavor='woff2'
    fb.font.save(root/'data'/(out+'.woff2'))
    print(name,len(glyphs),'glyphs,',(root/'data'/(out+'.woff2')).stat().st_size,'bytes')

build('Conductor Notes',hand,'notes',5.07,True)
# A compact slab face for rollsigns and painted numbers.
def piece(st,w=14):
    path=Samples()
    parse_path(st,path)
    return stroke(path.lines,'A',w,False)
def join(*shapes):
    return unary_union(shapes)
def stem(x=0,feet=True,cap=True):
    return join(box(x,0,x+15,77),box(x-5,0,x+20,10) if feet else box(x,0,x+15,10),box(x-5,67,x+20,77) if cap else box(x,67,x+15,77))
def bowl(x,y,w,h,rad,thick=0):
    return box(x+rad,y+rad,x+w-rad,y+h-rad).buffer(rad,quad_segs=8)
def cut(whole,*holes):return whole.difference(join(*holes))
outer=bowl(0,-1,55,79,18)
inner=bowl(15,11,25,55,9)
roundO=cut(outer,inner)
upper=cut(bowl(0,32,52,45,15),bowl(10,44,27,21,6))
u_cap=box(0,65,50,77)
u_low=box(0,0,50,12)
C=cut(roundO,box(35,26,60,51))
P=join(stem(),upper)
R=join(P,piece("M27 38 L46 4",15),box(34,0,57,10))
E=join(stem(),u_cap,box(38,55,50,76),box(3,33,41,45),u_low,box(38,1,50,22))
D=join(stem(),cut(bowl(0,0,54,77,17),bowl(7,12,32,53,9)))
sign={
 'A':join(piece("M6 4 L22 70 L31 70 L47 4",14),box(11,23,41,34),box(-4,0,18,10),box(34,0,56,10)),
 'B':join(stem(),upper,cut(bowl(0,0,54,44,15),bowl(12,12,27,20,6))),
 'C':join(C,box(42,51,55,70),box(42,7,55,26)),
 'D':D,'E':E,'F':join(stem(),u_cap,box(38,55,50,76),box(3,33,41,45)),
 'G':join(cut(roundO,box(32,30,60,51)),box(28,30,55,41),box(42,0,55,24)),
 'H':join(stem(),stem(41),box(9,33,49,45)),
 'I':join(stem(0),box(-7,0,22,11),box(-7,66,22,77)),
 'J':join(cut(roundO,box(-1,24,36,80),box(25,49,56,80)),box(39,23,55,77),box(30,66,60,77)),
 'K':join(stem(),piece("M11 23 L45 71",14),piece("M23 44 L48 5",14),box(31,67,55,77),box(34,0,57,10)),
 'L':join(stem(),u_low,box(38,1,50,24)),
 'M':join(stem(),stem(57),piece("M8 72 L34 21 L38 21 L63 72",12)),
 'N':join(stem(),stem(42),piece("M10 73 L47 4",13)),
 'O':roundO,'P':P,'Q':join(roundO,piece("M29 17 L55 -5",10)),'R':R,
 'S':join(piece("M46 54 L46 58 Q46 71 27 71 Q8 71 8 58 Q8 47 28 40 Q47 34 47 18 Q47 6 27 6 Q7 6 7 17 L7 24",14),box(40,54,53,71),box(0,6,13,23)),
 'T':join(stem(20),box(0,65,55,77),box(0,52,11,71),box(44,52,55,71)),
 'U':join(cut(roundO,box(-2,43,59,80)),box(0,26,15,77),box(40,29,55,77),box(-5,67,20,77),box(35,67,60,77)),
 'V':join(piece("M5 72 L22 7 L31 7 L47 72",14),box(-5,67,19,77),box(33,67,57,77)),
 'W':join(piece("M5 73 L18 7 L24 7 L39 57 L54 7 L60 7 L73 73",13),box(-5,67,17,77),box(61,67,83,77)),
 'X':join(piece("M5 71 L49 5 M50 72 L5 5",14),box(-5,67,17,77),box(36,67,58,77),box(-5,0,17,10),box(36,0,58,10)),
 'Y':join(piece("M6 71 L28 36 L50 71 M28 40 L28 1",15),box(-5,67,18,77),box(37,67,60,77),box(15,0,41,10)),
 'Z':join(piece("M6 4 L46 73",14),u_cap,u_low,box(0,56,12,70),box(38,7,50,21)),
 '0':roundO,'1':join(stem(15),piece("M1 58 L19 72",13),box(2,0,43,11)),
 '2':join(piece("M7 51 Q5 71 26 71 Q47 71 47 55 Q48 44 26 31 Q7 19 7 6",14),box(0,0,54,13),box(42,7,54,22)),
 '3':piece("M7 55 Q7 71 26 71 Q46 72 46 55 Q46 40 26 40 L16 40 L26 39 Q47 38 47 22 Q47 6 26 6 Q7 6 7 23",14),
 '4':join(piece("M41 2 L41 70 L34 70 L6 26 L57 26",14),box(28,0,54,10)),
 '5':piece("M51 70 L10 70 L9 41 Q47 56 47 25 Q47 6 26 6 Q7 6 7 22",14),
 '6':join(cut(roundO,box(30,20,60,54)),cut(bowl(2,-1,53,46,16),bowl(14,11,26,22,6))),
 '7':piece("M2 70 L49 70 L17 1",14),
 '8':join(cut(bowl(2,33,51,45,17),bowl(16,45,23,21,6)),cut(bowl(0,-1,55,46,16),bowl(15,11,25,22,6))),
 '9':join(cut(roundO,box(-3,22,21,54)),cut(bowl(0,32,52,46,16),bowl(14,44,26,22,6))),
 '&':piece("M55 2 C36 22 10 40 10 58 Q10 71 24 71 Q42 71 38 57 C35 41 6 38 7 20 Q7 6 24 6 Q42 6 53 41",12),
 '.':box(0,0,14,14),'-':box(0,29,33,41),'–':box(0,29,44,41),'—':box(0,29,66,41),
 '/':piece("M3 -4 L32 79",10),'+':join(box(1,30,48,41),box(19,12,30,59)),':':join(box(0,0,14,14),box(0,35,14,49)),
 '·':bowl(0,29,13,13,6),'•':bowl(0,26,20,20,9),'!':join(box(0,0,14,14),box(0,22,14,77)),"'":box(0,55,12,77),
}
smallRing=cut(bowl(0,0,25,32,11),bowl(8,7,9,18,4))
from shapely.affinity import translate
sign['%']=join(translate(smallRing,0,45),translate(smallRing,36,0),piece("M6 4 L54 73",8))
sign['<']=piece('M42 65 L6 39 L42 13',11)
sign['>']=piece('M6 65 L42 39 L6 13',11)
sign['−']=sign['-']
sign['’']=sign["'"]
# A single cable-car pictogram for machines without a system emoji font.
# The actual text remains U+1F68B on the clipboard.
from shapely.geometry import Point
shell=join(box(6,10,98,64),box(0,57,104,67),box(19,67,85,75),box(1,11,103,21))
shell=cut(shell,*[box(14+i*21,32,28+i*21,57) for i in range(4)])
sign['🚋']=join(shell,Point(26,7).buffer(11),Point(78,7).buffer(11))
build('Hyde Slab',sign,'sign',14)
