/* ---------- the cook's own words ----------
   One food, many names: curd in Chennai is dahi in Delhi and doi in Kolkata. Weights and calories stay with the
   food; only the name on the plate, in the message to the kitchen and in the guides changes.
   WORDS: state (S = the five southern states) | food | English | Hindi. Used for that state's own dishes, and for
   everyday dishes when that is the home.
   NAMES: dish | food | English | Hindi. Used for that one dish, unless a food rule replaced the food. */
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
/* GLOSS: food | what it is, in English | in Hindi. Shown in brackets after the name, so somebody from another
   state (or a cook from one) knows what is meant. No onion, garlic, potato or carrot here unless the food is
   made of it: a food rule may have taken them out. */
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
