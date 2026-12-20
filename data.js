/* Kaslar ve hareket veritabanı (kaynaklar NOTLAR.md'de).
   w: kasın puandaki ağırlığı (0 = haritada gösterilir ama puana girmez).
   rec: toparlanma süresi çarpanı (yazmıyorsa 1). İstemli aktivasyon (VA) ve Tip II lif oranı yüksek kaslar (göğüs, biceps, triceps) ile uzun boyda eksantrik yüklenen arka bacak daha fazla kalsiyum iyonu hasarı alır ve yavaş toparlanır; büyük/düşük VA'lı ön bacak ile hasara dirençli omuz, üst sırt ve baldır daha hızlı toparlanır. */
if (typeof require !== 'undefined' && typeof LANG === 'undefined') Object.assign(globalThis, require('./en.js'), require('./dil.js'));
const MUSCLES = {
  /* Göğsün iki başı ayrı kas: eğimli itiş üstü, düz itiş altı daha çok çalıştırır. İkisi birlikte tek göğüsten ağır bassın ama tek tek büyük kas sayılmasın diye w < 1 */
  chest:   { name: 'Orta-alt göğüs', w: .8, rec: 1.2, about: 'Sternokostal baş: göğüs kemiğine ve kaburgalara bağlanır, düz ve aşağı açılı itişlerle fly hareketlerinde ana işi yapar.' },
  uchest:  { name: 'Üst göğüs',    w: .6, rec: 1.2, about: 'Klaviküler baş: köprücük kemiğine bağlanır, eğimli itişlerde ve alttan yukarı fly hareketlerinde ana işi yapar.' },
  lats:    { name: 'Kanat',        w: 1, about: 'Teres major da kanada dahil: aynı işi yapar, kanadı çalıştıran hareketlerle birlikte çalışır.' },
  uback:   { name: 'Üst sırt',     w: 1, rec: .9 },
  sdelt:   { name: 'Yan omuz',     w: 1, rec: .9 },
  rdelt:   { name: 'Arka omuz',    w: .6, rec: .9 },
  fdelt:   { name: 'Ön omuz',      w: .3 },
  biceps:  { name: 'Biceps',       w: .8, rec: 1.2 },
  triceps: { name: 'Triceps',      w: .8, rec: 1.2 },
  quads:   { name: 'Ön bacak',     w: 1, rec: .9 },
  hams:    { name: 'Arka bacak',   w: 1, rec: 1.1 },
  glutes:  { name: 'Kalça',        w: .8 },
  calves:  { name: 'Baldır',       w: .6, rec: .9 },
  abs:     { name: 'Karın',        w: .5 },
  forearm: { name: 'Ön kol',       w: 0 },
  adds:    { name: 'İç bacak',     w: .4 },
  erector: { name: 'Bel',          w: 0 },
  /* side: yalnızca gösterilir. Hareketin bu kaslara payı e.side'da durur, puan motoru ve program kurucu onları hiç görmez */
  obliques: { name: 'Oblikler',      w: 0, side: true, about: 'Gövdeyi yana büker ve döndürür.' },
  cuff:     { name: 'Rotator cuff',  w: 0, side: true, about: 'Infraspinatus, teres minor ve subscapularis burada. Kolu dışa ve içe döndürür, omzu yerinde tutar.' },
  neck:     { name: 'Boyun',         w: 0, side: true, about: 'Başı öne, arkaya ve yana eğer.' },
  wrist:    { name: 'Bilek',         w: 0, side: true, about: 'Bileği büken ve açan ön kol kasları.' },
  hipflex:  { name: 'Kalça bükücü',  w: 0, side: true, about: 'Hip flexor. Dizini karnına çeker.' },
};

/* id | ad | kaslar (1 = ana hedef, .5 = yardımcı) | uygunluk 0-10 | yorgunluk çarpanı | takma adlar | not | daha iyi alternatif
   Uygunluk: stabilite, hedef kası ne kadar doğrudan çalıştırdığı ve yüklenebilirlik. Uzman görüşüne dayalı bir yorumdur, ölçüm değildir. */
