/* Kaslar ve hareket veritabanı.
   w: kasın puandaki ağırlığı (0 = haritada gösterilir ama puana girmez).
   rec: toparlanma süresi çarpanı (yazmıyorsa 1). Sıralama Chen 2011 ve 2019'dan: kol ve göğüs en çok, arka bacak orta, ön bacak ve baldır en az hasar alıyor.
   Çarpanların büyüklüğü tahmin: o çalışmalar antrenmansız kişilerde, Belcher 2019 ise antrenmanlılarda bench ile squat arasında fark bulmadı.
   Yan omuz, arka omuz ve üst sırt için ölçüm yok; Ağırsağlam ve Bilimsel Obez'in görüşü. */
const MUSCLES = {
  chest:   { name: 'Göğüs',        w: 1, rec: 1.2 },
  lats:    { name: 'Kanat',        w: 1 },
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
  adds:    { name: 'İç bacak',     w: 0 },
  erector: { name: 'Bel',          w: 0 },
};

/* id | ad | kaslar (1 = ana hedef, .5 = yardımcı) | uygunluk 0-10 | yorgunluk çarpanı | takma adlar | not | daha iyi alternatif
   Uygunluk: stabilite, hedef kası ne kadar doğrudan çalıştırdığı ve yüklenebilirlik. Uzman görüşüne dayalı bir yorumdur, ölçüm değildir. */
