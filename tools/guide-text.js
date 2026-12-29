/* The hand-written part of the guide pages. Numbers are never typed here: they are tokens that
   build-guides.js fills from foods.js, so a page can't disagree with the planner.
   [k Dish] kcal of one plate, [p Dish] its protein, [a Dish] its amounts,
   [u part] kcal of one roti / katori / spoon, [up part] its protein, [qp part 50] protein of that amount. */
'use strict';
exports.STATES = {
  WB: { slug: 'bengali-diet-plan', hi: 'बंगाली डाइट प्लान', adj: 'Bengali', kw: 'Bengali diet chart',
    lead: 'Bhaat, dal, a bitter start, fish or chhana, something with posto: a Bengali day fits a fat-loss plan without giving any of it up. What changes is how much of each goes on the plate.',
    tips: [
      ['Keep the bhaat, measure it', 'One katori of cooked rice is about [u rice] kcal. Rice is the first thing the planner cuts; the fish, dal and chhana stay close to a full serving.'],
      ['Machher jhol is a lunch by itself', '[a Macher jhol and bhaat] comes to about [k Macher jhol and bhaat] kcal and [p Macher jhol and bhaat] g of protein. If the fish is fried before it goes into the jhol, count that oil too.'],
      ['Luchi is a Sunday plate', '[a Luchi and cholar dal] is about [k Luchi and cholar dal] kcal with only [p Luchi and cholar dal] g of protein. Lovely once a week, expensive every morning.']] },
  GJ: { slug: 'gujarati-diet-plan', hi: 'गुजराती डाइट प्लान', adj: 'Gujarati', kw: 'Gujarati diet chart',
    lead: 'Rotli, dal, shaak, a little bhaat and chaas is already a good plate. What tips a Gujarati day over is the fourth rotli with ghee and the farsan at five o\'clock.',
    tips: [
      ['Steam first, fry on weekends', '[a Khaman dhokla and chutney] is about [k Khaman dhokla and chutney] kcal. Muthiya, patra and khandvi are close cousins. Fafda, gathiya and kachori are fried, so they belong to weekends.'],
      ['The gur in the dal is not the problem', 'One spoon of gur is about [u gur] kcal. One rotli is about [u roti] kcal. It is the rotli count that decides the day.'],
      ['A one-pot dinner', '[a Fada ni khichdi and kadhi] is about [k Fada ni khichdi and kadhi] kcal and [p Fada ni khichdi and kadhi] g of protein, with broken wheat in place of rice.']] },
  MH: { slug: 'maharashtrian-diet-plan', hi: 'महाराष्ट्र डाइट प्लान', adj: 'Maharashtrian', kw: 'Marathi diet chart',
    lead: 'Poha, usal, pithla bhakri, varan bhaat and a koshimbir on the side. Everyday Maharashtrian food leans on pulses and jowar, which gives you a good base to work from.',
    tips: [
      ['Bhakri or chapati?', 'One jowar bhakri is about [u bhakri] kcal and one chapati about [u roti] kcal. Two jowar bhakris have nearly as many calories as three chapatis. Eat the one you like, and count the calories.'],
      ['Misal pav can stay', '[a Misal pav] is about [k Misal pav] kcal and [p Misal pav] g of protein. The extra farsan and tarri are what push it up, so ask for less of those, not less usal.'],
      ['Pithla is quick protein', '[a Pithla bhakri] is about [k Pithla bhakri] kcal and [p Pithla bhakri] g of protein, from besan that is already in the kitchen.']] },
  PB: { slug: 'punjabi-diet-plan', hi: 'पंजाबी डाइट प्लान', adj: 'Punjabi', kw: 'Punjabi diet chart',
    lead: 'Rajma, dal, saag, kadhi, tandoori and dahi with everything. The food is not the problem. The makhan on top is, so here it is counted.',
    tips: [
      ['Count the ghee, keep the dal', 'One spoon of ghee is about [u ghee1] kcal. Three of them are worth more than a roti, and nobody notices eating them.'],
      ['One stuffed paratha is breakfast', '[a Aloo paratha and dahi] is about [k Aloo paratha and dahi] kcal. The second paratha is where the day goes.'],
      ['Rajma-chawal is allowed', '[a Rajma-chawal] is about [k Rajma-chawal] kcal and [p Rajma-chawal] g of protein.']] },
  RJ: { slug: 'rajasthani-diet-plan', hi: 'राजस्थानी डाइट प्लान', adj: 'Rajasthani', kw: 'Rajasthani diet chart',
    lead: 'Bajra roti, gatte, ker sangri, panchmel dal, chaas. Rajasthani food was made for a dry land, so it runs on pulses, curd and millets, and all three are useful in a plan.',
    tips: [
      ['Dal baati without the ghee bath', '[a Dal baati (light)] is about [k Dal baati (light)] kcal, because the baati gets a little ghee instead of being dipped in it.'],
      ['Bajra or wheat?', 'One bajra roti is about [u bajraroti] kcal and one wheat roti about [u roti] kcal. Two bajra rotis have slightly more calories than three wheat rotis.'],
      ['Panchmel dal earns its place', '[a Panchmel dal and roti] is about [k Panchmel dal and roti] kcal and [p Panchmel dal and roti] g of protein.']] },
  BR: { slug: 'bihari-diet-plan', hi: 'बिहारी डाइट प्लान', adj: 'Bihari', kw: 'Bihari diet chart',
    lead: 'Litti-chokha, dahi-chura, sattu, dal-bhaat-bhujia, rohu in mustard. Bihar has an everyday protein that most diet plans forget: sattu.',
    tips: [
      ['Sattu, morning or evening', '[a Sattu sharbat and banana] is about [k Sattu sharbat and banana] kcal and [p Sattu sharbat and banana] g of protein, and it takes two minutes.'],
      ['Litti roasted, not fried', '[a Litti-chokha] is about [k Litti-chokha] kcal and [p Litti-chokha] g of protein. Dipping each litti in ghee adds about [u ghee1] kcal a spoon.'],
      ['Dahi-chura is a full breakfast', '[a Dahi-chura] is about [k Dahi-chura] kcal.']] },
  UP: { slug: 'uttar-pradesh-diet-plan', hi: 'उत्तर प्रदेश डाइट प्लान', adj: 'UP', h1: 'Uttar Pradesh diet plan', kw: 'UP diet chart',
    lead: 'Arhar dal, tehri, nimona, baati-chokha, khichdi. Home food in Uttar Pradesh is dal, rice, roti and whatever sabzi is in season, and that is a good place to start.',
    tips: [
      ['Make nimona while peas are in season', '[a Nimona and rice] is about [k Nimona and rice] kcal and [p Nimona and rice] g of protein.'],
      ['Khichdi is a proper dinner', '[a Urad dal khichdi, dahi, papad] is about [k Urad dal khichdi, dahi, papad] kcal and [p Urad dal khichdi, dahi, papad] g of protein.'],
      ['Chura matar beats kachori', '[a Banarasi chura matar and dahi] is about [k Banarasi chura matar and dahi] kcal. Kachori-sabzi is fried, so keep it for a day out.']] },
  TN: { slug: 'tamil-nadu-diet-plan', hi: 'तमिलनाडु डाइट प्लान', adj: 'Tamil', h1: 'Tamil Nadu diet plan', kw: 'Tamil diet chart',
    lead: 'Idli, sambar, rasam, poriyal, kootu, curd rice. Most of a Tamil day is steamed or boiled, so the amount of rice decides everything.',
    tips: [
      ['Idli with more sambar than chutney', '[a Idli-sambar] is about [k Idli-sambar] kcal and [p Idli-sambar] g of protein. One spoon of coconut chutney is about [u chutney] kcal; a katori of sambar is about [u sambar] kcal and brings the dal.'],
      ['Rasam costs almost nothing', 'One katori of rasam is about [u rasam] kcal. Start lunch with it.'],
      ['Usili is the clever poriyal', '[a Paruppu usili, rasam, rice] is about [k Paruppu usili, rasam, rice] kcal and [p Paruppu usili, rasam, rice] g of protein, because the vegetable is cooked with ground dal.']] },
  KL: { slug: 'kerala-diet-plan', hi: 'केरलम डाइट प्लान', adj: 'Kerala', kw: 'Kerala diet chart',
    lead: 'The home food of Keralam, as the state is officially called since August 2026: puttu and kadala, matta rice, sambar, thoran, meen curry, kanji and payar. Coconut is in nearly everything, so it helps to know what it costs.',
    tips: [
      ['Puttu needs its kadala', '[a Puttu and kadala] is about [k Puttu and kadala] kcal and [p Puttu and kadala] g of protein, and most of that protein is in the kadala.'],
      ['Kappa is a rice, not a vegetable', '[a Kappa and meen curry] is about [k Kappa and meen curry] kcal. One katori of kappa alone is about [u kappa] kcal, so it takes the place of the rice.'],
      ['Kanji and payar for a light night', '[a Kanji and payar] is about [k Kanji and payar] kcal and [p Kanji and payar] g of protein.']] },
  KA: { slug: 'karnataka-diet-plan', hi: 'कर्नाटक डाइट प्लान', adj: 'Karnataka', kw: 'Kannada diet chart',
    lead: 'Ragi mudde, jolada rotti, akki rotti, bisi bele bath, saaru and palya. From Malnad to Mangaluru the plate changes, but the arithmetic is the same.',
    tips: [
      ['One mudde is enough', 'One ragi mudde is about [u mudde] kcal. With soppu saaru, [a Ragi mudde and soppu saaru] comes to about [k Ragi mudde and soppu saaru] kcal.'],
      ['Bisi bele bath, one bowl', '[a Bisi bele bath and raita] is about [k Bisi bele bath and raita] kcal and [p Bisi bele bath and raita] g of protein.'],
      ['Kosambari between meals', '[a Kosambari] is about [k Kosambari] kcal and [p Kosambari] g of protein.']] },
  AP: { slug: 'andhra-diet-plan', hi: 'आंध्र डाइट प्लान', adj: 'Andhra', kw: 'Andhra diet chart',
    lead: 'Pappu, gongura, pulusu, pesarattu, ragi sangati. Andhra food has dal in it from breakfast on, which is exactly what a rice-heavy plate needs.',
    tips: [
      ['Pesarattu over plain dosa', '[a Pesarattu and chutney] is about [k Pesarattu and chutney] kcal and [p Pesarattu and chutney] g of protein, because it is made of moong.'],
      ['Mix pappu into less rice', '[a Gongura pappu and rice] is about [k Gongura pappu and rice] kcal and [p Gongura pappu and rice] g of protein.'],
      ['Sangati with a pulusu', '[a Ragi sangati and natu kodi pulusu] is about [k Ragi sangati and natu kodi pulusu] kcal and [p Ragi sangati and natu kodi pulusu] g of protein.']] },
  TS: { slug: 'telangana-diet-plan', hi: 'तेलंगाना डाइट प्लान', adj: 'Telangana', kw: 'Telangana diet chart',
    lead: 'Jonna rotte, pachi pulusu, sarva pindi, pappu, and biryani on the day it is made. The biryani can stay, because here it is measured.',
    tips: [
      ['Biryani, by the katori', '[a Hyderabadi biryani and raita] is about [k Hyderabadi biryani and raita] kcal and [p Hyderabadi biryani and raita] g of protein.'],
      ['Jonna rotte and pappu', '[a Jonna rotte and pappu] is about [k Jonna rotte and pappu] kcal and [p Jonna rotte and pappu] g of protein.'],
      ['Pachi pulusu is nearly free', 'One katori is about [u pachipulusu] kcal, so it fills the plate without filling the count.']] },
  OD: { slug: 'odia-diet-plan', hi: 'ओडिया डाइट प्लान', adj: 'Odia', kw: 'Odia diet chart',
    lead: 'Pakhala, dalma, santula, besara, saag. Dalma cooks dal and vegetables together, so one bowl does the work of two.',
    tips: [
      ['Dalma does two jobs', '[a Dalma and rice] is about [k Dalma and rice] kcal and [p Dalma and rice] g of protein.'],
      ['Pakhala, with something beside it', '[a Pakhala, saag, dahi] is about [k Pakhala, saag, dahi] kcal and [p Pakhala, saag, dahi] g of protein. Pakhala alone is mostly rice, so the side dish matters.'],
      ['Chhena poda, one slice', '[a Chhena poda] is about [k Chhena poda] kcal.']] },
  AS: { slug: 'assamese-diet-plan', hi: 'असमिया डाइट प्लान', adj: 'Assamese', kw: 'Assamese diet chart',
    lead: 'Masor tenga, khar, pitika, xaak and joha rice. Assamese cooking uses little oil, so the plate is already light. The bhaat is what needs measuring.',
    tips: [
      ['Tenga is made for this', '[a Masor tenga and bhaat] is about [k Masor tenga and bhaat] kcal and [p Masor tenga and bhaat] g of protein.'],
      ['Jolpan can be breakfast every day', '[a Komal saul, doi, gur] is about [k Komal saul, doi, gur] kcal, with no cooking at all.'],
      ['Pitika needs a dal next to it', '[a Aloo pitika, dal, bhaat] is about [k Aloo pitika, dal, bhaat] kcal. Without the dal most of the protein goes too.']] },
  GA: { slug: 'goan-diet-plan', hi: 'गोवा डाइट प्लान', adj: 'Goan', kw: 'Goan diet chart',
    lead: 'Fish curry rice, xacuti, khatkhate, tonak and pav. Goan curries carry coconut, which is fine once it is counted.',
    tips: [
      ['Fish curry rice, as it is', '[a Goan fish curry and rice] is about [k Goan fish curry and rice] kcal and [p Goan fish curry and rice] g of protein.'],
      ['Khatkhate on veg days', '[a Khatkhate and rice] is about [k Khatkhate and rice] kcal.'],
      ['Tonak is the everyday protein', '[a Alsande tonak and rice] is about [k Alsande tonak and rice] kcal and [p Alsande tonak and rice] g of protein.']] },
  JK: { slug: 'kashmiri-diet-plan', hi: 'कश्मीरी डाइट प्लान', adj: 'Kashmiri', kw: 'Kashmiri diet chart',
    lead: 'Haak and bate, nadru, chaman, rogan josh, kahwa. A Kashmiri home eats a lot of greens; the plan keeps them and measures the rice.',
    tips: [
      ['Kahwa is not a snack', 'One cup of kahwa is about [u kahwa] kcal. The bakery next to it is the snack.'],
      ['Rogan josh fits too', '[a Rogan josh and rice] is about [k Rogan josh and rice] kcal and [p Rogan josh and rice] g of protein.'],
      ['Chaman for vegetarians', '[a Kashmiri chaman and rice] is about [k Kashmiri chaman and rice] kcal and [p Kashmiri chaman and rice] g of protein.']] },
  UK: { slug: 'pahadi-diet-plan', hi: 'पहाड़ी डाइट प्लान', adj: 'Pahadi', h1: 'Pahadi diet plan (Kumaon and Garhwal)', kw: 'Uttarakhand diet chart',
    lead: 'Bhatt, gahat, mandua, jhangora, kafuli. Pahadi food uses pulses the rest of India has forgotten, and one of them is among the richest in protein.',
    tips: [
      ['Bhatt is a black soybean', '[a Mandua roti and bhatt ki churkani] is about [k Mandua roti and bhatt ki churkani] kcal and [p Mandua roti and bhatt ki churkani] g of protein.'],
      ['Gahat in the paratha', '[a Gahat paratha and dahi] is about [k Gahat paratha and dahi] kcal and [p Gahat paratha and dahi] g of protein.'],
      ['Mandua or wheat', 'One mandua roti is about [u mandua] kcal and one wheat roti about [u roti] kcal.']] },
  MP: { slug: 'madhya-pradesh-diet-plan', hi: 'मध्य प्रदेश डाइट प्लान', adj: 'MP', h1: 'Madhya Pradesh diet plan', kw: 'MP diet chart',
    lead: 'Poha in the morning, dal bafla on Sunday, bhutte ka kees when corn is in season. The poha can stay. The jalebi next to it is a separate decision.',
    tips: [
      ['Indori poha, one plate', '[a Indori poha] is about [k Indori poha] kcal. Two small jalebi add roughly another 200.'],
      ['Dal bafla, lightly', '[a Dal bafla (light)] is about [k Dal bafla (light)] kcal, with a little ghee instead of a dip.'],
      ['Kadhi-chawal is easy to size', '[a Kadhi-chawal] is about [k Kadhi-chawal] kcal and [p Kadhi-chawal] g of protein.']] },
};