for (const m of Object.values(MUSCLES)) { m.name = $n(m.name); if (m.about) m.about = $n(m.about); }
const EXERCISES = `
pecdeck|Pec deck fly|chest:1,uchest:.5,fdelt:.5|10|1|pec deck,peck deck,pek dek,pekdek,pektek,pec dec,butterfly,kelebek,machine fly,makine fly,chest fly machine|
cablefly|Cable fly|chest:1,uchest:.5,fdelt:.5|8.5|1|cable fly,cable cross,crossover,cable crossover,kablo fly,fly,chest fly,cable capraz,cable acis|
inccfly|Incline cable fly|uchest:1,chest:.5,fdelt:.5|9.5|1|incline cable fly,incline fly,incline chest fly,incline bench cable fly,low to high cable fly,low to high fly,low to high seated fly,alt kablo fly,ust gogus cable fly|
dbfly|Dumbbell fly|chest:1,uchest:.5,fdelt:.5|6|1.1|dumbbell fly,dumbbell chest fly,dumbbell acis,gogus acis,gogus acma|Kısa kas boyunda direnç neredeyse sıfırlanır|pecdeck
mpress|Machine chest press|chest:1,uchest:.5,triceps:.5,fdelt:.5|9.5|1|machine chest press,chest press,makine press,hammer press,makine gogus press,gogus press,seated chest press|
incmpress|Incline machine press|uchest:1,chest:.5,fdelt:.5,triceps:.5|9.5|1|incline machine press,machine incline press,incline chest press,incline press,incline hammer press,incline makine press,incline gogus press,incline chest press machine|
smithinc|Smith machine incline press|uchest:1,chest:.5,fdelt:.5,triceps:.5|9|1.05|smith incline press,smith machine incline press,incline smith press,smith incline|
smithbench|Smith machine bench press|chest:1,uchest:.5,triceps:.5,fdelt:.5|8.5|1.05|smith bench press,smith machine bench press,smith bench,smith press|
bench|Barbell bench press|chest:1,uchest:.5,triceps:.5,fdelt:.5|7.5|1.1|barbell bench press,bench press,bench,bp,flat bench,duz bench,barbell press,gogus itis,yatis press,yatarak press|
incbench|Incline barbell press|uchest:1,chest:.5,fdelt:.5,triceps:.5|7.5|1.1|incline barbell press,incline bench press,incline bench,egimli bench,incline barbell bench press,incline barbell bench|
dbbench|Dumbbell bench press|chest:1,uchest:.5,triceps:.5,fdelt:.5|7|1.1|dumbbell bench press,dumbbell press,flat dumbbell press,dumbbell bench,dumbbell chest press,floor press,dumbbell floor press|
incdb|Incline dumbbell press|uchest:1,chest:.5,fdelt:.5,triceps:.5|7|1.1|incline dumbbell press,ust gogus dumbbell press,ust gogus dumbbell,incline dumbbell bench press,egimli dumbbell press,incline dumbbell bench|
decbench|Decline press|chest:1,triceps:.5,fdelt:.5|7|1.1|decline press,decline bench press,decline bench|
mdecpress|Machine decline press|chest:1,triceps:.5,fdelt:.5|9|1|machine decline press,decline machine press,decline chest press machine,makine decline press|
dips|Dips|chest:1,triceps:1,fdelt:.5|7|1.2|dips,dip,triceps dips,tricep dips,paralel,weighted dips,paralel bar|
pushup|Push up|chest:1,uchest:.5,triceps:.5,fdelt:.5|5|1|push up,push ups,sinav,snav|Yük artırmak zor, tükeniş yüksek tekrara kayar|mpress

pulldown|Lat pulldown (geniş tutuş)|lats:1,biceps:.5|8.5|1|lat pull down,lat pulley,wide grip lat pull down,wide grip pull down,pull down,lat cekis,kanat cekis,lat machine,one cekis,onde cekis,enseye cekis,yukaridan cekis,asagi cekis|
cgpulldown|Close grip lat pulldown|lats:1,biceps:.5,rdelt:.5|9|1|close grip lat pull down,close grip pull down,neutral grip lat pull down,neutral grip pull down,dar tutus lat pull down,dar tutus pull down,v bar pull down|
sapulldown|Single arm pulldown|lats:1,biceps:.5,rdelt:.5|9|1|single arm pull down,single arm lat pull down,tek kol pull down,tek kol lat pull down,unilateral pull down|
mpulldown|Machine pulldown (geniş tutuş)|lats:1,biceps:.5|9.5|1|machine pulldown,machine pull down,wide grip machine pulldown,genis tutus machine pulldown,hammer pull down,iso lateral pull down,makine pull down|
highrow|Machine high row (dar tutuş)|lats:1,rdelt:1,biceps:.5|9.5|1|machine high row,high row,hammer high row,iso high row,yuksek row|
pullup|Pull up|lats:1,biceps:.5|8|1.1|pull up,pull ups,barfiks,weighted pull up,agirlikli barfiks,muscle up|
apullup|Destekli barfiks|lats:1,biceps:.5|8|1|assisted pull up,machine assisted pull up,assisted pull up machine,destekli barfiks,yardimli barfiks,makinede barfiks|
chinup|Chin up|lats:1,biceps:.5,rdelt:.5|7.5|1.1|chin up,chin ups,ters barfiks,weighted chin up|
pullover|Cable pullover|lats:1,rdelt:.5|6.5|1|pull over,cable pull over,straight arm pull down,lat prayer,duz kol cekis,rope pull over|Ayakta yapılınca yüklenebilirlik düşer, baş üstünde kanadın kaldıracı zayıf|spullover
spullover|Seated pullover|lats:1,rdelt:.5|9|1|seated pull over,seated cable pull over,machine pull over,makine pull over,top half pull over,incline bench pull over|
csrow|Chest supported row (geniş tutuş)|uback:1,lats:.5,rdelt:1,biceps:.5,cuff:.5|9.5|1|chest supported row,bench supported row,chest supported t bar row,gogus destekli row,machine row,makine row,seated machine row,chest supported machine row,hammer row,iso row,seal row,wide grip machine row,wide grip chest supported row,wide grip row,genis tutus row,genis tutus machine row|
csrown|Chest supported row (dar tutuş)|lats:1,rdelt:1,biceps:.5|9.5|1|narrow grip chest supported row,close grip chest supported row,neutral grip chest supported row,narrow grip machine row,close grip machine row,dar tutus machine row,narrow grip row,close grip row,dar tutus row,dar tutus gogus destekli row,dar tutus chest supported row,dar tutus bench supported row,dar tutus makine row|
sarow|Single arm machine row (dar tutuş)|lats:1,rdelt:1,biceps:.5|9.5|1|single arm machine row,single arm row,unilateral machine row,tek kol row,tek kol makine row,single arm cable row,one arm cable row,one arm machine row,tek kol cable row|
cablerow|Seated cable row (dar tutuş)|lats:1,rdelt:1,biceps:.5|8|1.05|seated cable row,cable row,seated row,low row,oturarak row,kurek,kurek cekis,row,narrow grip cable row,close grip cable row,dar tutus cable row,dar tutus seated row,narrow grip seated row,close grip seated row,dar tutus oturarak row|
cablewrow|Seated cable row (geniş tutuş)|uback:1,lats:.5,rdelt:1,biceps:.5,cuff:.5|8|1.05|wide grip cable row,wide grip seated cable row,wide grip seated row,genis tutus cable row,genis tutus seated row,genis tutus oturarak row|
tbar|T-bar row (geniş tutuş)|uback:1,lats:.5,biceps:.5,rdelt:1,erector:.5,cuff:.5|7|1.2|t bar row,tbar row,t bar,wide grip t bar row,genis tutus t bar row|
bbrow|Barbell row (geniş tutuş)|uback:1,lats:.5,biceps:.5,rdelt:1,erector:.5,cuff:.5|5|1.4|barbell row,bent over row,pendlay row,bent over barbell row,yates row,wide grip barbell row,genis tutus barbell row,wide grip bent over row,genis tutus bent over row,one egilerek row,egilerek row,egik row|Bel ve denge, sırttan önce yorulur|csrow
tbarn|T-bar row (dar tutuş)|lats:1,biceps:.5,rdelt:1,erector:.5|7|1.2|narrow grip t bar row,close grip t bar row,dar tutus t bar row,v bar t bar row|
meadows|Meadows row (dar tutuş)|lats:1,rdelt:1,biceps:.5|7.5|1.15|meadows row,landmine row,single arm landmine row|
bbrown|Barbell row (dar tutuş)|lats:1,biceps:.5,rdelt:1,erector:.5|5|1.4|narrow grip barbell row,close grip barbell row,dar tutus barbell row,dar tutus bent over row,dar tutus pendlay row,underhand barbell row,ters tutus barbell row|Bel ve denge, sırttan önce yorulur|csrown
incdbrow|Chest supported dumbbell row|lats:1,rdelt:1,biceps:.5|8|1|incline dumbbell row,incline bench dumbbell row,helms row,sehpa destekli dumbbell row,gogus destekli dumbbell row|
dbrow|Dumbbell row|lats:1,rdelt:1,biceps:.5|6|1.1|dumbbell row,bent over dumbbell row,dumbbell bent over row,single arm dumbbell row,one arm dumbbell row,tek kol dumbbell row,dumbbell kurek,one arm row,dar tutus dumbbell row,renegade row|Gövde stabil değil, ağırlık çabuk yetersiz kalır|sarow
invrow|Inverted row (geniş tutuş)|uback:1,lats:.5,biceps:.5,rdelt:1,cuff:.5|6|1|inverted row,australian pull up,body weight row,avustralya barfiks|Ek yük eklemek zor|csrow
kelso|Kelso shrug|uback:1|10|1|kelso shrug,kelso,chest supported shrug|
shrug|Shrug|uback:.5|7|1|shrug,shrugs,dumbbell shrug,barbell shrug,trap bar shrug,omuz silkme,trapez,cable shrug,smith shrug,smith machine shrug|Üst trapezi çalıştırır, orta ve alt trapezi atlar|kelso
yraise|Y raise|uback:.5|8|1|y raise,incline y raise,trx y raise|Yalnızca alt trapezi çalıştırır|
facepull|Face pull|rdelt:1,uback:.5,cuff:.5|6.5|1|face pull,face pulls,yuze cekis,yuz cekis|Yüklenmesi zor, hedef kas dağınık|revpec

mlateral|Machine lateral raise|sdelt:1|10|1|machine lateral raise,lateral raise machine,makine lateral raise,seated machine lateral raise,makine yana acis|
clateral|Cable lateral raise|sdelt:1|9|1|cable lateral raise,cable lateral,kablo lateral raise,kablo yana acis,single arm cable lateral raise|
cslateral|Chest supported lateral raise|sdelt:1|9|1|chest supported lateral raise,incline lateral raise|
dblateral|Dumbbell lateral raise|sdelt:1|8.5|1|dumbbell lateral raise,lateral raise,lateral raises,lateral,side raise,yana acis,yan kaldiris,yan kaldirma,yan acis,yan omuz,omuz acis,dumbbell lateral,yana acma,yana kaldiris,yana kaldirma,lat raise|
upright|Upright row|sdelt:1,uback:.5|7|1|upright row,dik kurek,cable upright row|
mohp|Machine shoulder press|fdelt:1,sdelt:.5,triceps:.5|8.5|1|machine shoulder press,shoulder press machine,makine omuz press,makine shoulder press|
smithohp|Smith machine shoulder press|fdelt:1,sdelt:.5,triceps:.5|8.5|1|smith machine shoulder press,smith shoulder press,smith overhead press,smith machine overhead press,high incline smith press,high incline smith machine overhead press|
dbohp|Dumbbell shoulder press|fdelt:1,sdelt:.5,triceps:.5|7|1.1|dumbbell shoulder press,shoulder press,omuz press,seated dumbbell press,dumbbell omuz press,dumbbell overhead press|
ohp|Overhead press|fdelt:1,sdelt:.5,triceps:.5|6|1.2|overhead press,ohp,military press,barbell shoulder press,standing press,push press,barbell overhead press,askeri press,z press,clean and press|Ayakta denge sınırlayıcı olur|mohp
landpress|Landmine press|fdelt:1,uchest:.5,triceps:.5|7|1.1|landmine press,single arm landmine press,half kneeling landmine press|
pike|Pike push up|fdelt:1,triceps:.5,sdelt:.5|5|1|pike push up,handstand push up,amuda sinav,wall hand stand push up|Yükü ayarlamak zor, denge omuzdan önce biter|mohp
arnold|Arnold press|fdelt:1,sdelt:.5,triceps:.5|5|1.1|arnold press,arnold|Döndürme hareketi ekstra uyarı getirmez|mohp
cfraise|Cable front raise|fdelt:1|7.5|1|cable front raise,kablo front raise,kablo on acis|
fraise|Front raise|fdelt:1|5|1|front raise,on acis,one acis,dumbbell front raise,plate raise,one kaldiris,onden kaldirma,one kaldirma,onden kaldiris,onden acis|Ön omuz preslerde zaten çalışıyor|mohp
revpec|Reverse pec deck|rdelt:1,cuff:.5|10|1|reverse pec deck,rear delt machine,reverse butterfly,ters pec deck,rear delt fly machine,reverse machine fly,ters kelebek,machine rear delt fly|
crear|Cable rear delt fly|rdelt:1,cuff:.5|9|1|cable rear delt fly,cable reverse fly,rear delt cable,rear delt fly,rear delt,arka omuz,arka omuz kablo,scarecrow,cable scarecrow,arka omuz acis,arka omuz fly|
rearpull|High cable rear delt pull|rdelt:1,cuff:.5|9|1|high cable rear delt pull,rear delt cable pull,high cable rear delt,rear delt row,cable rear delt row,arka omuz cekis|
dbrear|Dumbbell reverse fly|rdelt:1,cuff:.5|6|1|dumbbell reverse fly,reverse fly,bent over lateral raise,dumbbell rear delt fly,egilerek yana acis,ters acis,ters fly|Serbest eğilme pozisyonu stabil değil|revpec

escurl|Dirsek destekli curl|biceps:1|10|1|dirsek destekli curl,elbow supported curl,seated cable curl,oturarak kablo curl,supported cable curl,kol govde yaninda curl|
ccurl|Cable curl|biceps:1|9|1|cable curl,kablo curl,single arm cable curl|
bayesian|Bayesian cable curl|biceps:1|8.5|1|bayesian cable curl,bayesian curl,face away curl,cable face away curl,arkaya donuk kablo curl|Ayakta stabilite sınırlayıcı olabilir, aşırı geriye açmak kas hasarını artırır
inccurl|Incline curl|biceps:1|8.5|1|incline curl,incline dumbbell curl,incline bench curl|
preacher|Preacher curl|biceps:1|8|1|preacher curl,machine preacher curl,larry scott,machine curl,makine curl,scott curl,preacher|Omuz önde olduğu için biceps üstten kısalır, yükün bir kısmı brachialis'e kayar
spider|Spider curl|biceps:1|8|1|spider curl,dumbbell spider curl,ez bar spider curl,chest supported curl|Omuz önde olduğu için yükün bir kısmı brachialis'e kayar
concurl|Concentration curl|biceps:1|8|1|concentration curl,konsantrasyon curl,oturarak tek kol curl|
dbcurl|Dumbbell curl|biceps:1|7.5|1|dumbbell curl,biceps curl,bicep curl,curl,alternating curl,pazu|
ezcurl|EZ-bar curl|biceps:1|7.5|1.05|ez bar curl,ez curl,z bar curl,z bar biceps curl,ez bar biceps curl|
bbcurl|Barbell curl|biceps:1|7|1.1|barbell curl,barbell biceps curl|
rhammer|Cable rope hammer curl|biceps:.5,forearm:1|7.5|1|cable rope hammer curl,rope hammer curl,cable hammer curl,halat hammer curl,kablo cekic curl|Nötral tutuşta yük ağırlıklı olarak ön kola (brachioradialis) kayar
hammer|Hammer curl|biceps:.5,forearm:1|6.5|1|hammer curl,hammer,cekic curl,cable rope curl,rope curl,cekic|Nötral tutuşta yük ön kola kayar; biceps için avuç yukarı tutuş gerekir|escurl
pushdown|Triceps pushdown|triceps:1|10|1|triceps push down,triceps,tricep push down,push down,rope push down,triceps press down,cable triceps,triceps cable,triceps extension,tricep extension,triceps itis,supinated push down,cuff push down|
xbodytri|Crossbody cable triceps extension|triceps:1|10|1|crossbody cable triceps extension,crossbody triceps extension,cross body triceps extension,single arm cable push down,single arm triceps push down,tek kol push down,tek kol triceps extension|
mdip|Seated dip machine|triceps:1,chest:.5,fdelt:.5|8|1.05|seated dip machine,dip machine,machine dip,machine dips,dips machine,triceps dip machine,dips machine press|
ohext|Overhead triceps extension|triceps:1|8.5|1|overhead triceps extension,overhead extension,overhead cable extension,overhead tricep extension,bas ustu triceps,french press,katana,katana extension|Baş üstünde uzun başın kaldıracı zayıflar, kas hasarı artar; lateral ve medial başlar için pushdown ile tamamlayıcıdır
dbohext|Dumbbell overhead extension|triceps:1|7.5|1|dumbbell overhead extension,dumbbell overhead triceps extension,seated dumbbell triceps extension,dambil bas ustu triceps|
skull|Skull crusher|triceps:1|7.5|1.1|skull crusher,skull crushers,skullcrusher,lying triceps extension,nose crusher,dumbbell nose crusher,alin press,alin extension|
jmpress|JM press|triceps:1,chest:.5|8|1.1|jm press,smith jm press,barbell jm press|
smithskull|Smith skull crusher|triceps:1|8.5|1.05|smith skull crusher,smith machine skull crusher,smith nose crusher,smith machine nose crusher|
cgbench|Close grip bench press|triceps:1,chest:.5,fdelt:.5|7|1.1|close grip bench press,close grip bench,dar tutus bench|
kickback|Triceps kickback|triceps:1|5|1|triceps kickback,kickback,kick back,tricep kickback|Direnç profili zayıf ve yüklenmesi zor|pushdown
benchdip|Bench dips|triceps:1,fdelt:.5|5|1|bench dips,bench dip,sehpa dips,triceps dips bench|Yük artırmak zor, omuz sınırlayıcı olabilir|pushdown
revcurl|Reverse curl|forearm:1,biceps:.5|8|1|reverse curl,ters curl,reverse barbell curl,ez bar reverse curl|
zottman|Zottman curl|forearm:1,biceps:.5|7.5|1|zottman curl,zottman|
wristf|Wrist curl|forearm:1,wrist:1|9|1|wrist curl,wrist flexion,bilek curl,wrist curls,forearm curl,on kol|
wriste|Wrist extension|forearm:1,wrist:1|9|1|wrist extension,reverse wrist curl,supination,wrist rotation,bilek dondurme|

legext|Leg extension|quads:1|10|1|leg extension,leg extensions,bacak acma,diz ekstansiyon,quad extension,bacak uzatma,leg ext,on bacak,on bacak acma,diz acma,bacak extension,bacak uzatis|
hack|Hack squat|quads:1,glutes:.5,adds:.5|9|1.25|hack squat,hack,machine squat,v squat|
legpress|Leg press|quads:1,glutes:.5,adds:.5|8.5|1.2|leg press,bacak press,45 leg press,bacak itme,bacak itis,low foot leg press,leg press low foot,ayak asagida leg press,leg press ayak asagida|
slegpress|Single leg press|quads:1,glutes:.5,adds:.5|9.5|1.1|single leg press,tek bacak leg press,unilateral leg press|
smithsq|Smith machine squat|quads:1,glutes:.5,adds:.5|8.5|1.25|smith squat,smith machine squat|
squat|Barbell squat|quads:1,glutes:.5,adds:.5,erector:.5|6.5|1.5|barbell squat,squat,sq,back squat,high bar squat,low bar squat,comelme|Çok yorar: yüksek frekansta toparlanmayı zorlaştırır|hack
bwsquat|Bodyweight squat|quads:1,glutes:.5,adds:.5|4.5|1|bodyweight squat,air squat,body weight squat,agirliksiz squat,vucut agirligiyla squat|Ek yük olmadan ağırlık artırılamaz|legpress
fsquat|Front squat|quads:1,glutes:.5,adds:.5,erector:.5|6|1.5|front squat|Tutuş ve sırt, bacaktan önce yorulabilir|hack
goblet|Goblet squat|quads:1,glutes:.5,adds:.5|6.5|1.1|goblet squat,dumbbell goblet squat,kettlebell goblet squat|Ağırlık artırmak bir noktadan sonra kol ve sırt yüzünden zorlaşır|legpress
sissy|Sissy squat|quads:1|7|1|sissy squat|Yük artırmak leg extension kadar kolay değil|legext
bss|Bulgarian split squat|quads:1,glutes:1,adds:.5|6.5|1.3|bulgarian split squat,split squat,bulgarian,bss,bulgar squat,bulgar split squat,bulgarian squat,makas squat|Denge, hedef kasın aktivasyonunu sınırlar|legpress
stepup|Step up|quads:1,glutes:1,adds:.5|6.5|1.25|step up,step ups,dumbbell step up,kutu cikma,box step up|Denge sınırlayıcı olabilir|legpress
lunge|Lunge|quads:1,glutes:1,adds:.5|5|1.4|lunge,lunges,walking lunge,adimlama,hamle|Stabilite düşük, yorgunluk yüksek|legpress
slcurl|Seated leg curl|hams:1|10|1|seated leg curl,seated hamstring curl,oturarak leg curl,leg curl,hamstring curl,bacak bukme,ham curl,hams curl,bacak curl,arka bacak,arka bacak curl,hamstring machine,hamstring bukme|
nordic|Nordic curl|hams:1|7|1.3|nordic curl,nordic hamstring curl,nordic|
llcurl|Lying leg curl|hams:1|9|1|lying leg curl,lying hamstring curl,prone leg curl,yatarak leg curl,yuzustu leg curl,yuzustu hamstring curl,standing leg curl|
rdl|Romanian deadlift|hams:1,glutes:1,erector:.5,adds:.5|7.5|1.4|romanian deadlift,rdl,stiff deadlift,deadlift romanya,romanya deadlift,stiff leg deadlift,sldl,romen deadlift,dumbbell rdl,smith rdl,stiff leg,dumbbell romanian deadlift,barbell rdl|
hipext|45° hip extension|hams:1,glutes:1,erector:.5,adds:.5|9.5|1.05|45 hip extension,45 hyper,45 degree hyper,ghd,ghd raise,cable pull through,pull through,single leg back extension,single leg 45 back extension,hip extension,glute ham,hip extension hamstring|
backext|Back extension|erector:1,glutes:.5,hams:.5|8.5|1.1|back extension,jefferson curl,hyperextension,hiperekstansiyon,bel ekstansiyon,hyper,ters hiper,reverse hyper,sirt extension,superman|
deadlift|Deadlift|hams:1,glutes:1,erector:1,uback:.5,adds:.5,quads:.5|4.5|1.8|deadlift,conventional deadlift,yerden kaldiris,olu kaldiris|Uyarısına göre yorgunluğu çok yüksek|rdl
rackpull|Rack pull|uback:1,erector:1,glutes:.5,hams:.5|5.5|1.6|rack pull,rack pulls,block pull|Yorgunluğu çok yüksek, sırt için destekli row daha verimli|csrow
trapdl|Trap bar deadlift|quads:1,glutes:1,hams:.5,adds:.5,erector:.5|5|1.7|trap bar deadlift,hex bar deadlift,trap bar|Uyarısına göre yorgunluğu yüksek|legpress
gm|Good morning|hams:1,glutes:.5,erector:1,adds:.5|5|1.5|good morning,good mornings|Bel sınırlayıcı olur|rdl
swing|Kettlebell swing|glutes:1,hams:.5,erector:.5|4.5|1.1|kettlebell swing,kb swing,swing,russian swing|Hızlı ve yaylanarak yapılır, kası yeterince yüklemez|hipthrust
hipthrust|Hip thrust|glutes:1|9.5|1.1|hip thrust,hip thrust machine,machine hip thrust,frog pump,barbell hip thrust,kalca itis,hip bridge,kalca kaldirma,kalca press|
gbridge|Glute bridge|glutes:1|8.5|1.1|glute bridge,barbell glute bridge,kas glute bridge,kalca kopru,kopru|
gkick|Glute kickback|glutes:1|8|1|glute kickback,cable glute kickback,cable kickback,glute machine,kalca odak|
abductor|Hip abductor|glutes:.5|8|1|hip abductor,abductor,hip abduction,abduction,dis bacak,abductor machine|Kalçanın üst-yan kısmı; ana kalça hareketinin yerini tutmaz
adductor|Hip adductor|adds:1|10|1|hip adductor,adductor,hip adduction,adduction,ic bacak,adductor machine|
cadd|Cable hip adduction|adds:1|8|1|cable hip adduction,cable adduction,cable adductor,cable hip adductor|
copen|Copenhagen plank|adds:1,obliques:.5|6.5|1|copenhagen plank,copenhagen,copenhagen adduction|
scalf|Standing calf raise|calves:1|9.5|1|standing calf raise,calf raise,calf raises,calf,calves,leg press calf raise,baldir,calf press,smith calf raise,machine calf raise|
secalf|Seated calf raise|calves:1|6|1|seated calf raise,oturarak calf raise,oturarak baldir|Diz bükülüyken baldırın büyük kısmı az çalışır|scalf
tib|Tibialis raise|calves:0|7|1|tibialis raise,tibialis,tib raise|
crunch|Cable crunch|abs:1|9.5|1|cable crunch,rope crunch,kablo crunch,weighted crunch,kablo mekik|
mcrunch|Machine crunch|abs:1|9.5|1|machine crunch,ab crunch machine,ab machine,makine crunch,makine mekik|
deccrunch|Decline crunch|abs:1|8.5|1|decline crunch,weighted decline crunch,decline sit up,egik sehpa mekik|
legraise|Hanging leg raise|abs:1,obliques:.5,hipflex:.5|7|1|hanging leg raise,leg raise,leg raises,knee raise,hanging knee raise,dragon flag,bacak kaldirma,captains chair,toes to bar,hollow hold|Pelvisi bükmezsen yükü kalça bükücüler alır|crunch
situp|Crunch|abs:1|6.5|1|crunch,sit up,mekik,ters mekik,reverse crunch,crunches,abs,karin,pec deck rotation|Ek yük olmadan progresif yüklenme zor|crunch
abwheel|Ab wheel rollout|abs:1,obliques:.5|8|1|ab wheel,karin tekerlegi,karin tekeri,ab roller,ab rollout,ab wheel rollout,barbell rollout,rollout|
chop|Cable chop|abs:.5,obliques:1|8|1|cable chop,wood chop,woodchopper,half kneeling chop,windshield wipers,cable woodchop,oblique|Yan karını çalıştırır, ana karın hareketinin yerini tutmaz|
pallof|Pallof press|abs:.5,obliques:1|7.5|1|pallof press,cable pallof press,anti rotation press|Yan karın ve gövde dengesi içindir, ana karın hareketinin yerini tutmaz|
plank|Plank|abs:1,obliques:.5|4|1|plank,dead bug|Eklem hareketi yok, yüklenmesi zor|crunch
erot|External rotation|rdelt:0,cuff:1|8|1|external rotation,rotator cuff,dis rotasyon|
neck|Neck flexion|uback:0,neck:1|8|1|neck flexion,neck curl,boyun|
thruster|Thruster|quads:1,glutes:.5,fdelt:.5,triceps:.5|5|1.4|thruster,thrusters,squat press,dumbbell thruster|Omuz ve nefes, bacaktan önce biter|legpress
oly|Olimpik kaldırış|quads:.5,glutes:.5,uback:.5,fdelt:.5|4|1.5|clean and jerk,snatch,power clean,hang clean,power snatch,koparma|Patlayıcı bir hareket, kası uzun süre yüklemez|
mob|Denge ve esneme|abs:0|5|1|dead hang,turkish get up,bird dog,esneme,stretching,mobilite,mobility,foam roller,yoga,pilates,scapular push up,band pull apart|
cardio|Kardiyo|abs:0|5|1|kardiyo,cardio,kosu,yuruyus,box jump,battle rope,treadmill,bisiklet,eliptik,burpee,ip atlama,jump rope,jumping jack,mountain climber,farmer walk,farmers walk,farmer carry,hiit,yuzme,kosu bandi,eliptik bisiklet,kurek ergometresi|
# Geniş havuz: aranır, seçilir ve puanlanır ama uygulama kendiliğinden önermez, önerilen programlar yukarıdaki listeden kurulur
cuffl|Cuffed cable lateral raise|sdelt:1|10|1|cuffed cable lateral raise,cuff lateral raise,cable lateral raise cuff,cuffed lateral raise|
beltsq|Belt squat|quads:1,glutes:.5,adds:.5|9.5|1.2|belt squat,kemerli squat|
dcalf|Donkey calf raise|calves:1|9.5|1|donkey calf raise,donkey calf|
flapf|Frontal flap|lats:1|10|1|frontal flap,flap,lat flap,cuff pull down,lateral flap,yan flap,keenan flap|
flaps|Sagittal flap|lats:1,rdelt:1|10|1|sagittal flap,on flap,front flap,cuff pull over|
pendulum|Pendulum squat|quads:1,glutes:.5,adds:.5|9.5|1.25|pendulum squat,pendulum|
cablepress|Cable chest press|chest:1,uchest:.5,triceps:.5,fdelt:.5|7.5|1|cable press,standing cable press,standing cable chest press,kablo press,kablo gogus press|
hilofly|High to low cable fly|chest:1|8.5|1|high to low fly,decline cable fly,high cable fly,alt gogus cable fly|
incdbfly|Incline dumbbell fly|uchest:1,chest:.5,fdelt:.5|6.5|1.1|incline dumbbell chest fly,egimli dumbbell fly|Kısa kas boyunda direnç neredeyse sıfırlanır|inccfly
larsen|Larsen press|chest:1,uchest:.5,triceps:.5,fdelt:.5|7|1.1|larsen bench press|
sqpress|Dumbbell squeeze press|chest:1,uchest:.5,triceps:.5,fdelt:.5|5.5|1|squeeze press,hex press,crush press||mpress
svend|Svend press|chest:1,uchest:.5,fdelt:.5|4|1|plate squeeze press|Yük artırmak zor, kası yeterince zorlamaz|cablefly
wpushup|Weighted push up|chest:1,uchest:.5,triceps:.5,fdelt:.5|6|1|deficit push up,agirlikli sinav,yelekli sinav|
dpushup|Diamond push up|triceps:1,chest:1,uchest:.5,fdelt:.5|5.5|1|elmas sinav,close grip push up,dar sinav||mdip

npullup|Neutral grip pull up|lats:1,biceps:.5,rdelt:.5|7.5|1.1|hammer grip pull up,notr tutus barfiks,paralel tutus barfiks|
ugpulldown|Underhand lat pulldown|lats:1,biceps:.5,rdelt:.5|8.5|1|reverse grip lat pull down,reverse grip pull down,underhand pull down,supinated lat pull down,ters tutus lat pull down,ters tutus pull down|
larow|Lat focused row (dar tutuş)|lats:1,rdelt:1,biceps:.5|9|1.05|lat focused row,lat focused cable row,lat focused seated row,lat focused machine row,lat focused single arm row,single arm lat row,lat biased row,lat row,kanat odakli row,kanat row,tek kol lat row|
kroc|Kroc row|lats:1,rdelt:1,biceps:.5|5.5|1.3|kroc dumbbell row|Gövde savrulur, hedef kasın aldığı yük belirsizleşir|sarow
smithrow|Smith machine row (geniş tutuş)|uback:1,lats:.5,rdelt:1,biceps:.5,erector:.5,cuff:.5|6.5|1.25|smith machine row,smith row,smith bent over row||csrow
dbpullover|Dumbbell pullover|chest:1,lats:.5|6|1.05|dumbbell pull over,dambil pull over|Kol yukarıdayken zorlar, aşağı indikçe direnç kaybolur|pecdeck
oarmkneel|Kneeling lat pulldown|lats:1,biceps:.5,rdelt:.5|8.5|1|half kneeling lat pull down,kneeling single arm lat pull down,diz ustu lat pull down|

bbcl|Behind the back cable lateral raise|sdelt:1|9.5|1|behind back lateral raise,arkadan kablo lateral raise|
lyinglat|Lying cable lateral raise|sdelt:1|9|1|yatarak kablo lateral raise|
leancable|Leaning cable lateral raise|sdelt:1|9|1|lean away cable lateral raise,lean away lateral raise|
leandb|Leaning dumbbell lateral raise|sdelt:1|8.5|1|leaning lateral raise,lean away dumbbell lateral raise|
cyraise|Cable Y raise|sdelt:1,uback:.5|8.5|1|kablo y raise,cable y lateral raise|
luraise|Lu raise|sdelt:1,uback:.5|6.5|1|full range lateral raise||clateral
seatedohp|Seated barbell shoulder press|fdelt:1,sdelt:.5,triceps:.5|7|1.15|seated barbell press,seated overhead press,oturarak barbell omuz press,behind the neck press,ense press|
viking|Viking press|fdelt:1,sdelt:.5,triceps:.5|7.5|1.1|viking shoulder press|
cableohp|Cable shoulder press|fdelt:1,sdelt:.5,triceps:.5|7.5|1|kablo omuz press|
kbpress|Kettlebell shoulder press|fdelt:1,sdelt:.5,triceps:.5|6|1.1|kettlebell press,kettlebell overhead press,bottoms up press||mohp
csrear|Chest supported rear delt raise|rdelt:1,cuff:.5|8.5|1|chest supported reverse fly,chest supported rear delt fly,incline rear delt fly,incline rear delt raise,prone rear delt raise,yuzustu ters fly|
slrear|Side lying rear delt raise|rdelt:1,cuff:.5|7.5|1|side lying rear delt fly,yan yatarak arka omuz|
sfacepull|Seated face pull|rdelt:1,uback:.5,cuff:.5|7.5|1|oturarak face pull,seated cable face pull|

lyingcurl|Lying cable curl|biceps:1|8.5|1|yatarak kablo curl,supine cable curl|
highcurl|High cable curl|biceps:1|7.5|1|overhead cable curl,double biceps cable curl,crucifix curl|
dragcurl|Drag curl|biceps:1|7|1.05|barbell drag curl,cable drag curl|
seatcurl|Seated dumbbell curl|biceps:1|8|1|oturarak dumbbell curl,seated curl|
waiter|Waiter curl|biceps:1|6|1|garson curl||dbcurl
xhammer|Cross body hammer curl|biceps:.5,forearm:1|6.5|1|crossbody hammer curl,pinwheel curl,capraz hammer curl|
inchammer|Incline hammer curl|biceps:.5,forearm:1|7|1|incline dumbbell hammer curl|
prehammer|Preacher hammer curl|biceps:.5,forearm:1|7.5|1|dumbbell preacher hammer curl|
crevcurl|Cable reverse curl|forearm:1,biceps:.5|8.5|1|kablo reverse curl,kablo ters curl|
prevcurl|Reverse preacher curl|forearm:1,biceps:.5|8|1|preacher reverse curl|

saohext|Single arm overhead cable extension|triceps:1|8.5|1|single arm overhead triceps extension,tek kol overhead extension,tek kol overhead triceps extension|
cskull|Cable skull crusher|triceps:1|8.5|1|lying cable triceps extension,kablo skull crusher|
ckick|Cable triceps kickback|triceps:1|8|1|kablo triceps kickback|
rgpush|Reverse grip triceps pushdown|triceps:1|8|1|reverse grip push down,ters tutus push down,ters tutus triceps push down|
rolltri|Rolling dumbbell extension|triceps:1|7.5|1.05|rolling triceps extension,dumbbell skull crusher,rolling dumbbell triceps extension|
tate|Tate press|triceps:1|6|1|elbows out extension||skull
pjr|PJR pullover|triceps:1|7|1.1|pjr pull over|
smithcg|Smith close grip bench press|triceps:1,chest:.5,fdelt:.5|8|1.05|smith close grip press,smith machine close grip bench press,smith dar tutus bench|
bwtri|Bodyweight triceps extension|triceps:1|6.5|1|body weight skull crusher,vucut agirligi triceps extension|

cwristf|Cable wrist curl|forearm:1,wrist:1|9|1|kablo wrist curl,kablo bilek curl|
bbwrist|Behind the back wrist curl|forearm:1,wrist:1|8.5|1|arkadan wrist curl,arkadan bilek curl|
wroller|Wrist roller|forearm:1,wrist:1|7|1|bilek rulosu,ip sarma|
raddev|Radial deviation|forearm:1,wrist:1|7|1|ulnar deviation,bilek yana bukme|
gripper|Hand gripper|forearm:1|7|1|gripper,grip trainer,el yayi,plate pinch|

neckext|Neck extension|neck:1|8|1|neck harness,harness neck extension,boyun arkaya,boyun ekstansiyon|
neckside|Side neck flexion|neck:1|7.5|1|lateral neck flexion,neck side bend,boyun yana|
neckmach|Neck machine|neck:1|9|1|4 way neck machine,boyun makinesi|

cerot|Cable external rotation|cuff:1|9|1|kablo dis rotasyon,standing cable external rotation|
slerot|Side lying external rotation|cuff:1|8|1|yan yatarak dis rotasyon,side lying dumbbell external rotation|
cserot|Chest supported external rotation|cuff:1|8|1|gogus destekli dis rotasyon,chest supported dumbbell external rotation,prone external rotation|
irot|Internal rotation|cuff:1|7.5|1|cable internal rotation,ic rotasyon,kablo ic rotasyon|
cuban|Cuban press|cuff:1|5|1|cuban rotation,kuba press|

rtwist|Russian twist|abs:.5,obliques:1|6.5|1|weighted russian twist,rus twist,rus donusu|Yan karını çalıştırır, ana karın hareketinin yerini tutmaz|
splank|Side plank|abs:.5,obliques:1|4|1|yan plank|Eklem hareketi yok, yüklenmesi zor|
sidebend|Dumbbell side bend|abs:.5,obliques:1|7|1|side bend,yana bukulme,yan bukme|Yan karını çalıştırır, ana karın hareketinin yerini tutmaz|
csidebend|Cable side bend|abs:.5,obliques:1|8.5|1|kablo side bend,kablo yana bukulme|Yan karını çalıştırır, ana karın hareketinin yerini tutmaz|
rcsidebend|45° side bend|abs:.5,obliques:1|8.5|1|roman chair side bend,side hyperextension,side hyper|Yan karını çalıştırır, ana karın hareketinin yerini tutmaz|
rotary|Torso rotation machine|abs:.5,obliques:1|8|1|rotary torso,torso rotation,torso twist machine,govde dondurme makinesi|Yan karını çalıştırır, ana karın hareketinin yerini tutmaz|
ctwist|Cable twist|abs:.5,obliques:1|8|1|cable torso rotation,standing cable twist,cable oblique twist,kablo twist|Yan karını çalıştırır, ana karın hareketinin yerini tutmaz|
lmtwist|Landmine twist|abs:.5,obliques:1|6.5|1|landmine rotation,landmine 180|Yan karını çalıştırır, ana karın hareketinin yerini tutmaz|
obcrunch|Oblique crunch|abs:1,obliques:1|7|1|bicycle crunch,cross crunch,side crunch,capraz mekik,bisiklet mekik,yan mekik|
hobraise|Hanging oblique raise|abs:1,obliques:1,hipflex:.5|7|1|hanging side knee raise,hanging oblique knee raise|
ballcrunch|Stability ball crunch|abs:1|7.5|1|swiss ball crunch,exercise ball crunch,top uzerinde mekik|
vup|V up|abs:1,hipflex:.5|6|1|v ups,jackknife,jackknife sit up||crunch
lylegraise|Lying leg raise|abs:1,hipflex:.5|6.5|1|yatarak bacak kaldirma,flat bench leg raise|Pelvisi bükmezsen yükü kalça bükücüler alır|crunch
lsit|L sit|abs:1,hipflex:1|5|1|l sit hold|Eklem hareketi yok, yüklenmesi zor|crunch

chipflex|Cable hip flexion|hipflex:1|9|1|cable knee raise,standing cable knee raise,cable hip flexor,kablo diz cekme,kablo hip flexion|
mhipflex|Machine hip flexion|hipflex:1|9|1|hip flexor machine,multi hip flexion,hip flexion,hip flexor|
revsquat|Cable reverse squat|hipflex:1|7.5|1|cable reverse squat|
seatlift|Seated leg lift|hipflex:1|6|1|psoas march,standing knee raise,oturarak bacak kaldirma|

slegext|Single leg extension|quads:1|10|1|tek bacak leg extension,unilateral leg extension|
revhack|Reverse hack squat|quads:1,glutes:.5,adds:.5|8.5|1.25|ters hack squat|
hlegpress|High foot leg press|glutes:1,quads:.5,adds:.5|8|1.2|leg press high foot,feet high leg press,leg press feet high,ayak yukarida leg press,leg press ayak yukarida,glute leg press,leg press glute,kalca leg press|
vlegpress|Vertical leg press|quads:1,glutes:.5,adds:.5|8|1.2|dikey leg press|
smithsplit|Smith machine split squat|quads:1,glutes:1,adds:.5|8|1.2|smith split squat,smith bulgarian split squat,smith machine bulgarian split squat,smith lunge,smith machine lunge|
rlunge|Reverse lunge|quads:1,glutes:1,adds:.5|6|1.3|geri lunge,geriye adimlama,deficit reverse lunge|Denge, hedef kasın aktivasyonunu sınırlar|legpress
rnordic|Reverse nordic|quads:1|7|1.1|reverse nordic curl,ters nordic|
cyclist|Cyclist squat|quads:1,glutes:.5,adds:.5|7|1.3|heel elevated squat,heels elevated squat,topuk yuksek squat|
ssb|Safety bar squat|quads:1,glutes:.5,adds:.5,erector:.5|7|1.45|safety squat bar squat,ssb squat|
boxsq|Box squat|quads:1,glutes:.5,adds:.5,erector:.5|5.5|1.5|kutuya squat|Çok yorar: yüksek frekansta toparlanmayı zorlaştırır|hack
zercher|Zercher squat|quads:1,glutes:.5,adds:.5,erector:.5|5|1.5|zercher|Tutuş ve sırt, bacaktan önce yorulabilir|hack
sumosq|Sumo squat|quads:1,glutes:.5,adds:1|6.5|1.3|plie squat,wide stance squat,dumbbell sumo squat||legpress
spanish|Spanish squat|quads:1,glutes:.5|6.5|1.05|ispanyol squat|
pistol|Pistol squat|quads:1,glutes:.5,adds:.5|5|1.2|single leg squat,tek bacak squat|Denge sınırlayıcı olabilir|legpress
wallsit|Wall sit|quads:1|4|1|duvarda oturma,duvar squat|Eklem hareketi yok, yüklenmesi zor|legext

sslcurl|Single leg curl|hams:1|9.5|1|tek bacak leg curl,single leg seated leg curl,single leg lying leg curl|
sumo|Sumo deadlift|glutes:1,quads:.5,hams:.5,adds:.5,erector:.5|5|1.7|sumo deadlift,sumo|Uyarısına göre yorgunluğu yüksek|rdl
slrdl|Single leg Romanian deadlift|hams:1,glutes:1,erector:.5,adds:.5|6|1.25|single leg rdl,single leg deadlift,tek bacak rdl,b stance rdl|Denge, hedef kasın aktivasyonunu sınırlar|rdl
slidecurl|Sliding leg curl|hams:1|6|1.05|slider leg curl,swiss ball leg curl,stability ball leg curl,havluyla leg curl||slcurl
slthrust|Single leg hip thrust|glutes:1|8|1.05|tek bacak hip thrust,single leg glute bridge,b stance hip thrust|
curtsy|Curtsy lunge|glutes:1,quads:.5,adds:.5|5.5|1.25|reverans lunge,capraz lunge|Denge sınırlayıcı olabilir|hipthrust
cabd|Cable hip abduction|glutes:.5|8|1|cable abduction,kablo abduction,standing hip abduction|Kalçanın üst-yan kısmı; ana kalça hareketinin yerini tutmaz|
slabd|Side lying hip abduction|glutes:.5|6|1|yan yatarak bacak acma,side lying leg raise,clamshell,midye|Kalçanın üst-yan kısmı; ana kalça hareketinin yerini tutmaz|
bandwalk|Banded lateral walk|glutes:.5|5|1|monster walk,band walk,bantla yana yuruyus|Kalçanın üst-yan kısmı; ana kalça hareketinin yerini tutmaz|
sladd|Side lying hip adduction|adds:1|6|1|yan yatarak ic bacak||cadd
slcalf|Single leg calf raise|calves:1|8|1|tek ayak calf raise,tek bacak calf raise,single leg standing calf raise|
`.trim().split('\n').filter(Boolean).map((l, i, all) => {
  if (l[0] === '#') return null;
  const [id, name, mus, fit, fat, aliases, note, alt] = l.split('|'), parts = mus.split(',').map(p => p.split(':')).map(([k, v]) => [k, +v]), side = parts.filter(([k]) => MUSCLES[k].side);
  return { wide: i > all.findIndex(x => x[0] === '#'),
    id, name: LANG === 'tr' ? name : EN[name] || name, tr: name, fit: +fit, fat: +fat, note: $n(note || ''), alt: alt || '',
    mus: Object.fromEntries(parts.filter(([k]) => !MUSCLES[k].side)), side: side.length ? Object.fromEntries(side) : null, // side: puana katılmayan yeni kasların payı
    aliases: aliases.split(','),
  };
}).filter(Boolean);
const EX = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
/* Evde (dambıl ve sehpa) makinede yapılamayan hareketin puanı: göğüs destekli row orada dambılla yapılır, öbür dambıllı row ile aynı puanı alır */
EX.csrow.homeFit = EX.incdbrow.fit; EX.ohext.homeFit = EX.dbohext.fit; // overhead extension de evde kabloyla değil dambılla yapılır
const fitOf = (e, gear) => gear === 'home' && e.homeFit || e.fit;
/* Çok eklemli hareketler: daha çok kas ve nefes yükü, setler arası daha uzun dinlenme ister. Kalanlar izole sayılır */
const BIG = new Set(('mpress incmpress smithinc smithbench bench incbench dbbench incdb decbench mdecpress dips pushup cablepress larsen sqpress wpushup dpushup pulldown cgpulldown sapulldown mpulldown highrow pullup apullup chinup csrow csrown sarow cablerow cablewrow tbar bbrow tbarn meadows bbrown dbrow invrow ' +
  'npullup ugpulldown incdbrow larow kroc smithrow oarmkneel upright mohp smithohp dbohp ohp landpress pike arnold seatedohp viking cableohp kbpress mdip jmpress cgbench benchdip smithcg hack pendulum beltsq legpress hlegpress slegpress smithsq squat bwsquat fsquat goblet bss stepup lunge revhack vlegpress smithsplit rlunge cyclist ssb boxsq zercher sumosq spanish pistol ' +
  'rdl hipext backext deadlift sumo rackpull trapdl gm swing hipthrust gbridge slrdl slthrust curtsy thruster oly').split(' '));
