export const words={
花:{sound:'faa1',meaning:'植物開出的花朵，常有不同顏色。',pairs:['花盆','花朵'],example:'花盆裏開出了一朵小花。'},
草:{sound:'cou2',meaning:'通常矮小、莖比較柔軟的植物。',pairs:['小草','草地'],example:'花盆裏冒出了幾根小草。'},
葉:{sound:'jip6',meaning:'長在植物莖枝上的部分，很多是綠色、扁平的。',pairs:['葉子','樹葉'],example:'毛毛蟲在葉子上慢慢爬。'},
苗:{sound:'miu4',meaning:'剛長出來、還很小的植物。',pairs:['小苗','幼苗'],example:'恩恩把小苗放在窗邊。'},
芽:{sound:'ngaa4',meaning:'植物上剛冒出來、還未展開的幼小部分。',pairs:['小芽','發芽'],example:'莖旁的小芽慢慢長大了。'},
藏:{sound:'cong4',meaning:'躲在不容易被看見的地方，或把東西放好不讓人看見。',pairs:['躲藏','藏好'],example:'毛毛蟲藏在葉子背後。'}};
export const spreads=[
[['恩恩把一盆小苗放在窗邊。','n'],['花盆裏，還冒出幾根細細的草。','n']],
[['一天早上，葉子上多了幾個小洞。','n'],['「誰在葉子上開窗？」','en'],['恩恩叫來豆豆。','n']],
[['「也許是風。」','dou'],['豆豆看看窗。','n'],['可是，窗一直關着。','n']],
[['他們沿着葉邊找，','n'],['又彎腰看葉背。','n'],['小小的綠影子，藏得好深。','n']],
[['一條毛毛蟲正慢慢吃葉子。','n'],['牠往前挪一點，','n'],['「窗」就多開一點。','n']],
[['恩恩看看小苗，葉子少了一角。','n'],['「再吃下去，葉子會不會都被吃光？」','en']],
[['豆豆指指莖旁：','n'],['「這裏還有小芽。」','dou'],['恩恩湊近一看。','n'],['小芽正包着一片新葉。','n']],
[['她把花盆移到陽台，','n'],['讓客人住在戶外。','n'],['兩人每天來看，','n'],['也把看見的畫下來。','n']],
[['好幾天過去了。','n'],['毛毛蟲長大了，','n'],['小芽也展開新葉。','n'],['恩恩的本子上，多了好幾種綠。','n']],
[['恩恩透過葉子上的小洞，','n'],['看見豆豆朝她揮手。','n'],['「這扇窗，剛好看見你！」','en']]
].map((s,i)=>({id:i,pdf:i+3,page:`${i*2+2}–${i*2+3}`,sentences:s.map(([text,voice],j)=>({id:`s${i}-${j}`,text,voice,duration:Math.max(3,text.length*.36)}))}));
const terms=['毛毛蟲','恩恩','豆豆','花盆','葉子','小苗','小芽','新葉','小草','窗邊','陽台','葉背','莖旁','長大','藏','花','草','葉','苗','芽'];
export function tokenize(text){const out=[];let i=0;while(i<text.length){const term=terms.find(w=>text.startsWith(w,i));if(term){out.push(term);i+=term.length;}else{out.push(text[i++]);}}return out;}
export function shuffledKeys(random=Math.random){const a=Object.keys(words);for(let i=a.length-1;i>0;i--){let j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export class GardenState{
 constructor(random,{potPlaced=false}={}){this.order=shuffledKeys(random);this.step=potPlaced?1:0;this.busy=false;}
 get round(){return Math.max(0,Math.floor((this.step-3)/3));}
 get count(){return Math.max(0,Math.min(6,Math.floor((this.step-3)/3)*2));}
 get done(){return this.step===12;}
 get expected(){return ['pot','soil','seed','fertilizer','water','sun','fertilizer','water','sun','fertilizer','water','sun'][this.step]??null;}
 revealAll(){this.step=12;this.busy=false;}
 act(tool){if(this.busy||tool!==this.expected)return false;this.step++;return true;}
}
