/* Title | Hindi | states (first = where it is from, - = everywhere) | meals: B L D S | parts */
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
Apple and walnuts, almonds|सेब और बादाम|HP,JK|S|fruitf 1,almond 12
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