EXERCISES.forEach(e => { e.big = BIG.has(e.id); });
const POOL = EXERCISES.filter(e => !e.wide); // uygulamanın kendiliğinden önerebileceği hareketler
/* Tek cümlelik yapılış ipucu. Puan, hareketin bu yapılışına göredir. Kusur ve uyarı buraya değil, not alanına yazılır: focusCheck onu gerekçe olarak gösterir.
   id'ler | ipucu (5-10 kelime). Aynı yapılan hareketler aynı ipucunu paylaşır */
const CUE = Object.fromEntries(`
csrow cablewrow|Dirseklerini yana aç, kürek kemiklerini birbirine yaklaştır
highrow csrown cablerow tbarn bbrown incdbrow|Dirseklerini beline doğru çek, kürek kemiklerini sıkma, kanatlarına odaklan
sarow larow dbrow meadows kroc|Dirseğini kalçana doğru çek, kürek kemiklerini sıkma, kanatlarına odaklan
pulldown mpulldown pullup apullup|Dirseklerini yanlardan indir, kürek kemiklerini sıkma, kanatlarına odaklan
cgpulldown ugpulldown npullup chinup|Dirseklerini kalçana doğru indir, kürek kemiklerini sıkma, kanatlarına odaklan
sapulldown oarmkneel|Dirseğini kalçana doğru indir, kürek kemiğini sıkma, kanadına odaklan
kelso|Kollarını bükme, yalnızca kürek kemiklerini birbirine yaklaştır
spullover|Dirsek açını değiştirme, kollarını kalçana doğru indir
escurl|Üst kolunu destekten kaldırma, aşağıda kolunu tam aç
revpec|Kollarını yana doğru aç, kürek kemiklerini sıkma
mlateral dblateral|Kollarını yana kaldır, omuzlarını kulaklarına çekme
pecdeck|Göğsünü dik, dirseklerini hafif bükülü tut
legpress|Ayakların platformun ortasında, kalçanı kaldırmadan inebildiğin kadar derine in
hlegpress|Ayaklarını platformun üstüne koy, kalçanı kaldırmadan derine in
squat hack|Topuklarını kaldırmadan inebildiğin kadar derine in
legext|Kalçanı koltuktan kaldırma, yukarıda dizlerini tam aç
slcurl|Kalçanı koltuktan kaldırma, dizlerini sonuna kadar bük
rdl|Kalçanı geriye it, dizlerini az bük, sırtını düz tut
hipext|Belinden değil kalçandan katlan, sırtını düz tut
hipthrust|Yukarıda kalçanı tam aç, belini çukurlaştırma
scalf|Dizlerini düz tut, aşağıda topuklarını iyice indir
crunch|Kalçanı sabit tut, kaburgalarını leğen kemiğine doğru kıvır
legraise|Bacağını kaldırmakla kalma, leğen kemiğini göğsüne doğru kıvır
`.trim().split('\n').flatMap(l => { const [ids, text] = l.split('|'); return ids.split(' ').map(id => [id, $n(text)]); }));
/* Gerçek bir kas hedefi olmayan kayıtlar (kardiyo, rotator cuff...) uygunluk puanına katılmaz */
EXERCISES.forEach(e => { e.neutral = Object.values(e.mus).every(v => !v); });

