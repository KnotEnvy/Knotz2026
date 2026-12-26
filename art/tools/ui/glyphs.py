"""Glyph drawings for the three faces. Text: key, top row in the cell, rows. Cell rows: 1 ascender, 2 cap line, 3 x line, 7 baseline, 8-9 descender."""
import numpy as np

TEXT = r"""
A 2 .XXX.|X...X|X...X|XXXXX|X...X|X...X
B 2 XXXX.|X...X|XXXX.|X...X|X...X|XXXX.
C 2 .XXX.|X...X|X....|X....|X...X|.XXX.
D 2 XXXX.|X...X|X...X|X...X|X...X|XXXX.
E 2 XXXX|X...|XXX.|X...|X...|XXXX
F 2 XXXX|X...|XXX.|X...|X...|X...
G 2 .XXX.|X....|X..XX|X...X|X...X|.XXX.
H 2 X...X|X...X|XXXXX|X...X|X...X|X...X
I 2 X|X|X|X|X|X
J 2 ...X|...X|...X|...X|X..X|.XX.
K 2 X..X|X.X.|XX..|X.X.|X..X|X..X
L 2 X...|X...|X...|X...|X...|XXXX
M 2 X...X|XX.XX|X.X.X|X.X.X|X...X|X...X
N 2 X...X|XX..X|X.X.X|X..XX|X...X|X...X
O 2 .XXX.|X...X|X...X|X...X|X...X|.XXX.
P 2 XXXX.|X...X|X...X|XXXX.|X....|X....
Q 2 .XXX.|X...X|X...X|X.X.X|X..X.|.XX.X
R 2 XXXX.|X...X|X...X|XXXX.|X..X.|X...X
S 2 .XXXX|X....|.XXX.|....X|....X|XXXX.
T 2 XXXXX|..X..|..X..|..X..|..X..|..X..
U 2 X...X|X...X|X...X|X...X|X...X|.XXX.
V 2 X...X|X...X|X...X|.X.X.|.X.X.|..X..
W 2 X...X|X...X|X.X.X|X.X.X|XX.XX|X...X
X 2 X...X|.X.X.|..X..|..X..|.X.X.|X...X
Y 2 X...X|.X.X.|..X..|..X..|..X..|..X..
Z 2 XXXXX|....X|...X.|..X..|.X...|XXXXX
a 3 .XX.|...X|.XXX|X..X|.XXX
b 1 X...|X...|XXX.|X..X|X..X|X..X|XXX.
c 3 .XXX|X...|X...|X...|.XXX
d 1 ...X|...X|.XXX|X..X|X..X|X..X|.XXX
e 3 .XX.|X..X|XXXX|X...|.XXX
f 1 .XX|X..|XXX|X..|X..|X..|X..
g 3 .XXX|X..X|X..X|X..X|.XXX|...X|.XX.
h 1 X...|X...|XXX.|X..X|X..X|X..X|X..X
i 1 X|.|X|X|X|X|X
j 1 .X|..|.X|.X|.X|.X|.X|.X|X.
k 1 X...|X...|X..X|X.X.|XX..|X.X.|X..X
l 1 X.|X.|X.|X.|X.|X.|.X
m 3 XXXX.|X.X.X|X.X.X|X.X.X|X.X.X
n 3 XXX.|X..X|X..X|X..X|X..X
o 3 .XX.|X..X|X..X|X..X|.XX.
p 3 XXX.|X..X|X..X|X..X|XXX.|X...|X...
q 3 .XXX|X..X|X..X|X..X|.XXX|...X|...X
r 3 X.X|XX.|X..|X..|X..
s 3 .XXX|X...|.XX.|...X|XXX.
t 2 .X.|XXX|.X.|.X.|.X.|..X
u 3 X..X|X..X|X..X|X..X|.XXX
v 3 X...X|X...X|.X.X.|.X.X.|..X..
w 3 X...X|X.X.X|X.X.X|X.X.X|.X.X.
x 3 X...X|.X.X.|..X..|.X.X.|X...X
y 3 X..X|X..X|X..X|X..X|.XXX|...X|.XX.
z 3 XXXX|...X|.XX.|X...|XXXX
0 2 .XX.|X..X|X..X|X..X|X..X|.XX.
1 2 ..X.|.XX.|..X.|..X.|..X.|.XXX
2 2 .XX.|X..X|...X|..X.|.X..|XXXX
3 2 XXX.|...X|.XX.|...X|...X|XXX.
4 2 ..X.|.XX.|X.X.|XXXX|..X.|..X.
5 2 XXXX|X...|XXX.|...X|...X|XXX.
6 2 .XX.|X...|XXX.|X..X|X..X|.XX.
7 2 XXXX|...X|..X.|..X.|.X..|.X..
8 2 .XX.|X..X|.XX.|X..X|X..X|.XX.
9 2 .XX.|X..X|X..X|.XXX|...X|.XX.
. 7 X
, 7 .X|X.
: 4 X|.|.|X
; 4 .X|..|..|.X|X.
! 2 X|X|X|X|.|X
? 2 .XX.|X..X|...X|..X.|....|..X.
' 2 X|X
" 2 X.X|X.X
- 5 XXX
u2013 5 XXXXX
u2014 5 XXXXXXX
_ 8 XXXX
/ 2 ..X|..X|.X.|.X.|X..|X..
\ 2 X..|X..|.X.|.X.|..X|..X
( 1 .X|X.|X.|X.|X.|X.|X.|.X
) 1 X.|.X|.X|.X|.X|.X|.X|X.
[ 1 XX|X.|X.|X.|X.|X.|X.|XX
] 1 XX|.X|.X|.X|.X|.X|.X|XX
+ 3 ..X..|..X..|XXXXX|..X..|..X..
= 4 XXXX|....|XXXX
* 2 X.X|.X.|X.X
# 2 .X.X.|XXXXX|.X.X.|.X.X.|XXXXX|.X.X.
% 2 X..X|..X.|..X.|.X..|.X..|X..X
& 2 .XX..|X..X.|.XX..|X..XX|X..X.|.XX.X
< 3 ..X|.X.|X..|.X.|..X
> 3 X..|.X.|..X|.X.|X..
u00d7 4 X.X|.X.|X.X
u00b7 5 X
u2026 7 X.X.X
u00b0 2 .X.|X.X|.X.
u2190 3 ..X....|.X.....|XXXXXXX|.X.....|..X....
u2192 3 ....X..|.....X.|XXXXXXX|.....X.|....X..
u2191 2 ..X..|.XXX.|X.X.X|..X..|..X..|..X..
u2193 2 ..X..|..X..|..X..|X.X.X|.XXX.|..X..
u25b6 2 X..|XX.|XXX|XXX|XX.|X..
u25c0 2 ..X|.XX|XXX|XXX|.XX|..X
u2605 2 ...X...|...X...|XXXXXXX|.XXXXX.|.XX.XX.|XX...XX
u2713 2 ....X|....X|...X.|X..X.|.XX..|.X...
u2715 3 X...X|.X.X.|..X..|.X.X.|X...X
"""

