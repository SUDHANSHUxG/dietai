// dietai-chatgpt: Cloudflare Worker, the Diet AI plugin's MCP server for ChatGPT and other assistants.
// Built by tools/mcp/build.js. Do not edit here: change tools/mcp/server.js, tools/mcp/widget.html or the food tables.
// It keeps no database, sets no cookies and logs nothing about a request.
const HOLD = {};
(function () { const module = { exports: {} };
(function(root){
'use strict';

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
PARTS_T += `
dal|dal|दाल|katori|.25|toor 28,onion 8,tomato 15,oil 3||y
masoordal|masoor dal|मसूर दाल|katori|.25|masoor 28,onion 8,tomato 15,oil 3||o
moongdalk|moong dal|मूँग दाल|katori|.25|moongdal 28,tomato 12,ghee 3||y
dalmakhani|dal makhani (light)|दाल मखनी|katori|.25|urad 22,rajma 7,onion 8,tomato 22,ghee 5|vegan=dal|b
panchmel|panchmel dal|पंचमेल दाल|katori|.25|toor 8,moongdal 7,chanadal 7,urad 6,tomato 15,ghee 4||y
chanadalk|chana dal|चना दाल|katori|.25|chanadal 30,tomato 12,oil 3||y
cholar|cholar dal|छोलार दाल|katori|.25|chanadal 30,coconut 4,ghee 3||y
sambar|sambar|सांभर|katori|.25|toor 18,veg 35,carrot 6,onion 10,tomato 10,oil 2||o
rasam|rasam|रसम|katori|.25|toor 5,tomato 28,oil 1.5||r
pappu|dal with greens (pappu)|पप्पू (साग वाली दाल)|katori|.25|toor 28,greens 28,onion 6,oil 3||g
muddapappu|mudda pappu|मुद्दा पप्पू|katori|.25|toor 32,ghee 3||y
dalma|dalma|दालमा|katori|.25|toor 21,pumpkin 25,rawbanana 15,papaya 20,coconut 3,ghee 2||y
khattidal|khatti dal|खट्टी दाल|katori|.25|toor 28,tomato 20,onion 5,oil 3||y
dalcha|lauki dalcha|लौकी दालचा|katori|.25|chanadal 24,lauki 50,onion 8,oil 3||y
rajmak|rajma|राजमा|katori|.25|rajma 32,onion 20,tomato 25,oil 5||r
chole|chole|छोले|katori|.25|kchana 32,onion 20,tomato 25,oil 5||o
kalachanak|kala chana curry|काला चना|katori|.25|kalachana 32,onion 15,tomato 20,oil 4||b
kadala|kadala curry|कडला करी|katori|.25|kalachana 32,coconut 9,onion 15,oil 4||b
ghugni|ghugni|घुगनी|katori|.25|drypeas 32,onion 15,tomato 10,oil 4||y
usal|matki usal|मटकी उसळ|katori|.25|sprout 30,onion 15,coconut 4,oil 4|jain=lobiak|b
misal|misal|मिसळ|katori|.25|sprout 30,besan 8,onion 18,oil 7|jain=0|r
lobiak|lobia|लोबिया|katori|.25|lobia 30,onion 15,tomato 20,oil 4||b
cholia|green chana curry|हरे चने की सब्ज़ी|katori|.25|kchana 24,tomato 25,onion 15,oil 5||g
kadhi|kadhi|कढ़ी|katori|.25|curd 75,besan 9,oil 2|vegan=dal|y
kadhipakora|kadhi pakora|कढ़ी पकौड़ा|katori|.25|curd 70,besan 20,onion 8,oil 6|vegan=dal|y
dubkikadhi|dubki kadhi|डुबकी कढ़ी|katori|.25|curd 60,urad 15,oil 2|vegan=dal|y
pithla|pithla|पिठलं|katori|.25|besan 28,onion 15,oil 5||y
zunka|zunka|झुणका|katori|.25|besan 32,onion 20,oil 6||y
gatte|gatte ki sabzi|गट्टे की सब्ज़ी|katori|.25|besan 28,curd 40,oil 7|vegan=pithla|y
mangodi|mangodi ki sabzi|मंगोड़ी की सब्ज़ी|katori|.25|moongdal 24,tomato 30,oil 5||y
papadsabzi|papad ki sabzi|पापड़ की सब्ज़ी|katori|.25|curd 60,urad 16,oil 4|vegan=mangodi|y
nimona|nimona (green pea curry)|निमोना|katori|.25|peas 90,potato 20,onion 10,tomato 15,oil 5||g
madra|chana madra|चना मदरा|katori|.25|kchana 28,curd 50,ghee 5|vegan=chole|w
kafuli|kafuli|काफुली|katori|.25|greens 120,curd 20,riceflour 4,oil 4|vegan=xaak|g
chainsoo|chainsoo|चैंसू|katori|.25|urad 30,oil 4||b
phaanu|phaanu (kulthi dal)|फाणु|katori|.25|kulthi 30,oil 4||g
churkani|bhatt ki churkani|भट्ट की चुड़कानी|katori|.25|bhatt 28,riceflour 4,onion 10,oil 4||b
ulavacharu|ulavacharu (horse gram)|उलवचारु|katori|.25|kulthi 24,onion 6,oil 3||b
ooti|ooti (pea curry)|ऊटी (मटर)|katori|.25|drypeas 28,onion 6,oil 3||g
nei|dai nei iong (black til dal)|काले तिल की दाल|katori|.25|masoor 26,til 8,onion 8,oil 3||b
tungrymbai|tungrymbai|तुंगरिम्बाई|katori|.25|fsoy 65,til 5,onion 10,oil 4|jain=nei|b
kinema|kinema curry|किनेमा करी|katori|.25|fsoy 68,tomato 20,onion 10,oil 4|jain=churpi|b
axone|axone with vegetables|अखुनी और सब्ज़ी|katori|.25|fsoy 50,veg 60,onion 8,oil 4|jain=0|b
chanaros|chana ros|चना रोस|katori|.25|kchana 28,coconut 14,onion 15,oil 3||o
moonggathi|moong gathi|मूँगाची गाठी|katori|.25|sprout 28,coconut 13,jaggery 2,oil 2|jain=chanaros|g
payar|cheru payar (green gram)|चेरुपयर (मूँग)|katori|.25|moong 30,coconut 6,oil 2||g
dhokar|dhokar dalna|धोकार डालना|katori|.25|chanadal 28,tomato 20,potato 15,oil 8||o
chanab|boiled chana|उबले चने|katori|.25|kalachana 32||b
chanachaat|chana chaat|चना चाट|katori|.25|kchana 32,onion 10,tomato 18,cucumber 15||t
sproutchaat|sprouts chaat|स्प्राउट चाट|katori|.25|sprout 34,onion 10,tomato 18|jain=chanachaat|g
sundal|sundal|सुंडल|katori|.25|kchana 32,coconut 5,oil 2||t
kosambari|kosambari|कोसंबरी|katori|.25|moongdal 24,cucumber 45,coconut 4||y
sabzi|mixed sabzi|मिक्स सब्ज़ी|katori|.25|veg 90,carrot 15,onion 8,oil 5||g
bhindik|bhindi|भिंडी|katori|.25|bhindi 100,onion 10,oil 5||g
laukik|lauki sabzi|लौकी की सब्ज़ी|katori|.25|lauki 150,tomato 15,oil 4||g
beansk|beans sabzi|बीन्स की सब्ज़ी|katori|.25|beans 110,onion 6,oil 4||g
palakpaneer|palak paneer|पालक पनीर|katori|.25|greens 100,paneer 50,onion 10,oil 5|vegan=paltofu|g
paltofu|palak tofu|पालक टोफू|katori|.25|greens 100,tofu 70,onion 10,oil 5||g
paneersabzi|paneer sabzi|पनीर की सब्ज़ी|katori|.25|paneer 60,tomato 40,onion 20,capsicum 20,oil 5|vegan=tofusabzi|o
tofusabzi|tofu sabzi|टोफू की सब्ज़ी|katori|.25|tofu 85,tomato 40,onion 20,capsicum 20,oil 5||o
bhurji|paneer bhurji|पनीर भुर्जी|katori|.25|paneer 70,onion 15,tomato 20,capsicum 10,oil 4|vegan=tofubhurji|o
tofubhurji|tofu bhurji|टोफू भुर्जी|katori|.25|tofu 95,onion 15,tomato 20,capsicum 10,oil 4||o
chhanar|chhanar dalna|छानार डालना|katori|.25|paneer 60,tomato 25,potato 20,oil 5|vegan=tofusabzi|y
chaman|Kashmiri chaman|कश्मीरी चमन (पनीर)|katori|.25|paneer 62,curd 15,tomato 15,oil 4|vegan=tofusabzi|r
soyakeema|soya keema|सोया कीमा|katori|.25|soya 26,peas 12,tomato 25,onion 15,oil 4||b
aloosabzi|aloo sabzi|आलू की सब्ज़ी|katori|.25|potato 100,tomato 15,oil 4|jain=kelasabzi|y
kelasabzi|raw banana sabzi|कच्चे केले की सब्ज़ी|katori|.25|rawbanana 95,tomato 10,oil 4||y
bharta|baingan bharta|बैंगन भरता|katori|.25|brinjal 130,tomato 25,onion 12,oil 4|jain=tamchokha|p
chokha|baingan-tamatar chokha|बैंगन-टमाटर चोखा|katori|.25|brinjal 100,tomato 50,onion 10,oil 3|jain=tamchokha|p
tamchokha|tomato chokha|टमाटर चोखा|katori|.25|tomato 140,oil 3||r
ennegayi|stuffed brinjal|भरवां बैंगन|katori|.25|brinjal 105,peanuts 10,til 3,coconut 3,oil 5|jain=bharwacap|p
bharwacap|stuffed capsicum|भरवां शिमला मिर्च|katori|.25|capsicum 110,peanuts 10,til 3,coconut 3,oil 5||g
sarsonsaag|sarson ka saag|सरसों का साग|katori|.25|sarson 130,greens 30,makki 4,onion 5,ghee 5||g
kersangrik|ker sangri|केर सांगरी|katori|.25|kersangri 24,oil 6||b
sevtameta|sev tameta|सेव टमेटा|katori|.25|tomato 100,besan 14,oil 8||r
undhiyu|undhiyu (light)|उंधियू|katori|.25|beans 45,rawbanana 30,potato 25,besan 10,atta 5,peanuts 4,coconut 3,oil 7||g
santula|santula|संतुला|katori|.25|veg 115,milk 20,oil 2|vegan=sabzi|g
shukto|shukto|शुक्तो|katori|.25|veg 80,rawbanana 20,potato 15,brinjal 10,milk 20,oil 4|jain=0 vegan=labra|w
posto|jhinge posto|झींगे पोस्तो|katori|.25|turai 125,poppy 10,oil 4|jain=laukik|w
labra|labra|लाबड़ा|katori|.25|pumpkin 45,beans 35,potato 20,brinjal 15,oil 4||o
mocha|mochar ghonto|मोचार घोंटो|katori|.25|bflower 90,potato 20,coconut 4,oil 5||b
poriyal|poriyal|पोरियल|katori|.25|beans 90,coconut 8,oil 3||g
kurma|veg kurma|वेज कुरमा|katori|.25|beans 40,peas 20,carrot 15,coconut 9,onion 10,oil 4||y
vegstew|veg stew in coconut milk|नारियल दूध का वेज स्टू|katori|.25|beans 40,peas 15,potato 20,carrot 10,cocomilk 45,oil 2||w
avial|avial|अवियल|katori|.25|veg 60,rawbanana 20,carrot 10,coconut 13,curd 12,oil 3|vegan=erissery|y
erissery|erissery|एरिशेरी|katori|.25|pumpkin 75,lobia 14,coconut 12,oil 2||o
olan|olan|ओलन|katori|.25|ashgourd 75,lobia 11,cocomilk 40||w
kootu|kootu|कूटू|katori|.25|moongdal 16,veg 60,coconut 6||y
masiyal|keerai masiyal|कीरै मसियल|katori|.25|greens 100,moongdal 11,oil 2||g
soppu|soppu saaru|सोप्पु सारु|katori|.25|greens 60,toor 18,coconut 3,oil 2||g
sagu|veg sagu|वेज सागु|katori|.25|beans 30,peas 20,potato 25,carrot 10,coconut 6,oil 3||y
khatkhate|khatkhate|खतखते|katori|.25|veg 45,rawbanana 15,carrot 10,toor 12,coconut 13||o
khar|khar|खार|katori|.25|papaya 120,masoor 6,oil 3||g
pitika|aloo pitika|आलू पिटिका|katori|.25|potato 110,onion 8,oil 4|jain=kelapitika|t
kelapitika|raw banana pitika|कच्चे केले का पिटिका|katori|.25|rawbanana 100,oil 4||t
xaak|greens (saag)|साग|katori|.25|greens 110,oil 3||g
tengadal|ou tenga dal|औ टेंगा दाल|katori|.25|masoor 28,tomato 10,oil 3||o
bai|bai (greens and vegetables)|बाई|katori|.25|greens 60,veg 60,rice 4||g
hinkejvu|hinkejvu|हिनकेजवु|katori|.25|arbi 55,cabbage 40,beans 25|jain=beansk|g
gundruk|gundruk soup|गुंद्रुक सूप|katori|.25|greens 80,tomato 20,potato 20,oil 3|jain=xaak|g
churpi|churpi and greens|छुरपी और साग|katori|.25|greens 80,paneer 35,onion 8,oil 3|vegan=paltofu|g
chakhwi|chakhwi|चखवी|katori|.25|bamboo 25,jackfruit 45,papaya 40,riceflour 6|jain=khar|g
chamthong|chamthong (veg stew)|चमथोंग|katori|.25|veg 115,potato 18,oil 1||g
singju|singju salad|सिंगजू|katori|.25|cabbage 60,peas 25,besan 6,oil 1|jain=kachumber|g
nadru|nadru yakhni|नदरू यखनी|katori|.25|lotus 90,curd 70,ghee 4|jain=laukiyakhni vegan=haak|w
laukiyakhni|lauki yakhni|लौकी यखनी|katori|.25|lauki 120,curd 75,ghee 4|vegan=laukik|w
haak|haak saag|हाक साग|katori|.25|greens 150,oil 4||g
dumaloo|dum aloo|दम आलू|katori|.25|potato 105,curd 20,oil 5|jain=kelasabzi vegan=aloosabzi|r
bhuttekees|bhutte ka kees|भुट्टे का कीस|katori|.25|corn 105,milk 40,ghee 3|vegan=cornusli|y
cornusli|corn usli|मक्के की उसली|katori|.25|corn 110,coconut 4,oil 3||y
rugra|mushroom curry (rugra)|रुगड़ा (मशरूम)|katori|.25|mushroom 120,onion 20,oil 5|jain=paneersabzi|b
pavbhaji|bhaji (for pav)|भाजी|katori|.25|veg 60,potato 50,peas 15,tomato 30,ghee 5|jain=kelabhaji vegan=sabzi|o
kelabhaji|raw banana bhaji (for pav)|कच्चे केले की भाजी|katori|.25|veg 60,rawbanana 45,peas 15,tomato 30,ghee 5||o
yam|steamed veg (chhum han)|उबली सब्ज़ियाँ|katori|.25|veg 130||g
chcurry|chicken curry|चिकन करी|g|10|chicken 100,onion 30,tomato 30,oil 6||o
chjhol|light chicken curry|हल्की चिकन करी|g|10|chicken 100,onion 25,tomato 25,oil 4||o
chcoco|coconut chicken curry|नारियल वाली चिकन करी|g|10|chicken 100,onion 25,coconut 10,oil 5||o
chtikka|chicken tikka|चिकन टिक्का|g|10|chicken 100,curd 20,oil 3||r
chstew|chicken stew in coconut milk|नारियल दूध का चिकन स्टू|g|10|chicken 100,potato 20,cocomilk 45,oil 3||w
mutcurry|mutton curry|मटन करी|g|10|mutton 100,onion 35,curd 15,oil 6||r
haleem|haleem|हलीम|katori|.25|dalia 13,chanadal 10,mutton 50,ghee 4||b
kebab|seekh kebab/seekh kebabs|सींक कबाब|pc|1|mutton 40,onion 6,oil 1.5||b
fishcurry|fish curry|मछली की करी|g|10|fish 100,tomato 20,onion 12,oil 5||o
fishcoco|coconut fish curry|नारियल वाली मछली|g|10|fish 100,coconut 10,onion 10,oil 4||o
fishmustard|mustard fish curry|सरसों वाली मछली|g|10|fish 100,til 4,oil 5||y
tenga|masor tenga (sour fish curry)|मासोर टेंगा|g|10|fish 100,tomato 40,oil 4||r
fishfry|pan-fried fish|तवा मछली|g|10|fish 100,sooji 5,oil 6||t
fishgrill|grilled fish|ग्रिल्ड मछली|g|10|fish 100,oil 2||t
doimaach|doi maach|दोई माछ|g|10|fish 100,curd 35,onion 12,oil 5||w
prawncurry|prawn curry|झींगा करी|g|10|prawn 100,coconut 8,onion 15,oil 5||o
eggb|boiled egg/boiled eggs|उबला अंडा|pc|1|egg 1||w
eggcurry|curry|अंडों की करी|egg|1|egg 1,onion 15,tomato 15,oil 3||o
eggomelette|omelette|अंडों का ऑमलेट|egg|1|egg 1,onion 8,oil 3||y
eggbhurji|bhurji|अंडों की भुर्जी|egg|1|egg 1,onion 12,tomato 10,oil 3||y
eggroast|roast|अंडों का रोस्ट|egg|1|egg 1,onion 28,tomato 10,oil 4||o
dahi|dahi|दही|katori|.25|curd 150|vegan=soydahi|w
soydahi|soy or peanut dahi|सोया या मूँगफली का दही|katori|.25|soycurd 150||w
raita|kheera raita|खीरे का रायता|katori|.25|curd 120,cucumber 35|vegan=kachumber|w
chaas|glass of chaas/glasses of chaas|छाछ (गिलास)|pc|.5|curd 65|vegan=nimbupani|w
lassi|glass of thin lassi/glasses of thin lassi|पतली लस्सी (गिलास)|pc|.5|curd 160|vegan=soydahi|w
nimbupani|glass of nimbu pani/glasses of nimbu pani|नींबू पानी (गिलास)|pc|1|sugar 2||y
solkadhi|glass of sol kadhi/glasses of sol kadhi|सोल कढ़ी (गिलास)|pc|.5|cocomilk 55||p
doodh|glass of milk/glasses of milk|दूध (गिलास)|pc|.5|milk 200|vegan=soydoodh|w
soydoodh|glass of soy milk/glasses of soy milk|सोया दूध (गिलास)|pc|.5|soymilk 200||w
sattudrink|glass of sattu sharbat/glasses of sattu sharbat|सत्तू शरबत (गिलास)|pc|.5|sattu 32||t
kahwa|cup of kahwa/cups of kahwa|कहवा (कप)|pc|1|almonds 3,sugar 3||y
kachumber|kachumber salad|कचूमर सलाद|katori|.5|cucumber 60,tomato 35,onion 12||g
chutney|coconut chutney|नारियल की चटनी|spoon|1|coconut 6||w
greenchutney|green chutney|हरी चटनी|spoon|1|greens 8||g
papad|roasted papad|भुना पापड़|pc|1|urad 9,oil .3||y
ghee1|ghee|घी|spoon|.5|ghee 4.5|vegan=0|y
gur|gur|गुड़|spoon|1|jaggery 5||b
rchanag|roasted chana|भुने चने|g|10|rchana 100||t
peanutsg|peanuts|मूँगफली|g|5|peanuts 100||t
makhanak|roasted makhana|भुने मखाने|katori|.5|makhana 16,ghee 2||w
almond|almond/almonds|बादाम|pc|2|almonds 1.2||b
bananaf|banana/bananas|केला|pc|.5|banana 1||y
steamban|steamed nendran banana/steamed nendran bananas|भाप में पका केला|pc|.5|banana 1.4||y
fruitf|apple, guava or orange/apples, guavas or oranges|फल (सेब, अमरूद या संतरा)|pc|.5|fruit 130||r
apricotd|dried apricot/dried apricots|सूखी ख़ुबानी|pc|1|apricot 8||o
fruitbowl|cut fruit|कटे फल|katori|.5|fruit 120||r
chikki|peanut chikki|मूँगफली की चिक्की|pc|1|peanuts 10,jaggery 9||b
jhalmuri|jhalmuri|झालमुड़ी|katori|.5|murmura 12,peanuts 4,kalachana 5,onion 6,oil 1.2||t
chhenapoda|piece of chhena poda/pieces of chhena poda|छेना पोड़ा|pc|1|paneer 32,sugar 8,sooji 3|vegan=0|b
mishtidoi|small mishti doi/small mishti dois|मिष्टी दोई (छोटी)|pc|1|curd 100,sugar 10|vegan=0|w
jhangorakheer|jhangora kheer|झंगोरे की खीर|katori|.25|jhangora 16,milk 150,sugar 8|vegan=0|w
chakhao|black rice kheer (chakhao)|काले चावल की खीर|katori|.25|blackrice 18,milk 140,sugar 8|vegan=0|p
soyachunks|soya chunks (weighed dry)|सोया चंक्स (सूखे तौलकर)|g|10|soya 100||b
paneerg|paneer|पनीर|g|25|paneer 100|vegan=tofug|w
tofug|tofu|टोफू|g|25|tofu 100||w
`;
var DISHES_T = `
Dal, roti, sabzi, dahi|दाल, रोटी, सब्ज़ी, दही|-|LD|roti 2,dal 1,sabzi 1,dahi .75
Rice, dal, bhindi|दाल-चावल और भिंडी|-|LD|rice 1.25,dal 1.25,bhindik 1,kachumber .5
Paneer bhurji and roti|पनीर भुर्जी और रोटी|-|LD|bhurji 1,roti 2,kachumber 1
Palak paneer and roti|पालक पनीर और रोटी|-|LD|palakpaneer 1.25,roti 2,kachumber 1
Soya keema and roti|सोया कीमा और रोटी|-|LD|soyakeema 1.5,roti 2,raita .75
Lobia and rice|लोबिया-चावल|-|LD|lobiak 1.5,rice 1.5,kachumber 1
Dal khichdi and dahi|दाल खिचड़ी और दही|-|D|khichdi 2,dahi .75,papad 1
Veg pulao and raita|वेज पुलाव और रायता|-|LD|pulao 1.75,raita 1,chanachaat .5
Lauki, chana dal, roti|लौकी, चना दाल, रोटी|-|D|chanadalk 1.25,laukik 1,roti 2
Paneer sabzi and roti|पनीर की सब्ज़ी और रोटी|-|LD|paneersabzi 1.25,roti 2,kachumber .5
Egg curry and roti|अंडा करी और रोटी|-|LD|eggcurry 2,roti 2,kachumber 1
Egg bhurji and roti|अंडा भुर्जी और रोटी|-|BD|eggbhurji 2,roti 2
Egg fried rice, home style|घर वाला अंडा फ्राइड राइस|-|LD|rice 1.5,eggbhurji 2,sabzi .75
Masala omelette, roti, salad|मसाला ऑमलेट, रोटी, सलाद|-|D|eggomelette 2,roti 2,kachumber 1
Egg pulao and raita|अंडा पुलाव और रायता|-|LD|pulao 1.5,eggb 2,raita .75
Chicken curry and roti|चिकन करी और रोटी|-|LD|chcurry 150,roti 2,kachumber 1
Chicken curry and rice|चिकन करी और चावल|-|LD|chcurry 140,rice 1.25,kachumber 1
Chicken tikka, roti, salad|चिकन टिक्का, रोटी, सलाद|-|D|chtikka 170,roti 2,kachumber 1,greenchutney 1
Grilled fish, rice, beans|ग्रिल्ड मछली, चावल, बीन्स|-|D|fishgrill 170,rice 1,beansk 1
Oats, milk, banana|ओट्स, दूध, केला|-|B|oatsmilk 1,bananaf 1
Dalia in milk and almonds|दूध-दलिया और बादाम|-|B|daliamilk 1,almond 10
Besan chilla and chutney|बेसन चीला और चटनी|-|B|besanchilla 2,greenchutney 1,chaas 1
Moong dal chilla and chutney|मूँग दाल चीला और चटनी|-|B|moongchilla 2,greenchutney 2,fruitf 1
Sprouts chaat and toast|स्प्राउट चाट और टोस्ट|-|B|sproutchaat 1.5,toast 2
Omelette and toast|ऑमलेट और टोस्ट|-|B|eggomelette 2,toast 2
Boiled eggs, toast, fruit|उबले अंडे, टोस्ट, फल|-|B|eggb 2,toast 2,fruitf 1
Upma and dahi|उपमा और दही|-|B|upma 1.25,dahi .5
Roasted chana and chaas|भुने चने और छाछ|-|S|rchanag 30,chaas 1
Chana chaat|चना चाट|-|S|chanachaat 1.25
Fruit and peanuts|फल और मूँगफली|-|S|fruitf 1,peanutsg 20
Dahi and fruit|दही और फल|-|S|dahi .75,fruitbowl 1
Makhana and milk|मखाना और दूध|-|S|makhanak 1,doodh .5
Two boiled eggs|दो उबले अंडे|-|S|eggb 2
Lassi and almonds|लस्सी और बादाम|PB|S|lassi 1,almond 10
Paneer paratha and dahi|पनीर पराठा और दही|PB|B|panparatha 1,dahi 1
Aloo paratha and dahi|आलू पराठा और दही|PB,DL|B|alooparatha 1,dahi 1
Missi roti and dahi|मिस्सी रोटी और दही|PB,HR|B|missiroti 1.5,dahi 1
Makki roti and sarson saag|मक्के की रोटी और सरसों का साग|PB|LD|makkiroti 2,sarsonsaag 1.25,gur 1,chaas 1
Rajma-chawal|राजमा-चावल|PB,JK,DL|LD|rajmak 1.25,rice 1.5,kachumber 1
Kadhi pakora and rice|कढ़ी पकौड़ा और चावल|PB,HR|LD|kadhipakora 1.25,rice 1.5,kachumber 1
Dal makhani and roti|दाल मखनी और रोटी|PB,DL|D|dalmakhani 1.5,roti 2,kachumber 1
Tandoori chicken and roti|तंदूरी चिकन और रोटी|PB|D|chtikka 180,roti 2,kachumber 1
Pan-fried fish and roti, Amritsar style|अमृतसरी तवा मछली और रोटी|PB|LD|fishfry 150,roti 2,kachumber 1,greenchutney 1
Chole kulche|छोले कुलचे|DL,PB|L|chole 1.25,kulcha 1.5,kachumber 1
Moong chilla with paneer|पनीर वाला मूँग चीला|DL|BD|moongchilla 2,paneerg 50,greenchutney 1
Seekh kebabs and roti|सींक कबाब और रोटी|DL,UP|D|kebab 3,roti 2,kachumber 1,greenchutney 1
Delhi fruit chaat|दिल्ली की फ्रूट चाट|DL|S|fruitbowl 1.5,rchanag 10
Bajra khichdi and dahi|बाजरे की खिचड़ी और दही|HR,RJ|LD|bajrakhichdi 2,dahi 1
Green chana sabzi and roti|हरे चने की सब्ज़ी और रोटी|HR|LD|cholia 1.5,roti 2.5,kachumber .5
Besan roti and chaas|बेसनी रोटी और छाछ|HR|B|missiroti 2,chaas 1
Bajra roti, saag, chaas|बाजरे की रोटी, साग, छाछ|HR|D|bajraroti 2,xaak 1,chaas 1,gur 1
Peanuts and gur|मूँगफली और गुड़|HR|S|peanutsg 25,gur 1
Tehri and raita|तहरी और रायता|UP|LD|tehri 2,raita 1
Nimona and rice|निमोना और चावल|UP|LD|nimona 1.5,rice 1.5,kachumber .5
Arhar dal, rice, lauki|अरहर दाल, चावल, लौकी|UP|LD|dal 1.5,rice 1.5,laukik 1
Baati chokha and dal|बाटी चोखा और दाल|UP,BR|L|baati 1.5,chokha 1,dal .75
Matar ghugni|मटर की घुगनी|UP,BR|S|ghugni 1.25,fruitf .5
Lucknowi biryani and raita|लखनवी बिरयानी और रायता|UP|L|biryani 2.25,raita .75
Lobia curry and roti|लोबिया और रोटी|UP|D|lobiak 1.5,roti 2,kachumber 1
Kafuli and rice|काफुली और चावल|UK|LD|kafuli 1.5,rice 1.5,dal .5
Chainsoo and rice|चैंसू और चावल|UK|LD|chainsoo 1.25,rice 1.5,kachumber 1
Mandua roti and bhatt ki churkani|मंडुवे की रोटी और चुड़कानी|UK|LD|mandua 2,churkani 1.25,kachumber .5
Phaanu and rice|फाणु और चावल|UK|LD|phaanu 1.25,rice 1.5,kachumber 1
Mandua roti, ghee and gur|मंडुवे की रोटी, घी-गुड़|UK|B|mandua 2,ghee1 .5,gur 1
Jhangora kheer|झंगोरे की खीर|UK|S|jhangorakheer 1
Siddu and dahi|सिड्डू और दही|HP|B|siddu 1.25,dahi 1
Chana madra and rice|चना मदरा और चावल|HP|LD|madra 1.25,rice 1.5
Trout, rice and greens|कुल्लू की ट्राउट, चावल और साग|HP|D|fishgrill 160,rice 1.25,xaak 1
Himachali khatti dal and rice|हिमाचली खट्टी दाल और चावल|HP|LD|khattidal 1.5,rice 1.5,beansk .75
Apple and almonds|सेब और बादाम|HP,JK|S|fruitf 1,almond 12
Haak and rice with dahi|हाक, चावल और दही|JK|LD|haak 1.5,rice 1.5,dahi 1
Kashmiri chaman and rice|कश्मीरी चमन और चावल|JK|LD|chaman 1.25,rice 1.25,haak .5
Nadru yakhni and rice|नदरू यखनी और चावल|JK|LD|nadru 1.5,rice 1.5
Rogan josh and rice|रोगन जोश और चावल|JK|LD|mutcurry 120,rice 1.5,kachumber .5
Dum aloo and roti|दम आलू और रोटी|JK|LD|dumaloo 1.25,roti 2,dahi .75
Kahwa and almonds|कहवा और बादाम|JK|S|kahwa 1,almond 14
Roti, dahi, almonds|रोटी, दही और बादाम|JK,HP|B|roti 2,dahi 1,almond 6
Skyu|स्क्यू|LA|LD|skyu 1.75,dahi .75
Khambir, dahi and apricots|खंबीर, दही और ख़ुबानी|LA|B|khambir 1.25,dahi 1,apricotd 3
Thukpa with paneer|पनीर वाला थुकपा|LA,SK|LD|thukpa 1.5,paneerg 50
Buckwheat pancake and dahi|कुट्टू का चीला और दही|LA,AR|BD|khura 2,dahi 1
Apricots and almonds|ख़ुबानी और बादाम|LA|S|apricotd 5,almond 12
Dal baati (light)|दाल बाटी (हल्की)|RJ|L|panchmel 1.25,baati 1.5,kachumber 1,ghee1 .5
Gatte ki sabzi and roti|गट्टे की सब्ज़ी और रोटी|RJ|LD|gatte 1.25,roti 2,kachumber 1
Ker sangri and bajra roti|केर सांगरी और बाजरे की रोटी|RJ|LD|kersangrik 1,bajraroti 2,chaas 1
Panchmel dal and roti|पंचमेल दाल और रोटी|RJ|LD|panchmel 1.5,roti 2.5,kachumber 1
Papad ki sabzi and roti|पापड़ की सब्ज़ी और रोटी|RJ|D|papadsabzi 1.5,roti 2.5
Mangodi ki sabzi and roti|मंगोड़ी की सब्ज़ी और रोटी|RJ|LD|mangodi 1.5,roti 2,dahi .5
Laal maas and bajra roti|लाल मांस और बाजरे की रोटी|RJ|LD|mutcurry 110,bajraroti 1.5,kachumber 1
Moong chilla, Jaipur style|जयपुरी मूँग चीला|RJ|B|moongchilla 2.5,greenchutney 1
Bajra roti, dahi, gur|बाजरे की रोटी, दही, गुड़|RJ|B|bajraroti 1.5,dahi 1,gur 1
Roasted papad and chana|भुना पापड़ और चने|RJ|S|papad 2,rchanag 25
Thepla and dahi|थेपला और दही|GJ|B|thepla 2,dahi 1
Khaman dhokla and chutney|खमण ढोकला और चटनी|GJ|BS|dhokla 4,greenchutney 1
Handvo and chaas|हांडवो और छाछ|GJ|B|handvo 2,chaas 1
Steamed muthiya and dahi|मुठिया और दही|GJ|BS|muthiya 4,dahi .5
Gujarati thali|गुजराती थाली|GJ|L|roti 2,khattidal 1,laukik 1,kachumber 1,rice .5
Dal dhokli|दाल ढोकली|GJ|D|daldhokli 2.5,kachumber 1,peanutsg 10
Sev tameta and bajra rotla|सेव टमेटा और बाजरे का रोटला|GJ|LD|sevtameta 1.25,bajraroti 1.5,chaas 1
Ringan no olo and rotla|रींगण का ओलो और रोटला|GJ|D|bharta 1.25,bajraroti 2,chaas 1
Khichdi and kadhi|खिचड़ी और कढ़ी|GJ|D|khichdi 1.75,kadhi 1.25
Undhiyu and roti|उंधियू और रोटी|GJ|L|undhiyu 1.25,roti 2,chaas 1
Khakhra and peanuts|खाखरा और मूँगफली|GJ|S|khakhra 2,peanutsg 10
Khandvi|खांडवी|GJ|S|khandvi 5
Kanda poha|कांदा पोहा|MH|B|pohaplate 1,chanab .5
Misal pav|मिसळ पाव|MH|B|misal 1.25,pavroti 1.5
Thalipeeth and dahi|थालीपीठ और दही|MH|B|thalipeeth 1.25,dahi 1
Sabudana khichdi and dahi|साबूदाना खिचड़ी और दही|MH|B|sabukhichdi 1,dahi 1
Pithla bhakri|पिठलं भाकरी|MH|LD|pithla 1.25,bhakri 2,kachumber 1
Varan bhaat and bhaji|वरण भात और भाजी|MH|LD|dal 1.5,rice 1.5,beansk 1,ghee1 .5
Usal and bhakri|उसळ भाकरी|MH|LD|usal 1.25,bhakri 2,kachumber 1
Bharli vangi and bhakri|भरली वांगी और भाकरी|MH|LD|ennegayi 1.25,bhakri 2,chaas 1
Zunka bhakri|झुणका भाकरी|MH|D|zunka 1.25,bhakri 2,kachumber 1
Masala bhaat and koshimbir|मसाला भात और कोशिंबीर|MH|L|masalabhaat 2,raita 1
Kolhapuri chicken and bhakri|कोल्हापुरी चिकन और भाकरी|MH|LD|chcoco 140,bhakri 1.5,kachumber 1
Konkan fish, rice, sol kadhi|कोंकणी मछली, चावल, सोल कढ़ी|MH,GA|LD|fishfry 150,rice 1.25,solkadhi 1
Anda rassa and bhakri|अंडा रस्सा और भाकरी|MH|D|eggcurry 2,bhakri 2,kachumber .5
Akuri and toast, Parsi style|पारसी अकुरी और टोस्ट|MH,GJ|B|eggbhurji 2,toast 2
Pav bhaji (home style)|पाव भाजी (घर वाली)|MH|D|pavbhaji 2,pavroti 2,kachumber 1
Kothimbir vadi|कोथिंबीर वडी|MH|S|kothimbir 3
Peanut chikki and chaas|चिक्की और छाछ|MH|S|chikki 1,chaas 1
Goan fish curry and rice|गोवा की मछली करी और चावल|GA|LD|fishcoco 150,rice 1.5,kachumber .5
Khatkhate and rice|खतखते और चावल|GA|LD|khatkhate 1.5,rice 1.5,moonggathi .5
Moong gathi and roti|मूँगाची गाठी और रोटी|GA|LD|moonggathi 1.5,roti 2.5
Prawn curry and rice|झींगा करी और चावल|GA|LD|prawncurry 140,rice 1.5,kachumber 1
Chicken xacuti and rice|चिकन शाकुती और चावल|GA|D|chcoco 140,rice 1.25,kachumber 1
Chana ros and pav|चना रोस और पाव|GA|B|chanaros 1,pavroti 1.5
Banana and peanuts|केला और मूँगफली|GA|S|bananaf 1,peanutsg 15
Indori poha|इंदौरी पोहा|MP|B|indoripoha 1,chanab .5
Bhutte ka kees|भुट्टे का कीस|MP|S|bhuttekees 1.25
Dal bafla (light)|दाल बाफला (हल्का)|MP|L|dal 1.5,bafla 1.5,kachumber 1
Kadhi-chawal|कढ़ी-चावल|MP|LD|kadhi 1.5,rice 1.5,beansk 1
Dal, roti, lauki|दाल, रोटी, लौकी|MP|D|dal 1.5,roti 2.5,laukik 1
Bhopali chicken and roti|भोपाली चिकन और रोटी|MP|D|chcurry 150,roti 2,raita .5
Moong chilla, dahi|मूँग चीला और दही|MP|B|moongchilla 2,dahi 1
Guava and roasted chana|अमरूद और भुने चने|MP|S|fruitf 1,rchanag 25
Rice chila and tomato chutney|चावल का चीला और टमाटर चटनी|CG|B|cgchila 2,tamchokha .5,chaas 1
Fara and chutney|फरा और चटनी|CG|BS|fara 5,greenchutney 1
Dubki kadhi and rice|डुबकी कढ़ी और चावल|CG|LD|dubkikadhi 1.5,rice 1.5,xaak 1
Bafauri|बफौरी|CG|S|bafauri 4,greenchutney 1
Chhattisgarhi bhaat, dal, bhaji|भात, दाल, भाजी|CG|LD|rice 1.75,dal 1.25,xaak 1
Village chicken curry and rice|देसी चिकन और भात|CG,JH|D|chjhol 150,rice 1.5
Macher jhol and bhaat|माछेर झोल और भात|WB|LD|fishcurry 150,rice 1.5,beansk .5
Luchi and cholar dal|लूची और छोलार दाल|WB|B|luchi 2,cholar 1
Khichuri and labra|खिचुड़ी और लाबड़ा|WB|LD|khichuri 2,labra 1,papad 1
Shukto, dal, bhaat|शुक्तो, दाल, भात|WB|L|shukto 1,masoordal 1,rice 1.5
Chhanar dalna and rice|छानार डालना और चावल|WB|LD|chhanar 1.25,rice 1.5
Jhinge posto, dal, bhaat|झींगे पोस्तो, दाल, भात|WB|L|posto 1,moongdalk 1,rice 1.5
Mochar ghonto, dal, rice|मोचार घोंटो, दाल, भात|WB|D|mocha 1,masoordal 1,rice 1.25
Dhokar dalna and rice|धोकार डालना और चावल|WB|D|dhokar 1.25,rice 1.5
Dim'er jhol and bhaat|डिमेर झोल और भात|WB|LD|eggcurry 2,rice 1.5,beansk .5
Egg tadka dal and roti|अंडा तड़का दाल और रोटी|WB|D|dal 1.25,eggb 2,roti 1.5
Doi maach and rice|दोई माछ और चावल|WB|D|doimaach 150,rice 1.25,xaak .5
Kosha mangsho and roti|कोषा मांगशो और रोटी|WB|D|mutcurry 120,roti 2,kachumber 1
Chirer pulao|चिरेर पुलाव|WB|B|chirer 1.25
Jhalmuri|झालमुड़ी|WB|S|jhalmuri 1.5
Mishti doi (small)|मिष्टी दोई (छोटी)|WB|S|mishtidoi 1,almond 6
Litti-chokha|लिट्टी-चोखा|BR,JH|LD|litti 2,chokha 1,kachumber .5
Sattu paratha and dahi|सत्तू पराठा और दही|BR|B|sattuparatha 1,dahi 1
Sattu sharbat and banana|सत्तू शरबत और केला|BR|BS|sattudrink 1.5,bananaf 1
Dahi-chura|दही-चूड़ा|BR,AS|B|chura 1.25,dahi 1.25,gur 2
Ghugni and chura|घुगनी-चूड़ा|BR|B|ghugni 1.25,chura 1.25
Bhaat, dal, bhujia|भात, दाल, भुजिया|BR|LD|rice 1.5,dal 1.25,aloosabzi .75
Dal pitha|दाल पीठा|BR|D|dalpitha 3,tamchokha 1
Champaran mutton and roti|चंपारण मटन और रोटी|BR|D|mutcurry 120,roti 2,kachumber 1
Rohu in mustard and bhaat|सरसों वाली रोहू और भात|BR|LD|fishmustard 150,rice 1.5
Egg curry, bhaat, saag|अंडा करी, भात, साग|BR,OD,AS|LD|eggcurry 2,rice 1.5,xaak .5
Roasted makhana|भुने मखाने|BR|S|makhanak 1.5,chaas 1
Dalma and rice|दालमा और भात|OD|LD|dalma 1.75,rice 1.5,xaak .5
Pakhala, saag, dahi|पखाल, साग, दही|OD|L|pakhala 2,xaak 1,chanab .75,dahi .5
Chakuli pitha and ghuguni|चकुली पीठा और घुगनी|OD|B|chakuli 2,ghugni .75
Santula and roti|संतुला और रोटी|OD|D|santula 1.25,roti 2.5,moongdalk 1
Machha besara and bhaat|माछ बेसर और भात|OD|LD|fishmustard 150,rice 1.5,santula .5
Chhena poda|छेना पोड़ा|OD|S|chhenapoda 1
Chuda, dahi, banana|चूड़ा, दही, केला|OD|B|chura 1,dahi 1,bananaf 1
Chilka roti and chana dal|छिलका रोटी और चना दाल|JH|BD|chilka 2,chanadalk 1
Dhuska and ghugni|धुस्का और घुगनी|JH|B|dhuska 1,ghugni 1,greenchutney 1
Rugra curry and rice|रुगड़ा और चावल|JH|LD|rugra 1.25,rice 1.5,masoordal .75
Bhaat, dal, saag|भात, दाल, साग|JH|LD|rice 1.5,masoordal 1.25,xaak 1
Boiled chana and lemon|उबले चने, नींबू|JH|S|chanab 1.25,kachumber .5
Idli-sambar|इडली-सांभर|TN,KA|B|idli 3,sambar 1,chutney 1
Ven pongal and sambar|पोंगल और सांभर|TN|B|pongal 1.25,sambar 1,chutney 1
Adai and avial|अडै और अवियल|TN,KL|BD|adai 2,avial .75
Dosa and sambar|डोसा और सांभर|TN|B|dosa 1.5,sambar 1,chutney 1
Kambu koozh|कंबु कूझ|TN|B|koozh 1.5,peanutsg 15
Sambar rice and poriyal|सांभर चावल और पोरियल|TN|LD|rice 1.5,sambar 1.5,poriyal 1
Rasam rice, kootu, papad|रसम चावल, कूटू, पापड़|TN|LD|rice 1.5,rasam 1.25,kootu 1.25,papad 1
Curd rice and poriyal|दही-चावल और पोरियल|TN|LD|curdrice 2,poriyal 1
Keerai masiyal and rice|कीरै मसियल और चावल|TN|L|masiyal 1.5,rice 1.5,sundal .75
Chettinad chicken and rice|चेट्टिनाड चिकन और चावल|TN|LD|chcoco 140,rice 1.25,poriyal .5
Egg podimas and chapati|मुट्टै पोडिमास और चपाती|TN|D|eggbhurji 2,roti 2,dahi .5
Meen kuzhambu and rice|मीन कुळंबु और चावल|TN|LD|fishcurry 150,rice 1.5,poriyal .5
Chapati and veg kurma|चपाती और वेज कुरमा|TN|D|roti 2.5,kurma 1.25,dahi .5
Sundal|सुंडल|TN|S|sundal 1.25
Kuzhi paniyaram and chutney|कुझी पनियारम और चटनी|TN|S|paniyaram 3,chutney 1
Puttu and kadala|पुट्टू और कडला|KL|B|puttu 1,kadala 1
Appam and veg stew|अप्पम और वेज स्टू|KL|B|appam 2,vegstew 1
Appam and egg roast|अप्पम और एग रोस्ट|KL|BD|appam 2,eggroast 2
Egg roast and chapati|एग रोस्ट और चपाती|KL|D|eggroast 2,roti 2
Idiyappam and egg curry|इडियप्पम और अंडा करी|KL|B|idiyappam 2,eggcurry 2
Kerala meals: matta rice, sambar, thoran|मट्टा चावल, सांभर, तोरन|KL|L|matta 1.5,sambar 1.25,poriyal 1,chaas 1
Avial, matta rice, dal|अवियल, मट्टा चावल, दाल|KL|LD|avial 1.25,matta 1.5,moongdalk .75
Kanji and payar|कांजी और पयर|KL|D|kanji 2,payar 1.25,papad 2
Erissery and rice|एरिशेरी और चावल|KL|LD|erissery 1.5,matta 1.5
Olan, rice, payar|ओलन, चावल, पयर|KL|L|olan 1,matta 1.5,payar 1
Meen moilee and rice|मीन मोइली और चावल|KL|LD|fishcoco 150,matta 1.5,poriyal .5
Kerala chicken stew and appam|केरल चिकन स्टू और अप्पम|KL|D|chstew 150,appam 2
Steamed nendran banana|भाप में पका नेंद्रन केला|KL|S|steamban 1
Ragi mudde and soppu saaru|रागी मुद्दे और सोप्पु सारु|KA|LD|mudde 1.25,soppu 1.5,payar .5
Bisi bele bath and raita|बिसी बेले भात और रायता|KA|L|bisibele 2.25,raita .75
Akki roti and chutney|अक्की रोटी और चटनी|KA|B|akkiroti 1.25,chutney 2,dahi .5
Set dosa and sagu|सेट डोसा और सागु|KA|B|setdosa 2,sagu 1
Jolada rotti and ennegayi|ज्वार की रोटी और एन्नेगायी|KA|LD|bhakri 2,ennegayi 1.25,dahi .5
Udupi saaru, rice, palya|उडुपी सारु, चावल, पल्या|KA|LD|sambar 1.5,rice 1.5,poriyal 1
Neer dosa and chicken curry|नीर डोसा और चिकन करी|KA|D|neerdosa 3,chcoco 110
Mangalore fish curry and rice|मंगलुरु मछली करी और चावल|KA|LD|fishcoco 150,rice 1.5,poriyal .5
Kosambari|कोसंबरी|KA|S|kosambari 1.25
Ragi mudde and egg curry|रागी मुद्दे और अंडा करी|KA|D|mudde 1.25,eggcurry 2
Pesarattu and chutney|पेसरट्टू और चटनी|AP|BD|pesarattu 2,chutney 1
Dibba rotti and chutney|डिब्बा रोटी और चटनी|AP|B|dibba 1.5,chutney 1
Gongura pappu and rice|गोंगुरा पप्पू और चावल|AP|LD|pappu 1.5,rice 1.5,ghee1 .5
Pulihora and dahi|पुलिहोरा और दही|AP|L|pulihora 1.75,dahi 1
Mudda pappu, rice, greens|मुद्दा पप्पू, चावल, साग|AP|LD|muddapappu 1.5,rice 1.5,xaak 1
Gutti vankaya and rice|गुत्ती वंकाया और चावल|AP|LD|ennegayi 1.25,rice 1.5,dal .5
Ulavacharu and rice|उलवचारु और चावल|AP|LD|ulavacharu 1.75,rice 1.5,beansk .75
Chepala pulusu and rice|चेपला पुलुसु और चावल|AP|LD|fishcurry 150,rice 1.5
Andhra chicken curry and rice|आंध्र चिकन करी और चावल|AP|LD|chcurry 140,rice 1.5
Royyala iguru and rice|रोय्यला इगुरु और चावल|AP|D|prawncurry 140,rice 1.5,xaak .5
Kodi guddu pulusu and rice|अंडे का पुलुसु और चावल|AP|D|eggcurry 2,rice 1.5
Guava and peanuts|अमरूद और मूँगफली|AP|S|fruitf 1,peanutsg 20
Sarva pindi and dahi|सर्व पिंडी और दही|TS|B|sarvapindi 1.25,dahi .5
Jonna rotte and pappu|ज्वार की रोटी और पप्पू|TS|LD|bhakri 2,pappu 1.5
Bagara rice and dalcha|बघारा चावल और दालचा|TS|L|jeerarice 1.5,dalcha 1.5,kachumber 1
Hyderabadi biryani and raita|हैदराबादी बिरयानी और रायता|TS|LD|biryani 2.25,raita .75
Hyderabadi egg biryani and raita|हैदराबादी अंडा बिरयानी और रायता|TS|LD|jeerarice 1.5,eggroast 2,raita .75
Sajja rotte and natu kodi|बाजरे की रोटी और देसी चिकन|TS|D|bajraroti 1.5,chcoco 130
Haleem and salad|हलीम और सलाद|TS|D|haleem 2,kachumber 1,roti 1
Tomato pappu and rice|टमाटर पप्पू और चावल|TS|LD|khattidal 1.5,rice 1.5,bhindik 1
Telangana atukulu|अटुकुलु (पोहा)|TS|B|pohaplate 1,peanutsg 10,chaas 1
Masor tenga and bhaat|मासोर टेंगा और भात|AS|LD|tenga 150,rice 1.5,xaak .5
Khar, dal, bhaat|खार, दाल, भात|AS|L|khar 1,masoordal 1.25,rice 1.5
Aloo pitika, dal, bhaat|आलू पिटिका, दाल, भात|AS|LD|pitika .75,masoordal 1.25,rice 1.25
Ou tenga dal and rice|औ टेंगा दाल और चावल|AS|LD|tengadal 1.5,rice 1.5,xaak .75
Sticky rice and boiled eggs|चिपचिपा चावल और अंडे|AS|B|stickyrice 1,eggb 2
Assam chicken curry and bhaat|असमिया चिकन और भात|AS|D|chjhol 150,rice 1.5
Doi-chira|दोई-चिरा|AS|B|chura 1.25,dahi 1.25,bananaf .5
Boiled chana and herbs|उबले चने और हरा धनिया|AS|S|chanab 1.25
Zan, greens and egg|ज़ान, साग और अंडा|AR|LD|zan 2,xaak 1,eggb 2
Zan, greens and dal|ज़ान, साग और दाल|AR|LD|zan 2,xaak 1,masoordal 1.25
Thukpa with tofu|टोफू वाला थुकपा|AR,SK|LD|thukpa 1.5,tofug 75
Chicken thukpa|चिकन थुकपा|AR,SK|LD|chthukpa 1.5
Egg thukpa|अंडा थुकपा|AR,SK|LD|thukpa 1.5,eggb 2
Oranges and peanuts|संतरा और मूँगफली|AR|S|fruitf 1.5,peanutsg 15
Kangshoi and rice|कांगशोई और चावल|MN|LD|chamthong 1.5,rice 1.5,ooti 1
Ooti and rice|ऊटी और चावल|MN|LD|ooti 1.5,rice 1.5,xaak .5
Nga thongba and rice|मणिपुरी मछली करी और चावल|MN|LD|fishcurry 150,rice 1.5,chamthong .5
Chakhao kheer|चाखाओ खीर|MN|S|chakhao 1
Singju and chana|सिंगजू और चना|MN|S|singju 1,chanab .75
Chicken jadoh and salad|चिकन जादोह और सलाद|ML|LD|jadoh 2,kachumber 1
Dai nei iong and rice|काले तिल की दाल और चावल|ML|LD|nei 1.5,rice 1.5,kachumber .5
Tungrymbai and rice|तुंगरिम्बाई और चावल|ML|LD|tungrymbai 1,rice 1.5,xaak .5
Putharo and dal|पुथारो और दाल|ML|B|putharo 2,masoordal 1
Pineapple|अनानास|ML,TR|S|fruitbowl 1.5,peanutsg 10
Bai and rice|बाई और चावल|MZ|LD|bai 1.5,rice 1.75,masoordal 1
Chicken sawhchiar|चिकन सॉह्छियार|MZ|BD|sawhchiar 3
Chhum han, rice, dal|उबली सब्ज़ियाँ, चावल, दाल|MZ|LD|yam 1.5,rice 1.75,moongdalk 1.25
Veg galho|वेज गल्हो|NL|LD|galho 2.5,chanab 1.25,dahi .5
Chicken galho|चिकन गल्हो|NL|LD|chgalho 3,xaak .5
Hinkejvu, rice, dal|हिनकेजवु, चावल, दाल|NL|LD|hinkejvu 1.25,rice 1.5,masoordal 1
Axone, vegetables, rice|अखुनी, सब्ज़ी और चावल|NL|LD|axone 1.25,rice 1.5,xaak .5
Naga fish and rice|नागा मछली और चावल|NL|D|tenga 160,rice 1.5,xaak .5
Kinema curry and rice|किनेमा करी और चावल|SK|LD|kinema 1,rice 1.5,xaak .5
Churpi ningro and rice|छुरपी निंगरो और चावल|SK|LD|churpi 1.25,rice 1.5
Gundruk soup, rice, dal|गुंद्रुक सूप, चावल, दाल|SK|LD|gundruk 1.25,rice 1.5,masoordal 1.25
Steamed veg momos|स्टीम्ड वेज मोमो|SK,AR|S|vegmomo 4,greenchutney 1
Steamed chicken momos|स्टीम्ड चिकन मोमो|SK,AR|S|chmomo 4
Chakhwi and rice|चखवी और चावल|TR|LD|chakhwi 1.5,rice 1.75,moongdalk 1
Bangui rice, dal, greens|बांगुई चावल, दाल, साग|TR|LD|stickyrice 1.5,masoordal 1.25,xaak 1
Tripuri fish curry and rice|त्रिपुरा की मछली करी और चावल|TR|D|fishcurry 150,rice 1.5
`;
RAW_T += `
tapioca|Tapioca (kappa)|कप्पा (टैपिओका)|v|160|1|R
shakarkand|Sweet potato|शकरकंद|v|110|1.3|R
rajgira|Rajgira flour|राजगिरा आटा|g|371|13.6|
barley|Barley flour|जौ का आटा|g|345|10.5|
`;
PARTS_T += `
langardal|langar dal|लंगर वाली दाल|katori|.25|urad 18,chanadal 12,onion 8,ghee 4||b
gajarmatar|gajar matar|गाजर मटर|katori|.25|carrot 80,peas 40,oil 4|jain=0|o
methiparatha|methi paratha|मेथी पराठा|pc|.5|atta 40,methi 20,oil 5|grain|g
gobhiparatha|gobhi paratha|गोभी पराठा|pc|.5|atta 40,gobhi 40,oil 5|grain jain=0|t
churamatar|plate of chura matar/plates of chura matar|चूड़ा मटर (प्लेट)|pc|.25|poha 42,peas 50,ghee 5|grain|g
uradkhichdi|urad dal khichdi|उड़द दाल खिचड़ी|katori|.25|rice 24,urad 16,ghee 4|grain|w
raab|glass of bajra raab/glasses of bajra raab|बाजरे की राब (गिलास)|pc|.5|bajra 22,curd 80,ghee 2|vegan=0|b
girda|girda|गिर्दा|pc|.5|atta 48|grain jain=0|t
nunchai|cup of nun chai/cups of nun chai|नून चाय (कप)|pc|.5|milk 90|vegan=0|p
gahatparatha|gahat paratha|गहत का पराठा|pc|.5|atta 38,kulthi 16,oil 4|grain|t
bhattjaula|bhatt ka jaula|भट्ट का जौला|katori|.25|rice 20,bhatt 14,ghee 2|grain|b
gutke|aloo ke gutke|आलू के गुटके|katori|.25|potato 110,oil 5|jain=kelasabzi|y
sepubadi|sepu badi|सेपू बड़ी|katori|.25|urad 26,greens 30,curd 20,oil 5|vegan=0 jain=0|g
paba|paba|पाबा|pc|.5|barley 35,drypeas 20|grain|b
tangthur|tangthur (greens in curd)|तंगथुर (दही वाला साग)|katori|.25|curd 120,greens 40|vegan=0 jain=0|g
kadhibari|kadhi bari|कढ़ी बड़ी|katori|.25|curd 65,besan 20,oil 5|vegan=dal|y
alooposto|aloo posto|आलू पोस्तो|katori|.25|potato 90,poppy 9,oil 4|jain=0|w
biulirdal|biulir dal|बिउलिर दाल|katori|.25|urad 27,oil 2||w
chingri|chingri malai curry|चिंगड़ी मलाई करी|g|10|prawn 100,cocomilk 60,onion 15,oil 3||o
bhorta|aloo bhorta|आलू भर्ता|katori|.25|potato 110,onion 8,oil 4|jain=kelapitika|t
pantabhaat|panta bhaat|पांता भात|katori|.25|rice 38|grain|w
mudhi|puffed rice|मुढ़ी|katori|.5|murmura 11|grain|w
chhaturai|chhatu rai (mushroom in mustard)|छतु राई|katori|.25|mushroom 120,tomato 15,oil 5|jain=0|b
ghanta|ghanta tarkari|घंटा तरकारी|katori|.25|pumpkin 40,rawbanana 40,arbi 25,sprout 10,coconut 5,ghee 3|jain=0|y
kurthidal|kurthi dal|कुर्थी दाल|katori|.25|kulthi 28,onion 6,oil 3||b
sandhna|sandhna (bamboo shoot)|संधना (बाँस की कोपल)|katori|.25|bamboo 110,potato 30,oil 4|jain=0|w
ghavan|ghavan|घावन|pc|.5|riceflour 32,coconut 3,oil 2|grain|w
amboli|amboli|आंबोळी|pc|.5|rice 26,urad 8,oil 2|grain|w
amti|amti|आमटी|katori|.25|toor 27,coconut 3,jaggery 3,oil 2||y
danyachiamti|danyachi amti (peanut curry)|दाण्याची आमटी|katori|.25|peanuts 20,jaggery 2,ghee 2||b
patra|piece of patra/pieces of patra|पात्रा (टुकड़े)|pc|1|besan 10,greens 14,jaggery 1,oil 1.5||g
fadakhichdi|fada ni khichdi|फाड़ा नी खिचड़ी|katori|.25|dalia 22,moongdal 14,veg 20,ghee 3|grain|y
dudhichana|dudhi chana nu shaak|दूधी चना नु शाक|katori|.25|lauki 90,chanadal 17,tomato 15,oil 4||y
vagharelirotli|plate of vaghareli rotli/plates of vaghareli rotli|वघारेली रोटली (प्लेट)|pc|.25|atta 52,curd 70,oil 4|grain vegan=0|y
tonak|alsande tonak|आळसांदे टोणक|katori|.25|lobia 28,coconut 6,onion 12,oil 3||o
borebaasi|bore baasi|बोरे बासी|katori|.25|rice 36,curd 20|grain jain=0 vegan=0|w
angakar|angakar roti|अंगाकर रोटी|pc|.5|riceflour 44,oil 1|grain|w
vadacurry|vadacurry|वड़ाकरी|katori|.25|chanadal 27,onion 18,tomato 15,coconut 4,oil 5||o
usili|paruppu usili|परुप्पु उसिली|katori|.25|toor 15,chanadal 9,beans 70,oil 5||g
kuzhambu|vatha kuzhambu|वत्त कुळम्बु|katori|.25|onion 30,brinjal 40,tomato 20,oil 5|jain=0|r
kappa|kappa (tapioca)|कप्पा (टैपिओका)|katori|.25|tapioca 115,coconut 4|grain jain=0|w
pathiri|pathiri|पथिरी|pc|.5|riceflour 28|grain|w
pulissery|pulissery|पुलिश्शेरी|katori|.25|curd 90,coconut 5,ashgourd 60|vegan=0|y
elaada|ela ada|इला अडा|pc|.5|riceflour 28,coconut 10,jaggery 12|grain|w
ragirotti|ragi rotti|रागी रोटी|pc|.5|ragi 45,onion 10,oil 2|grain|b
donne|donne biryani|दोन्ने बिरयानी|katori|.25|rice 28,chicken 38,onion 10,curd 8,ghee 4|grain|g
vangibath|vangi bath|वांगी भात|katori|.25|rice 34,brinjal 40,peanuts 3,oil 5|grain jain=0|y
sangati|ragi sangati|रागी संगटी|pc|.5|ragi 55,rice 14|grain|b
pachipulusu|pachi pulusu|पच्ची पुलुसु|katori|.25|onion 15,jaggery 2,oil 1||r
ragijava|glass of ragi java/glasses of ragi java|रागी जावा (गिलास)|pc|.5|ragi 25,curd 70|vegan=0|b
komalsaul|komal saul|कोमल सौल|katori|.25|rice 36|grain|w
tilpitha|til pitha|तिल पीठा|pc|1|riceflour 20,til 6,jaggery 7||w
eromba|eromba|एरोम्बा|katori|.25|potato 40,beans 30,greens 20,fish 15|jain=0|g
pumaloi|pumaloi|पुमालोई|katori|.25|riceflour 34|grain|w
bekang|bekang|बेकांग|katori|.25|fsoy 55,tomato 20,onion 10,oil 3|jain=0|b
chhangban|chhangban|छंगबान|pc|.5|riceflour 40,jaggery 10||w
rosep|rosep aon|रोसेप आओन|katori|.25|veg 60,beans 40,bamboo 20,greens 30|jain=0|g
gudok|gudok|गुदोक|katori|.25|lobia 12,bamboo 35,beans 30,potato 25,fish 12|jain=0|g
awan|awan bangwi|अवान बांगवी|pc|.5|rice 38,almonds 4,ghee 3,jaggery 4||w
dhindo|dhindo|ढिंडो|katori|.25|makki 32|grain|b
ngatok|ngatok (fish curry)|न्गातोक (मछली करी)|g|10|fish 100,tomato 15,oil 3||r
kutturoti|kuttu roti|कुट्टू की रोटी|pc|.5|kuttu 36,potato 15,ghee 2|grain|b
rajgiraroti|rajgira roti|राजगिरा रोटी|pc|.5|rajgira 36,potato 12,ghee 2|grain|t
samak|samak rice|समक के चावल|katori|.25|jhangora 40|grain|w
samakkhichdi|samak khichdi|समक की खिचड़ी|katori|.25|jhangora 28,peanuts 8,potato 25,ghee 3|grain|w
samakupma|plate of samak upma/plates of samak upma|समक का उपमा (प्लेट)|pc|.25|jhangora 46,peanuts 10,tomato 20,ghee 4|grain|w
kaddu|kaddu sabzi|कद्दू की सब्ज़ी|katori|.25|pumpkin 150,ghee 4||o
arbisabzi|arbi sabzi|अरबी की सब्ज़ी|katori|.25|arbi 90,ghee 4|jain=0|y
vratpaneer|paneer in tomato gravy|टमाटर वाला पनीर|katori|.25|paneer 60,tomato 60,ghee 3|vegan=0|o
laukiraita|lauki raita|लौकी रायता|katori|.25|curd 120,lauki 40|vegan=0|w
dahialoo|dahi aloo|दही वाले आलू|katori|.25|potato 90,curd 70,ghee 3|jain=0 vegan=0|y
shakchaat|sweet potato chaat|शकरकंद चाट|katori|.25|shakarkand 110|jain=0|o
makhanakheer|makhana kheer|मखाने की खीर|katori|.25|makhana 12,milk 150,sugar 6|vegan=0|w
`;
DISHES_T += `
Langar dal, roti, sabzi|लंगर वाली दाल, रोटी, सब्ज़ी|PB|LD|roti 2,langardal 1.25,sabzi .75
Gajar matar, roti, dahi|गाजर मटर, रोटी, दही|PB,HR|LD|roti 2,gajarmatar 1.25,dahi 1
Methi paratha and dahi|मेथी पराठा और दही|PB,DL|B|methiparatha 1.5,dahi 1
Gobhi paratha and dahi|गोभी पराठा और दही|PB,HR|B|gobhiparatha 1.5,dahi 1
Bajra roti and kadhi|बाजरे की रोटी और कढ़ी|HR,RJ|LD|bajraroti 2,kadhi 1.75,gur 1
Banarasi chura matar and dahi|बनारसी चूड़ा मटर और दही|UP|B|churamatar 1,dahi .75
Urad dal khichdi, dahi, papad|उड़द दाल की खिचड़ी, दही, पापड़|UP,BR|LD|uradkhichdi 2,dahi 1,papad 1
Bajra raab and peanuts|बाजरे की राब और मूँगफली|RJ|BS|raab 1,peanutsg 15
Girda, nun chai, almonds|गिर्दा, नून चाय, बादाम|JK|B|girda 1.5,nunchai 1,almond 15
Gahat paratha and dahi|गहत का पराठा और दही|UK|B|gahatparatha 1.5,dahi .75
Bhatt ka jaula and raita|भट्ट का जौला और रायता|UK|LD|bhattjaula 2,raita 1
Mandua roti, aloo ke gutke, raita|मंडुवे की रोटी, आलू के गुटके, रायता|UK|LD|mandua 2,gutke .75,raita 1.25
Sepu badi and rice|सेपू बड़ी और चावल|HP|LD|sepubadi 1.5,rice 1.25,kachumber 1
Paba and tangthur|पाबा और तंगथुर|LA|LD|paba 2,tangthur 1.5
Kadhi bari and bhaat|कढ़ी बड़ी और भात|BR|LD|kadhibari 1.5,rice 1.25,aloosabzi .5
Aloo posto, biulir dal, bhaat|आलू पोस्तो, बिउलिर दाल, भात|WB|LD|rice 1.25,biulirdal 1.25,alooposto .75
Chingri malai curry and bhaat|चिंगड़ी मलाई करी और भात|WB|LD|chingri 150,rice 1.25,kachumber 1
Shorshe maach and bhaat|शोरशे माछ और भात|WB,TR|LD|fishmustard 150,rice 1.5,dal .5
Panta bhaat and aloo bhorta|पांता भात और आलू भर्ता|WB,AS,TR|B|pantabhaat 1.25,bhorta .75,dal .5
Mudhi mansa|मुढ़ी मांस|OD|D|mudhi 3,mutcurry 150,kachumber .5
Chhatu rai, dal, rice|छतु राई, दाल, चावल|OD,JH|LD|rice 1.25,dal 1.25,chhaturai 1
Ghanta tarkari, dal, rice|घंटा तरकारी, दाल, चावल|OD|LD|rice 1.25,dal 1.25,ghanta 1
Madua roti, kurthi dal, saag|मडुआ रोटी, कुर्थी दाल, साग|JH|LD|mandua 2,kurthidal 1.5,xaak 1
Sandhna, dal, bhaat|संधना, दाल, भात|JH|LD|rice 1.25,dal 1.25,sandhna 1
Ghavan and chutney|घावन और चटनी|MH,GA|B|ghavan 2,chutney 2,chaas 1
Amboli and usal|आंबोळी और उसळ|MH,GA|B|amboli 2,usal 1
Amti bhaat and koshimbir|आमटी भात और कोशिंबीर|MH|LD|rice 1.5,amti 1.5,raita .75
Varai bhaat and danyachi amti|वरई भात और दाण्याची आमटी|MH|D|samak 1.5,danyachiamti 1.25,laukiraita .75
Patra and chaas|पात्रा और छाछ|GJ,MH|BS|patra 5,chaas 1
Fada ni khichdi and kadhi|फाड़ा नी खिचड़ी और कढ़ी|GJ|LD|fadakhichdi 1.75,kadhi 1.25
Dudhi chana nu shaak and rotli|दूधी चना नु शाक और रोटली|GJ|LD|roti 2,dudhichana 1.75,kachumber .5
Vaghareli rotli and chaas|वघारेली रोटली और छाछ|GJ|B|vagharelirotli 1,chaas 1
Ros omelette and pav|रॉस ऑमलेट और पाव|GA|B|eggomelette 2,chanaros .5,pavroti 1
Alsande tonak and rice|आळसांदे टोणक और चावल|GA|LD|tonak 1.5,rice 1.25,kachumber .5
Bore baasi, dal, bhaji|बोरे बासी, दाल, भाजी|CG|L|borebaasi 1.5,dal 1,xaak 1
Angakar roti, tomato chutney, dahi|अंगाकर रोटी, टमाटर चटनी, दही|CG|B|angakar 1.5,tamchokha .5,dahi 1
Dosa and vadacurry|डोसा और वड़ाकरी|TN|B|dosa 2,vadacurry 1
Paruppu usili, rasam, rice|परुप्पु उसिली, रसम, चावल|TN|LD|rice 1.25,usili 1.25,rasam 1,dahi .5
Vatha kuzhambu, paruppu, rice|वत्त कुळम्बु, परुप्पु, चावल|TN|LD|rice 1.25,kuzhambu .75,muddapappu 1.25
Kappa and meen curry|कप्पा और मीन करी|KL|LD|kappa 1.25,fishcurry 160
Pathiri and chicken curry|पथिरी और चिकन करी|KL|D|pathiri 3,chcoco 150,kachumber .5
Pulissery, payar, matta rice|पुलिश्शेरी, पयर, मट्टा चावल|KL|LD|matta 1.25,pulissery 1,payar 1
Ela ada|इला अडा|KL|S|elaada 1
Ragi rotti and chutney|रागी रोटी और चटनी|KA,AP|B|ragirotti 2,chutney 2,chaas 1
Donne biryani and raita|दोन्ने बिरयानी और रायता|KA|LD|donne 2,raita 1
Vangi bath and raita|वांगी भात और रायता|KA,MH|LD|vangibath 1.75,raita 1,rchanag 20
Ragi sangati and natu kodi pulusu|रागी संगटी और नाटु कोडि पुलुसु|AP|LD|sangati 1,chcurry 160,kachumber .5
MLA pesarattu, with upma|एमएलए पेसरट्टू, उपमा के साथ|AP,TS|B|pesarattu 1,upma .5,chutney 2
Pachi pulusu, pappu, rice|पच्ची पुलुसु, पप्पू, चावल|TS|LD|rice 1.25,pappu 1.5,pachipulusu 1
Ragi java and peanuts|रागी जावा और मूँगफली|TS,AP,KA|BS|ragijava 1.5,peanutsg 15
Komal saul, doi, gur|कोमल सौल, दोई, गुड़|AS|B|komalsaul 1,dahi 1.25,gur 1
Til pitha|तिल पीठा|AS|S|tilpitha 1
Fish in banana leaf, dal, bhaat|केले के पत्ते में मछली, दाल, भात|AS,TR|D|fishgrill 150,rice 1.25,dal .75,xaak 1
Eromba, dal, rice|एरोम्बा, दाल, चावल|MN|LD|rice 1.25,eromba 1,dal 1.25
Pumaloi and chicken curry|पुमालोई और चिकन करी|ML|D|pumaloi 1.5,chcurry 150,kachumber .5
Bekang, rice, greens|बेकांग, चावल, साग|MZ|LD|rice 1.25,bekang 1.5,xaak 1
Chhangban and kurtai|छंगबान और कुर्ताई|MZ|S|chhangban 1,gur 1
Rosep aon, dal, rice|रोसेप आओन, दाल, चावल|NL|LD|rice 1.25,dal 1.25,rosep 1
Gudok, dal, rice|गुदोक, दाल, चावल|TR|LD|rice 1.25,dal 1.25,gudok 1
Awan bangwi and dahi|अवान बांगवी और दही|TR|BS|awan 1,dahi .75
Dhindo, gundruk, dal|ढिंडो, गुंद्रुक, दाल|SK|LD|dhindo 1.5,gundruk 1,dal 1.5
Ngatok and rice|न्गातोक और चावल|AR|LD|ngatok 160,rice 1.5,xaak .5
Kuttu roti, kaddu, dahi|कुट्टू की रोटी, कद्दू, दही|V|LD|kutturoti 2,kaddu 1,dahi 1
Kuttu roti and paneer|कुट्टू की रोटी और पनीर|V|LD|kutturoti 2,vratpaneer 1.25
Samak rice and dahi aloo|समक के चावल और दही वाले आलू|V|LD|samak 1.25,dahialoo 1.25
Samak khichdi and lauki raita|समक की खिचड़ी और लौकी रायता|V|LD|samakkhichdi 1.75,laukiraita 1.25
Rajgira roti, lauki sabzi, paneer|राजगिरा रोटी, लौकी, पनीर|V|LD|rajgiraroti 2,laukik 1,paneerg 50
Arbi, rajgira roti, dahi|अरबी, राजगिरा रोटी, दही|V|LD|rajgiraroti 1.5,arbisabzi .75,dahi 1.25
Sabudana khichdi and lauki raita|साबूदाना खिचड़ी और लौकी रायता|V|LD|sabukhichdi 1.25,laukiraita 1.25
Samak upma and dahi|समक का उपमा और दही|V|B|samakupma .75,dahi 1
Makhana kheer and fruit|मखाने की खीर और फल|V|BS|makhanakheer 1,fruitf 1
Fruit, dahi, almonds|फल, दही, बादाम|V|BS|fruitbowl 1,dahi 1,almond 15
Milk, banana, peanuts|दूध, केला, मूँगफली|V|B|doodh 1,bananaf 1,peanutsg 15
Sweet potato chaat|शकरकंद चाट|V|S|shakchaat 1,peanutsg 10
`;
var WORDS_T=`
S|roti|chapati|चपाती
S|dahi|curd|दही
S|soydahi|soy or peanut curd|सोया या मूँगफली का दही
S|chaas|glass of buttermilk/glasses of buttermilk|छाछ (गिलास)
S|xaak|greens|साग
S|raita|cucumber raita|खीरे का रायता
S|kachumber|cucumber and tomato salad|खीरा-टमाटर सलाद
S|gur|jaggery|गुड़
TN|muddapappu|paruppu (plain toor dal)|परुप्पु (सादी अरहर दाल)
KL|poriyal|thoran (vegetables with coconut)|तोरन (नारियल वाली सब्ज़ी)
KA|poriyal|palya (vegetables with coconut)|पल्या (नारियल वाली सब्ज़ी)
KA|bhakri|jolada rotti|ज्वार की रोटी
KA|payar|hesaru kaalu (green gram)|हेसरु कालु (मूँग)
KA|ennegayi|ennegayi (stuffed brinjal)|एन्नेगायी (भरवाँ बैंगन)
AP|ennegayi|gutti vankaya (stuffed brinjal)|गुत्ती वंकाया (भरवाँ बैंगन)
TS|bhakri|jonna rotte|ज्वार की रोटी
TS|bajraroti|sajja rotte|बाजरे की रोटी
GJ|roti|rotli|रोटली
GJ|bajraroti|bajra rotla|बाजरे का रोटला
GJ|laukik|dudhi nu shaak (lauki)|दूधी (लौकी) का शाक
GJ|khattidal|Gujarati dal|गुजराती दाल
GJ|bharta|ringan no olo (roasted brinjal)|रींगण का ओलो (बैंगन का भरता)
MH|chaas|glass of taak/glasses of taak|ताक (गिलास)
MH|ennegayi|bharli vangi (stuffed brinjal)|भरली वांगी
WB|dahi|doi (curd)|दोई (दही)
AS|dahi|doi (curd)|दोई (दही)
AS|chura|chira (flattened rice)|चिरा
OD|chura|chuda (flattened rice)|चूड़ा
BR|chaas|glass of mattha/glasses of mattha|मट्ठा (गिलास)
BR|dal|arhar dal|अरहर दाल
UP|dal|arhar dal|अरहर दाल
CG|chaas|glass of mattha/glasses of mattha|मट्ठा (गिलास)
CG|xaak|bhaji (greens)|भाजी (साग)
JH|mandua|madua roti|मडुआ रोटी
MN|chamthong|kangshoi (vegetable stew)|कांगशोई
`;
var NAMES_T=`
Tandoori chicken and roti|chtikka|tandoori chicken|तंदूरी चिकन
Delhi fruit chaat|fruitbowl|fruit chaat|फ्रूट चाट
Besan roti and chaas|missiroti|besan roti|बेसन की रोटी
Matar ghugni|ghugni|matar ghugni|मटर घुगनी
Lucknowi biryani and raita|biryani|Lucknowi chicken biryani|लखनवी चिकन बिरयानी
Trout, rice and greens|fishgrill|grilled trout|ग्रिल्ड ट्राउट
Rogan josh and rice|mutcurry|rogan josh (mutton)|रोगन जोश (मटन)
Laal maas and bajra roti|mutcurry|laal maas (mutton)|लाल मांस (मटन)
Varan bhaat and bhaji|dal|varan (plain dal)|वरण (सादी दाल)
Varan bhaat and bhaji|beansk|bhaji (beans)|भाजी (बीन्स)
Masala bhaat and koshimbir|raita|koshimbir (cucumber and curd)|कोशिंबीर (खीरा-दही)
Amti bhaat and koshimbir|raita|koshimbir (cucumber and curd)|कोशिंबीर (खीरा-दही)
Kolhapuri chicken and bhakri|chcoco|Kolhapuri chicken|कोल्हापुरी चिकन
Anda rassa and bhakri|eggcurry|rassa|अंडों का रस्सा
Akuri and toast, Parsi style|eggbhurji|akuri (soft scramble)|अंडों की अकूरी
Chicken xacuti and rice|chcoco|chicken xacuti (coconut curry)|चिकन शाकुटी (नारियल वाली करी)
Goan fish curry and rice|fishcoco|Goan fish curry|गोवा की मछली करी
Bhopali chicken and roti|chcurry|Bhopali chicken|भोपाली चिकन
Rice chila and tomato chutney|tamchokha|tomato chutney|टमाटर की चटनी
Angakar roti, tomato chutney, dahi|tamchokha|tomato chutney|टमाटर की चटनी
Village chicken curry and rice|chjhol|chicken curry|चिकन करी
Macher jhol and bhaat|fishcurry|macher jhol (thin fish curry)|माछेर झोल (मछली की पतली करी)
Dim'er jhol and bhaat|eggcurry|jhol|अंडों का झोल
Egg tadka dal and roti|dal|tadka dal|तड़का दाल
Kosha mangsho and roti|mutcurry|kosha mangsho (mutton)|कोशा मांग्शो (मटन)
Shorshe maach and bhaat|fishmustard|shorshe maach (fish in mustard)|शोर्षे माछ (सरसों वाली मछली)
Bhaat, dal, bhujia|aloosabzi|aloo bhujia|आलू भुजिया
Champaran mutton and roti|mutcurry|Champaran mutton|चंपारण मटन
Rohu in mustard and bhaat|fishmustard|rohu in mustard|सरसों वाली रोहू
Chakuli pitha and ghuguni|ghugni|ghuguni (dried-pea curry)|घुगुनी (मटर की करी)
Machha besara and bhaat|fishmustard|machha besara (fish in mustard)|माछ बेसर (सरसों वाली मछली)
Mudhi mansa|mudhi|mudhi (puffed rice)|मूढ़ी
Mudhi mansa|mutcurry|mansa (mutton curry)|मटन करी
Kambu koozh|koozh|glass of kambu koozh (bajra and curd)/glasses of kambu koozh (bajra and curd)|कंबु कूळ (गिलास)
Chettinad chicken and rice|chcoco|Chettinad chicken|चेट्टिनाड चिकन
Egg podimas and chapati|eggbhurji|podimas|अंडों का पोडिमास
Meen kuzhambu and rice|fishcurry|meen kuzhambu (fish curry)|मीन कुळम्बु (मछली करी)
Meen moilee and rice|fishcoco|meen moilee (fish in coconut milk)|मीन मोइली (नारियल दूध में मछली)
Kappa and meen curry|fishcurry|meen curry (fish)|मीन करी (मछली)
Mangalore fish curry and rice|fishcoco|Mangalore fish curry|मंगलुरु मछली करी
Udupi saaru, rice, palya|sambar|Udupi saaru (thin sambar)|उडुपी सारु (पतला सांभर)
Gongura pappu and rice|pappu|gongura pappu (dal with sorrel leaves)|गोंगूरा पप्पू (खट्टे साग वाली दाल)
Chepala pulusu and rice|fishcurry|chepala pulusu (fish curry)|चेपला पुलुसु (मछली करी)
Andhra chicken curry and rice|chcurry|Andhra chicken curry|आंध्रा चिकन करी
Royyala iguru and rice|prawncurry|royyala iguru (prawns)|रोय्यला इगुरु (झींगा)
Kodi guddu pulusu and rice|eggcurry|pulusu|अंडों का पुलुसु
Ragi sangati and natu kodi pulusu|chcurry|natu kodi pulusu (country chicken curry)|नाटु कोडि पुलुसु (देसी मुर्गे की करी)
Bagara rice and dalcha|jeerarice|bagara rice (spiced rice)|बगारा राइस (मसाले वाला चावल)
Hyderabadi biryani and raita|biryani|Hyderabadi chicken biryani|हैदराबादी चिकन बिरयानी
Hyderabadi egg biryani and raita|jeerarice|biryani rice|बिरयानी वाला चावल
Sajja rotte and natu kodi|chcoco|natu kodi curry (country chicken)|नाटु कोडि करी (देसी मुर्गा)
Tomato pappu and rice|khattidal|tomato pappu (tomato dal)|टमाटर पप्पू (टमाटर वाली दाल)
Telangana atukulu|pohaplate|plate of atukulu (poha)/plates of atukulu (poha)|अटुकुलु (प्लेट)
Assam chicken curry and bhaat|chjhol|Assam chicken curry|असमिया चिकन करी
Fish in banana leaf, dal, bhaat|fishgrill|fish in banana leaf|केले के पत्ते में मछली
Nga thongba and rice|fishcurry|nga thongba (fish curry)|ङा थोंगबा (मछली करी)
Naga fish and rice|tenga|Naga fish curry|नागा मछली करी
Churpi ningro and rice|churpi|churpi ningro (cheese and fern greens)|छुरपी निंग्रो (पनीर और साग)
Bangui rice, dal, greens|stickyrice|bangui rice (sticky rice)|बांगुई चावल (चिपचिपा चावल)
Tripuri fish curry and rice|fishcurry|Tripuri fish curry|त्रिपुरी मछली करी
Pineapple|fruitbowl|pineapple|अनानास
Chhangban and kurtai|gur|kurtai (jaggery)|कुर्ताई (गुड़)
`;
var GLOSS_T=`
mudde|soft ragi ball|रागी का मुलायम गोला
litti|sattu-stuffed, roasted|
baati|baked wheat ball|
bafla|boiled, then baked wheat ball|
siddu|steamed stuffed bread|भाप में पकी भरवाँ रोटी
luchi|small puri|छोटी पूरी
adai|mixed dal dosa|मिली दाल का डोसा
pesarattu|green moong dosa|साबुत मूँग का डोसा
akkiroti|rice-flour roti|चावल के आटे की रोटी
thalipeeth|multigrain roti|मिले आटे की रोटी
dibba|thick urad and rice pancake|उड़द-चावल का मोटा चीला
sarvapindi|crisp rice-flour roti|चावल के आटे की करारी रोटी
chakuli|rice and urad pancake|चावल-उड़द का चीला
dhuska|rice and chana dal bread|
putharo|steamed rice bread|भाप में पकी चावल की रोटी
fara|steamed rice rolls|
muthiya|lauki dumplings|लौकी वाले
handvo|savoury rice and dal cake|दाल-चावल का नमकीन केक
khandvi|rolled besan and curd|बेसन-दही के रोल
bafauri|steamed chana dal balls|
kothimbir|coriander cakes|हरे धनिये की वड़ी
tehri|spiced vegetable rice|
masalabhaat|spiced vegetable rice|मसाले और सब्ज़ी वाला चावल
bisibele|sambar rice|सांभर वाला चावल
pakhala|rice in water and curd|दही-पानी वाला चावल
pantabhaat|rice soaked overnight|रात भर भीगा चावल
borebaasi|rice soaked overnight|
komalsaul|soft rice, soaked, not cooked|भिगोया हुआ मुलायम चावल
skyu|wheat pasta in vegetable stew|
thukpa|noodle soup|
chthukpa|noodle soup|
dalma|dal with vegetables|सब्ज़ियों वाली दाल
ghugni|dried-pea curry|
misal|spicy sprouts curry|अंकुरित दाल की तीखी करी
dubkikadhi|kadhi with urad dumplings|
pithla|soft besan curry|बेसन की करी
zunka|dry besan bhaji|सूखा बेसन
gatte|besan dumplings in curd|
mangodi|moong dal dumplings|
kafuli|thick spinach curry|
chainsoo|roasted urad dal|
churkani|black bhatt beans|
cholar|chana dal with coconut|नारियल वाली चना दाल
tungrymbai|fermented soybean|ख़मीर उठी सोयाबीन
kinema|fermented soybean|ख़मीर उठी सोयाबीन
axone|fermented soybean|ख़मीर उठी सोयाबीन
bekang|fermented soybean|ख़मीर उठी सोयाबीन
chanaros|chickpea curry with coconut|नारियल वाले चने
moonggathi|sprouted moong with coconut|नारियल वाली अंकुरित मूँग
dhokar|lentil cakes in gravy|दाल के टुकड़ों की करी
sundal|chickpeas with coconut|नारियल वाले चने
kosambari|moong dal salad|मूँग दाल का सलाद
chhanar|paneer in gravy|पनीर की करी
sevtameta|tomato curry with sev|
kersangrik|desert beans and berries|
santula|light vegetable stew|हल्की मिली-जुली सब्ज़ी
shukto|mixed vegetables, slightly bitter|हल्की कड़वी मिली-जुली सब्ज़ी
posto|ridge gourd with poppy seed|तोरई और खसखस
labra|mixed vegetables|मिली-जुली सब्ज़ी
mocha|banana flower|केले के फूल की सब्ज़ी
poriyal|vegetables with coconut|नारियल वाली सब्ज़ी
avial|vegetables in coconut and curd|नारियल-दही वाली सब्ज़ी
erissery|pumpkin and beans with coconut|नारियल वाला कद्दू-लोबिया
olan|ash gourd in coconut milk|नारियल दूध में पेठा
kootu|vegetables with moong dal|मूँग दाल वाली सब्ज़ी
masiyal|mashed greens|घुटा हुआ साग
soppu|thin curry of greens and dal|साग और दाल की पतली करी
sagu|vegetables in coconut gravy|नारियल वाली सब्ज़ी
khatkhate|vegetables with coconut|नारियल वाली मिली-जुली सब्ज़ी
khar|raw papaya|कच्चे पपीते की सब्ज़ी
pitika|mashed potato|आलू का भरता
bhorta|mashed potato|
tengadal|sour dal with elephant apple|खट्टे औ टेंगा वाली दाल
hinkejvu|colocasia, cabbage and beans|अरबी, पत्तागोभी और बीन्स
gundruk|fermented greens|ख़मीर उठे साग का
chakhwi|bamboo shoot, jackfruit, papaya|बाँस की कोंपल, कटहल, पपीता
singju|cabbage and peas|पत्तागोभी और मटर
nadru|lotus stem in curd|दही में कमल ककड़ी
haleem|mutton, wheat and dal|मटन, गेहूँ और दाल
doimaach|fish in curd|दही वाली मछली
chhenapoda|baked chhena cake|
girda|Kashmiri bread|कश्मीरी रोटी
nunchai|salted milk tea|
gahatparatha|kulthi dal stuffed|
bhattjaula|rice with black bhatt beans|
gutke|spiced potatoes|
sepubadi|urad dumplings with spinach|
paba|barley and pea bread|जौ और मटर की रोटी
kadhibari|kadhi with besan dumplings|
alooposto|potato with poppy seed|आलू और खसखस
biulirdal|urad dal|उड़द दाल
chingri|prawns in coconut milk|नारियल दूध में झींगा
ghanta|mixed vegetables|मिली-जुली सब्ज़ी
kurthidal|horse gram|
ghavan|rice-flour pancake|चावल के आटे का चीला
amboli|rice and urad pancake|चावल-उड़द का चीला
amti|sweet-sour dal|खट्टी-मीठी दाल
patra|besan and leaf rolls|
fadakhichdi|broken wheat and moong|दलिया और मूँग की
vagharelirotli|rotli pieces in spiced chaas|
tonak|black-eyed peas with coconut|नारियल वाला लोबिया
angakar|rice-flour roti|
vadacurry|lentil dumplings in gravy|दाल वड़े की करी
usili|beans with crumbled dal|बीन्स और दाल
kuzhambu|tamarind curry|इमली की करी
pathiri|thin rice roti|चावल की पतली रोटी
pulissery|curd curry with coconut|नारियल वाली कढ़ी
elaada|rice parcel with coconut and jaggery|नारियल-गुड़ भरा पीठा
vangibath|brinjal rice|बैंगन वाला चावल
sangati|soft ragi ball|रागी का मुलायम गोला
muddapappu|plain toor dal|सादी अरहर दाल
pachipulusu|tamarind rasam, not cooked|कच्ची इमली का रसम
ragijava|ragi and curd drink|
koozh|bajra and curd drink|
raab|warm bajra drink|
donne|chicken|चिकन
tilpitha|rice roll with til and jaggery|तिल-गुड़ भरा पीठा
eromba|mashed vegetables with dried fish|सूखी मछली वाली मसली सब्ज़ी
pumaloi|steamed rice flour|भाप में पका चावल का आटा
chhangban|sticky rice cake|चिपचिपे चावल की टिक्की
rosep|vegetables with bamboo shoot|बाँस की कोंपल वाली सब्ज़ी
gudok|vegetables with bamboo shoot and dried fish|बाँस की कोंपल और सूखी मछली
awan|sticky rice cake|चिपचिपे चावल की टिक्की
dhindo|soft maize porridge|मक्के का गाढ़ा दलिया
`;
var RAW={},PARTS={},DISHES=[];
function rows(t){return t.split('\n').filter(function(l){return l.trim();}).map(function(l){return l.split('|');});}
rows(RAW_T).forEach(function(r){RAW[r[0]]={id:r[0],n:r[1],hi:r[2],c:r[3],k:+r[4],p:+r[5],f:r[6]||'',u:r[7]||'g'};});
rows(PARTS_T).forEach(function(r){
var nm=r[1].split('/'),o={};
(r[6]||'').split(' ').forEach(function(x){if(!x)return;var i=x.indexOf('=');if(i<0)o[x]=1;else o[x.slice(0,i)]=x.slice(i+1);});
PARTS[r[0]]={id:r[0],n:nm[0],ns:nm[1]||nm[0],hi:r[2],u:r[3],step:+r[4],
raw:r[5].split(',').map(function(x){var a=x.split(' ');return [a[0],+a[1]];}),
grain:!!o.grain,jain:o.jain,satvik:o.satvik,vegan:o.vegan,col:r[7]||'t'};
});
rows(GLOSS_T).forEach(function(r){var P=PARTS[r[0]];if(!P)throw new Error('no part '+r[0]);P.n+=' ('+r[1]+')';P.ns+=' ('+r[1]+')';if(r[2])P.hi+=' ('+r[2]+')';});
function slug(s){return s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
rows(DISHES_T).forEach(function(r){
DISHES.push({id:slug(r[0]),t:r[0],hi:r[1],st:r[2]==='-'||r[2]==='V'?[]:r[2].split(','),vr:r[2]==='V',s:r[3],
parts:r[4].split(',').map(function(x){var a=x.trim().split(' ');return [a[0],+a[1]];})});
});
var WORDS={},NAMES={};
function wordRow(to,r){var n=r[2].split('/');(to[r[0]]=to[r[0]]||{})[r[1]]=[n[0],n[1]||n[0],r[3]];}
rows(WORDS_T).forEach(function(r){(r[0]==='S'?['TN','KL','KA','AP','TS','south']:[r[0]]).forEach(function(s){wordRow(WORDS,[s,r[1],r[2],r[3]]);});});
rows(NAMES_T).forEach(function(r){r[0]=slug(r[0]);wordRow(NAMES,r);});
function renamed(c,w){
if(!w)return c;var P={},o={},k;for(k in c.P)P[k]=c.P[k];P.n=w[0];P.ns=w[1];P.hi=w[2];for(k in c)o[k]=c[k];o.P=P;return o;
}
function inHome(c,home){return renamed(c,WORDS[home]&&WORDS[home][c.id]);}
var STATES={PB:'Punjab',HR:'Haryana',DL:'Delhi',UP:'Uttar Pradesh',UK:'Uttarakhand',HP:'Himachal Pradesh',JK:'Jammu and Kashmir',LA:'Ladakh',RJ:'Rajasthan',
GJ:'Gujarat',MH:'Maharashtra',GA:'Goa',MP:'Madhya Pradesh',CG:'Chhattisgarh',WB:'West Bengal',BR:'Bihar',OD:'Odisha',JH:'Jharkhand',
TN:'Tamil Nadu',KL:'Keralam',KA:'Karnataka',AP:'Andhra Pradesh',TS:'Telangana',
AS:'Assam',AR:'Arunachal Pradesh',MN:'Manipur',ML:'Meghalaya',MZ:'Mizoram',NL:'Nagaland',SK:'Sikkim',TR:'Tripura'};
var REGIONS={
north:{n:'North',st:['PB','RJ','UP','DL','HR','JK','HP','UK','LA'],f:'paratha, rajma, saag'},
south:{n:'South',st:['TN','KL','KA','AP','TS'],f:'idli, sambar, fish curry'},
east:{n:'East',st:['WB','BR','OD','JH'],f:'macher jhol, litti, dalma'},
west:{n:'West',st:['MH','GJ','GA'],f:'thepla, bhakri, usal'},
central:{n:'Central',st:['MP','CG'],f:'poha, dal bafla, fara'},
northeast:{n:'North-East',st:['AS','SK','MN','ML','NL','MZ','TR','AR'],f:'tenga, thukpa, galho'},
pan:{n:'All India',st:[],f:'a bit of everywhere'}
};
var REGION_OF={};Object.keys(REGIONS).forEach(function(r){REGIONS[r].st.forEach(function(s){REGION_OF[s]=r;});});
var RULES={
none:{n:'No special rules',s:'Everything your diet allows'},
jain:{n:'Jain',s:'No onion, garlic, potato or other roots',veg:1},
satvik:{n:'No onion or garlic',s:'As Vaishnav, Swaminarayan and other homes keep it'},
halal:{n:'Halal',s:'Meat is marked halal in the list and the message',meat:1},
sikh:{n:'No halal (kutha) meat',s:'For Sikh homes that keep this',meat:1},
vegan:{n:'Vegan',s:'No milk, curd, paneer or ghee',veg:1},
vrat:{n:'Vrat food',s:'No wheat, rice, dal, onion or garlic',veg:1,day:1}
};
var VRAT_OK={};'kuttu jhangora sabudana rajgira potato arbi shakarkand pumpkin lauki rawbanana tomato cucumber papaya milk curd paneer ghee oil peanuts almonds makhana coconut banana fruit jaggery sugar greens'.split(' ').forEach(function(x){VRAT_OK[x]=1;});
var VEGAN_RAW={ghee:'oil',curd:'soycurd',milk:'soymilk',paneer:'tofu'};
var DROP={jain:/[ORJ]/,satvik:/O/,vrat:/O/};
var cache={};
function part(id,rule){
rule=rule||'none';var key=id+'/'+rule;if(key in cache)return cache[key];
var P=PARTS[id],hops=0;if(!P)throw new Error('no part '+id);
while(hops++<5){
var alt=rule==='jain'?P.jain:rule==='satvik'?P.satvik:rule==='vegan'?P.vegan:undefined;
if(alt===undefined)break;
if(alt==='0')return cache[key]=null;
P=PARTS[alt];
}
var raw={},k=0,p=0,k0=0,f='',div=P.u==='g'?100:1;
P.raw.forEach(function(x){
var R=RAW[x[0]],a=x[1];if(!R)throw new Error('no raw '+x[0]+' in '+id);
var per=R.u==='pc'?1:100;k0+=R.k*a/per;
if(DROP[rule]&&DROP[rule].test(R.f))return;
if(rule==='vrat'&&!VRAT_OK[R.id]){k0=1e9;return;}
if(rule==='vegan'&&VEGAN_RAW[x[0]]){R=RAW[VEGAN_RAW[x[0]]];}
raw[R.id]=(raw[R.id]||0)+a/div;k+=R.k*a/per;p+=R.p*a/per;f+=R.f;
});
if(k<k0*0.55)return cache[key]=null;
return cache[key]={id:P.id,P:P,k:k/div,p:p/div,raw:raw,f:f,swapped:P.id!==id};
}
var CURD_FOR_JAIN={dahi:['paneerg',40],raita:['kachumber',1],laukiraita:['kachumber',1],chaas:['nimbupani',1],lassi:['doodh',1]};
var RAWCURD={dahi:1,raita:1,laukiraita:1,chaas:1,lassi:1,curdrice:1,koozh:1,ragijava:1,mishtidoi:1};
function dwidal(ps){return ps.some(function(x){return RAWCURD[x.c.id];})&&ps.some(function(x){return /U/.test(x.c.f)&&!RAWCURD[x.c.id];});}
var SIDE={kachumber:1,chutney:1,greenchutney:1,papad:1,ghee1:1,gur:1,nimbupani:1};
var dishCache={};
function dish(d,rule){
rule=rule||'none';var key=d.id+'/'+rule;if(key in dishCache)return dishCache[key];
var ps=[],changed=false;
for(var i=0;i<d.parts.length;i++){
var c=part(d.parts[i][0],rule);if(!c)return dishCache[key]=null;
if(c.swapped)changed=true;
var own=!c.swapped&&NAMES[d.id]&&NAMES[d.id][d.parts[i][0]];
ps.push({c:own?renamed(c,own):inHome(c,d.st[0]),q:d.parts[i][1]});
}
if(rule==='jain'&&ps.some(function(x){return CURD_FOR_JAIN[x.c.id];})&&ps.some(function(x){return /U/.test(x.c.f)&&!CURD_FOR_JAIN[x.c.id];})){
ps=ps.map(function(x){var s=CURD_FOR_JAIN[x.c.id];if(!s)return x;changed=true;return {c:inHome(part(s[0],rule),d.st[0]),q:s[0]==='paneerg'?Math.round(s[1]*x.q/25)*25:s[1]*x.q};})
.filter(function(x){return x.q>0;});
}
var seen={},merged=[];ps.forEach(function(x){if(seen[x.c.id])seen[x.c.id].q+=x.q;else{seen[x.c.id]=x;merged.push(x);}});ps=merged;
var f=ps.map(function(x){return x.c.f;}).join('');
var g=/M/.test(f)?'n':/E/.test(f)?'e':'v',k=0,p=0;ps.forEach(function(x){k+=x.c.k*x.q;p+=x.c.p*x.q;});
var o={id:d.id,d:d,t:d.t,hi:d.hi,st:d.st,s:d.s,g:g,ps:ps,k:Math.round(k),p:Math.round(p*10)/10};
if(changed){o.t=nameOf(ps,'en');o.hi=nameOf(ps,'hi');}
if(d.id==='kanda-poha'&&DROP[rule]){o.t=rule==='satvik'?'Batata poha':'Poha and boiled chana';o.hi=rule==='satvik'?'बटाटा पोहा':'पोहा और उबला चना';}
return dishCache[key]=o;
}
var SOUTHERN=[[/\broti\b/g,'chapati'],[/\bdahi\b/g,'curd'],[/^Dahi\b/,'Curd'],[/\bchaas\b/g,'buttermilk'],[/रोटी/g,'चपाती']];
function homeTitle(s,home){if((REGIONS[home]?home:REGION_OF[home])==='south')SOUTHERN.forEach(function(r){s=s.replace(r[0],r[1]);});return s;}
function nameOf(ps,lang){
var m=ps.filter(function(x){return !SIDE[x.c.id];});if(!m.length)m=ps;
var n=m.map(function(x){var P=x.c.P;if(P.u==='egg')return lang==='hi'?P.hi.replace('अंडों','अंडा'):'egg '+P.n;return lang==='hi'?P.hi.replace(/ \([^)]*\)/g,''):(x.q>1?P.ns:P.n).replace(/^(plates?|glass(es)?|bowls?|cups?|pieces?|slices?) of /,'').replace(/ \(.*\)/,'');});
var s=n.length<2?n[0]:n.slice(0,-1).join(', ')+(lang==='hi'?' और ':' and ')+n[n.length-1];
return s.charAt(0).toUpperCase()+s.slice(1);
}
var FR={'0.25':'¼','0.5':'½','0.75':'¾'};
function num(q){var w=Math.floor(q+1e-6),f=Math.round((q-w)*100)/100;if(f>=.99){w++;f=0;}return (w?String(w):'')+(FR[f]||(f?String(f).slice(1):''))||'0';}
var UNIT_HI={katori:'कटोरी',spoon:'चम्मच',g:'ग्राम'};
var BOX_HI={'गिलास':'गिलास','प्लेट':'प्लेट','कप':'कप','बड़ा कटोरा':'बड़े कटोरे','टुकड़े':'टुकड़े'},MANY_HI=/(पराठा|थेपला|चीला|डोसा|कुलचा|खाखरा|केला|अंडा|रोटला|बाफला|ढोकला|पीठा|धुस्का|पापड़)$/;
function bitsHi(x){
var P=x.c.P,n=num(x.q),nm=P.hi,m;
if(UNIT_HI[P.u])return [n+' '+UNIT_HI[P.u],nm];
if((m=/^(.*) \((गिलास|प्लेट|कप|बड़ा कटोरा|टुकड़े)\)$/.exec(nm)))return [n+' '+(x.q>=2?BOX_HI[m[2]]:m[2]==='टुकड़े'?'टुकड़ा':m[2]),m[1]];
var base=nm.replace(/ \(.*$/,'');
if(P.u!=='egg'&&x.q>=2&&MANY_HI.test(base))nm=base.replace(/ा$/,'े').replace(/ का (?=\S+$)/,' के ').replace(/ पका /,' पके ').replace(/^उबला /,'उबले ').replace(/^भुना /,'भुने ')+nm.slice(base.length);
return [n,nm];
}
function say(x,lang){
var P=x.c.P,q=x.q,n=num(q);
if(lang==='hi')return bitsHi(x).join(' ');
if(P.u==='egg')return n+'-egg '+P.n;
if(P.u==='g')return n+' g '+P.n;
if(P.u==='katori')return n+' katori '+P.n;
if(P.u==='spoon')return n+(q>1?' spoons ':' spoon ')+P.n;
return n+' '+(q>1?P.ns:P.n);
}
function sayAll(ps,lang,tight){return ps.map(function(x){var t=say(x,lang);return tight?t.replace(' ','\u00a0'):t;}).join(', ');}
function rng(seed){var s=seed>>>0;return function(){s=(s+0x6D2B79F5)|0;var t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}
function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function shuffle(a,seed){a=a.slice();var r=rng(seed);for(var i=a.length-1;i>0;i--){var j=Math.floor(r()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
var SLOTS=[['Breakfast','B','नाश्ता'],['Lunch','L','दोपहर का खाना'],['Evening snack','S','शाम का नाश्ता'],['Dinner','D','रात का खाना']];
function tagsFor(diet,meatFree){return meatFree||diet==='veg'?'v':diet==='egg'?'ve':'ven';}
var NEVER={brinjal:['Brinjal','बैंगन',['brinjal']],mushroom:['Mushroom','मशरूम',['mushroom']],bhindi:['Bhindi','भिंडी',['bhindi']],lauki:['Lauki','लौकी',['lauki']],potato:['Potato','आलू',['potato']],coconut:['Coconut','नारियल',['coconut','cocomilk']],
soya:['Soya','सोया',['soya','tofu','soymilk','soycurd','fsoy','bhatt']],nuts:['Peanuts and nuts','मूँगफली और मेवे',['peanuts','almonds','soycurd']],milk:['Milk, dahi, paneer','दूध, दही, पनीर',['milk','curd','paneer']],wheat:['Wheat','गेहूँ',['atta','maida','sooji','dalia','bread','pav','noodles']],
egg:['Egg','अंडा',['egg']],chicken:['Chicken','चिकन',['chicken']],mutton:['Mutton','मटन',['mutton']],fish:['Fish and prawns','मछली और झींगा',['fish','prawn']]};
var banCache={};
function bans(no){var k=(no||[]).join();if(!banCache[k]){var o={};(no||[]).forEach(function(n){(NEVER[n]?NEVER[n][2]:[]).forEach(function(r){o[r]=1;});});banCache[k]=o;}return banCache[k];}
function refused(c,no){if(!no||!no.length)return false;var b=bans(no);for(var r in c.raw)if(b[r])return true;return false;}
function hasRefused(x,no){return !!no&&no.length>0&&x.ps.some(function(y){return refused(y.c,no);});}
function pool(home,slot,tags,rule,no){
var P=poolOf(home,slot,tags,rule,no);if(!no||!no.length||P.own.length+P.near.length+P.any.length>4)return P;
var have={};P.own.concat(P.near,P.any).forEach(function(x){have[x.id]=1;});
function more(l){l.forEach(function(x){if(!have[x.id]){have[x.id]=1;P.any.push(x);}});}
P.any=P.any.slice();more(poolOf('pan',slot,tags,rule,no).own);
if(!P.own.length&&!P.near.length&&P.any.length<2)['L','D','B','S'].forEach(function(s){var Q=poolOf('pan',s,tags,rule,no);more(Q.own);more(Q.any);});
return P;
}
function vratOk(plan){return !plan.no||!plan.no.length||pool('pan','L','v','vrat',plan.no).any.concat(pool('pan','L','v','vrat',plan.no).own).length>=4;}
function poolOf(home,slot,tags,rule,no){
var reg=REGIONS[home]?home:REGION_OF[home],own=[],near=[],any=[];
DISHES.forEach(function(d){
if(d.s.indexOf(slot)<0||(d.vr&&rule!=='vrat'))return;var x=dish(d,rule);if(!x||tags.indexOf(x.g)<0||hasRefused(x,no))return;
if(!d.st.length)any.push(x);
else if(home==='pan'||d.st.indexOf(home)>=0||(home===reg&&d.st.some(function(s){return REGION_OF[s]===reg;})))own.push(x);
else if(d.st.some(function(s){return REGION_OF[s]===reg;}))near.push(x);
});
return {own:own,near:near,any:any};
}
var weekCache={};
function pickWeek(plan,w,alone){
var lean=plan.lean===undefined?plan.target<1700:!!plan.lean,key=[plan.home,plan.diet,plan.rule,(plan.vd||[]).join(''),lean?1:0,w,alone?'a':'',(plan.no||[]).join()].join('/');if(weekCache[key])return weekCache[key];
var used={},out=[],nMain=7;
if(!alone)pickWeek(plan,w-1,true).slice(3).forEach(function(d){d.dishes.forEach(function(c){used[c.x.id]=.5;});});
if(plan.diet!=='veg'){var MP=pool(plan.home,'D',plan.diet==='egg'?'e':'en',plan.rule,plan.no);nMain=Math.min(plan.diet==='egg'?4:6,MP.own.length+MP.near.length+MP.any.length);}
for(var d=0;d<7;d++){
var free=plan.diet!=='veg'&&(plan.vd||[]).indexOf(d)>=0,tags=tagsFor(plan.diet,free),day=[],mains={};
var withMeat=tags.length>1&&(d*nMain)%7<nMain?((w*7+d)%2?'D':'L'):'';
['B','L','S','D'].forEach(function(slot){
var tg=tags;if((slot==='L'||slot==='D')&&tags.length>1)tg=slot===withMeat?tags.replace('v',''):'v';
var P=pool(plan.home,slot,tg,plan.rule,plan.no);
if(tg!=='v'&&P.own.length+P.near.length+P.any.length<1)P=pool(plan.home,slot,tags,plan.rule,plan.no);
var seed=hash(plan.home+slot+tg+plan.rule);
var o=shuffle(P.own,seed+w*7919),n=shuffle(P.near,seed+w*104729),a=shuffle(P.any,seed+w*1299709),oth=[],mix=[],k=0,few=P.own.length<8?o.map(function(x){return x.id;}):[];
var near=REGION_OF[plan.home]==='north'||plan.home==='north'||plan.home==='pan'?1:3;
while(n.length||a.length){for(k=0;k<near&&n.length;k++)oth.push(n.shift());if(a.length)oth.push(a.shift());}
if(slot==='L')mix=o.concat(oth);
else while(o.length||oth.length){if(o.length)mix.push(o.shift());if(slot==='B'&&o.length)mix.push(o.shift());if(oth.length)mix.push(oth.shift());}
var pickOne=function(strict){
var best=null,seen=0;
for(var i=0;i<mix.length;i++){var x=mix[i],m=x.ps[0].c.id;
if(strict>0&&used[x.id]&&!(used[x.id]<1&&few.indexOf(x.id)>=0))continue;
if(strict>1&&(mains[m]||(slot!=='S'&&x.p<(slot==='B'?6:10))))continue;
if(!lean||slot==='S')return x;
var v=x.p/x.k;if(!best||v>best.v)best={x:x,v:v};if(++seen>=3)break;
}
return best&&best.x;
};
var least=function(){var b=null;mix.forEach(function(x){if(day.some(function(c){return c.x.id===x.id;}))return;if(!b||(used[x.id]||0)<(used[b.id]||0))b=x;});return b||mix[0];};
var got=pickOne(2)||pickOne(1)||least();
if(!got)throw new Error('nothing for '+key+' '+slot);
used[got.id]=(used[got.id]||0)+1;got.ps.forEach(function(x){if(!SIDE[x.c.id]&&!x.c.P.grain)mains[x.c.id]=1;});mains[got.ps[0].c.id]=1;
day.push({slot:slot,x:got,mix:mix});
});
out.push({dishes:day,free:free,tags:tags});
}
return weekCache[key]=out;
}
function vegFor(plan,x,s,i,day){
var P=pool(plan.home,SLOTS[s][1],'v',plan.rule||'none',plan.no),l=P.own.concat(P.near,P.any).filter(function(y){return !day.dishes.some(function(c){return c.x.id===y.id;});});
var g=x.ps.filter(function(y){return y.c.P.grain;})[0],same=g?l.filter(function(y){return y.ps.some(function(z){return z.c.id===g.c.id;});}):[];
if(same.length)l=same;return l.length?l[hash(plan.home+i+'-'+s)%l.length]:x;
}
function withSwaps(plan,day,i){
var l=swapped(plan,day,i);return plan.only==='v'?l.map(function(x,s){return x.g==='v'?x:vegFor(plan,x,s,i,day);}):l;
}
function swapped(plan,day,i){
var sw=plan.sw||{},put=plan.put||{};
return day.dishes.map(function(c,s){
var f=put[i+'-'+s],d=f&&DISHES.filter(function(x){return x.id===f;})[0],y=d&&dish(d,plan.rule);if(y&&!hasRefused(y,plan.no))return y;
var n=sw[i+'-'+s]|0;if(!n)return plan.fix&&plan.fix[s]||c.x;
var others=c.mix.filter(function(x){return x.id!==c.x.id&&!day.dishes.some(function(o){return o!==c&&o.x.id===x.id;});});
n=n%(others.length+1);return n?others[n-1]:c.x;
});
}
function swapCount(plan,i,s){var day=pickWeek(plan,Math.floor(i/7))[i%7];return day.dishes[s].mix.length;}
function sum(ps){var k=0,p=0;ps.forEach(function(x){k+=x.c.k*x.q;p+=x.c.p*x.q;});return {k:k,p:p};}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function rnd(q,step){return Math.max(step,Math.round(q/step)*step);}
var SHARE=[.24,.32,.12,.32];
function sizeMeals(meals,M,adds){
var all=[],B=0,A=[0,0,0,0];(adds||[]).forEach(function(a){A[a.slot]+=a.c.k*a.q;});
var base=meals.map(function(m){var k=0;m.ps.forEach(function(x){k+=x.c.k*x.b;});B+=k;return k;}),T=M+A[0]+A[1]+A[2]+A[3];
function aim(s){return SHARE[s]*T-A[s];}
meals.forEach(function(m,s){var even=base[s]*M/B,f=clamp(Math.pow(Math.max(aim(s),even*.4)/even,.7),.78,1.3);m.ps.forEach(function(x){x.s=s;x.w=SIDE[x.c.id]?x.b:x.b*f;all.push(x);});});
var g=all.filter(function(x){return x.c.P.grain;}),o=all.filter(function(x){return !x.c.P.grain;});
function tot(a,f){var s=0;a.forEach(function(x){s+=x.c.k*(f?x.w:x.q);});return s;}
function load(s){var k=0;meals[s].ps.forEach(function(x){k+=x.c.k*x.q;});return k/Math.max(60,aim(s));}
var kG=tot(g,1),kO=tot(o,1),sG=1,sO=1;
if(M<kG+kO){sG=(M-kO)/kG;if(sG<.62){sG=.62;sO=(M-.62*kG)/kO;if(sO<.78){sO=.78;sG=Math.max(.5,(M-.78*kO)/kG);}}}
else{var r=M/(kG+kO);sG=Math.min(1.6,r+(r-1)*.25);sO=Math.min(1.4,(M-sG*kG)/kO);}
g.forEach(function(x){x.q=rnd(clamp(x.w*sG,x.b*.5,x.b*1.8),x.c.P.step);});
o.forEach(function(x){x.q=SIDE[x.c.id]?x.b:rnd(clamp(x.w*sO,x.b*.6,x.b*1.5),x.c.P.step);});
var lo=M<1450?.6:.75;
for(var i=0;i<30;i++){
var diff=M-tot(all),best=null;if(Math.abs(diff)<22)break;
[[g,.5,1.8],[o,lo,1.5]].forEach(function(L){
L[0].forEach(function(x){
if(SIDE[x.c.id])return;var st=x.c.P.step,q=x.q+(diff>0?st:-st),e=x.c.k*st;
if(q<Math.max(st,x.b*L[1])-1e-6||q>x.b*L[2]+1e-6)return;
var after=Math.abs(Math.abs(diff)-e)+(L[0]===o?14:0)+clamp((load(x.s)-1)*(diff>0?40:-40),-18,18);
if(after<Math.abs(diff)-1&&(!best||after<best.after))best={x:x,q:q,after:after};
});
});
if(!best)break;best.x.q=best.q;
}
}
function boosters(tags,rule,i,more){
var b=[],v=rule==='vegan',t=((i%3)+3)%3,milk={id:v?'soydoodh':'doodh',slots:[0,2],max:1,step:.5},dahi={id:v?'soydahi':'dahi',slots:[1,3],max:1,step:.5},
pan={id:v?'tofug':'paneerg',slots:[3,1],max:v?125:75,step:25},soya={id:'soyachunks',slots:[1,3],max:more?50:40,step:10},chana={id:'rchanag',slots:[2],max:30,step:10};
if(tags.indexOf('e')>=0)b.push({id:'eggb',slots:[0,2],max:3,step:1});
if(t===0)b.push(dahi,pan,milk);else if(t===1)b.push(pan,milk,chana,dahi);else b.push(dahi,pan,chana,milk);
if(more)b.unshift(soya);
return b;
}
var EXTRAS=[{id:'roti',slot:1,max:2,step:1},{id:'doodh',slot:0,max:2,step:1},{id:'bananaf',slot:2,max:2,step:1},{id:'peanutsg',slot:2,max:60,step:15},{id:'roti',slot:3,max:4,step:1}];
function buildDay(plan,i){
if(plan.vr&&plan.vr[i]&&vratOk(plan)){var q={};for(var z in plan)q[z]=plan[z];q.rule='vrat';q.diet='veg';q.vd=[];q.vr=null;var o=buildDay(q,i);o.vrat=true;return o;}
var W=pickWeek(plan,Math.floor(i/7)),D=W[((i%7)+7)%7],T=plan.target,PT=plan.protein,rule=plan.rule||'none';
var picked=withSwaps(plan,D,i);
var meals=picked.map(function(x,s){return {slot:s,x:x,ps:x.ps.map(function(y){return {c:x.st.length?y.c:inHome(y.c,plan.home),b:y.q,q:y.q};}),adds:[]};});
var adds=[],B=boosters(D.tags,rule,i,plan.more);
for(var round=0;round<7;round++){
var kA=0;adds.forEach(function(a){kA+=a.c.k*a.q;});
sizeMeals(meals,T-kA,adds);
var pM=0;meals.forEach(function(m){pM+=sum(m.ps).p;});
var gap=PT-pM,room=Math.max(0,T*1.02-kMin(meals)),next=[];
if(gap>6)B.forEach(function(b){
if(gap<=3)return;var c=part(b.id,rule);if(!c||refused(c,plan.no))return;
if(b.id==='soyachunks'&&meals.some(function(m){return m.ps.some(function(x){return x.c.raw.soya;});}))return;
var slot=null,at=function(s){var k=0;meals[s].ps.forEach(function(x){k+=x.c.k*x.q;});next.forEach(function(a){if(a.slot===s)k+=a.c.k*a.q;});return k/SHARE[s]*(s===b.slots[0]?1:1.08);};
b.slots.slice().sort(function(m,n){return at(m)-at(n);}).forEach(function(s){
if(slot!==null)return;var with_=meals[s].ps.concat(next.filter(function(a){return a.slot===s;}));
if(/^(paneerg|tofug)$/.test(b.id)&&with_.some(function(x){return x.c.raw.paneer||x.c.raw.tofu;}))return;
if(/dahi|doodh/.test(b.id)&&with_.some(function(x){return x.c.raw.curd||x.c.raw.milk||x.c.raw.soycurd||x.c.raw.soymilk;}))return;
if(rule==='jain'&&dwidal(with_.concat([{c:c}])))return;
slot=s;});
if(slot===null)return;
var q=Math.min(b.max,Math.ceil(gap/c.p/b.step-.2)*b.step,Math.floor(room/c.k/b.step)*b.step);
if(!(q>0)||(b.id==='soyachunks'&&q<20))return;
next.push({id:b.id,c:inHome(c,plan.home),q:q,slot:slot});gap-=q*c.p;room-=q*c.k;
});
var same=JSON.stringify(next.map(function(a){return [a.id,a.q];}))===JSON.stringify(adds.map(function(a){return [a.id,a.q];}));
adds=next;if(same)break;
}
var kA2=0;adds.forEach(function(a){kA2+=a.c.k*a.q;});sizeMeals(meals,T-kA2,adds);
function total(){var k=0,p=0;meals.forEach(function(m){var s=sum(m.ps);k+=s.k;p+=s.p;});adds.forEach(function(a){k+=a.c.k*a.q;p+=a.c.p*a.q;});return {k:k,p:p};}
var t=total(),guard=0;
function at(s){var k=sum(meals[s].ps).k;adds.forEach(function(a){if(a.slot===s)k+=a.c.k*a.q;});return k/SHARE[s];}
while(T-t.k>Math.max(60,T*.03)&&guard++<24){
var did=EXTRAS.slice().sort(function(m,n){return at(m.slot)-at(n.slot);}).some(function(E){
var own=E.id==='roti'&&meals[E.slot].ps.filter(function(x){return x.c.P.grain&&x.c.id===x.c.P.id;})[0];
if(own)E={id:own.c.id,slot:E.slot,max:own.c.P.u==='pc'?E.max:E.max-1,step:own.c.P.u==='pc'?1:.5};else if(E.slot===1)return false;
var id=E.id==='doodh'&&rule==='vegan'?'soydoodh':E.id==='roti'&&rule==='vrat'?'kutturoti':E.id,c2=own?own.c:part(id,rule),have=adds.filter(function(a){return a.id===id&&a.ex&&a.slot===E.slot;})[0];
if(!c2||refused(c2,plan.no)||T-t.k<c2.k*E.step*.6)return false;
if(have&&have.q>=E.max)return false;
if(have)have.q+=E.step;else adds.push({id:id,c:inHome(c2,plan.home),q:E.step,slot:E.slot,ex:1});
return true;
});
if(!did)break;t=total();
}
meals.forEach(function(m){var gr=m.ps.filter(function(x){return x.c.P.grain;});if(gr.length<2)return;gr.forEach(function(x){
if(x.c.P.u!=='katori'||x.q>.25)return;var y=gr.filter(function(z){return z!==x&&z.c.P.u==='pc';})[0];if(!y)return;y.q+=y.c.P.step;x.q=0;});m.ps=m.ps.filter(function(x){return x.q>0;});});
adds.forEach(function(a){
var same=meals[a.slot].ps.filter(function(x){return x.c.id===a.c.id;})[0];
if(same)same.q+=a.q;else meals[a.slot].adds.push(a);
});
var out={i:i,target:T,protein:PT,free:D.free,meals:meals.map(function(m){
var s=sum(m.ps.concat(m.adds)),nm=SLOTS[m.slot][0];
return {slot:m.slot,name:nm,hiName:SLOTS[m.slot][2],id:m.x.id,t:m.x.st.length?m.x.t:homeTitle(m.x.t,plan.home),hi:m.x.st.length?m.x.hi:homeTitle(m.x.hi,plan.home),g:m.x.g,st:m.x.st,ps:m.ps,adds:m.adds,k:Math.round(s.k),p:Math.round(s.p)};
})};
out.totK=out.meals.reduce(function(s,m){return s+m.k;},0);out.totP=out.meals.reduce(function(s,m){return s+m.p;},0);
out.off=out.totK-T;out.low=!!plan.pmin&&out.totP<plan.pmin;
return out.low&&!plan.fixing?enough(plan,i,out,picked,D):out;
}
function enough(plan,i,out,picked,D){
var T=plan.target,best=out,fix={},hand=function(s){return (plan.sw&&plan.sw[i+'-'+s])||(plan.put&&plan.put[i+'-'+s]);};
function go(f,up){
var q={},k;for(k in plan)q[k]=plan[k];q.fixing=1;q.more=1;q.fix=f;q.vr=plan.vr;if(up){q.target=Math.round(T*(1+up));q.protein=Math.max(plan.protein,plan.pmin+5);}
var o=buildDay(q,i);o.target=T;o.off=o.totK-T;if(up)o.raised=Math.max(0,o.off);return o;
}
function keep(o){if(!o.low&&best.low||o.low===best.low&&o.totP>best.totP)best=o;return !best.low;}
if(keep(go(fix)))return best;
for(var n=0;n<4;n++){var s=[3,1,0,2][n];if(hand(s))continue;
var top=null,on=picked.map(function(x,j){return (fix[j]||x).id;}),l=D.dishes[s].mix.filter(function(x){return on.indexOf(x.id)<0&&x.p/x.k>picked[s].p/picked[s].k;}).sort(function(a,b){return b.p/b.k-a.p/a.k;}).slice(0,6);
l.forEach(function(x){var f={},j;for(j in fix)f[j]=fix[j];f[s]=x;var o=go(f);if(!top||o.totP>top.o.totP)top={x:x,o:o};});
if(top&&top.o.totP>best.totP){fix[s]=top.x;if(keep(top.o))return best;}
}
for(var u=1;u<=3;u++)if(keep(go(fix,.04*u)))return best;
return best;
}
function kMin(meals){var k=0;meals.forEach(function(m){m.ps.forEach(function(x){k+=x.c.k*x.b*(x.c.P.grain?.55:SIDE[x.c.id]?1:.85);});});return k;}
function groceries(days){
var bag={};days.forEach(function(d){d.meals.forEach(function(m){m.ps.concat(m.adds).forEach(function(x){for(var r in x.c.raw)bag[r]=(bag[r]||0)+x.c.raw[r]*x.q;});});});
return bag;
}
var AISLES=[['g','Grains and flour','अनाज और आटा'],['p','Dal and pulses','दालें'],['d','Dairy and eggs','दूध, दही, अंडे'],['m','Meat and fish','मांस और मछली'],['v','Vegetables and fruit','सब्ज़ी और फल'],['n','Nuts and sweet','मेवे और मीठा'],['o','Oil and ghee','तेल और घी']];
function amount(id,q){
var R=RAW[id];if(R.u==='pc')return Math.max(1,Math.ceil(q-.05))+'';
var u=R.u==='ml'?['ml','L']:['g','kg'];
if(q>=950)return (Math.ceil(q/100)/10)+' '+u[1];
return (q<50?Math.max(5,Math.ceil(q/5)*5):Math.ceil(q/25)*25)+' '+u[0];
}
var API={RAW:RAW,PARTS:PARTS,DISHES:DISHES,STATES:STATES,REGIONS:REGIONS,REGION_OF:REGION_OF,RULES:RULES,SLOTS:SLOTS,AISLES:AISLES,SIDE:SIDE,part:part,dish:dish,pool:pool,pickWeek:pickWeek,buildDay:buildDay,swapCount:swapCount,groceries:groceries,amount:amount,say:say,bitsHi:bitsHi,sayAll:sayAll,num:num,tagsFor:tagsFor,dwidal:dwidal,NEVER:NEVER,hasRefused:hasRefused,vratOk:vratOk};
root.FOOD=API;
})(HOLD);

})();
const F = HOLD.FOOD;
const DEFS = "<defs><linearGradient id=\"gRim\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#FBFCFD\"/><stop offset=\".35\" stop-color=\"#C5CDD3\"/><stop offset=\".6\" stop-color=\"#EEF1F3\"/><stop offset=\"1\" stop-color=\"#A3AEB6\"/></linearGradient><radialGradient id=\"gSteel\" cx=\"36%\" cy=\"30%\" r=\"85%\"><stop offset=\"0\" stop-color=\"#FFFFFF\"/><stop offset=\".45\" stop-color=\"#E9EDF0\"/><stop offset=\".85\" stop-color=\"#C9D1D6\"/><stop offset=\"1\" stop-color=\"#B3BDC4\"/></radialGradient></defs>";
const WIDGET = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Diet AI</title>\n<style>\n:root{--bg:#fff;--ink:#1f2327;--soft:#5a646c;--line:#dfe4e7;--tap:#0b6b3a}\n[data-theme=dark]{--bg:#212121;--ink:#f3f3f3;--soft:#b9c0c5;--line:#3b4045;--tap:#6fd39a}\n*{box-sizing:border-box;margin:0}body{font:15px/1.4 system-ui,-apple-system,\"Segoe UI\",Roboto,\"Noto Sans Devanagari\",sans-serif;color:var(--ink);background:transparent;padding:14px}\nh1{font-size:17px;font-weight:600}.sub{color:var(--soft);font-size:14px;margin:2px 0 12px}\n.day{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}@media(min-width:620px){.day{grid-template-columns:repeat(4,minmax(0,1fr))}}\n.m svg{display:block;width:min(100%,190px);margin:0 auto}.m b{display:block;font-weight:600;margin-top:4px}.m i{font-style:normal;color:var(--soft);font-size:13px}.m p{color:var(--soft);font-size:13.5px;margin-top:2px}\n.foot{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;border-top:1px solid var(--line);padding-top:12px}\nbutton{font:inherit;font-weight:600;color:var(--tap);background:none;border:1px solid var(--line);border-radius:999px;padding:8px 14px;min-height:40px;cursor:pointer}button:focus-visible{outline:2px solid var(--tap);outline-offset:2px}button[disabled]{opacity:.5}\n</style></head><body><div id=\"root\"><p class=\"sub\">Laying the plates…</p></div>\n<script>\n(function(){\n  var root=document.getElementById('root'),last=null,args={},seq=0,wait={};\n  function esc(s){return String(s==null?'':s).replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c];});}\n  function post(m){m.jsonrpc='2.0';parent.postMessage(m,'*');}\n  function ask(method,params){return new Promise(function(ok,no){var id=++seq;wait[id]=[ok,no];post({id:id,method:method,params:params});setTimeout(function(){if(wait[id]){delete wait[id];no(new Error('timeout'));}},20000);});}\n  function size(){post({method:'ui/notifications/size-changed',params:{height:Math.ceil(document.documentElement.getBoundingClientRect().height)}});}\n  function theme(c){if(c&&c.theme)document.documentElement.dataset.theme=c.theme;}\n  function draw(r){\n    var d=r&&(r.structuredContent||r.structured_content),p=r&&r._meta&&r._meta.plates;if(!d||!d.meals)return;last=d;\n    root.innerHTML='<h1>'+esc(d.title)+'</h1><p class=\"sub\">'+esc(d.total_kcal.toLocaleString('en-IN')+' kcal, '+d.total_protein_g+' g protein'+(d.food_rule_text?'. '+d.food_rule_text:''))+'</p><div class=\"day\">'+d.meals.map(function(m,i){\n      return '<div class=\"m\">'+(p&&p[i]||'')+'<b>'+esc(m.dish)+'</b><i>'+esc(m.meal+', '+m.kcal+' kcal')+'</i><p>'+esc(m.items.map(function(x){return x.amount;}).join(', '))+'</p></div>';}).join('')+'</div>'+\n      '<div class=\"foot\"><button id=\"next\">Another day</button><button id=\"open\">Size it to me on dietai.in</button></div>';\n    document.getElementById('next').onclick=function(){var b=this;b.disabled=true;args=Object.assign({},d.request||args,{other_day:((d.request&&d.request.other_day)||0)+1});ask('tools/call',{name:'plan_indian_meals',arguments:args}).then(draw).catch(function(){b.disabled=false;});};\n    document.getElementById('open').onclick=function(){ask('ui/open-link',{url:d.open_url}).catch(function(){});};\n    size();\n  }\n  addEventListener('message',function(e){\n    if(e.source!==parent)return;var m=e.data;if(!m||m.jsonrpc!=='2.0')return;\n    if(m.id!=null&&wait[m.id]&&!m.method){var w=wait[m.id];delete wait[m.id];m.error?w[1](m.error):w[0](m.result);return;}\n    if(m.method==='ui/notifications/tool-input')args=(m.params&&m.params.arguments)||args;\n    else if(m.method==='ui/notifications/tool-result')draw(m.params);\n    else if(m.method==='ui/notifications/host-context-changed'){theme(m.params);size();}\n    else if(m.method==='ui/resource-teardown'&&m.id!=null)post({id:m.id,result:{}});\n  });\n  ask('ui/initialize',{protocolVersion:'2026-01-26',appInfo:{name:'Diet AI',version:'1.0.0'},appCapabilities:{}}).then(function(r){theme(r&&r.hostContext);post({method:'ui/notifications/initialized',params:{}});size();}).catch(function(){});\n  /* older ChatGPT builds hand the result over on window.openai */\n  var o=window.openai;if(o&&o.toolOutput&&!last)draw({structuredContent:o.toolOutput,_meta:o.toolResponseMetadata&&(o.toolResponseMetadata._meta||o.toolResponseMetadata)});\n  addEventListener('openai:set_globals',function(){var o=window.openai;if(o&&o.toolOutput&&!last)draw({structuredContent:o.toolOutput,_meta:o.toolResponseMetadata&&(o.toolResponseMetadata._meta||o.toolResponseMetadata)});});\n  if(window.ResizeObserver)new ResizeObserver(size).observe(document.body);\n})();\n</script></body></html>\n";
const plateSVG = (function () { function esc(s) { return String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'); }
/* ---------- the steel plate ----------
   Draws exactly what is on the plate, from the same rounded amounts the text gives: one and a
   half roti is one round and one half round. Colour on the page comes from the food only. */
var FOODCOL={t:['#EBCB92','#C99A55'],b:['#A9764A','#744A2A'],y:['#FFD35C','#E0A016'],g:['#79B356','#3F7A34'],r:['#CF5A3C','#93301F'],o:['#F3A24B','#CB6A1C'],w:['#FFFFFF','#E7E2D5'],p:['#8D5A83','#57304F'],k:['#E6BFA8','#BF8A70']};
var KIND={};
'roti paratha missiroti bajraroti bhakri makkiroti mandua panparatha tofparatha alooparatha kelaparatha sattuparatha thepla dudhithepla khakhra kulcha khura appam dosa setdosa adai pesarattu neerdosa akkiroti chilka cgchila besanchilla moongchilla thalipeeth dibba sarvapindi chakuli dhuska khambir luchi methiparatha gobhiparatha girda gahatparatha ghavan amboli angakar pathiri ragirotti kutturoti rajgiraroti'.split(' ').forEach(function(k){KIND[k]='disc';});
'mudde litti baati bafla siddu dalpitha idli puttu idiyappam putharo paba sangati chhangban awan elaada'.split(' ').forEach(function(k){KIND[k]='ball';});
'dhokla handvo khandvi bafauri kothimbir paniyaram vegmomo panmomo chmomo muthiya fara kebab chikki chhenapoda eggb toast pavroti patra tilpitha'.split(' ').forEach(function(k){KIND[k]='piece';});
'pohaplate indoripoha chirer upma jhalmuri makhanak churamatar vagharelirotli samakupma'.split(' ').forEach(function(k){KIND[k]='mound';});
'kanji pantabhaat skyu thukpa chthukpa daliamilk daliaveg oatsmilk oatssoy redporridge'.split(' ').forEach(function(k){KIND[k]='big';});
'chaas lassi nimbupani solkadhi doodh soydoodh sattudrink koozh kahwa raab ragijava nunchai'.split(' ').forEach(function(k){KIND[k]='glass';});
'bananaf steamban fruitf'.split(' ').forEach(function(k){KIND[k]='fruit';});
'almond rchanag peanutsg apricotd'.split(' ').forEach(function(k){KIND[k]='nut';});
'chutney greenchutney ghee1 gur'.split(' ').forEach(function(k){KIND[k]='dab';});
KIND.kachumber='salad';KIND.papad='papad';KIND.chtikka=KIND.fishfry=KIND.fishgrill='chunk';KIND.soyachunks=KIND.paneerg=KIND.tofug='cubes';KIND.mishtidoi='kat';
function kindOf(x){var P=x.c.P;return KIND[P.id]||(P.u==='katori'&&P.grain?'mound':P.u==='egg'?(P.id==='eggomelette'||P.id==='eggbhurji'?'mound':'kat'):'kat');}
function r1(n){return Math.round(n*10)/10;}
function dots(cx,cy,r,n,size,col,seed){var o='',s=seed||7;for(var i=0;i<n;i++){var a=i*2.39996+s,d=Math.sqrt((i+.5)/n)*r*(.9+.1*Math.sin(i*7+s));o+='<circle cx="'+r1(cx+Math.cos(a)*d)+'" cy="'+r1(cy+Math.sin(a)*d*.94)+'" r="'+size+'"/>';}return '<g fill="'+col+'">'+o+'</g>';}
function katori(x,y,r,c,k,q){
  var f=FOODCOL[c.P.col]||FOODCOL.y,ri=r*.8,id=c.P.id,o='<circle cx="'+x+'" cy="'+(y+3)+'" r="'+r+'" fill="#7F8B93" opacity=".35"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="url(#gRim)"/><circle cx="'+x+'" cy="'+y+'" r="'+r1(r*.88)+'" fill="#8E9AA2"/>';
  o+='<circle cx="'+x+'" cy="'+y+'" r="'+r1(ri)+'" fill="'+f[1]+'"/><circle cx="'+r1(x-ri*.07)+'" cy="'+r1(y-ri*.09)+'" r="'+r1(ri*.9)+'" fill="'+f[0]+'"/>';
  if(k==='egg'){var n=Math.min(4,Math.round(q));for(var i=0;i<n;i++){var ex=x+(n>1?(i%2?1:-1)*ri*.36:0),ey=y+(n>2?(i<2?-1:1)*ri*.36:0);o+='<ellipse cx="'+r1(ex)+'" cy="'+r1(ey)+'" rx="'+r1(ri*.36)+'" ry="'+r1(ri*.28)+'" fill="#FFFDF6"/><circle cx="'+r1(ex)+'" cy="'+r1(ey)+'" r="'+r1(ri*.15)+'" fill="#F5B301"/>';}return o;}
  if(/paneer|tofu|chaman|chhanar|bhurji/.test(id))o+=cubes(x,y,ri*.62,6,'#FFFDF3','#E9DFC4');
  else if(/^(ch|mut|kori)/.test(id)&&c.P.u==='g')o+=chunks(x,y,ri*.58,5,'#B4633A','#8A4525');
  else if(/^(fish|tenga|doimaach|ngatok)/.test(id))o+=chunks(x,y,ri*.5,3,'#F0D9BE','#C9A27A',1);
  else if(/^(prawncurry|chingri)$/.test(id))o+=chunks(x,y,ri*.55,5,'#F7B79C','#E07F5C');
  else if(/rajma/.test(id))o+=dots(x,y,ri*.7,15,3.6,'#6E2418',11);
  else if(/chole|chana|kadala|ghugni|lobia|usal|payar|madra|sundal|cholia|misal|gathi|ros|churkani|ooti|sprout/.test(id))o+=dots(x,y,ri*.7,16,3.3,shade(f[1]),17);
  else if(/dahi|raita|curd|yakhni/.test(id))o+='<path d="M'+r1(x-ri*.5)+' '+y+'q'+r1(ri*.25)+' '+r1(-ri*.3)+' '+r1(ri*.5)+' 0t'+r1(ri*.5)+' 0" fill="none" stroke="#DAD4C4" stroke-width="3" stroke-linecap="round"/>'+(id==='raita'?dots(x,y,ri*.6,6,2.6,'#79B356',5):'');
  else if(/^(kanji|pantabhaat|pakhala|boreb)/.test(id))o+='';
  else if(f===FOODCOL.g)o+=dots(x,y,ri*.72,14,3,'#2F6429',23)+dots(x,y,ri*.6,5,2.4,'#F6C65B',29);
  else o+=dots(x,y,ri*.6,4,2.6,'#C2410C',3)+dots(x,y,ri*.66,5,2.2,'#3F7A34',31);
  return o+'<path d="M'+r1(x-r*.7)+' '+r1(y-r*.62)+'A'+r1(r*.94)+' '+r1(r*.94)+' 0 0 1 '+r1(x+r*.12)+' '+r1(y-r*.92)+'" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>';
}
function shade(h){var n=parseInt(h.slice(1),16),f=.72;return '#'+[n>>16,n>>8&255,n&255].map(function(v){return ('0'+Math.round(v*f).toString(16)).slice(-2);}).join('');}
function cubes(x,y,r,n,a,b){var o='',P=[[-.55,-.4],[.1,-.55],[.6,-.1],[-.2,.1],[.35,.45],[-.6,.45],[0,.75],[.75,.55]];for(var i=0;i<Math.min(n,8);i++){var cx=x+P[i][0]*r,cy=y+P[i][1]*r;o+='<rect x="'+r1(cx-6)+'" y="'+r1(cy-5)+'" width="13" height="11" rx="2.5" fill="'+b+'"/><rect x="'+r1(cx-6)+'" y="'+r1(cy-6)+'" width="13" height="10" rx="2.5" fill="'+a+'"/>';}return o;}
function chunks(x,y,r,n,a,b,flat){var o='',P=[[-.5,-.35],[.45,-.45],[0,.15],[-.55,.5],[.55,.45]];for(var i=0;i<n;i++){var cx=x+P[i][0]*r,cy=y+P[i][1]*r;o+='<ellipse cx="'+r1(cx)+'" cy="'+r1(cy+1.5)+'" rx="'+(flat?13:9.5)+'" ry="'+(flat?7.5:7.5)+'" fill="'+b+'" transform="rotate('+(i*37%60-30)+' '+r1(cx)+' '+r1(cy)+')"/><ellipse cx="'+r1(cx)+'" cy="'+r1(cy)+'" rx="'+(flat?12.5:9)+'" ry="'+(flat?6.6:6.6)+'" fill="'+a+'" transform="rotate('+(i*37%60-30)+' '+r1(cx)+' '+r1(cy)+')"/>';}return o;}
function disc(x,y,r,c,half){
  var f=FOODCOL[c.P.col]||FOODCOL.t,big=/dosa|pesarattu|adai/.test(c.P.id),o;
  if(half)o='<path d="M'+(x-r)+' '+y+'a'+r+' '+r+' 0 0 0 '+(2*r)+' 0z" fill="'+f[1]+'"/><path d="M'+(x-r+2)+' '+(y)+'a'+(r-2)+' '+(r-2.5)+' 0 0 0 '+(2*r-4)+' 0z" fill="'+f[0]+'"/>'+spots(x,y+r*.42,r*.5,5,f[1]);
  else o='<circle cx="'+x+'" cy="'+(y+2)+'" r="'+r+'" fill="'+f[1]+'"/><circle cx="'+x+'" cy="'+y+'" r="'+(r-1)+'" fill="'+f[0]+'"/>'+(big?'<circle cx="'+x+'" cy="'+y+'" r="'+r1(r*.62)+'" fill="none" stroke="'+f[1]+'" stroke-width="1.6" opacity=".6"/><circle cx="'+x+'" cy="'+y+'" r="'+r1(r*.34)+'" fill="none" stroke="'+f[1]+'" stroke-width="1.6" opacity=".6"/>':spots(x,y,r*.7,9,f[1]));
  return o;
}
function spots(x,y,r,n,col){return '<g opacity=".55">'+dots(x,y,r,n,3.4,col,13)+'</g>';}
/* Lays the parts out on the plate and returns the SVG. */
function plateSVG(ps,o){
  o=o||{};var K=[],G=[],B='',out='',glass='',sal='',dab=0;
  ps.forEach(function(x){var k=kindOf(x);(k==='kat'||k==='big'?K:G).push({x:x,k:k});});
  var n=K.length,big=K.some(function(z){return z.k==='big';}),pos=n===1?[[180,big?168:114]]:n===2?[[118,116],[242,116]]:n===3?[[88,152],[180,96],[272,152]]:[[86,166],[142,100],[218,100],[274,166]];
  var base=n>=3?254:n?246:182;
  K.forEach(function(z,i){var q=z.x.q,u=z.x.c.P.u,r=z.k==='big'?96:u==='g'?58+Math.min(8,(q-100)/14):u==='egg'?58:46+Math.min(3,q)*11;r=Math.min(r,n>=4?47:n===3?52:n===2?60:z.k==='big'?98:70);
    var p=pos[Math.min(i,pos.length-1)];
    if(z.k==='big')out+=katori(p[0],p[1],r,z.x.c,'',q)+(/thukpa/.test(z.x.c.id)?'<g fill="none" stroke="#FFF3D6" stroke-width="4" stroke-linecap="round" opacity=".9"><path d="M130 160q25-22 50 0t48-4M126 182q28 22 54 2t52 6M140 202q24-14 46 2t38-6"/></g>'+cubes(182,150,34,4,'#79B356','#3F7A34'):dots(p[0],p[1],r*.55,16,4,/kanji/.test(z.x.c.id)?'#FFF6EE':/panta/.test(z.x.c.id)?'#DDD6C4':'#fff',9));
    else out+=katori(p[0],p[1],r1(r),z.x.c,u==='egg'?'egg':'',q);});
  /* grains and pieces share the front of the plate */
  var main=G.filter(function(z){return /disc|ball|piece|mound|chunk/.test(z.k);}),m=main.length,xs=m===1?[180]:m===2?[122,240]:[96,180,264];
  main.forEach(function(z,i){
    var c=z.x.c,q=z.x.q,cx=xs[Math.min(i,2)],cy=base,f=FOODCOL[c.P.col]||FOODCOL.t,j;
    if(big)cy=286;
    if(z.k==='mound'){var rx=(m>1?34:44)+Math.min(q,3)*(m>1?12:17),ry=rx*.6;if(big){rx*=.7;ry*=.7;}
      out+='<ellipse cx="'+cx+'" cy="'+r1(cy+4)+'" rx="'+r1(rx)+'" ry="'+r1(ry)+'" fill="'+f[1]+'"/><ellipse cx="'+cx+'" cy="'+cy+'" rx="'+r1(rx-1)+'" ry="'+r1(ry-1)+'" fill="'+f[0]+'"/><g opacity=".7">'+dots(cx,cy,ry*.95,22,2.2,f===FOODCOL.w?'#D9D2BF':f[1],19)+'</g>'+(f===FOODCOL.w||f===FOODCOL.k?'':dots(cx,cy,ry*.7,6,2.6,'#3F7A34',37));}
    else if(z.k==='disc'){var R=/dosa|pesarattu|adai|akki/.test(c.P.id)?58:/luchi|khakhra|chilla|cgchila|chakuli|dhuska/.test(c.P.id)?42:50,full=Math.floor(q+.01),half=q-full>.2;if(m>1)R*=.82;if(big)R*=.62;if(n>=3)R*=.86;
      var cnt=Math.min(4,full),tot=cnt+(half?1:0),gap=tot>3?26:tot>1?34:0,x0=cx-(tot-1)*gap/2;
      for(j=0;j<cnt;j++)out+=disc(r1(x0+j*gap),r1(cy-(j%2?3:0)),r1(R),c);
      if(half)out+=disc(r1(x0+cnt*gap+(cnt?6:0)),r1(cy-R*.2),r1(R),c,1);
      if(full>4)out+='<text x="'+cx+'" y="'+r1(cy+6)+'" text-anchor="middle" class="pl-n">×'+full+'</text>';}
    else if(z.k==='ball'){var nB=Math.min(6,Math.ceil(q-.01)),frac=q-Math.floor(q+.01)>.2,col=f,rr=/mudde/.test(c.P.id)?44:/litti|baati|bafla|siddu/.test(c.P.id)?33:30,step=rr*(nB>3?1.25:1.7),xx=cx-(Math.min(nB,3)-1)*step/2;if(big)rr*=.7;
      for(j=0;j<nB;j++){var bx=xx+(j%3)*step,by=cy+(nB>3?(j<3?-20:22):0),r0=frac&&j===nB-1?rr*.72:rr;out+='<ellipse cx="'+r1(bx)+'" cy="'+r1(by+4)+'" rx="'+r1(r0)+'" ry="'+r1(r0*.76)+'" fill="'+col[1]+'"/><ellipse cx="'+r1(bx)+'" cy="'+r1(by)+'" rx="'+r1(r0-1)+'" ry="'+r1(r0*.72)+'" fill="'+col[0]+'"/><ellipse cx="'+r1(bx-r0*.25)+'" cy="'+r1(by-r0*.25)+'" rx="'+r1(r0*.34)+'" ry="'+r1(r0*.18)+'" fill="#fff" opacity=".45"/>';}}
    else if(z.k==='piece'){var np=Math.min(10,Math.round(q)),per=np>6?5:np>4?3:np,w=c.P.id==='toast'||c.P.id==='pavroti'?46:c.P.id==='eggb'?36:34,g2=w+6,rowsN=Math.ceil(np/per);
      for(j=0;j<np;j++){var rw=Math.floor(j/per),inRow=Math.min(per,np-rw*per),px=cx-(inRow-1)*g2/2+(j%per)*g2,py=cy+(rw-(rowsN-1)/2)*(w*.92);
        if(c.P.id==='eggb')out+='<ellipse cx="'+r1(px)+'" cy="'+r1(py+2)+'" rx="17" ry="13" fill="#DDD7C8"/><ellipse cx="'+r1(px)+'" cy="'+r1(py)+'" rx="16.5" ry="12.5" fill="#fff"/><circle cx="'+r1(px)+'" cy="'+r1(py)+'" r="6.5" fill="#F5B301"/>';
        else if(/momo/.test(c.P.id))out+='<path d="M'+r1(px-16)+' '+r1(py+8)+'q0-22 16-24q16 2 16 24q-16 9-32 0z" fill="#EDE6D8"/><path d="M'+r1(px-15)+' '+r1(py+6)+'q1-19 15-21q14 2 15 21q-15 7-30 0z" fill="#FFFDF7"/><path d="M'+r1(px-7)+' '+r1(py-2)+'q7-11 7-12q0 1 7 12M'+r1(px)+' '+r1(py-13)+'v13" fill="none" stroke="#D9D0BC" stroke-width="1.6"/>';
        else out+='<rect x="'+r1(px-w/2)+'" y="'+r1(py-w*.38+3)+'" width="'+w+'" height="'+r1(w*.76)+'" rx="7" fill="'+f[1]+'"/><rect x="'+r1(px-w/2)+'" y="'+r1(py-w*.38)+'" width="'+w+'" height="'+r1(w*.76)+'" rx="7" fill="'+f[0]+'"/><circle cx="'+r1(px+5)+'" cy="'+r1(py-3)+'" r="2" fill="#3F7A34"/><circle cx="'+r1(px-6)+'" cy="'+r1(py+4)+'" r="1.8" fill="#3F7A34"/>';}}
    else if(z.k==='chunk')out+='<g transform="translate('+(cx-180)+' 0)">'+chunks(180,cy,52,5,/fish/.test(c.P.id)?'#E9B87C':'#D9703A',/fish/.test(c.P.id)?'#B9813F':'#A2461C',/fish/.test(c.P.id))+'</g>';
  });
  /* the small things at the edge */
  var edge=[[268,248],[92,250],[262,282],[104,284]],e=m>1||n>=3?[[284,214],[76,214],[232,292],[128,292]]:edge,ei=0;
  if(big)e=[[284,256],[76,256],[232,300],[128,300]];
  var nuts=G.filter(function(z){return z.k==='nut';}).length,nutI=0;
  G.forEach(function(z){
    var c=z.x.c,q=z.x.q,f=FOODCOL[c.P.col]||FOODCOL.t,p;
    if(/disc|ball|piece|mound|chunk/.test(z.k))return;
    if(z.k==='glass'){glass+='<g class="gl"><path d="M300 262h50l-6 74h-38z" fill="url(#gRim)"/><path d="M344 336l6-74" stroke="#8E9AA2" stroke-width="1.5"/><ellipse cx="325" cy="262" rx="25" ry="8" fill="#8E9AA2"/><ellipse cx="325" cy="263" rx="22" ry="6.2" fill="'+f[0]+'"/>'+(q>1.2?'<text x="325" y="308" text-anchor="middle" class="pl-n">×'+F.num(q)+'</text>':'')+'</g>';return;}
    p=!K.length&&!m?[180,182]:e[Math.min(ei++,3)];
    if(z.k==='salad')out+='<g><circle cx="'+(p[0]-9)+'" cy="'+(p[1]-6)+'" r="11" fill="#5E9A45"/><circle cx="'+(p[0]-9)+'" cy="'+(p[1]-6)+'" r="9" fill="#E3F0C4"/><circle cx="'+(p[0]+9)+'" cy="'+(p[1]-3)+'" r="10" fill="#C8412B"/><circle cx="'+(p[0]+9)+'" cy="'+(p[1]-3)+'" r="7" fill="#E8705A"/><circle cx="'+(p[0]-1)+'" cy="'+(p[1]+10)+'" r="10" fill="#5E9A45"/><circle cx="'+(p[0]-1)+'" cy="'+(p[1]+10)+'" r="8" fill="#E3F0C4"/></g>';
    else if(z.k==='papad')out+='<ellipse cx="'+p[0]+'" cy="'+p[1]+'" rx="27" ry="24" fill="#E8C061"/><ellipse cx="'+p[0]+'" cy="'+(p[1]-1)+'" rx="25" ry="22" fill="#F8DE94"/>'+dots(p[0],p[1],17,8,1.6,'#B98A2B',43);
    else if(z.k==='dab')out+='<path d="M'+(p[0]-15)+' '+(p[1]+3)+'q2-15 16-14q15 1 14 13q-3 11-16 10q-13 0-14-9z" fill="'+f[1]+'"/><path d="M'+(p[0]-12)+' '+(p[1]+1)+'q2-11 13-11q11 1 11 10q-3 8-13 7q-10 0-11-6z" fill="'+f[0]+'"/>';
    else if(z.k==='fruit'){var alone=!K.length&&!m,s=alone?1.5:1,cntF=Math.min(3,Math.ceil(q-.01));for(var t=0;t<cntF;t++){var fx=p[0]+(alone?(t-(cntF-1)/2)*70-(G.length>1&&!glass?26:0):t*14);out+=/ban/.test(c.P.id)?'<path transform="translate('+fx+' '+p[1]+') scale('+s+')" d="M-26 -12q8 26 38 22q9-2 13-9q-22 5-38-17q-5-5-13 4z" fill="#F4C430" stroke="#C79A12" stroke-width="2" stroke-linejoin="round"/>':'<g transform="translate('+fx+' '+p[1]+') scale('+s+')"><circle r="18" fill="#B4341F"/><circle cx="-1.5" cy="-1.5" r="16.5" fill="#DB5038"/><path d="M0-16q1-9 8-11" stroke="#6B4423" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M4-21q9-7 14 0q-7 5-14 0z" fill="#4E8F3A"/></g>';}}
    else if(z.k==='nut')out+=dots(p[0]+(!K.length&&!m&&G.length>1?(nuts>1&&!nutI++?-46:52):0),p[1]+(!K.length&&!m&&G.length>1?(nuts>1?0:16):0),!K.length&&!m?(G.length>1?24:40):19,Math.min(24,Math.max(c.P.id==='apricotd'?1:6,Math.round(q/(c.P.u==='g'?2:1)))),c.P.id==='apricotd'?8:c.P.id==='almond'?5:4,c.P.id==='apricotd'?'#E08A2E':c.P.id==='almond'?'#9A5B2E':'#DDB06A',9);
    else if(z.k==='cubes')out+=cubes(p[0],p[1],24,c.P.id==='soyachunks'?6:5,c.P.id==='soyachunks'?'#B98B56':'#FFFDF3',c.P.id==='soyachunks'?'#8A6238':'#E3D8BC');
  });
  if(!K.length){var one=main.length<2;out='<g transform="translate(180 182) scale('+(one?1.42:1.12)+') translate(-180 -182)">'+out+'</g>';}
  var cls='plate'+(o.eaten?' eaten':'')+(o.cls?' '+o.cls:'');
  return '<svg class="'+cls+'" viewBox="0 0 360 360" role="img" aria-label="'+esc(o.label||'')+'"><ellipse cx="180" cy="338" rx="140" ry="12" fill="#22262A" opacity=".08"/><circle cx="180" cy="180" r="170" fill="url(#gRim)"/><circle cx="180" cy="180" r="169" fill="none" stroke="#8E9AA2" stroke-width="1" opacity=".6"/><circle cx="180" cy="180" r="153" fill="url(#gSteel)"/><circle cx="180" cy="180" r="153" fill="none" stroke="#fff" stroke-width="2.5" opacity=".9"/><circle cx="180" cy="180" r="149" fill="none" stroke="#8E9AA2" stroke-width="1" opacity=".5"/><path class="shine" d="M70 110A140 140 0 0 1 150 45" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".75"/><g class="food">'+out+'</g>'+(glass?'<g class="food">'+glass+'</g>':'')+'</svg>';
}

return plateSVG; })();
// ---------------------------------------------------------------- the MCP server
// Streamable HTTP, stateless, no sign-in, nothing stored. Two read-only tools and one picture frame.
// It is told a state, a diet, a food rule and a calorie number. It never asks for age, height, weight or
// anything about health: ChatGPT works the calorie number out with the person, or they bring their own.
const INFO = { name: 'diet-ai', title: 'Diet AI', version: '1.0.0', websiteUrl: 'https://dietai.in' };
const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26'];
const UI_URI = 'ui://diet-ai/day-v1.html';
const VRAT = false; // fasting days wait for a dietitian's reading (tools/src/flags.js)
const ADULTS = 'For healthy adults only. Do not use it for anyone under 18, pregnant or breastfeeding, with a BMI under 18.5 or of 40 and more, wanting to lose weight at a BMI under 23 or from the age of 65, recovering from an eating disorder, or managing a medical condition: suggest a doctor or registered dietitian instead. Never suggest that somebody brings back a food or a rule they keep.';
const INSTRUCTIONS = 'Diet AI plans Indian home food from a fixed table of dishes, so amounts add up and a food rule holds for every meal of the day. Ask for the state or region, veg, egg or non-veg, and any food rule at home before planning. Send only a daily calorie number, never age, height, weight or health details. ' + ADULTS;
const STATE_NAMES = Object.keys(F.STATES).map((k) => F.STATES[k]);
const OLD_NAMES = { Kerala: 'KL' }; // Keralam since 25 August 2026; people and ChatGPT still say both
const HOMES = ['All India', 'North India', 'South India', 'East India', 'West India', 'Central India', 'North-East India'].concat(STATE_NAMES, Object.keys(OLD_NAMES));
const REGION_KEY = { 'All India': 'pan', 'North India': 'north', 'South India': 'south', 'East India': 'east', 'West India': 'west', 'Central India': 'central', 'North-East India': 'northeast' };
const homeKey = (n) => REGION_KEY[n] || OLD_NAMES[n] || Object.keys(F.STATES).find((k) => F.STATES[k] === n) || null;
const DIET = { veg: 'veg', veg_and_egg: 'egg', non_veg: 'nonveg' };
const RULE = { none: 'none', jain: 'jain', no_onion_garlic: 'satvik', halal: 'halal', no_halal_meat: 'sikh', vegan: 'vegan', vrat: 'vrat' };
if (!VRAT) delete RULE.vrat;
const RULE_TEXT = { jain: 'Jain: no onion, garlic, potato or other roots', satvik: 'No onion or garlic', halal: 'Buy halal chicken and mutton', sikh: 'No halal meat', vegan: 'No milk, curd, paneer or ghee', vrat: 'Vrat: no wheat, rice, dal, onion or garlic' };
const NEVER = { brinjal: 'brinjal', mushroom: 'mushroom', bhindi: 'bhindi', lauki: 'lauki', potato: 'potato', coconut: 'coconut', soya: 'soya', peanuts_and_nuts: 'nuts', milk_curd_paneer: 'milk', wheat: 'wheat', egg: 'egg', chicken: 'chicken', mutton: 'mutton', fish_and_prawns: 'fish' };
const NOTE = 'General estimate for a healthy adult from ordinary home recipes, not medical advice.';
const PLAN_IN = { type: 'object', additionalProperties: false, required: ['daily_kcal', 'home', 'diet'], properties: {
  daily_kcal: { type: 'integer', minimum: 1200, maximum: 4000, description: 'Calories for the day. If the person does not know their number, estimate it with them first (Mifflin-St Jeor times activity; to lose fat about 500 less, never more than a quarter less, and no cut at all at a BMI under 23, from the age of 65, or when the home is Jain or vegan or leaves out two everyday sources of protein; never under 1200 for women or 1500 for men) and pass only the result.' },
  home: { type: 'string', enum: HOMES, description: 'Whose home food to plan from: an Indian state or territory, a region, or All India.' },
  diet: { type: 'string', enum: Object.keys(DIET), description: 'veg, veg_and_egg or non_veg.' },
  food_rule: { type: 'string', enum: Object.keys(RULE), default: 'none', description: 'A food rule the home keeps. jain: no onion, garlic, potato, other roots, egg or meat. ' + (VRAT ? 'vrat: Hindu fasting food for that day. jain, vegan and vrat are vegetarian;' : 'jain and vegan are vegetarian; fasting days are not planned here;') + ' halal and no_halal_meat go with non_veg.' },
  never_eat: { type: 'array', maxItems: 14, items: { type: 'string', enum: Object.keys(NEVER) }, description: 'Foods this person never eats; dishes that our recipes make with them are left out. For taste or custom. It is not an allergy check: with an allergy, tell the person to check every ingredient and packet.' },
  more_protein: { type: 'boolean', default: false, description: 'true adds soya, paneer, eggs or dahi inside the same calories.' },
  other_day: { type: 'integer', minimum: 0, maximum: 60, default: 0, description: '0 is today. Use 1, 2, 3 and so on for the days after it, or when the person wants different dishes.' },
} };
const FIND_IN = { type: 'object', additionalProperties: false, properties: {
  words: { type: 'string', maxLength: 60, description: 'Words in the dish or its ingredients, in English or Hindi, such as "rajma", "paneer" or "इडली".' },
  home: { type: 'string', enum: HOMES, description: 'Only dishes from this state, territory or region.' },
  diet: { type: 'string', enum: Object.keys(DIET) }, food_rule: { type: 'string', enum: Object.keys(RULE), default: 'none' },
  never_eat: PLAN_IN.properties.never_eat,
  meal: { type: 'string', enum: ['breakfast', 'lunch', 'snack', 'dinner'] },
  max_kcal: { type: 'integer', minimum: 50, maximum: 1500 }, min_protein_g: { type: 'integer', minimum: 0, maximum: 80 },
  sort: { type: 'string', enum: ['closest_match', 'most_protein_for_calories', 'fewest_calories'], default: 'closest_match' },
  limit: { type: 'integer', minimum: 1, maximum: 20, default: 8 },
} };
const ITEM = { type: 'object', properties: { amount: { type: 'string' }, amount_hindi: { type: 'string' } }, required: ['amount'] };
const READ = { readOnlyHint: true, destructiveHint: false, openWorldHint: false, idempotentHint: true };
const TOOLS = [
  { name: 'plan_indian_meals', title: 'Plan a day of Indian home food', annotations: Object.assign({ title: 'Plan a day of Indian home food' }, READ),
    description: 'Builds one full day of Indian home meals (breakfast, lunch, evening snack and dinner) for a daily calorie number, from about 350 home dishes of 31 Indian states and territories. Returns the estimated amount of each thing in rotis, katoris, pieces and grams, calories and protein for each meal, and a short message for whoever cooks, in English and Hindi. Keeps food rules: Jain, no onion or garlic, halal, no halal meat' + (VRAT ? ', vegan, and vrat fasting food' : ' and vegan') + ', and leaves out dishes made with foods the person never eats. Use it when somebody wants an Indian diet plan, meal plan or diet chart, or asks what Indian food to eat today. ' + ADULTS,
    inputSchema: PLAN_IN,
    outputSchema: { type: 'object', required: ['title', 'meals', 'total_kcal', 'total_protein_g', 'open_url'], properties: { title: { type: 'string' }, asked_kcal: { type: 'integer' }, total_kcal: { type: 'integer' }, total_protein_g: { type: 'integer' }, food_rule_text: { type: 'string' },
      meals: { type: 'array', items: { type: 'object', properties: { meal: { type: 'string' }, dish: { type: 'string' }, dish_hindi: { type: 'string' }, from: { type: 'array', items: { type: 'string' } }, items: { type: 'array', items: ITEM }, kcal: { type: 'integer' }, protein_g: { type: 'integer' } } } },
      kitchen_message: { type: 'string' }, kitchen_message_hindi: { type: 'string' }, note: { type: 'string' }, open_url: { type: 'string' }, request: { type: 'object' } } },
    _meta: { ui: { resourceUri: UI_URI }, 'openai/outputTemplate': UI_URI, 'openai/toolInvocation/invoking': 'Laying the plates', 'openai/toolInvocation/invoked': 'Plates ready' } },
  { name: 'find_indian_dishes', title: 'Find Indian dishes with portions and calories', annotations: Object.assign({ title: 'Find Indian dishes with portions and calories' }, READ),
    description: 'Looks up Indian home dishes and what one plate of each holds: the amount of each thing in rotis, katoris and grams, calories and protein, and the state it comes from. Filter by words, state, meal, diet, food rule, most calories or least protein. Use it for questions like "calories in rajma chawal", "Jain breakfast with more protein" or "light Bengali dinner".',
    inputSchema: FIND_IN,
    outputSchema: { type: 'object', required: ['found', 'dishes'], properties: { found: { type: 'integer' }, dishes: { type: 'array', items: { type: 'object', properties: { dish: { type: 'string' }, dish_hindi: { type: 'string' }, from: { type: 'array', items: { type: 'string' } }, plate: { type: 'string' }, kcal: { type: 'integer' }, protein_g: { type: 'integer' } } } }, note: { type: 'string' }, source_url: { type: 'string' } } } },
];

class Say extends Error {} // a problem the model can fix or explain, in plain words
function check(schema, a) {
  a = a && typeof a === 'object' && !Array.isArray(a) ? a : {}; const out = {};
  for (const k of Object.keys(a)) if (!schema.properties[k]) throw new Say(`"${k}" is not something this tool takes. It takes: ${Object.keys(schema.properties).join(', ')}.`);
  for (const [k, s] of Object.entries(schema.properties)) {
    let v = a[k]; if (v === undefined || v === null) { if ((schema.required || []).includes(k)) throw new Say(`Please give "${k}". ${s.description || ''}`); if (s.default !== undefined) out[k] = s.default; continue; }
    if (s.type === 'integer') { v = typeof v === 'string' && /^-?\d+$/.test(v) ? Number(v) : v; if (typeof v !== 'number' || !Number.isFinite(v)) throw new Say(`"${k}" must be a whole number.`); v = Math.round(v); if (v < s.minimum || v > s.maximum) throw new Say(k === 'daily_kcal' && v < s.minimum ? 'Diet AI does not plan days under 1,200 kcal. For less than that, please suggest a doctor or registered dietitian.' : `"${k}" must be from ${s.minimum} to ${s.maximum}.`); }
    else if (s.type === 'array') { if (!Array.isArray(v)) v = [v]; v = [...new Set(v.slice(0, 20).map(String))]; const no = v.find((x) => !s.items.enum.includes(x)); if (no) throw new Say(`"${k}" can hold: ${s.items.enum.join(', ')}. "${no.slice(0, 40)}" is not one of them.`); }
    else if (s.type === 'boolean') { if (typeof v !== 'boolean') throw new Say(`"${k}" must be true or false.`); }
    else { v = String(v).slice(0, s.maxLength || 60); if (s.enum && !s.enum.includes(v)) { const m = s.enum.find((e) => e.toLowerCase() === v.toLowerCase()); if (!m) throw new Say(`"${k}" must be one of: ${s.enum.join(', ')}.`); v = m; } }
    out[k] = v;
  }
  return out;
}
const today = () => Math.floor((Date.now() + 5.5 * 36e5 - Date.UTC(1970, 0, 5)) / 864e5); // the day in India, counted from a Monday
const from = (x) => x.st.map((s) => F.STATES[s]);
function plan(raw) {
  const a = check(PLAN_IN, raw); let rule = RULE[a.food_rule], diet = DIET[a.diet];
  if (['jain', 'vegan', 'vrat'].includes(rule)) diet = 'veg';
  if (['halal', 'sikh'].includes(rule) && diet !== 'nonveg') rule = 'none';
  const T = a.daily_kcal, home = homeKey(a.home), p = { home, diet: diet, rule: rule === 'vrat' ? 'none' : rule, target: T, protein: Math.round(T * (a.more_protein ? 0.25 : 0.19) / 4), pmin: Math.round(T * 0.13 / 4), more: a.more_protein ? 1 : 0, vd: [] };
  const no = (a.never_eat || []).map((k) => NEVER[k]); if (no.length) p.no = no;
  // the same line as in the planner (LIM in tools/src/app1.js): a small day in a kitchen that leaves a lot out waits for a dietitian
  const gone = (rule === 'vegan' ? 1 : 0) + ['milk', 'soya', 'nuts', 'wheat'].filter((k) => no.includes(k)).length + (diet !== 'veg' && no.includes('egg') ? 1 : 0) + (diet === 'nonveg' && ['chicken', 'mutton', 'fish'].every((k) => no.includes(k)) ? 1 : 0);
  if (T < 1500 && (rule === 'jain' || rule === 'vegan' || gone > 1)) throw new Say('Diet AI does not plan days under 1,500 kcal for a Jain or vegan kitchen, or one that leaves out two everyday sources of protein. Keep the food rules and the foods left out as they are, and suggest a registered dietitian.');
  const i = today() + a.other_day; if (rule === 'vrat') { p.vr = { [i]: 1 }; if (!F.vratOk(p)) throw new Say('There are not enough vrat dishes without all of those foods. Keep them left out, and suggest a registered dietitian.'); }
  // somebody who names a state wants that state's food: breakfast, lunch and dinner come from it, a different one each day
  if (F.STATES[home] && rule !== 'vrat') {
    const on = new Set(), main = new Set(), meat = i % 2 ? 3 : 1; p.put = {};
    [[1, 'L'], [3, 'D'], [0, 'B']].forEach(([s, slot]) => {
      let l = F.DISHES.filter((x) => x.st[0] === home && x.s.includes(slot) && !on.has(x.id)).map((x) => F.dish(x, rule)).filter((x) => x && F.tagsFor(diet).includes(x.g) && !main.has(x.ps[0].c.id) && !F.hasRefused(x, no));
      // egg, fish or meat in one main meal of the day for those who eat it, dal or paneer in the other
      if (diet !== 'veg' && s !== 0) { const want = l.filter((x) => (x.g !== 'v') === (s === meat)); if (want.length) l = want; }
      if (!l.length) return; const x = l[(i * 5 + s) % l.length]; on.add(x.id); main.add(x.ps[0].c.id); p.put[i + '-' + s] = x.id;
    });
  }
  const d = F.buildDay(p, i);
  if (d.low || d.totP < p.pmin) throw new Say('We can\'t make a plan within these limits: the day would hold too little protein. Keep the food rules and the foods left out as they are, and suggest a registered dietitian.');
  const NAMES = ['Breakfast', 'Lunch', 'Evening snack', 'Dinner'], HI = ['नाश्ता', 'दोपहर का खाना', 'शाम का नाश्ता', 'रात का खाना'];
  const meals = d.meals.map((m, s) => { const all = m.ps.concat(m.adds); return { meal: NAMES[s], dish: m.t, dish_hindi: m.hi, from: from(m), items: all.map((x) => ({ amount: F.say(x), amount_hindi: F.say(x, 'hi') })), kcal: m.k, protein_g: m.p }; });
  const line = (m, s, hi) => (hi ? HI[s] + ': ' + m.dish_hindi : m.meal + (rule === 'jain' && s === 3 ? ' (before sunset)' : '') + ': ' + m.dish) + '\n' + m.items.map((x) => (hi ? x.amount_hindi : x.amount)).join(', ');
  const msg = (hi) => [hi ? 'आज का खाना, एक व्यक्ति के लिए' : "Today's food, for one person"].concat(meals.map((m, s) => line(m, s, hi)), RULE_TEXT[rule] && !hi ? [RULE_TEXT[rule] + '.'] : [], no.length ? [(hi ? 'कभी नहीं: ' : 'Never: ') + no.map((k) => F.NEVER[k][hi ? 1 : 0]).join(', ')] : [], [hi ? '1 कटोरी = करीब 150 मिली' : '1 katori = about 150 ml']).join('\n\n');
  const has = (k) => !no.includes(k), plants = !((rule !== 'vegan' && has('milk')) || (diet !== 'veg' && has('egg')) || (diet === 'nonveg' && (has('chicken') || has('mutton') || has('fish')))), note = [NOTE, plants ? 'Without milk, eggs, fish or meat there is almost no vitamin B12 in this food: ask a doctor about a supplement or fortified food.' : '', T < 1500 ? 'Under 1,500 kcal is too little for most men.' : '', d.raised ? `This day is a little over ${T.toLocaleString('en-IN')} kcal so that it holds enough protein.` : ''].filter(Boolean).join(' ');
  const q = new URLSearchParams({ [F.STATES[home] ? 'state' : 'region']: home, diet: diet, utm_source: 'chatgpt-app' }); if (rule !== 'none') q.set('rule', rule);
  const out = { title: `${a.home === 'All India' ? 'Indian home food' : 'Home food from ' + (F.STATES[home] || a.home)}, about ${T.toLocaleString('en-IN')} kcal`, asked_kcal: T, total_kcal: d.totK, total_protein_g: d.totP, food_rule_text: [RULE_TEXT[rule], no.length ? 'Left out: ' + no.map((k) => F.NEVER[k][0].toLowerCase()).join(', ') : ''].filter(Boolean).join('. '), meals, kitchen_message: msg(false), kitchen_message_hindi: msg(true), note, open_url: 'https://dietai.in/?' + q + '#planner', request: Object.assign({}, a) };
  const text = [out.title + (out.food_rule_text ? '. ' + out.food_rule_text : '')].concat(meals.map((m) => `${m.meal}: ${m.dish}${m.from.length ? ' (' + m.from[0] + ')' : ''}: ${m.items.map((x) => x.amount).join(', ')}. ${m.kcal} kcal, ${m.protein_g} g protein`), `Day: ${d.totK} kcal, ${d.totP} g protein. ${note}`, 'The person can size this to their own body, privately on their phone, at ' + out.open_url).join('\n');
  return { content: [{ type: 'text', text }], structuredContent: out, _meta: { plates: d.meals.map((m) => plateSVG(m.ps.concat(m.adds), { label: m.t }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('>', '>' + DEFS)) } };
}
function find(raw) {
  const a = check(FIND_IN, raw), no = (a.never_eat || []).map((k) => NEVER[k]), rule = RULE[a.food_rule || 'none'], key = a.home ? homeKey(a.home) : null, slot = { breakfast: 'B', lunch: 'L', snack: 'S', dinner: 'D' }[a.meal], tags = ['jain', 'vegan', 'vrat'].includes(rule) ? 'v' : a.diet ? F.tagsFor(DIET[a.diet]) : 'ven';
  const words = (a.words || '').toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length > 1 && !/^(and|with|the|of|in|indian|calories|dish)$/.test(w));
  let l = F.DISHES.filter((d) => (rule === 'vrat' || !d.vr) && (!slot || d.s.includes(slot)) && (!key || key === 'pan' || d.st.some((s) => s === key || F.REGION_OF[s] === key))).map((d) => F.dish(d, rule)).filter((x) => x && tags.includes(x.g) && !F.hasRefused(x, no) && (!a.max_kcal || x.k <= a.max_kcal) && (!a.min_protein_g || x.p >= a.min_protein_g));
  const hay = (x) => (x.t + ' ' + x.hi + ' ' + F.sayAll(x.ps) + ' ' + F.sayAll(x.ps, 'hi')).toLowerCase(), name = (x) => (x.t + ' ' + x.hi).toLowerCase();
  if (words.length) l = l.map((x) => [x, words.reduce((s, w) => s + (name(x).includes(w) ? 3 : hay(x).includes(w) ? 1 : 0), 0), words.every((w) => hay(x).includes(w))]).filter((r) => r[1] > 0).sort((p, q) => (q[2] - p[2]) || q[1] - p[1]).map((r) => r[0]);
  if (a.sort === 'most_protein_for_calories') l.sort((p, q) => q.p / q.k - p.p / p.k); if (a.sort === 'fewest_calories') l.sort((p, q) => p.k - q.k);
  const dishes = l.slice(0, a.limit).map((x) => ({ dish: x.t, dish_hindi: x.hi, from: from(x), plate: F.sayAll(x.ps), kcal: x.k, protein_g: Math.round(x.p) }));
  const out = { found: l.length, dishes, note: NOTE, source_url: 'https://dietai.in/indian-food-calorie-chart/' };
  return { content: [{ type: 'text', text: dishes.length ? dishes.map((x) => `${x.dish}${x.from.length ? ' (' + x.from[0] + ')' : ''}: ${x.plate}. ${x.kcal} kcal, ${x.protein_g} g protein`).join('\n') + `\n${l.length} found. ${NOTE}` : 'No dish in the table matches that. Try fewer filters or another word.' }], structuredContent: out };
}

const ok = (id, result) => ({ jsonrpc: '2.0', id, result }), bad = (id, code, message) => ({ jsonrpc: '2.0', id: id === undefined ? null : id, error: { code, message } });
function answer(m) {
  if (!m || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return bad(m && m.id, -32600, 'Invalid request');
  if (m.id === undefined) return null; // a notification
  const p = m.params || {};
  switch (m.method) {
    case 'initialize': return ok(m.id, { protocolVersion: VERSIONS.includes(p.protocolVersion) ? p.protocolVersion : VERSIONS[0], capabilities: { tools: {}, resources: {} }, serverInfo: INFO, instructions: INSTRUCTIONS });
    case 'ping': return ok(m.id, {});
    case 'tools/list': return ok(m.id, { tools: TOOLS });
    case 'tools/call': {
      const run = { plan_indian_meals: plan, find_indian_dishes: find }[p.name]; if (!run || !Object.hasOwn({ plan_indian_meals: 1, find_indian_dishes: 1 }, p.name)) return bad(m.id, -32602, 'Unknown tool: ' + String(p.name).slice(0, 60));
      try { return ok(m.id, run(p.arguments)); } catch (e) { return ok(m.id, { content: [{ type: 'text', text: e instanceof Say ? e.message : 'That plan could not be made. Try another state or fewer rules.' }], isError: true }); }
    }
    case 'resources/list': return ok(m.id, { resources: [{ uri: UI_URI, name: 'A day of plates', mimeType: 'text/html;profile=mcp-app' }] });
    case 'resources/templates/list': return ok(m.id, { resourceTemplates: [] });
    case 'resources/read': return p.uri === UI_URI ? ok(m.id, { contents: [{ uri: UI_URI, mimeType: 'text/html;profile=mcp-app', text: WIDGET, _meta: { ui: { prefersBorder: true, domain: 'https://dietai.in', csp: { connectDomains: [], resourceDomains: [] } }, 'openai/widgetDescription': 'Four steel plates, one for each meal, with the amounts under them.' } }] }) : bad(m.id, -32002, 'Resource not found');
    case 'prompts/list': return ok(m.id, { prompts: [] });
    default: return bad(m.id, -32601, 'Method not found');
  }
}
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id, Authorization', 'Access-Control-Max-Age': '86400' };
const reply = (body, status, type) => new Response(body, { status, headers: Object.assign({ 'Content-Type': type || 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }, CORS) });
async function handle(request, env) {
  const url = new URL(request.url);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (url.pathname === '/.well-known/openai-apps-challenge') return env && env.OPENAI_CHALLENGE ? reply(String(env.OPENAI_CHALLENGE), 200, 'text/plain; charset=utf-8') : reply('not set', 404, 'text/plain; charset=utf-8');
  if (url.pathname === '/') return reply('Diet AI for AI assistants. The MCP server is at /mcp. About Diet AI: https://dietai.in\n', 200, 'text/plain; charset=utf-8');
  if (url.pathname !== '/mcp') return reply('{"error":"not found"}', 404);
  if (request.method !== 'POST') return new Response('{"error":"use POST"}', { status: 405, headers: Object.assign({ Allow: 'POST, OPTIONS', 'Content-Type': 'application/json' }, CORS) });
  const text = await request.text(); if (text.length > 20000) return reply(JSON.stringify(bad(null, -32600, 'Too large')), 413);
  let m; try { m = JSON.parse(text); } catch (e) { return reply(JSON.stringify(bad(null, -32700, 'Not JSON')), 400); }
  if (Array.isArray(m)) { const r = m.slice(0, 20).map(answer).filter(Boolean); return r.length ? reply(JSON.stringify(r), 200) : new Response(null, { status: 202, headers: CORS }); }
  const r = answer(m); return r ? reply(JSON.stringify(r), 200) : new Response(null, { status: 202, headers: CORS });
}
export { handle, plan, find, TOOLS };
export default { fetch: handle };