/* Bir antrenmanda hangi kaslar var. plan: program kurarken doldurulacak kaslar, ex: kıyas örneğindeki hareketler */
const LEGS_EX = ['squat', 'legext', 'rdl', 'llcurl', 'scalf', 'crunch'], LEGS_MUS = ['quads', 'hams', 'glutes', 'adds', 'calves', 'abs'];
const PARTS = {
  full:   { short: 'Full', plan: ['chest', 'uchest', 'lats', 'uback', 'quads', 'hams', 'glutes', 'adds', 'sdelt', 'rdelt', 'triceps', 'biceps', 'calves', 'abs'], ex: ['squat', 'bench', 'pulldown', 'rdl', 'incdb', 'cablewrow', 'legext', 'llcurl', 'dblateral', 'bbcurl', 'pushdown', 'scalf', 'crunch'] },
  upper:  { short: 'Upper', plan: ['chest', 'uchest', 'lats', 'uback', 'sdelt', 'rdelt', 'triceps', 'biceps'], ex: ['bench', 'incdb', 'pulldown', 'cablewrow', 'dblateral', 'bbcurl', 'pushdown'] },
  lower:  { short: 'Lower', plan: LEGS_MUS, ex: LEGS_EX },
  push:   { short: 'Push', plan: ['chest', 'uchest', 'sdelt', 'triceps'], ex: ['bench', 'incdb', 'dblateral', 'pushdown'] },
  pull:   { short: 'Pull', plan: ['lats', 'uback', 'rdelt', 'biceps'], ex: ['pulldown', 'cablewrow', 'bbcurl'] },
  legs:   { short: 'Legs', plan: LEGS_MUS, ex: LEGS_EX },
  torso:  { short: 'Torso', plan: ['chest', 'uchest', 'lats', 'uback', 'sdelt', 'rdelt'], ex: ['bench', 'incdb', 'pulldown', 'cablewrow', 'dblateral'] },
  limbs:  { short: 'Limbs', plan: ['quads', 'hams', 'glutes', 'adds', 'triceps', 'biceps', 'calves', 'abs'], ex: ['squat', 'legext', 'rdl', 'llcurl', 'bbcurl', 'pushdown', 'scalf', 'crunch'] },
  front:  { short: 'Ön', plan: ['chest', 'uchest', 'quads', 'adds', 'sdelt', 'triceps', 'abs'], ex: ['bench', 'incdb', 'squat', 'legext', 'dblateral', 'pushdown', 'crunch'] },
  rear:   { short: 'Arka', plan: ['lats', 'uback', 'hams', 'glutes', 'rdelt', 'biceps', 'calves'], ex: ['pulldown', 'cablewrow', 'rdl', 'llcurl', 'bbcurl', 'scalf'] },
  chestback: { short: 'Göğüs sırt', plan: ['chest', 'uchest', 'lats', 'uback'], ex: ['bench', 'incdb', 'pulldown', 'cablewrow'] },
  deltarm:   { short: 'Omuz kol', plan: ['sdelt', 'rdelt', 'triceps', 'biceps'], ex: ['dblateral', 'bbcurl', 'pushdown'] },
  chesttri:  { short: 'Göğüs triceps', plan: ['chest', 'uchest', 'triceps'], ex: ['bench', 'incdb', 'pushdown'] },
  backbi:    { short: 'Sırt biceps', plan: ['lats', 'uback', 'biceps'], ex: ['pulldown', 'cablewrow', 'bbcurl'] },
  legdelt:   { short: 'Bacak omuz', plan: ['quads', 'hams', 'glutes', 'adds', 'sdelt', 'rdelt', 'calves', 'abs'], ex: ['squat', 'legext', 'rdl', 'llcurl', 'dblateral', 'scalf', 'crunch'] },
  chest:  { short: 'Göğüs', plan: ['chest', 'uchest'], ex: ['bench', 'incdb'] },
  back:   { short: 'Sırt', plan: ['lats', 'uback'], ex: ['pulldown', 'cablewrow'] },
  delts:  { short: 'Omuz', plan: ['sdelt', 'rdelt', 'abs'], ex: ['dblateral', 'crunch'] },
  arms:   { short: 'Kol', plan: ['triceps', 'biceps'], ex: ['bbcurl', 'pushdown'] },
  legday: { short: 'Bacak', plan: ['quads', 'hams', 'glutes', 'adds', 'calves'], ex: ['squat', 'legext', 'rdl', 'llcurl', 'scalf'] },
};

