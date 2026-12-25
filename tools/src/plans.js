/* What Plus costs, in rupees. worker/index.js holds the same table and is the one that decides; a test compares them.
   r: price, d: days one payment lasts (0 = for good), every: how it renews, free: days before the first charge, home: up to six people. */
var PLANS={
  me_y:{r:799,d:365,every:'yearly',free:7},me_m:{r:149,d:30,every:'monthly'},me_30:{r:199,d:30},me_ever:{r:2499,d:0},
  home_y:{r:1299,d:365,every:'yearly',free:7,home:1},home_m:{r:249,d:30,every:'monthly',home:1},home_30:{r:299,d:30,home:1},home_ever:{r:3999,d:0,home:1},
  gift_me:{r:799,d:365,gift:1},gift_home:{r:1299,d:365,gift:1,home:1}
};
if(typeof module!=='undefined'&&module.exports)module.exports=PLANS;
