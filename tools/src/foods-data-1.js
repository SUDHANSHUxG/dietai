/* Diet AI food table. Everything the planner says about food comes from here:
   RAW    raw ingredients, per 100 g (or per piece where the unit says so)
   PARTS  what a cook puts on the plate (1 roti, 1 katori dal), written as raw grams
   DISHES the meals, written as parts, with the state they come from
   Calories, protein, portions, the grocery list, the food rules and the Hindi message are all
   worked out from these three tables, so they can't disagree with each other.
   Values: rounded from standard food tables (IFCT 2017 / USDA) and pack labels; recipes are
   ordinary home amounts. 1 katori = a small steel bowl, about 150 ml. Estimates, not lab results. */

/* id | English | Hindi | aisle | kcal | protein | flags | unit
   aisle: g grains, p pulses, d dairy and eggs, m meat and fish, v vegetables and fruit, n nuts and sweet, o oil
   flags: O onion or garlic, R grows as a root, J kept out of Jain kitchens for another reason,
          U pulse, W raw curd or milk, D dairy, M meat or fish, E egg, G wheat */
var RAW_T = `
rice|Rice|चावल|g|356|7.9|
redrice|Red or matta rice|लाल चावल|g|354|9.2|
blackrice|Black rice|काला चावल|g|354|9|
riceflour|Rice flour|चावल का आटा|g|360|7|
atta|Atta|गेहूँ का आटा|g|320|10.6|G
maida|Maida|मैदा|g|352|10.4|G
sooji|Sooji|सूजी|g|334|11.4|G
dalia|Dalia|दलिया|g|330|11|G
noodles|Noodles|नूडल्स|g|350|11|G
poha|Poha|पोहा|g|354|7.4|
murmura|Murmura|मुरमुरा|g|355|7.5|
oats|Oats|ओट्स|g|379|13.2|
jowar|Jowar flour|ज्वार का आटा|g|334|10|
bajra|Bajra flour|बाजरे का आटा|g|348|11|
ragi|Ragi flour|रागी का आटा|g|321|7.2|
makki|Makki flour|मक्के का आटा|g|344|9|
kuttu|Buckwheat flour|कुट्टू का आटा|g|343|13.2|
jhangora|Jhangora (barnyard millet)|झंगोरा|g|320|9|
sabudana|Sabudana|साबूदाना|g|351|0.2|J
bread|Bread|ब्रेड|g|250|8.5|GJ
pav|Pav|पाव|g|265|8.2|GJ
toor|Toor dal|अरहर दाल|p|331|21.7|U
moongdal|Moong dal|मूँग दाल|p|326|23.9|U
masoor|Masoor dal|मसूर दाल|p|322|24.4|U
chanadal|Chana dal|चना दाल|p|329|21.6|U
urad|Urad dal|उड़द दाल|p|324|23.1|U
moong|Whole moong|साबुत मूँग|p|294|22.5|U
sprout|Whole moong or matki (to sprout)|साबुत मूँग या मटकी (अंकुरित करने को)|p|292|21|UJ
rajma|Rajma|राजमा|p|299|19.9|U
kchana|Kabuli chana|काबुली चना|p|310|19|U
kalachana|Kala chana|काला चना|p|300|18.8|U
lobia|Lobia|लोबिया|p|320|20.8|U
kulthi|Kulthi (horse gram)|कुलथी|p|330|21.7|U
bhatt|Bhatt (black soybean)|भट्ट|p|380|36|U
drypeas|Dry peas|सूखी मटर|p|303|20.4|U
besan|Besan|बेसन|p|360|21.5|U
sattu|Sattu|सत्तू|p|380|21|U
rchana|Roasted chana|भुना चना|p|369|21|U
soya|Soya chunks|सोया चंक्स|p|345|52|U
fsoy|Fermented soybean (kinema, axone)|किनेमा|p|190|17|UJ
curd|Curd|दही|d|65|3.4|DW
milk|Toned milk|टोंड दूध|d|60|3.2|D|ml
paneer|Paneer|पनीर|d|265|18|D
ghee|Ghee|घी|o|900|0|D
egg|Eggs|अंडे|d|78|6.3|E|pc
tofu|Tofu|टोफू|d|145|16|U
soymilk|Soy milk|सोया दूध|d|45|3.3|U|ml
soycurd|Soy or peanut curd|सोया या मूँगफली का दही|d|62|3.6|U
chicken|Chicken (boneless)|चिकन (बिना हड्डी)|m|125|21.5|M
mutton|Mutton (lean, boneless)|मटन|m|150|20|M
fish|Fish|मछली|m|100|18|M
prawn|Prawns|झींगा|m|90|20|M
onion|Onion|प्याज़|v|48|1.5|O
tomato|Tomato|टमाटर|v|20|0.9|
potato|Potato|आलू|v|70|1.6|R
carrot|Carrot|गाजर|v|35|1|R
arbi|Colocasia (arbi)|अरबी|v|88|3.3|R
lotus|Lotus stem|कमल ककड़ी|v|66|2|R
rawbanana|Raw banana|कच्चा केला|v|90|1.2|
veg|Mixed vegetables|मिली-जुली सब्ज़ी|v|30|2|
greens|Leafy greens|हरी पत्तेदार सब्ज़ी|v|26|2.4|
sarson|Sarson leaves|सरसों का साग|v|30|3.5|
methi|Methi leaves|मेथी|v|34|3.7|
beans|Beans|बीन्स|v|25|2.1|
peas|Green peas|हरी मटर|v|81|7.2|U
cabbage|Cabbage|पत्ता गोभी|v|22|1.4|J
gobhi|Cauliflower|फूल गोभी|v|23|2.2|J
bhindi|Bhindi|भिंडी|v|28|2.1|
lauki|Lauki|लौकी|v|11|0.5|
turai|Ridge gourd|तोरई|v|14|0.9|
pumpkin|Pumpkin|कद्दू|v|23|0.8|
ashgourd|Ash gourd|पेठा|v|17|0.8|
papaya|Raw papaya|कच्चा पपीता|v|24|0.9|
brinjal|Brinjal|बैंगन|v|25|1.5|J
capsicum|Capsicum|शिमला मिर्च|v|16|1.1|
mushroom|Mushroom|मशरूम|v|27|3.7|J
bamboo|Bamboo shoot|बाँस की कोपल|v|20|2.2|J
jackfruit|Raw jackfruit|कच्चा कटहल|v|36|2.6|
bflower|Banana flower|केले का फूल|v|35|1.7|
kersangri|Ker sangri (dried)|केर सांगरी|v|275|16|
corn|Fresh corn|ताज़ी मक्का|v|88|3.4|
cucumber|Cucumber|खीरा|v|16|0.8|
fruit|Seasonal fruit|मौसमी फल|v|60|0.6|
banana|Bananas|केला|v|105|1.2||pc
coconut|Fresh coconut|ताज़ा नारियल|v|409|3.8|
cocomilk|Coconut milk (thin)|नारियल का दूध|v|100|1|
peanuts|Peanuts|मूँगफली|n|565|25|
almonds|Almonds|बादाम|n|609|18.4|
apricot|Dried apricots|सूखी ख़ुबानी|n|241|3.4|
til|Til|तिल|n|508|21.7|
poppy|Poppy seed|खसखस|n|536|18|J
makhana|Makhana|मखाना|n|350|9.7|
jaggery|Jaggery|गुड़|n|370|0.5|
sugar|Sugar|चीनी|n|398|0|
oil|Cooking oil|खाने का तेल|o|900|0||ml
`;