const EXERCISES = `
pecdeck|Pec deck fly|chest:1|10|1|pec deck,peck deck,pektek,pec dec,butterfly,kelebek,machine fly,makine fly,chest fly machine|
cablefly|Cable fly|chest:1|8.5|1|cable fly,incline cable fly,incline bench cable fly,low to high fly,low to high cable fly,cable cross,crossover,cable crossover,kablo fly,fly,chest fly,flye|
dbfly|Dumbbell fly|chest:1|6|1.1|dumbbell fly,dumbbell flye|Kısa kas boyunda direnç neredeyse sıfırlanır|pecdeck
mpress|Machine chest press|chest:1,triceps:.5,fdelt:.5|9.5|1|machine chest press,chest press,makine press,hammer press,makine gogus press,gogus press,seated chest press|
incmpress|Incline machine press|chest:1,fdelt:.5,triceps:.5|9.5|1|incline machine press,machine incline press,incline chest press,incline press,incline hammer press,incline makine press|
smithinc|Smith machine incline press|chest:1,fdelt:.5,triceps:.5|9|1.05|smith incline press,smith machine incline press,incline smith press,smith incline|
smithbench|Smith machine bench press|chest:1,triceps:.5,fdelt:.5|8.5|1.05|smith bench press,smith machine bench press,smith bench,smith press|
bench|Barbell bench press|chest:1,triceps:.5,fdelt:.5|7.5|1.1|barbell bench press,bench press,bench,flat bench,duz bench,barbell press,gogus itis|
incbench|Incline barbell press|chest:1,fdelt:.5,triceps:.5|7.5|1.1|incline barbell press,incline bench press,incline bench,egimli bench,incline barbell bench press|
dbbench|Dumbbell bench press|chest:1,triceps:.5,fdelt:.5|7|1.1|dumbbell bench press,dumbbell press,flat dumbbell press,dumbbell bench,dumbbell chest press|
incdb|Incline dumbbell press|chest:1,fdelt:.5,triceps:.5|7|1.1|incline dumbbell press,incline dumbbell bench press,egimli dumbbell press,incline dumbbell bench|
decbench|Decline press|chest:1,triceps:.5|7|1.1|decline press,decline bench press,decline bench|
dips|Dips|chest:1,triceps:1,fdelt:.5|7|1.2|dips,dip,paralel,weighted dips,paralel bar|
pushup|Push up|chest:1,triceps:.5,fdelt:.5|5|1|push up,push ups,sinav|Yük artırmak zor, tükeniş yüksek tekrara kayar|mpress

pulldown|Lat pulldown|lats:1,biceps:.5,uback:.5|8.5|1|lat pull down,lat pulley,wide grip lat pull down,wide grip pull down,pull down,lat cekis,kanat cekis,lat machine,close grip pull down,neutral grip pull down|
sapulldown|Single arm pulldown|lats:1,biceps:.5|9|1|single arm pull down,single arm lat pull down,tek kol pull down,tek kol lat pull down,unilateral pull down|
mpulldown|Machine pulldown|lats:1,biceps:.5,uback:.5|9.5|1|machine pull down,hammer pull down,iso lateral pull down,makine pull down,high row,machine high row|
flapf|Frontal flap|lats:1|10|1|frontal flap,flap,lat flap,cuff pull down,lateral flap,yan flap,keenan flap|
flaps|Sagittal flap|lats:1|10|1|sagittal flap,on flap,front flap,cuff pull over|
pullup|Pull up|lats:1,biceps:.5,uback:.5|8|1.1|pull up,pull ups,barfiks,weighted pull up,agirlikli barfiks,assisted pull up,machine assisted pull up|
chinup|Chin up|lats:1,biceps:1,uback:.5|7.5|1.1|chin up,chin ups,ters barfiks,weighted chin up|
pullover|Cable pullover|lats:1|6.5|1|pull over,cable pull over,straight arm pull down,lat prayer,duz kol cekis,rope pull over|Ayakta yapılınca yüklenebilirlik düşer, baş üstünde kanadın kaldıracı zayıf|flaps
spullover|Seated pullover|lats:1|9|1|seated pull over,seated cable pull over,machine pull over,makine pull over,top half pull over,incline bench pull over|
csrow|Chest supported row|uback:1,lats:.5,rdelt:.5,biceps:.5|9.5|1|chest supported row,bench supported row,chest supported t bar row,gogus destekli row,machine row,makine row,seated machine row,chest supported machine row,hammer row,iso row,seal row,wide grip machine row|
sarow|Single arm machine row|lats:1,uback:.5,biceps:.5|9.5|1|single arm machine row,single arm row,unilateral machine row,tek kol row,tek kol makine row,single arm cable row|
cablerow|Seated cable row|lats:1,uback:.5,rdelt:.5,biceps:.5|8|1.05|seated cable row,cable row,seated row,low row,oturarak row,kurek,kurek cekis,row|
tbar|T-bar row|uback:1,lats:.5,biceps:.5,rdelt:.5,erector:.5|7|1.2|t bar row,tbar row,t bar|
bbrow|Barbell row|uback:1,lats:.5,biceps:.5,rdelt:.5,erector:.5|5|1.4|barbell row,bent over row,pendlay row,bent over barbell row,yates row|Bel ve denge, sırttan önce yorulur|csrow
dbrow|Dumbbell row|lats:1,uback:.5,biceps:.5|6|1.1|dumbbell row,single arm dumbbell row,one arm dumbbell row,tek kol dumbbell row,dumbbell kurek,one arm row|Gövde stabil değil, ağırlık çabuk yetersiz kalır|sarow
kelso|Kelso shrug|uback:1|10|1|kelso shrug,kelso,chest supported shrug|
shrug|Shrug|uback:.5|7|1|shrug,shrugs,dumbbell shrug,barbell shrug,trap bar shrug,omuz silkme,trapez,cable shrug,smith shrug,smith machine shrug|Üst trapezi çalıştırır, orta ve alt trapezi atlar|kelso
yraise|Y raise|uback:.5|8|1|y raise,incline y raise,trx y raise|Yalnızca alt trapezi çalıştırır|
facepull|Face pull|rdelt:1,uback:.5|6.5|1|face pull,face pulls|Yüklenmesi zor, hedef kas dağınık|revpec

mlateral|Machine lateral raise|sdelt:1|10|1|machine lateral raise,lateral raise machine,makine lateral raise,seated machine lateral raise,makine yana acis|
cuffl|Cuffed cable lateral raise|sdelt:1|10|1|cuffed cable lateral raise,cuff lateral raise,cable lateral raise cuff,cuffed lateral raise|
clateral|Cable lateral raise|sdelt:1|9|1|cable lateral raise,cable lateral,kablo lateral raise,kablo yana acis,single arm cable lateral raise|
cslateral|Chest supported lateral raise|sdelt:1|9|1|chest supported lateral raise,incline lateral raise|
dblateral|Dumbbell lateral raise|sdelt:1|8|1|dumbbell lateral raise,lateral raise,lateral raises,lateral,side raise,yana acis,yan acis,yan omuz,omuz acis,dumbbell lateral|
upright|Upright row|sdelt:1,uback:.5|7|1|upright row,dik kurek,cable upright row|
mohp|Machine shoulder press|fdelt:1,sdelt:.5,triceps:.5|8.5|1|machine shoulder press,shoulder press machine,makine omuz press,makine shoulder press,smith shoulder press,smith machine shoulder press,smith overhead press,smith machine overhead press,high incline smith press,high incline smith machine overhead press|
dbohp|Dumbbell shoulder press|fdelt:1,sdelt:.5,triceps:.5|7|1.1|dumbbell shoulder press,shoulder press,omuz press,seated dumbbell press,dumbbell omuz press,dumbbell overhead press|
ohp|Overhead press|fdelt:1,sdelt:.5,triceps:.5|6|1.2|overhead press,ohp,military press,barbell shoulder press,standing press,push press,barbell overhead press|Ayakta denge sınırlayıcı olur|mohp
arnold|Arnold press|fdelt:1,sdelt:.5,triceps:.5|5|1.1|arnold press,arnold|Döndürme hareketi ekstra uyarı getirmez|mohp
fraise|Front raise|fdelt:1|5|1|front raise,on acis,one acis,dumbbell front raise,plate raise|Ön omuz preslerde zaten çalışıyor|mohp
revpec|Reverse pec deck|rdelt:1,uback:.5|10|1|reverse pec deck,rear delt machine,reverse butterfly,ters pec deck,rear delt fly machine,reverse machine fly,ters kelebek,machine rear delt fly|
crear|Cable rear delt fly|rdelt:1|9|1|cable rear delt fly,cable reverse fly,rear delt cable,rear delt fly,rear delt,arka omuz,arka omuz kablo,scarecrow,cable scarecrow,rear delt row|
dbrear|Dumbbell reverse fly|rdelt:1,uback:.5|6|1|dumbbell reverse fly,reverse fly,bent over lateral raise,dumbbell rear delt fly,egilerek yana acis|Serbest eğilme pozisyonu stabil değil|revpec

preacher|Preacher curl|biceps:1|9.5|1|preacher curl,machine preacher curl,larry scott,machine curl,makine curl,scott curl,preacher|
ccurl|Cable curl|biceps:1|9|1|cable curl,kablo curl,bayesian curl,face away curl,cable face away curl,single arm cable curl|
inccurl|Incline curl|biceps:1|8|1|incline curl,incline dumbbell curl,incline bench curl|
dbcurl|Dumbbell curl|biceps:1|7.5|1|dumbbell curl,biceps curl,bicep curl,curl,alternating curl,concentration curl,spider curl,pazu|
bbcurl|Barbell curl|biceps:1|7|1.1|barbell curl,ez bar curl,ez curl,z bar curl,barbell biceps curl|
hammer|Hammer curl|biceps:1,forearm:.5|7|1|hammer curl,cekic curl,rope hammer curl,cable rope curl,rope curl,cekic|Biceps yine çalışır ama avuç yukarı tutuşta daha güçlü çalışır|ccurl
pushdown|Triceps pushdown|triceps:1|9.5|1|triceps push down,tricep push down,push down,rope push down,triceps press down,cable triceps,triceps cable,triceps extension,tricep extension,triceps itis|
ohext|Overhead triceps extension|triceps:1|9|1|overhead triceps extension,overhead extension,overhead cable extension,overhead tricep extension,bas ustu triceps,french press,katana,katana extension|Pushdown ile farkı tartışmalı
skull|Skull crusher|triceps:1|7.5|1.1|skull crusher,skull crushers,skullcrusher,lying triceps extension,jm press,nose crusher,dumbbell nose crusher|
smithskull|Smith skull crusher|triceps:1|8.5|1.05|smith skull crusher,smith machine skull crusher,smith nose crusher,smith machine nose crusher|
cgbench|Close grip bench press|triceps:1,chest:.5,fdelt:.5|7|1.1|close grip bench press,close grip bench,dar tutus bench|
kickback|Triceps kickback|triceps:1|5|1|triceps kickback,kickback,kick back,tricep kickback|Direnç profili zayıf ve yüklenmesi zor|pushdown
benchdip|Bench dips|triceps:1,fdelt:.5|5|1|bench dips,bench dip,sehpa dips,triceps dips bench|Yük artırmak zor, omuz sınırlayıcı olabilir|pushdown
revcurl|Reverse curl|forearm:1,biceps:.5|8|1|reverse curl,ters curl,reverse barbell curl,ez bar reverse curl|
wristf|Wrist curl|forearm:1|9|1|wrist curl,wrist flexion,bilek curl,wrist curls,forearm curl,on kol|
wriste|Wrist extension|forearm:1|9|1|wrist extension,reverse wrist curl,supination,wrist rotation,bilek dondurme|

legext|Leg extension|quads:1|10|1|leg extension,leg extensions,bacak acma,diz ekstansiyon,quad extension|
hack|Hack squat|quads:1,glutes:.5,adds:.5|9|1.25|hack squat,hack,machine squat,v squat|
pendulum|Pendulum squat|quads:1,glutes:.5,adds:.5|9.5|1.25|pendulum squat,belt squat,pendulum|
legpress|Leg press|quads:1,glutes:.5,adds:.5|8.5|1.2|leg press,bacak press,45 leg press|
smithsq|Smith machine squat|quads:1,glutes:.5,adds:.5|8.5|1.25|smith squat,smith machine squat|
squat|Barbell squat|quads:1,glutes:.5,adds:.5,erector:.5|6.5|1.5|barbell squat,squat,back squat,high bar squat,low bar squat,comelme|Çok yorar: yüksek frekansta toparlanmayı zorlaştırır|hack
fsquat|Front squat|quads:1,glutes:.5,erector:.5|6|1.5|front squat,goblet squat|Tutuş ve sırt, bacaktan önce yorulabilir|hack
sissy|Sissy squat|quads:1|7|1|sissy squat|Yük artırmak leg extension kadar kolay değil|legext
bss|Bulgarian split squat|quads:1,glutes:1,adds:.5|6.5|1.3|bulgarian split squat,split squat,bulgarian,bss|Denge, hedef kasın aktivasyonunu sınırlar|legpress
lunge|Lunge|quads:1,glutes:1,adds:.5|5|1.4|lunge,lunges,walking lunge,adimlama,step up|Stabilite düşük, yorgunluk yüksek|legpress
slcurl|Seated leg curl|hams:1|10|1|seated leg curl,seated hamstring curl,oturarak leg curl,leg curl,hamstring curl,bacak bukme|
nordic|Nordic curl|hams:1|7|1.3|nordic curl,nordic hamstring curl,nordic|
llcurl|Lying leg curl|hams:1|8.5|1|lying leg curl,lying hamstring curl,prone leg curl,yatarak leg curl,standing leg curl|
rdl|Romanian deadlift|hams:1,glutes:1,erector:.5,adds:.5|7.5|1.4|romanian deadlift,rdl,stiff leg deadlift,sldl,romen deadlift,dumbbell rdl,smith rdl,stiff leg,dumbbell romanian deadlift,barbell rdl|
hipext|45° hip extension|hams:1,glutes:1,erector:.5|8.5|1.1|45 hip extension,single leg back extension,single leg 45 back extension,hip extension,glute ham,hip extension hamstring|
backext|Back extension|erector:1,glutes:.5,hams:.5|8.5|1.1|back extension,jefferson curl,hyperextension,hiperekstansiyon,bel ekstansiyon,ters mekik,reverse hyper|
deadlift|Deadlift|hams:1,glutes:1,erector:1,uback:.5|4.5|1.8|deadlift,conventional deadlift,yerden kaldiris,rack pull|Uyarısına göre yorgunluğu çok yüksek|rdl
trapdl|Trap bar / sumo deadlift|quads:1,glutes:1,hams:.5,adds:.5,erector:.5|5|1.7|trap bar deadlift,sumo deadlift,hex bar deadlift,trap bar,sumo|Uyarısına göre yorgunluğu yüksek|legpress
gm|Good morning|hams:1,glutes:.5,erector:1|5|1.5|good morning,good mornings|Bel sınırlayıcı olur|rdl
hipthrust|Hip thrust|glutes:1|9|1.15|hip thrust,hip thrust machine,machine hip thrust,glute bridge,barbell hip thrust,kalca kopru|
gkick|Glute kickback|glutes:1|8|1|glute kickback,cable glute kickback,cable kickback,glute machine,kalca odak|
abductor|Hip abductor|glutes:.5|7.5|1|hip abductor,abductor,hip abduction,abduction,dis bacak,abductor machine|Kalçanın üst-yan kısmı; ana kalça hareketinin yerini tutmaz
adductor|Hip adductor|adds:1|10|1|hip adductor,adductor,hip adduction,adduction,ic bacak,adductor machine|
scalf|Standing calf raise|calves:1|9.5|1|standing calf raise,calf raise,calf raises,calf,calves,leg press calf raise,baldir,calf press,smith calf raise,machine calf raise|
secalf|Seated calf raise|calves:1|6|1|seated calf raise,oturarak calf raise,oturarak baldir|Diz bükülüyken baldırın büyük kısmı az çalışır|scalf
tib|Tibialis raise|calves:0|7|1|tibialis raise,tibialis,tib raise|
crunch|Cable crunch|abs:1|9.5|1|cable crunch,rope crunch,machine crunch,kablo crunch,weighted crunch,decline crunch,weighted decline crunch,ab machine,makine crunch,kablo mekik|
legraise|Hanging leg raise|abs:1|7|1|hanging leg raise,leg raise,leg raises,knee raise,hanging knee raise,dragon flag,bacak kaldirma,captains chair|Pelvisi bükmezsen yükü kalça bükücüler alır|crunch
situp|Crunch|abs:1|6.5|1|crunch,sit up,mekik,crunches,abs,karin,russian twist,side bend,pec deck rotation|Ek yük olmadan progresif yüklenme zor|crunch
abwheel|Ab wheel rollout|abs:1|8|1|ab wheel,ab roller,ab rollout,ab wheel rollout,barbell rollout,rollout|
chop|Cable chop|abs:.5|8|1|cable chop,wood chop,woodchopper,half kneeling chop,windshield wipers|Yan karını çalıştırır, ana karın hareketinin yerini tutmaz|
plank|Plank|abs:1|4|1|plank,side plank|Eklem hareketi yok, yüklenmesi zor|crunch
erot|External rotation|rdelt:0|8|1|external rotation,internal rotation,rotator cuff,dis rotasyon,ic rotasyon|
neck|Neck flexion|uback:0|8|1|neck flexion,neck extension,neck curl,boyun|
cardio|Kardiyo|abs:0|5|1|kardiyo,cardio,kosu,yuruyus,treadmill,bisiklet,eliptik|
`.trim().split('\n').filter(Boolean).map(l => {
  const [id, name, mus, fit, fat, aliases, note, alt] = l.split('|');
  return {
    id, name, fit: +fit, fat: +fat, note: note || '', alt: alt || '',
    mus: Object.fromEntries(mus.split(',').map(p => p.split(':')).map(([k, v]) => [k, +v])),
    aliases: aliases.split(','),
  };
});
const EX = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
/* Gerçek bir kas hedefi olmayan kayıtlar (kardiyo, rotator cuff...) uygunluk puanına katılmaz */
EXERCISES.forEach(e => { e.neutral = Object.values(e.mus).every(v => !v); });