for (const p of Object.values(PARTS)) p.short = $n(p.short);

/* Bilinen antrenman sistemleri: id | ad | döngü | günler (gün numarası:antrenman) | kısa açıklama */
const SYSTEMS = `
fb2|Full body ×2|7|0:full 3:full|Her antrenmanda bütün vücut. Haftada 2 gün ayırabilene en uygunu.
ul1|Upper / Lower ×1|7|0:upper 3:lower|Bir gün üst, bir gün alt. Her kas haftada bir kez çalışır.
fb3|Full body ×3|7|0:full 2:full 4:full|Her antrenmanda bütün vücut. Her kas haftada 3 kez çalışır.
ulf|Upper / Lower / Full|7|0:upper 2:lower 4:full|Üst, alt, sonra bütün vücut. Her kas haftada 2 kez çalışır.
ppl1|Push / Pull / Legs ×1|7|0:push 2:pull 4:legs|İtiş, çekiş, bacak. Her kas haftada bir kez çalışır.
bro3|Göğüs triceps, sırt biceps, bacak omuz|7|0:chesttri 2:backbi 4:legdelt|Salonda en sık verilen 3 günlük bölgesel program.
ul2|Upper / Lower ×2|7|0:upper 1:lower 3:upper 4:lower|Üst ve alt, ikişer kez. Her kas haftada 2 kez çalışır.
pplu|Push / Pull / Legs / Upper|7|0:push 1:pull 2:legs 4:upper|PPL'e bir üst gün eklenir. Üst vücut 2, bacak 1 kez çalışır.
tl2|Torso / Limbs ×2|7|0:torso 1:limbs 3:torso 4:limbs|Bir gün gövde, bir gün kol ve bacak. Kollar dinçken çalışır.
ap2|Ön / Arka ×2|7|0:front 1:rear 3:front 4:rear|Anterior / Posterior. Bir gün vücudun önü, bir gün arkası.
ulppl|Upper / Lower / Push / Pull / Legs|7|0:upper 1:lower 3:push 4:pull 5:legs|ULPPL. 5 günde her kas haftada 2 kez çalışır.
pplul|Push / Pull / Legs / Upper / Lower|7|0:push 1:pull 2:legs 4:upper 5:lower|PPLUL. ULPPL ile aynı mantık, hafta PPL ile başlar.
pplpp|Push / Pull / Legs / Push / Pull|7|0:push 1:pull 2:legs 3:push 4:pull|PPLPP. Üst vücut 2 kez, bacak 1 kez çalışır.
bro|Bölgesel (bro split)|7|0:chest 1:back 2:delts 3:arms 4:legday|Her gün bir bölge. Her kas haftada bir kez çalışır.
ppl|Push / Pull / Legs ×2|7|0:push 1:pull 2:legs 3:push 4:pull 5:legs|PPLPPL. İtiş, çekiş, bacak, ikişer kez.
arnold|Arnold split|7|0:chestback 1:deltarm 2:legs 3:chestback 4:deltarm 5:legs|Göğüs ve sırt, omuz ve kol, bacak, ikişer kez.
ul3|Upper / Lower ×3|7|0:upper 1:lower 2:upper 3:lower 4:upper 5:lower|Üst ve alt, üçer kez. Antrenmanlar kısa tutulmalı.
fbeod|Gün aşırı full body|2|0:full|FBEOD. Bir gün bütün vücut, bir gün dinlenme. Günler her hafta kayar.
ulr|Upper / Lower / Dinlenme|3|0:upper 1:lower|İki gün antrenman, bir gün dinlenme, baştan. Günler her hafta kayar.
pplr|Push / Pull / Legs / Dinlenme|4|0:push 1:pull 2:legs|Üç gün antrenman, bir gün dinlenme, baştan. Günler her hafta kayar.
`.trim().split('\n').map(l => {
  const [id, name, cycle, days, note] = l.split('|');
  return { id, name: $n(name), note: $n(note), cycle: +cycle, plan: days.split(' ').map(x => x.split(':')).map(([d, k]) => [+d, k]) };
});
/* Kurulacak antrenmanların adı. Metne yazılıp geri okunabilmeli, adına göre kas sıralaması da FOR_NAME'den gelir */
const PART_TR = { full: 'Full body', upper: 'Upper', lower: 'Lower', push: 'Push', pull: 'Pull', legs: 'Legs', torso: 'Torso', limbs: 'Limbs', front: 'Anterior', rear: 'Posterior', chestback: 'Göğüs ve sırt', deltarm: 'Omuz ve kol',
  chesttri: 'Göğüs ve triceps', backbi: 'Sırt ve biceps', legdelt: 'Bacak ve omuz', chest: 'Göğüs', back: 'Sırt', delts: 'Omuz', arms: 'Kol', legday: 'Bacak' }, PART_NAME = Object.fromEntries(Object.entries(PART_TR).map(([k, n]) => [k, $n(n)]));