/* a week of dishes that most Indian kitchens know, for the two pages people open for a "7-day diet chart": breakfast, lunch, snack, dinner */
exports.WEEK = {
  veg: [['Kanda poha', 'Dal, roti, sabzi, dahi', 'Roasted chana and chaas', 'Palak paneer and roti'], ['Idli-sambar', 'Rajma-chawal', 'Fruit and peanuts', 'Lauki, chana dal, roti'], ['Besan chilla and chutney', 'Rice, dal, bhindi', 'Dahi and fruit', 'Paneer bhurji and roti'],
    ['Upma and dahi', 'Lobia and rice', 'Chana chaat', 'Dal khichdi and dahi'], ['Oats, milk, banana', 'Kadhi-chawal', 'Peanut chikki and chaas', 'Paneer sabzi and roti'], ['Dosa and sambar', 'Veg pulao and raita', 'Boiled chana and lemon', 'Dal makhani and roti'], ['Methi paratha and dahi', 'Arhar dal, rice, lauki', 'Makhana and milk', 'Soya keema and roti']],
  jain: [['Moong dal chilla and chutney', 'Rice, dal, bhindi', 'Fruit and peanuts', 'Palak paneer and roti'], ['Upma and dahi', 'Rajma-chawal', 'Makhana and milk', 'Lauki, chana dal, roti'], ['Oats, milk, banana', 'Kadhi-chawal', 'Khakhra and peanuts', 'Paneer sabzi and roti'], ['Idli-sambar', 'Arhar dal, rice, lauki', 'Dahi and fruit', 'Dal khichdi and dahi']]
};