/* Boş programdan başlarken kurulan antrenmanlar */
const SPLITS_START = [
  { name: 'Full body', sets: 2, sessions: [['Full body', [0, 2, 4]]] },
  { name: 'Gün aşırı full body', sets: 1, cycle: 2, sessions: [['Full body', [0]]] },
  { name: 'Upper / Lower', sets: 3, sessions: [['Upper', [0, 3]], ['Lower', [1, 4]]] },
  { name: 'Push / Pull / Legs', sets: 3, sessions: [['Push', [0, 3]], ['Pull', [1, 4]], ['Legs', [2, 5]]] },
  { name: 'Bölgesel', sets: 3, sessions: [['Göğüs', [0]], ['Sırt', [1]], ['Omuz', [2]], ['Bacak', [3]], ['Kol', [4]]] },
  { name: 'Kendim kurayım', sets: 2, sessions: [['Antrenman 1', [0]]] },
];
/* Antrenman adına göre önce gösterilecek kaslar */
const FOR_NAME = [
  [/push|itis/, ['chest', 'fdelt', 'sdelt', 'triceps']], [/pull|cekis/, ['lats', 'uback', 'rdelt', 'biceps', 'forearm']],
  [/upper|ust vucut|torso/, ['chest', 'lats', 'uback', 'sdelt', 'rdelt', 'biceps', 'triceps']], [/leg|lower|bacak|alt vucut/, ['quads', 'hams', 'glutes', 'calves', 'adds', 'abs']],
  [/gogus|chest/, ['chest', 'triceps']], [/sirt|back/, ['lats', 'uback', 'rdelt', 'biceps']], [/omuz|shoulder/, ['sdelt', 'fdelt', 'rdelt', 'uback']], [/\bkol\b|\barms?\b/, ['biceps', 'triceps', 'forearm']],
];