/* Aynı antrenman haftada iki kez yapılıyorsa tek antrenman, iki gün olarak kurulur */
const systemSessions = sys => [...new Set(sys.plan.map(p => p[1]))].map(k => ({ kind: k, name: PART_NAME[k], days: sys.plan.filter(p => p[1] === k).map(p => p[0]), mus: PARTS[k].plan }));

/* Kıyas örneği: her sistem aynı hareketler ve aynı haftalık setle yazılır, aradaki fark yalnızca günlere dağılımdır.
   Kayan döngülerde set döngü uzunluğuna göre en yakın tam sayıya yuvarlanır. */
const WEEKLY = { bench: [6, '6-10'], incdb: [4, '8-12'], pulldown: [6, '8-12'], cablewrow: [4, '8-12'], dblateral: [6, '10-15'], bbcurl: [6, '8-12'], pushdown: [6, '8-12'],
  squat: [6, '5-8'], legext: [4, '10-15'], rdl: [6, '6-10'], llcurl: [4, '8-12'], scalf: [6, '8-12'], crunch: [4, '10-15'] };
const WEEK_DAYS = [$t`Pazartesi`, $t`Salı`, $t`Çarşamba`, $t`Perşembe`, $t`Cuma`, $t`Cumartesi`, $t`Pazar`];
function systemText(sys) {
  const L = sys.cycle, seen = {}, count = {};
  sys.plan.forEach(([, k]) => PARTS[k].ex.forEach(e => { count[e] = (count[e] || 0) + 1; }));
  const list = sys.plan.map(([day, k]) => ({ day, k, body: PARTS[k].ex.map(e => {
    const total = Math.max(count[e], Math.round(WEEKLY[e][0] * L / 7)), n = seen[e] = (seen[e] ?? -1) + 1, turn = (n + Object.keys(WEEKLY).indexOf(e)) % count[e]; // artan setler günlere dönüşümlü düşer
    return `${EX[e].name} ${Math.floor(total / count[e]) + (turn < total % count[e] ? 1 : 0)}x${WEEKLY[e][1]}`; }).join('\n') }));
  const groups = []; // aynı içerikli günler birleşir
  list.forEach(x => { const g = groups.find(g => g.k === x.k && g.body === x.body); if (g) g.days.push(x.day); else groups.push({ k: x.k, body: x.body, days: [x.day] }); });
  return (L === 7 ? '' : $t`Döngü: ${L} gün\n`) + groups.map(g => { const same = groups.filter(x => x.k === g.k);
    return `${g.days.map(d => L === 7 ? WEEK_DAYS[d] : $t`Gün ${d + 1}`).join(', ')}: ${PART_NAME[g.k]}${same.length > 1 ? ` ${'ABCDEF'[same.indexOf(g)]}` : ''}\n${g.body}`; }).join('\n');
}