exports.REGIONS = {
  pan: { slug: 'indian-diet-plan-for-weight-loss', hi: 'वज़न घटाने का डाइट प्लान', adj: 'Indian', h1: 'Indian diet plan for weight loss', kw: 'home food, with portions in rotis and katoris',
    lead: 'You can lose weight on dal, roti, rice, dahi and sabzi. What matters is how much of each goes on the plate, so here are full days with the amounts written down.',
    tips: [
      ['Cut the roti and rice first', 'One roti is about [u roti] kcal and one katori of rice about [u rice] kcal. One roti less saves nearly as much as a katori of dal less, and the dal has nearly twice the protein.'],
      ['Put protein in every meal', 'A katori of dal has about [up dal] g, a katori of dahi about [up dahi] g, and 50 g of paneer about [qp paneerg 50] g.'],
      ['Measure the oil once', 'One spoon of ghee is about [u ghee1] kcal. Most home sabzi takes a spoon a person, and most of us have never counted.']] },
  north: { slug: 'north-indian-diet-plan', hi: 'उत्तर भारतीय डाइट प्लान', adj: 'North Indian', kw: 'paratha, rajma, saag, counted',
    lead: 'Paratha, rajma, kadhi, saag, tandoori. North Indian food is roti and dal at heart, and both are easy to count.',
    tips: [['One paratha, more dahi', '[a Paneer paratha and dahi] is about [k Paneer paratha and dahi] kcal and [p Paneer paratha and dahi] g of protein.'], ['Rajma-chawal is allowed', '[a Rajma-chawal] is about [k Rajma-chawal] kcal.'], ['Tandoori is the easy order', '[a Tandoori chicken and roti] is about [k Tandoori chicken and roti] kcal and [p Tandoori chicken and roti] g of protein.']] },
  south: { slug: 'south-indian-diet-plan', hi: 'दक्षिण भारतीय डाइट प्लान', adj: 'South Indian', kw: 'idli, sambar, rice, fish curry, counted',
    lead: 'Idli, dosa, sambar, rasam, matta rice, fish curry. Fermented, steamed and boiled food is a good start; the rice is what needs measuring.',
    tips: [['More sambar, less chutney', 'A katori of sambar is about [u sambar] kcal and brings dal with it. A spoon of coconut chutney is about [u chutney] kcal and brings fat.'], ['Pesarattu for protein', '[a Pesarattu and chutney] is about [k Pesarattu and chutney] kcal and [p Pesarattu and chutney] g of protein, the most of any vegetarian breakfast on this page.'], ['Fish curry with measured rice', '[a Mangalore fish curry and rice] is about [k Mangalore fish curry and rice] kcal and [p Mangalore fish curry and rice] g of protein.']] },
  east: { slug: 'east-indian-diet-plan', hi: 'पूर्वी भारत डाइट प्लान', adj: 'East Indian', kw: 'macher jhol, litti, dalma, counted',
    lead: 'Macher jhol, litti-chokha, dalma, dhuska, sattu. Four states, four kitchens, and rice or sattu in most of them.',
    tips: [['Fish and rice, measured', '[a Macher jhol and bhaat] is about [k Macher jhol and bhaat] kcal and [p Macher jhol and bhaat] g of protein.'], ['Dalma does two jobs', '[a Dalma and rice] is about [k Dalma and rice] kcal.'], ['Sattu travels well', '[a Sattu sharbat and banana] is about [k Sattu sharbat and banana] kcal and [p Sattu sharbat and banana] g of protein.']] },
  west: { slug: 'west-indian-diet-plan', hi: 'पश्चिमी भारत डाइट प्लान', adj: 'West Indian', kw: 'thepla, bhakri, usal, counted',
    lead: 'Thepla, dhokla, pithla bhakri, usal, khatkhate, fish curry rice. Gujarat, Maharashtra and Goa in one plan.',
    tips: [['Usal over batata', '[a Usal and bhakri] is about [k Usal and bhakri] kcal and [p Usal and bhakri] g of protein.'], ['Steamed farsan', '[a Khaman dhokla and chutney] is about [k Khaman dhokla and chutney] kcal.'], ['Bhakri or chapati', 'One jowar bhakri is about [u bhakri] kcal, one chapati about [u roti] kcal.']] },
  central: { slug: 'central-indian-diet-plan', hi: 'मध्य भारत डाइट प्लान', adj: 'Central Indian', kw: 'poha, dal bafla, fara, counted',
    lead: 'Poha, dal bafla, fara, dubki kadhi, bafauri. Madhya Pradesh and Chhattisgarh cook simply, with rice flour, corn and chana.',
    tips: [['Bafauri is the steamed pakora', '[a Bafauri] is about [k Bafauri] kcal and [p Bafauri] g of protein.'], ['One plate of poha', '[a Indori poha] is about [k Indori poha] kcal.'], ['Dubki kadhi has urad in it', '[a Dubki kadhi and rice] is about [k Dubki kadhi and rice] kcal and [p Dubki kadhi and rice] g of protein.']] },
  northeast: { slug: 'north-east-indian-diet-plan', hi: 'पूर्वोत्तर डाइट प्लान', adj: 'North-East Indian', kw: 'tenga, thukpa, galho, counted',
    lead: 'Tenga, thukpa, galho, kangshoi, jadoh, bai. Eight states that boil, steam and ferment, with very little oil.',
    tips: [['Fermented soybean is protein', '[a Kinema curry and rice] is about [k Kinema curry and rice] kcal and [p Kinema curry and rice] g of protein.'], ['Thukpa is a full meal', '[a Chicken thukpa] is about [k Chicken thukpa] kcal and [p Chicken thukpa] g of protein.'], ['Bai, bamboo shoot and greens are light', '[a Bai and rice] is about [k Bai and rice] kcal, and most of that is the rice.']] },
};