/* id | English (singular/plural) | Hindi | unit | step | raw amounts | options | colour on the thali
   unit: pc, katori, glass, g, bowl, plate, spoon. Options: grain = the part we cut or add first;
   jain=x, satvik=x, vegan=x = the part used instead under that food rule, 0 = no such dish. */
var PARTS_T = `
roti|roti|रोटी|pc|.5|atta 32,oil .5|grain|t
paratha|paratha|पराठा|pc|.5|atta 40,oil 5|grain|t
missiroti|missi roti|मिस्सी रोटी|pc|.5|atta 22,besan 18,onion 5,oil 2|grain|t
bajraroti|bajra roti|बाजरे की रोटी|pc|.5|bajra 45,ghee 2|grain|b
bhakri|jowar bhakri|ज्वार की भाकरी|pc|.5|jowar 45|grain|t
makkiroti|makki roti|मक्के की रोटी|pc|.5|makki 45,ghee 2|grain|y
mandua|mandua roti|मंडुवे की रोटी|pc|.5|ragi 35,atta 10|grain|b
mudde|ragi mudde|रागी मुद्दे|pc|.5|ragi 58,rice 8|grain|b
panparatha|paneer paratha|पनीर पराठा|pc|.5|atta 45,paneer 35,oil 5|grain vegan=tofparatha|t
tofparatha|tofu paratha|टोफू पराठा|pc|.5|atta 45,tofu 40,oil 5|grain|t
alooparatha|aloo paratha|आलू पराठा|pc|.5|atta 45,potato 50,oil 5|grain jain=kelaparatha|t
kelaparatha|raw banana paratha|कच्चे केले का पराठा|pc|.5|atta 45,rawbanana 50,oil 5|grain|t
sattuparatha|sattu paratha|सत्तू पराठा|pc|.5|atta 45,sattu 25,onion 5,oil 5|grain|t
thepla|thepla|थेपला|pc|.5|atta 22,besan 4,methi 8,oil 3|grain jain=dudhithepla|t
dudhithepla|dudhi thepla|दूधी थेपला|pc|.5|atta 25,lauki 12,oil 3|grain|t
khakhra|khakhra|खाखरा|pc|1|atta 18,oil 2|grain|t
kulcha|kulcha|कुलचा|pc|.5|maida 45,oil 2|grain jain=0|t
litti|litti|लिट्टी|pc|.5|atta 34,sattu 22,onion 4,ghee 3|grain|b
baati|baati|बाटी|pc|.5|atta 45,ghee 6|grain|b
bafla|bafla|बाफला|pc|.5|atta 42,ghee 5|grain|b
siddu|siddu|सिड्डू|pc|.5|atta 55,urad 10,ghee 3|grain jain=0|w
khambir|khambir (Ladakhi bread)|खंबीर|pc|.5|atta 55|grain jain=0|t
khura|buckwheat pancake/buckwheat pancakes|कुट्टू का चीला|pc|.5|kuttu 38,oil 2|grain|b
luchi|luchi|लूची|pc|1|maida 18,oil 5|grain|t
appam|appam|अप्पम|pc|1|rice 28,coconut 7|grain jain=0|w
idli|idli|इडली|pc|1|rice 14,urad 6|grain|w
dosa|dosa|डोसा|pc|.5|rice 28,urad 9,oil 4|grain|t
setdosa|set dosa|सेट डोसा|pc|1|rice 24,urad 7,poha 3,oil 2|grain|t
adai|adai|अडै|pc|.5|rice 18,chanadal 9,toor 9,urad 4,oil 3|grain|o
pesarattu|pesarattu|पेसरट्टू|pc|.5|moong 38,rice 5,onion 10,oil 4|grain|g
neerdosa|neer dosa|नीर डोसा|pc|1|rice 22,coconut 4,oil 1|grain|w
akkiroti|akki roti|अक्की रोटी|pc|.5|riceflour 45,onion 10,carrot 8,oil 4|grain|w
chilka|chilka roti|छिलका रोटी|pc|.5|rice 25,chanadal 15,oil 3|grain|t
cgchila|rice chila|चावल का चीला|pc|1|rice 34,oil 3|grain|w
besanchilla|besan chilla|बेसन चीला|pc|.5|besan 28,onion 8,tomato 10,oil 4|grain|y
moongchilla|moong dal chilla|मूँग दाल चीला|pc|.5|moongdal 30,onion 5,oil 4|grain|y
thalipeeth|thalipeeth|थालीपीठ|pc|.5|jowar 16,bajra 10,besan 12,atta 10,onion 12,oil 4|grain|b
dibba|dibba rotti|डिब्बा रोटी|pc|.5|urad 25,rice 25,oil 5|grain|t
sarvapindi|sarva pindi|सर्व पिंडी|pc|.5|riceflour 42,chanadal 6,peanuts 6,til 2,onion 5,oil 4|grain|t
chakuli|chakuli pitha|चकुली पीठा|pc|1|rice 25,urad 9,oil 2|grain|w
dhuska|dhuska|धुस्का|pc|1|rice 20,chanadal 12,oil 7|grain|o
pavroti|pav|पाव|pc|1|pav 40|grain|t
toast|slice of toast/slices of toast|टोस्ट|pc|1|bread 28|grain|t
puttu|puttu|पुट्टू|pc|.5|riceflour 45,coconut 9|grain|w
idiyappam|idiyappam|इडियप्पम|pc|1|riceflour 22|grain|w
dalpitha|dal pitha|दाल पीठा|pc|1|riceflour 26,chanadal 12|grain|w
putharo|putharo|पुथारो|pc|1|riceflour 30|grain|w
fara|fara|फरा|pc|1|riceflour 13,til 1,oil .5|grain|w
muthiya|steamed muthiya|मुठिया|pc|1|atta 8,besan 5,lauki 12,oil 1.5|grain|g
dhokla|khaman dhokla|खमण ढोकला|pc|1|besan 13,oil 1.2,sugar 1|grain|y
handvo|piece of handvo/pieces of handvo|हांडवो|pc|1|rice 13,chanadal 6,toor 4,lauki 15,curd 8,til 1,oil 4|grain jain=0|o
khandvi|khandvi|खांडवी|pc|1|besan 5,curd 10,oil 1|jain=0 vegan=0|y
bafauri|bafauri|बफौरी|pc|1|chanadal 13,onion 3|grain|y
kothimbir|kothimbir vadi|कोथिंबीर वडी|pc|1|besan 11,riceflour 2,greens 8,oil 2|grain|g
paniyaram|kuzhi paniyaram|कुझी पनियारम|pc|1|rice 8,urad 3,onion 3,oil 1.4|grain|t
vegmomo|steamed veg momo/steamed veg momos|वेज मोमो|pc|1|maida 10,cabbage 10,carrot 4,onion 3,oil .7|grain jain=panmomo satvik=panmomo|w
panmomo|steamed paneer momo/steamed paneer momos|पनीर मोमो|pc|1|maida 10,paneer 7,capsicum 6,oil .4|grain vegan=vegmomo|w
chmomo|steamed chicken momo/steamed chicken momos|चिकन मोमो|pc|1|maida 10,chicken 10,onion 4,oil .4|grain|w
rice|rice|चावल|katori|.25|rice 45|grain|w
matta|matta rice|मट्टा चावल|katori|.25|redrice 45|grain|k
jeerarice|jeera rice|जीरा राइस|katori|.25|rice 45,ghee 2.5|grain|w
stickyrice|sticky rice|चिपचिपा चावल|katori|.25|rice 48|grain|w
curdrice|curd rice|दही-चावल|katori|.25|rice 34,curd 70,oil 2|grain vegan=0|w
lemonrice|lemon rice|नींबू-चावल|katori|.25|rice 45,peanuts 6,chanadal 2,oil 4|grain|y
pulihora|pulihora (tamarind rice)|पुलिहोरा|katori|.25|rice 45,peanuts 6,chanadal 3,oil 4|grain|y
tehri|tehri|तहरी|katori|.25|rice 36,potato 20,peas 12,oil 4|grain|y
pulao|veg pulao|वेज पुलाव|katori|.25|rice 38,beans 12,peas 12,carrot 8,oil 4|grain|t
masalabhaat|masala bhaat|मसाला भात|katori|.25|rice 38,veg 22,peanuts 3,coconut 3,oil 4|grain|o
bisibele|bisi bele bath|बिसी बेले भात|katori|.25|rice 22,toor 14,veg 30,peanuts 2,oil 4|grain|o
pongal|ven pongal|पोंगल|katori|.25|rice 26,moongdal 13,ghee 4|grain|w
khichdi|dal khichdi|दाल खिचड़ी|katori|.25|rice 24,moongdal 16,veg 15,ghee 3|grain|y
bajrakhichdi|bajra khichdi|बाजरे की खिचड़ी|katori|.25|bajra 26,moongdal 14,ghee 3|grain|b
khichuri|khichuri|खिचुड़ी|katori|.25|rice 24,moongdal 17,veg 20,oil 3|grain|y
biryani|chicken biryani|चिकन बिरयानी|katori|.25|rice 34,chicken 48,onion 10,curd 8,oil 4|grain|o
galho|galho (rice and greens)|गल्हो|katori|.25|rice 24,greens 25,veg 15,oil 1|grain|g
chgalho|chicken galho|चिकन गल्हो|katori|.25|rice 22,chicken 38,greens 25,oil 1|grain|g
sawhchiar|chicken sawhchiar|चिकन सॉह्छियार|katori|.25|rice 20,chicken 38,ghee 1|grain|w
jadoh|chicken jadoh|चिकन जादोह|katori|.25|rice 40,chicken 40,onion 10,oil 4|grain|o
pakhala|pakhala bhaat|पखाला भात|katori|.25|rice 38,curd 15|grain jain=0 vegan=rice|w
chura|chura (flattened rice)|चूड़ा|katori|.25|poha 32|grain|w
kanji|rice kanji|चावल की कांजी|katori|.25|redrice 24|grain|k
zan|zan (millet porridge)|ज़ान|katori|.25|ragi 36|grain|b
sabukhichdi|sabudana khichdi|साबूदाना खिचड़ी|katori|.25|sabudana 38,peanuts 12,potato 20,oil 4|grain jain=0|w
pohaplate|plate of poha/plates of poha|पोहा (प्लेट)|pc|.25|poha 50,peanuts 6,onion 20,potato 15,oil 5|grain|y
indoripoha|plate of Indori poha/plates of Indori poha|इंदौरी पोहा (प्लेट)|pc|.25|poha 50,besan 6,onion 10,oil 6|grain|y
chirer|plate of chirer pulao/plates of chirer pulao|चिरेर पुलाव (प्लेट)|pc|.25|poha 48,peanuts 8,peas 10,potato 15,oil 5|grain|y
upma|plate of upma/plates of upma|उपमा (प्लेट)|pc|.25|sooji 45,veg 20,onion 15,oil 6|grain|w
daliamilk|bowl of dalia in milk/bowls of dalia in milk|दूध वाला दलिया (बड़ा कटोरा)|pc|.25|dalia 38,milk 200,jaggery 5|grain vegan=daliaveg|t
daliaveg|bowl of veg dalia/bowls of veg dalia|वेज दलिया (बड़ा कटोरा)|pc|.25|dalia 45,veg 40,moongdal 10,oil 4|grain|t
oatsmilk|bowl of oats in milk/bowls of oats in milk|दूध वाले ओट्स (बड़ा कटोरा)|pc|.25|oats 42,milk 200|grain vegan=oatssoy|t
oatssoy|bowl of oats in soy milk/bowls of oats in soy milk|सोया दूध वाले ओट्स|pc|.25|oats 42,soymilk 200|grain|t
koozh|glass of bajra koozh/glasses of bajra koozh|बाजरे का कूझ (गिलास)|pc|.5|bajra 34,curd 60|grain vegan=0|b
redporridge|bowl of red rice porridge/bowls of red rice porridge|लाल चावल का दलिया|pc|.25|redrice 42,greens 20|grain|r
skyu|bowl of skyu/bowls of skyu|स्क्यू (बड़ा कटोरा)|pc|.25|atta 48,veg 70,potato 20,milk 20,oil 4|grain vegan=thukpa|o
thukpa|bowl of veg thukpa/bowls of veg thukpa|वेज थुकपा (बड़ा कटोरा)|pc|.25|noodles 52,veg 80,onion 8,oil 4|grain|o
chthukpa|bowl of chicken thukpa/bowls of chicken thukpa|चिकन थुकपा (बड़ा कटोरा)|pc|.25|noodles 50,chicken 90,veg 50,oil 4|grain|o
daldhokli|dal dhokli|दाल ढोकली|katori|.25|atta 18,toor 15,peanuts 3,tomato 12,oil 3|grain|y
`;