/* Antrenman adına göre önce gösterilecek kaslar */
const FOR_NAME = [
  [/push|itis/, ['chest', 'uchest', 'fdelt', 'sdelt', 'triceps']], [/pull|cekis/, ['lats', 'uback', 'rdelt', 'biceps', 'forearm']],
  [/upper|ust vucut|torso/, ['chest', 'uchest', 'lats', 'uback', 'sdelt', 'rdelt', 'biceps', 'triceps']], [/limb/, ['quads', 'hams', 'glutes', 'biceps', 'triceps', 'calves', 'abs']], [/anterior/, ['chest', 'uchest', 'quads', 'sdelt', 'fdelt', 'triceps', 'abs']], [/posterior/, ['lats', 'uback', 'hams', 'glutes', 'rdelt', 'biceps', 'calves']],
  [/leg|lower|bacak|alt vucut/, ['quads', 'hams', 'glutes', 'calves', 'adds', 'abs', 'hipflex']],
  [/gogus|chest/, ['chest', 'uchest', 'triceps']], [/sirt|back/, ['lats', 'uback', 'rdelt', 'biceps']], [/omuz|shoulder/, ['sdelt', 'fdelt', 'rdelt', 'uback', 'cuff']], [/\bkol\b|\barms?\b/, ['biceps', 'triceps', 'forearm', 'wrist']],
];

