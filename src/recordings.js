// Real recorded Christmas music, played from /music. All tracks by Kevin MacLeod (incompetech.com),
// licensed under Creative Commons: By Attribution 4.0 (creativecommons.org/licenses/by/4.0/).
// tonic/mode were measured from each recording (chroma vs. key profiles); taps snap to that key's pentatonic.
// carol: the synthesised carol the finale plays the tree's song with while this track is selected.
const track=(id,name,vi,tonic,mode,carol)=>({id,name,vi,file:'music/'+id+'.m4a',tonic,mode,carol,recording:true});
export const recordings=[
  track('jingle-bells','Jingle Bells','Chuông ngân vang',5,'major','jingle'),
  track('we-wish-you','We Wish You a Merry Christmas','Chúc mừng Giáng sinh',0,'major','wish'),
  track('deck-the-halls','Deck the Halls','Trang hoàng đón Noel',0,'major','deck'),
  track('o-christmas-tree','O Christmas Tree','Ôi cây thông xanh',7,'major','fir'),
  track('up-on-the-housetop','Up on the Housetop','Trên mái nhà',7,'major','jingle'),
  track('sugar-plum-fairy','Dance of the Sugar Plum Fairy','Vũ điệu nàng tiên kẹo',4,'minor','jingle'),
  track('jingle-bells-band','Jingle Bells (ban nhạc)','Chuông ngân vang',7,'major','jingle'),
  track('adeste-fideles','Adeste Fideles','Hãy đến cùng nhau',2,'major','silent'),
  track('silent-night','Silent Night','Đêm thánh vô cùng',0,'major','silent'),
  track('o-holy-night','O Holy Night','Đêm thánh',7,'major','silent')
];
export const credit='Nhạc: Kevin MacLeod (incompetech.com) · CC BY 4.0';
// Pitch classes of the key's major pentatonic (minor keys use their relative major).
export function keyTones(rec){const root=(rec.tonic+(rec.mode==='minor'?3:0))%12;return [0,2,4,7,9].map(i=>root+i);}