const PRESETS = [
  { id: 'fb3', name: 'Full body ×3, düşük hacim', text:
`Pazartesi, Çarşamba, Cuma: Full body
Machine lateral raise 2x5-8
Pec deck fly 1x5-8
Incline machine press 1x5-8
Frontal flap 1x5-8
Chest supported row 1x5-8
Kelso shrug 1x5-8
Reverse pec deck 1x5-8
Preacher curl 2x5-8
Triceps pushdown 1x5-8
Overhead triceps extension 1x5-8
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
Frontal flap 1x5-8
Sagittal flap 1x5-8
Pec deck fly 1x5-8
Incline machine press 1x5-8
Cable rear delt fly 1x5-8
Kelso shrug 2x5-8
Preacher curl 1x5-8
Incline curl 1x5-8
Triceps pushdown 1x5-8
Overhead triceps extension 1x5-8
Salı, Perşembe, Cumartesi: Alt
Leg extension 2x5-8
Seated leg curl 1x5-8
45° hip extension 2x5-8
Standing calf raise 2x5-8
Cable crunch 2x5-8
RIR 1
Dinlenme 3 dk` },
  { id: 'fbeod', name: 'FBEOD (gün aşırı full body)', text:
`Gün aşırı: Full body
Machine lateral raise 2x5-8
Pec deck fly 1x5-8
Incline machine press 1x5-8
Sagittal flap 1x5-8
Chest supported row 1x5-8
Kelso shrug 1x5-8
Reverse pec deck 1x5-8
Preacher curl 1x5-8
Triceps pushdown 1x5-8
Leg extension 1x5-8
Leg press 1x5-8
Seated leg curl 1x5-8
Hip thrust 1x5-8
Standing calf raise 1x5-8
Cable crunch 1x5-8
RIR 1
Dinlenme 3 dk` },
  { id: 'ulr', name: 'Upper, lower, dinlenme', text:
`Döngü: 3 gün
Gün 1: Upper
Machine lateral raise 3x5-8
Pec deck fly 2x5-8
Incline machine press 1x5-8
Machine pulldown 2x5-8
Chest supported row 2x5-8
Reverse pec deck 1x5-8
Preacher curl 2x5-8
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
  { id: 'ul2', name: 'Upper / lower ×2', text:
`Pazartesi, Perşembe: Upper
Barbell bench press 3x6-10
Incline dumbbell press 2x8-12
Lat pulldown 3x8-12
Seated cable row 2x8-12
Dumbbell lateral raise 3x10-15
Barbell curl 3x8-12
Triceps pushdown 3x8-12
Salı, Cuma: Lower
Barbell squat 3x5-8
Leg extension 2x10-15
Romanian deadlift 3x6-10
Lying leg curl 2x8-12
Standing calf raise 3x8-12
Cable crunch 2x10-15` },
  /* ul2, ppl ve bro: aynı hareketler, aynı haftalık set. Kıyasta yalnızca günlere dağılımın farkı görünsün */
  { id: 'ppl', name: 'Push pull legs ×2', text:
`Pazartesi, Perşembe: Push
Barbell bench press 3x6-10
Incline dumbbell press 2x8-12
Dumbbell lateral raise 3x10-15
Triceps pushdown 3x8-12
Salı, Cuma: Pull
Lat pulldown 3x8-12
Seated cable row 2x8-12
Barbell curl 3x8-12
Çarşamba, Cumartesi: Legs
Barbell squat 3x5-8
Leg extension 2x10-15
Romanian deadlift 3x6-10
Lying leg curl 2x8-12
Standing calf raise 3x8-12
Cable crunch 2x10-15` },
  { id: 'bro', name: 'Bölgesel (bro split)', text:
`Pazartesi: Göğüs
Barbell bench press 6x6-10
Incline dumbbell press 4x8-12
Salı: Sırt
Lat pulldown 6x8-12
Seated cable row 4x8-12
Çarşamba: Omuz, karın
Dumbbell lateral raise 6x10-15
Cable crunch 4x10-15
Perşembe: Kol
Barbell curl 6x8-12
Triceps pushdown 6x8-12
Cuma: Bacak
Barbell squat 6x5-8
Leg extension 4x10-15
Romanian deadlift 6x6-10
Lying leg curl 4x8-12
Standing calf raise 6x8-12` },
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

if (typeof module !== 'undefined') module.exports = { MUSCLES, EXERCISES, EX, PRESETS, SPLITS_START };