/* Elle yazılmış örnekler. Set sayıları bilerek farklı: düşük hacimliler yaklaşımın hedefi, yüksek hacimliler yaygın hata */
const PRESETS = [
  { id: 'fb3lo', name: 'Full body ×3, düşük hacim', text:
`Pazartesi, Çarşamba, Cuma: Full body
Machine lateral raise 2x5-8
Pec deck fly 1x5-8
Incline machine press 1x5-8
Machine pulldown 1x5-8
Chest supported row (dar tutuş) 1x5-8
Kelso shrug 2x5-8
Reverse pec deck 1x5-8
Dirsek destekli curl 1x5-8
Triceps pushdown 1x5-8
Leg extension 1x5-8
Leg press 1x5-8
Seated leg curl 1x5-8
45° hip extension 1x5-8
Hip thrust 1x5-8
Standing calf raise 2x5-8
Cable crunch 1x5-8
RIR 1
Dinlenme 3 dk` },
  { id: 'ulfb', name: 'Upper, Lower, 2 full body', text:
`Pazartesi, Perşembe, Cumartesi: Üst
Machine lateral raise 2x5-8
Machine pulldown 1x5-8
Machine high row 1x5-8
Pec deck fly 1x5-8
Incline machine press 1x5-8
Cable rear delt fly 1x5-8
Kelso shrug 2x5-8
Dirsek destekli curl 1x5-8
Triceps pushdown 1x5-8
Salı, Perşembe, Cumartesi: Alt
Leg extension 2x5-8
Seated leg curl 1x5-8
45° hip extension 2x5-8
Standing calf raise 2x5-8
Cable crunch 2x5-8
RIR 1
Dinlenme 3 dk` },
  { id: 'fbeodlo', name: 'Gün aşırı full body, düşük hacim', text:
`Gün aşırı: Full body
Machine lateral raise 2x5-8
Pec deck fly 1x5-8
Incline machine press 1x5-8
Machine pulldown 1x5-8
Chest supported row (dar tutuş) 1x5-8
Kelso shrug 2x5-8
Reverse pec deck 1x5-8
Dirsek destekli curl 1x5-8
Triceps pushdown 1x5-8
Leg extension 1x5-8
Leg press 1x5-8
Seated leg curl 1x5-8
Hip thrust 1x5-8
Standing calf raise 1x5-8
Cable crunch 1x5-8
RIR 1
Dinlenme 3 dk` },
  { id: 'ulrlo', name: 'Upper, lower, dinlenme, düşük hacim', text:
`Döngü: 3 gün
Gün 1: Upper
Machine lateral raise 3x5-8
Pec deck fly 2x5-8
Incline machine press 1x5-8
Machine pulldown 1x5-8
Chest supported row (dar tutuş) 1x5-8
Chest supported row 2x5-8
Kelso shrug 1x5-8
Reverse pec deck 1x5-8
Dirsek destekli curl 2x5-8
Triceps pushdown 2x5-8
Gün 2: Lower
Leg extension 2x5-8
Leg press 1x5-8
Seated leg curl 2x5-8
Romanian deadlift 1x5-8
Standing calf raise 3x5-8
Cable crunch 2x5-8
RIR 1
Dinlenme 3 dk` },
  { id: 'pplhi', name: 'Push pull legs ×2, yüksek hacim', text:
`Pazartesi, Perşembe: Push
Bench press 4x8-10
Incline dumbbell press 3x8-12
Cable fly 3x12-15
Overhead press 3x8-10
Lateral raise 4x12-15
Triceps pushdown 3x10-12
Overhead extension 3x10-12
Salı, Cuma: Pull
Barbell row 4x8-10
Lat pulldown 3x8-12
Dumbbell row 3x10-12
Face pull 3x15-20
Barbell curl 3x8-12
Hammer curl 3x10-12
Çarşamba, Cumartesi: Legs
Squat 4x6-8
Leg press 3x10-12
Leg extension 3x12-15
Romanian deadlift 3x8-10
Leg curl 3x10-12
Calf raise 4x12-15` },
  { id: 'brohi', name: 'Bölgesel, yüksek hacim', text:
`Pazartesi: Göğüs
Bench press 4x10
Incline dumbbell press 4x10
Cable crossover 4x15
Dumbbell fly 3x12
Salı: Sırt
Lat pulldown 4x10
Barbell row 4x10
Seated cable row 4x12
Deadlift 3x8
Çarşamba: Omuz
Military press 4x10
Lateral raise 4x15
Front raise 3x12
Reverse fly 3x15
Shrug 4x12
Perşembe: Kol
Barbell curl 4x10
Hammer curl 3x12
Triceps pushdown 4x12
Skull crusher 3x10
Cuma: Bacak
Squat 4x10
Leg press 4x12
Leg extension 3x15
Leg curl 4x12
Calf raise 4x15` },
];

/* Kanat hareketlerinin düzlemi: frontal (omuz adduksiyonu) ve sagittal (omuz ekstansiyonu). İkisi birlikte farklı lifleri hedefler.
   Ekranda Kanat (frontal) ve Kanat (sagittal) diye görünür; toparlanma ve puan için tek kastır */
const LAT_PLANE = Object.fromEntries([
  ...['pulldown', 'mpulldown', 'flapf', 'pullup', 'apullup'].map(id => [id, 'frontal']),
  ...['cgpulldown', 'sapulldown', 'flaps', 'chinup', 'pullover', 'spullover', 'csrown', 'sarow', 'cablerow', 'tbarn', 'meadows', 'bbrown', 'dbrow', 'highrow', 'npullup', 'ugpulldown', 'incdbrow', 'larow', 'kroc', 'oarmkneel'].map(id => [id, 'sagittal']),
]);
/* Hareketin ana hedefi. Row ve sagittal flap arka omza da 1 set yazar ama sırt hareketidir: arka omuz günü hareketi ya da arka omuz seçeneği sayılmaz */
const aimsAt = (e, k) => e.mus[k] === 1 && !(k === 'rdelt' && Object.entries(e.mus).some(([m, c]) => m !== k && c === 1));
for (const p of PRESETS) p.name = $n(p.name);
if (typeof module !== 'undefined') module.exports = { CUE, fitOf, aimsAt, PART_TR, MUSCLES, EXERCISES, POOL, EX, LAT_PLANE, PRESETS, SYSTEMS, PARTS, PART_NAME, systemSessions, systemText };