TINY = r"""
A .X.|X.X|XXX|X.X|X.X
B XX.|X.X|XX.|X.X|XX.
C .XX|X..|X..|X..|.XX
D XX.|X.X|X.X|X.X|XX.
E XXX|X..|XX.|X..|XXX
F XXX|X..|XX.|X..|X..
G .XX|X..|X.X|X.X|.XX
H X.X|X.X|XXX|X.X|X.X
I XXX|.X.|.X.|.X.|XXX
J ..X|..X|..X|X.X|.X.
K X.X|X.X|XX.|X.X|X.X
L X..|X..|X..|X..|XXX
M X...X|XX.XX|X.X.X|X...X|X...X
N X..X|XX.X|X.XX|X..X|X..X
O .X.|X.X|X.X|X.X|.X.
P XX.|X.X|XX.|X..|X..
Q .X.|X.X|X.X|XX.|.XX
R XX.|X.X|XX.|X.X|X.X
S .XX|X..|.X.|..X|XX.
T XXX|.X.|.X.|.X.|.X.
U X.X|X.X|X.X|X.X|XXX
V X.X|X.X|X.X|X.X|.X.
W X...X|X...X|X.X.X|XX.XX|X...X
X X.X|X.X|.X.|X.X|X.X
Y X.X|X.X|.X.|.X.|.X.
Z XXX|..X|.X.|X..|XXX
0 XXX|X.X|X.X|X.X|XXX
1 .X.|XX.|.X.|.X.|XXX
2 XX.|..X|.X.|X..|XXX
3 XX.|..X|.X.|..X|XX.
4 X.X|X.X|XXX|..X|..X
5 XXX|X..|XX.|..X|XX.
6 .XX|X..|XXX|X.X|XXX
7 XXX|..X|.X.|.X.|.X.
8 XXX|X.X|XXX|X.X|XXX
9 XXX|X.X|XXX|..X|XX.
^ .X.|XXX|.X.|.X.|.X.
v .X.|.X.|.X.|XXX|.X.
< ..X..|.X...|XXXXX|.X...|..X..
> ..X..|...X.|XXXXX|...X.|..X..
= ...|XXX|...|XXX|...
"""