exports.RULES = {
  jain: { slug: 'jain-diet-plan', name: 'Jain diet plan', desc: 'A 7-day Jain diet chart without onion, garlic, potato or roots: full days at 2,000 kcal in rotis and katoris, and what to use instead. Free, no sign-up.', hi: 'जैन डाइट प्लान', adj: 'Jain', h1: 'Jain diet plan, without onion, garlic, potato or roots', title: '7-Day Jain Diet Plan Without Onion, Garlic or Potato', homes: ['GJ', 'RJ', 'MH'], week: 1,
    lead: 'Most diet charts say "vegetarian" and then hand you aloo and onion. This one leaves out onion, garlic, potato and every other root, along with egg, meat, brinjal, mushroom, sprouts and yeast bread, and puts something proper in their place.',
    swaps: [['Onion and garlic', 'Hing and tomato'], ['Potato', 'Raw banana'], ['Carrot, arbi and other roots', 'Lauki, turai, tomato, peas, beans'], ['Sprouted moong or matki', 'Whole lobia or moong, soaked but not sprouted'], ['Curd next to dal or besan', 'Curd in one meal, dal in another; paneer or milk instead'], ['Bread and pav', 'Roti, bhakri or thepla']],
    tips: [['Dinner before sunset', 'If your home keeps chauvihar, the message to the kitchen says "before sunset" next to dinner by itself.'], ['Curd and pulses apart', 'Many Jain homes do not serve raw curd with dal, besan or any pulse in the same meal (dwidal). The planner keeps them apart. Kadhi, where the curd is cooked, stays.'], ['Practice differs', 'Some homes also leave out green vegetables on tithi days, or eat potato but not onion. Any dish can be swapped. This plan does not cover ayambil, ekasana or other fasts; follow your own tradition, and your doctor, for those.']],
    faq: [['What can replace potato in Jain cooking?', 'Raw banana is the usual stand-in: raw banana paratha, raw banana sabzi and raw banana in undhiyu. One katori of raw banana sabzi is about [u kelasabzi] kcal here.'], ['Does the plan mix curd and dal?', 'Not in the same meal. Raw curd, raita, lassi and chaas are kept away from dal, besan, chana and soya. Cooked curd, as in kadhi, is used.']] },
  satvik: { slug: 'no-onion-no-garlic-diet-plan', name: 'No onion, no garlic plan', desc: 'No onion, no garlic diet plan for satvik homes: three full days at 1,500 kcal in rotis and katoris, and the dishes with the most protein. Free, no sign-up.', hi: 'बिना प्याज़-लहसुन डाइट प्लान', adj: 'No onion, no garlic', h1: 'No onion, no garlic diet plan', title: 'No Onion No Garlic Diet Plan: 3 Satvik Days With Portions', homes: ['UP', 'GJ', 'TN'],
    lead: 'For Vaishnav, Swaminarayan, ISKCON and other satvik homes: the same everyday food, cooked without onion and garlic, with the amounts worked out.',
    swaps: [['Onion in gravies', 'Tomato, curd, or a little ground peanut'], ['Garlic in tadka', 'Hing and ginger'], ['Onion in salad', 'Cucumber, tomato, radish'], ['Onion-tomato masala', 'Tomato, ginger and green chilli']],
    tips: [['Hing does the work', 'A pinch of hing in hot ghee gives dal the depth that garlic usually brings.'], ['Potato and other roots stay', 'This rule only leaves out onion and garlic. If your home also leaves out roots, choose Jain instead.'], ['Works with egg and non-veg too', 'Some homes, Kashmiri Pandit kitchens among them, cook meat without onion or garlic. In the planner the rule can be used with veg, egg or non-veg.']],
    faq: [['Which everyday dishes need no change at all?', 'Kadhi, idli, plain dosa, thepla, khaman, most rasam, curd rice, kheer, and most dals once the tadka is hing.'], ['Is this the same as a Jain plan?', 'No. Jain homes also leave out potato, carrot and other roots, and more. This plan only leaves out onion and garlic.']] },
  vrat: { slug: 'navratri-vrat-diet-plan', name: 'Vrat and Navratri plan', desc: 'Navratri vrat diet plan with kuttu, samak, sabudana, paneer and fruit: three full days at 1,500 kcal with estimated amounts. No wheat, rice, dal, onion or garlic.', hi: 'व्रत और नवरात्रि डाइट प्लान', adj: 'Vrat', h1: 'Vrat and Navratri diet plan', title: 'Navratri Vrat Diet Plan: Kuttu, Samak and Sabudana With Portions', homes: ['UP', 'MH', 'GJ'],
    lead: 'A fast can be the heaviest day of the week when it is sabudana vada, aloo and kheer. These are full vrat days without wheat, rice, dal, onion or garlic, with the amount of each thing.',
    swaps: [['Roti', 'Kuttu or rajgira roti'], ['Rice', 'Samak (barnyard millet, also called varai or bhagar)'], ['Dal', 'Paneer, dahi, milk, peanuts'], ['Namkeen', 'Roasted makhana'], ['Table salt', 'Sendha namak']],
    tips: [['Sabudana is almost pure starch', 'One katori of sabudana khichdi is about [u sabukhichdi] kcal with only [up sabukhichdi] g of protein. Have it once, with dahi, not at every meal.'], ['Kuttu and rajgira bring protein', 'One kuttu roti is about [u kutturoti] kcal and one rajgira roti about [u rajgiraroti] kcal, and both have more protein than samak or sabudana.'], ['Bake or roast, do not deep-fry', 'Kuttu puri, sabudana vada and aloo chips soak up oil. The same kuttu on a tawa does not.']],
    faq: [['Which foods are allowed in a Navratri vrat?', 'It depends on the home. The vrat dishes here use kuttu, samak, rajgira, sabudana, potato, sweet potato, arbi, pumpkin, lauki, raw banana, fruit, milk, dahi, paneer, peanuts, makhana, ghee and sendha namak. Samak is a small millet, not rice. Many homes also use singhara flour, and some leave out one or the other of these. Wheat, rice, dal, onion and garlic are left out.'], ['Can I fast if I have diabetes or I am pregnant?', 'Please ask your doctor first. Long gaps without food can be risky with diabetes medicines, in pregnancy and with some other conditions.'], ['Can I use it for one day, like Ekadashi or a Monday?', 'Yes. In the planner, open Today and tap "Keeping a vrat today?". Only that day changes.']] },
  halal: { slug: 'halal-indian-diet-plan', name: 'Halal Indian diet plan', desc: 'Halal Indian diet plan: three full days at 1,500 kcal with biryani, kebab, curry and fish, in rotis, katoris and grams. No pork or alcohol. Free, no sign-up.', hi: 'हलाल डाइट प्लान', adj: 'Halal', h1: 'Halal Indian diet plan', title: 'Halal Indian Diet Plan: Biryani, Kebab and Curry With Portions', homes: ['TS', 'UP', 'KL'], diet: 'nonveg',
    lead: 'Haleem, kebab, biryani, korma-style curries and fish, sized to a daily number. No dish in Diet AI uses pork or alcohol; the plan reminds the kitchen to buy halal chicken and mutton.',
    tips: [['Biryani by the katori', '[a Hyderabadi biryani and raita] is about [k Hyderabadi biryani and raita] kcal and [p Hyderabadi biryani and raita] g of protein.'], ['Haleem is a full dinner', '[a Haleem and salad] is about [k Haleem and salad] kcal and [p Haleem and salad] g of protein.'], ['The list says it too', 'On the grocery list chicken and mutton are marked halal, and the message to the kitchen says "Halal meat only".']],
    faq: [['Is there pork or alcohol in any dish?', 'No. There is no pork, beef or alcohol in any Diet AI dish.'], ['Does the plan cover Ramadan timings?', 'Not yet. The meals are breakfast, lunch, snack and dinner, and the planner does not arrange them for sehri and iftar.']] },
  vegan: { slug: 'vegan-indian-diet-plan', name: 'Vegan Indian diet plan', desc: 'Vegan Indian diet plan: three full days at 2,000 kcal without milk, curd, paneer or ghee, and where the protein comes from. Free, no sign-up.', hi: 'वीगन डाइट प्लान', adj: 'Vegan', h1: 'Vegan Indian diet plan', title: 'Vegan Indian Diet Plan: 3 Days Without Milk, Curd or Ghee', homes: ['TN', 'GJ', 'pan'],
    lead: 'A lot of Indian food is vegan the moment the ghee and dahi are changed. These days do that, and make up the protein with tofu, soya, dal and peanuts.',
    swaps: [['Ghee', 'Oil'], ['Dahi, raita, chaas', 'Soy or peanut curd'], ['Milk', 'Unsweetened soy milk'], ['Paneer', 'Tofu']],
    tips: [['Tofu for paneer', 'Tofu and paneer have similar protein for 100 g, and tofu has far fewer calories.'], ['Vitamin B12 needs a plan', 'Plant food has almost no B12. Ask your doctor about a supplement or fortified food if you eat vegan every day.'], ['Watch the hidden dairy', 'Restaurant roti, dal makhani and most gravies have butter, cream or ghee.']],
    faq: [['Where does the protein come from?', 'Dal, chana, rajma, soya, tofu, peanuts and soy milk. Each day above shows its total.'], ['Is curd rice possible without dairy?', 'Yes, with soy or peanut curd. The planner makes that change by itself.']] },
};