NUMERAL = r"""
0 .XXXXX.|XX...XX|XX...XX|XX...XX|XX...XX|XX...XX|XX...XX|XX...XX|.XXXXX.
1 ..XXX..|.XXXX..|..XXX..|..XXX..|..XXX..|..XXX..|..XXX..|..XXX..|..XXX..
2 .XXXXX.|XX..XXX|....XXX|....XXX|...XXX.|..XXX..|.XXX...|XXX....|XXXXXXX
3 XXXXXX.|....XXX|....XXX|..XXXX.|....XXX|....XXX|....XXX|XX..XXX|.XXXXX.
4 XXX.XX.|XXX.XX.|XXX.XX.|XXX.XX.|XXX.XX.|XXXXXXX|....XX.|....XX.|....XX.
5 XXXXXXX|XXX....|XXX....|XXXXXX.|....XXX|....XXX|....XXX|XX..XXX|.XXXXX.
6 .XXXXX.|XXX..XX|XXX....|XXXXXX.|XXX..XX|XXX..XX|XXX..XX|XXX..XX|.XXXXX.
7 XXXXXXX|....XXX|....XXX|...XXX.|...XXX.|..XXX..|..XXX..|..XXX..|..XXX..
8 .XXXXX.|XXX..XX|XXX..XX|.XXXXX.|.XXXXX.|XXX..XX|XXX..XX|XXX..XX|.XXXXX.
9 .XXXXX.|XXX..XX|XXX..XX|XXX..XX|XXX..XX|.XXXXXX|....XXX|XX..XXX|.XXXXX.
. ..|..|..|..|..|..|..|XX|XX
, ...|...|...|...|...|...|.XX|.XX|XX.
: ..|..|XX|XX|..|..|XX|XX|..
u00d7 .....|.....|.....|X...X|.X.X.|..X..|.X.X.|X...X|.....
% XX...X|XX..X.|...XX.|...X..|..XX..|..X...|.XX...|.X..XX|X...XX
+ ......|......|..XX..|..XX..|XXXXXX|XXXXXX|..XX..|..XX..|......
- .....|.....|.....|.....|XXXXX|XXXXX|.....|.....|.....
/ ....XX|....XX|...XX.|...XX.|..XX..|..XX..|.XX...|.XX...|XX....
"""

DIGITS = {
    "2": "..XXXXX..|.XXXXXXX.|XX...XXXX|XX...XXXX|.....XXXX|.....XXXX|....XXXX.|...XXXX..|..XXXX...|.XXXX....|XXXX.....|XXXX...XX|XXXXXXXXX|XXXXXXXXX",
    "3": ".XXXXXX..|XXXXXXXX.|XX...XXXX|.....XXXX|.....XXXX|....XXXX.|..XXXXX..|..XXXXXX.|.....XXXX|.....XXXX|.....XXXX|XX...XXXX|XXXXXXXX.|.XXXXXX..",
    "5": "XXXXXXXXX|XXXXXXXXX|XXXX.....|XXXX.....|XXXX.....|XXXXXXXX.|XXXXXXXXX|.....XXXX|.....XXXX|.....XXXX|.....XXXX|XX...XXXX|XXXXXXXX.|.XXXXXX..",
    "6": "..XXXXXX.|.XXXXXXXX|XXXX...XX|XXXX.....|XXXX.....|XXXXXXXX.|XXXXXXXXX|XXXX..XXX|XXXX...XX|XXXX...XX|XXXX...XX|XXXX..XXX|.XXXXXXX.|..XXXXX..",
    "7": "XXXXXXXXX|XXXXXXXXX|XX...XXXX|.....XXXX|....XXXX.|....XXXX.|...XXXX..|...XXXX..|..XXXX...|..XXXX...|..XXXX...|..XXXX...|..XXXX...|..XXXX...",
    "8": "..XXXXX..|.XXXXXXX.|XXXX..XXX|XXXX...XX|XXXX..XXX|.XXXXXXX.|..XXXXX..|.XXXXXXX.|XXXX..XXX|XXXX...XX|XXXX...XX|XXXX..XXX|.XXXXXXX.|..XXXXX..",
    "9": "..XXXXX..|.XXXXXXX.|XXX..XXXX|XX...XXXX|XX...XXXX|XX...XXXX|XXX..XXXX|XXXXXXXXX|.XXXXXXXX|.....XXXX|.....XXXX|XX...XXXX|XXXXXXXX.|.XXXXXX..",
    "S": "..XXXXXX..|.XXXXXXXXX|XXXX....XX|XXXX....XX|XXXX......|XXXXX.....|.XXXXXXX..|..XXXXXXX.|.....XXXXX|......XXXX|XX....XXXX|XX....XXXX|XXXXXXXXX.|..XXXXXX..",
}


def rows(text):
    return np.array([[ch == "X" for ch in row] for row in text.split("|")])


def key(name):
    return chr(int(name[1:], 16)) if len(name) > 1 and name[0] == "u" else name
