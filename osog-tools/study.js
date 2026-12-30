/* ---------- languages ---------- */
T.he={title:'HEXIAN – סופרמרקט אונליין',logo:'HEXIAN',ph:'חיפוש בין 1,000 מוצרים, למשל "פסטה", "דגני בוקר"',search:'חיפוש',vegan:'פילטר טבעוני',login:'התחברות',cart:'עגלה',
 vnote:function(n){return '🌱 הפילטר הטבעוני פעיל · '+n+' מוצרים עם רכיבים מן החי מוסתרים';},vnoteOff:'כיבוי',home:'בית',cats:'קטגוריות',me:'חשבון',all:'הכול',hot:'',seeAll:'לכל המוצרים',
 items:function(n){return n+' מוצרים';},hidden:function(n){return n+' מוצרים לא טבעוניים הוסתרו';},sort:'מיון',sPop:'מומלץ',sAsc:'מחיר: מהנמוך לגבוה',sDesc:'מחיר: מהגבוה לנמוך',more:'עוד מוצרים',
 results:function(q){return 'תוצאות עבור "'+q+'"';},none:'לא נמצאו מוצרים',noneV:'הפילטר הטבעוני פעיל, ולכן ייתכן שחלק מהמוצרים מוסתרים',tagDeal:'מבצע',tagNew:'חדש',tagOrg:'אורגני',tagOwn:'מותג הבית',vb:'טבעוני',
 add:'הוספה לעגלה',added:function(n){return 'נוסף לעגלה: '+n;},ing:'רכיבים',spec:'גודל',vok:'🌱 טבעוני · הרכיבים נבדקו, ללא רכיבים מן החי',cartT:'העגלה שלך',cartEmpty:'העגלה ריקה',cartEmptyS:'אפשר להתחיל לקנות',goShop:'להתחיל לקנות',
 subtotal:'סכום ביניים',ship:'משלוח',free:'חינם',total:'סה"כ',checkout:'לתשלום',nv:'לא טבעוני',coT:'אישור הזמנה',addr:'כתובת למשלוח',addrV:'הכתובת השמורה שלך',time:'זמן משלוח',timeV:'היום, בהקדם האפשרי',
 pay:'תשלום',wx:'כרטיס אשראי',ali:'PayPal',card:'Apple Pay',demo:'זהו אתר הדגמה: לא תתבצע הזמנה אמיתית ולא יבוצע חיוב.',submit:'ביצוע הזמנה',okT:'הזמנת הדגמה נוצרה',okP:'תודה! זו רק הדגמה.',back:'המשך קנייה',demoToast:'אתר הדגמה: האפשרות אינה זמינה'};
(function(){var z=T.zh;z.title='HEXIAN 网上超市';z.logo='HEXIAN';z.ph='搜索 1000 件商品，如"意面""麦片"';z.hot='';z.addrV='您保存的地址';z.timeV='今天，尽快送达';z.wx='信用卡';z.ali='PayPal';z.card='Apple Pay';z.demo='这是演示网站：订单不会真实提交，也不会扣款。';})();
function setLang(v){if(!T[v])v='en';lang=v;try{localStorage.setItem('vf_lang',v);}catch(e){}
  document.documentElement.dir=v==='he'?'rtl':'ltr';chrome();route();if(STUDY)studyRender();}
function initLang(qs){var v=(qs.get('lang')||'').toLowerCase();if(!T[v]){try{v=localStorage.getItem('vf_lang')||'';}catch(e){v='';}}
  if(!T[v])v='en';lang=v;document.documentElement.dir=v==='he'?'rtl':'ltr';}

/* ---------- extra green "Vegan" department (category version only) ---------- */
var LABELS=false;
function inDept(p,d){return p.d===d||(p.alt&&p.alt.dept===d);}
function inSub(p,s){return p.s===s||p.alt===s;}
var PLANT={k:'plant',en:'Plant-based',zh:'植物基',he:'מבוסס צמחים',e:'🌱',hue:110,subs:[]};
PLANT.subs=[{k:'s0',en:'Dairy alternatives',zh:'乳制品替代品',he:'תחליפי חלב'},{k:'s1',en:'Meat alternatives',zh:'植物肉',he:'תחליפי בשר'}];
PLANT.subs.forEach(function(s,i){s.dept=PLANT;s.hue=110+i*13;});
PRODUCTS.forEach(function(p){if(!p.v)return;
  if(/tofu|tempeh/i.test(p.b.en)||p.d.k==='meat')p.alt=PLANT.subs[1];else if(p.d.k==='dairy'||p.s.en==='Ice Cream & Frozen Desserts')p.alt=PLANT.subs[0];});

/* ---------- study flow ---------- */
var STUDY=false;
var DEMO=false; // true only in demo.html: the vegan-filter store on its own, for screen recordings (no survey, nothing saved)
var REQUIRE_ALL=false; // true = participants must add all list items before 'Finish shopping' works
var INFO_URL='participant-information.html'; // participant information and privacy notice, opens in a new tab
var SURVEY_URL='https://survey.zohopublic.eu/zs/yjBCG6';
// Balanced allocation (study v2). The shared counter lives in a Supabase project set up with allocation/supabase_setup.sql:
// url = the project URL (https://<project>.supabase.co), key = its public anon / publishable key (never the secret or service_role key).
// While url or key is empty, each browser draws its own configuration at random, marked alloc=local in the survey link.
// If the database does not answer within 5 seconds (or answers with an error), the participant gets a random configuration at once
// (alloc=local), with no error screen.
var ALLOC={url:'',key:'',timeout:5000,tries:1,fallback:true};
var STORE_KEY='vf_study_v2',PEND_KEY='vf_study_v2_pending';
var ST={
en:{introT:"Online shopping study",
 gTag:'Quick guide · the timer is not running',gNext:'Next',gBack:'Back',gGo:'Got it',gSkip:'Skip guide',gBtn:'Guide',gBtnT:'Quick guide: how the store works (the timer stops)',gKey:'Press → for next',gKeyEnd:'Press → to continue',
 g:[['Your shopping list','For each item on your list, find one vegan product and add it to your cart.'],
  ['Search for the item','Type the item in the search box and press Enter.'],
  ['Check the ingredients','Click a product\'s picture to see its ingredients. Vegan products contain no animal ingredients: no meat, fish, dairy, eggs or honey.','This pasta contains eggs, so it is not vegan.'],
  ['Add a vegan product','Close the product and check the next one.','No animal ingredients: this pasta is vegan. Add it to your cart.']],
 intro:["You will shop in a simulated online supermarket three times, and each store works a little differently. Each time, your task is to add one vegan product for each item on a short shopping list. The whole study takes about 12–16 minutes, and you will not buy anything.",
  "We record your shopping activity (such as time, clicks and the products you choose), your survey answers and your Prolific ID, only for this research. Taking part is voluntary, and you can stop at any time.",
  "{INFO}",
  "By selecting \"I agree to participate,\" you confirm that you have read the study information and agree to take part."],

 dlistT:'<span class="vg">Vegan</span> grocery list',allVegan:'The entire supermarket is now vegan! 🌱',dgo:'Start shopping',notVd:'This item is not vegan.',allFoundD:'Everything on your list is in your cart!',dDoneT:'Woohoo! You did it!',dDoneP:'Everything in your cart is 100% vegan 💚',dDoneS:'Vegan shopping has never been this easy!',dAgain:'Shop again',
 info:'Additional information',infoS:' about payment, withdrawal and how your data are handled.',prepT:'Preparing the study…',prepP:'This takes a few seconds.',connT:'Connection problem',connP:'We couldn\'t reach the study server. Please check your internet connection and try again.',connP2:'If it still doesn\'t work, you can continue anyway.',retry:'Try again',goLocal:'Continue anyway',agree:'I agree to participate',disagree:'I do not agree',exitT:'You have chosen not to take part',exitP:'Thank you for your time. You can close this page. If you came from Prolific, please return the study there.',back:'Back',
 start:'Start',taskT:function(n){return 'Store '+n+' of 3';},
 control:'No vegan tools: check the ingredient list on each product page.',ctype:'Regular store',ctypeS:'Regular store',ftypeS:'Vegan filter',ltypeS:'Vegan labels',ktypeS:'Vegan category',ftype:'Store with a vegan filter',ltype:'Store with vegan labels',ktype:'Store with a vegan category',task:'Your task: find one vegan product for each item:',vlist:'Vegan shopping list:',slist:'Shopping list:',offL:function(){return 'This product is not on your shopping list.';},close:'Close',notV:'<b>This product is not vegan.</b> Vegan products contain no animal ingredients: no meat, dairy, eggs or honey. You can click on the items to check the ingredient list.',needAll:function(h,n){return 'Add all '+n+' items on your list to the cart first ('+h+' of '+n+' so far).';},
 filter:'When the vegan filter is on, only vegan products are displayed.',
 label:'Vegan products have a "Vegan" label under the ingredient list on the product page.',
 category:'The "Plant-based" category has vegan milk and meat alternatives.',
 listP:'Buy one vegan product for each item:',go:'Go to the store',finish:'Checkout',finishedT:'Finished!',timeUpT:'Time\'s up!',timeUpP:function(x,n){return x?'Congratulations! You found '+x+' of the '+n+' items in this store!':'Let\'s move on.';},mist:'Mistakes',
 confirm:function(h,n){return 'You haven\'t found all the items on your list yet ('+h+' of '+n+' found). Are you sure you want to check out?';},keep:'Keep shopping',fin:'Checkout',allFound:'You found all the items! Press Checkout to continue.',
 q1:'How easy was it to find the items on your list?',q1a:'Very difficult',q1b:'Very easy',
 q2:'How sure are you that everything in your cart is vegan?',q2a:'Not sure at all',q2b:'Completely sure',
 q3:'How much choice did you feel you had when looking for vegan products in this store?',q3a:'Very little choice',q3b:'A great deal of choice',
 next:'Continue',doneT:'Thank you!',doneP:'You have finished shopping. Now please answer a short survey.',doneB:'Continue to the survey',restart:'Restart',skip:'Skip store',restartQ:'Start the study again from the beginning?',
 bar:function(n){return 'Store '+n+' of 3 · Shopping list:';}},
zh:{introT:"网上购物研究",
 gTag:'使用指南 · 尚未开始计时',gNext:'下一步',gBack:'上一步',gGo:'明白了',gSkip:'跳过指南',gBtn:'指南',gBtnT:'使用指南：超市怎么用（计时暂停）',gKey:'按 → 键进入下一步',gKeyEnd:'按 → 键继续',
 g:[['你的购物清单','请为清单上的每一项找到一件纯素商品，并加入购物车。'],
  ['搜索商品','在搜索框中输入商品名称，然后按回车键。'],
  ['查看配料表','点击商品图片即可查看配料表。纯素商品不含任何动物来源的成分：没有肉、鱼、奶制品、蛋或蜂蜜。','这款意大利面含有鸡蛋，所以不是纯素的。'],
  ['加入一件纯素商品','关闭这件商品，查看下一件。','不含动物来源的成分：这款意大利面是纯素的。把它加入购物车。']],
 intro:["你将在一家模拟网上超市购物三次，每家店的功能都略有不同。每次的任务是：为简短购物清单上的每一项各选一件纯素商品加入购物车。整个研究约需 12–16 分钟，你不会进行任何真实购买。",
  "我们会记录你的购物行为（如所用时间、点击和所选商品）、问卷回答和 Prolific ID，仅用于本研究。参与完全自愿，你可以随时退出。",
  "{INFO}",
  "选择\"我同意参加\"，即表示你确认已阅读本研究的说明，并同意参加。"],

 dlistT:'<span class="vg">纯素</span>购物清单',allVegan:'整个超市现在都是纯素的！🌱',dgo:'开始购物',notVd:'这件商品不是纯素的。',allFoundD:'清单上的商品都已加入购物车！',dDoneT:'太棒了！你做到了！',dDoneP:'购物车里的商品100%纯素 💚',dDoneS:'纯素购物从来没有这么简单！',dAgain:'再逛一次',
 info:'补充信息',infoS:'：报酬、退出研究以及数据处理方式（英文）。',prepT:'正在准备研究…',prepP:'只需几秒钟。',connT:'连接出现问题',connP:'无法连接到研究服务器。请检查网络连接后重试。',connP2:'如果仍然无法连接，你也可以直接继续。',retry:'重试',goLocal:'仍然继续',agree:'我同意参加',disagree:'我不同意',exitT:'你已选择不参加',exitP:'感谢你抽出时间。你可以关闭此页面。如果你是从 Prolific 进入的，请在 Prolific 上退回（Return）本研究。',back:'返回',
 start:'开始',taskT:function(n){return '第 '+n+' 家店（共 3 家）';},
 control:'没有纯素工具：请在每件商品的详情页查看配料表。',ctype:'普通超市',ctypeS:'普通超市',ftypeS:'纯素筛选',ltypeS:'纯素标签',ktypeS:'纯素分类',ftype:'带纯素筛选的超市',ltype:'带纯素标签的超市',ktype:'带纯素分类的超市',task:'任务：为每一项找到一件纯素商品：',vlist:'纯素购物清单：',slist:'购物清单：',offL:function(){return '这件商品不在你的购物清单上。';},close:'关闭',notV:'<b>这件商品不是纯素的。</b>纯素商品不含任何动物来源的成分：不含肉、奶制品、蛋或蜂蜜。你可以点击商品查看配料表。',needAll:function(h,n){return '请先把清单上的全部 '+n+' 项加入购物车（目前 '+h+'/'+n+'）。';},
 filter:'开启纯素筛选后，只显示纯素商品。',
 label:'纯素商品的详情页上，配料表下方有"纯素"标签。',
 category:'"植物基"分类里有纯素的植物奶和植物肉。',
 listP:'请为每一项各买一件纯素商品：',go:'进入超市',finish:'结账',finishedT:'完成了！',timeUpT:'时间到！',timeUpP:function(x,n){return x?'恭喜！你在这家超市找到了'+n+'项中的'+x+'项！':'我们继续吧。';},mist:'错误',
 confirm:function(h,n){return '你还没有找到清单上的所有商品（已找到 '+n+' 项中的 '+h+' 项）。确定要结账吗？';},keep:'继续购物',fin:'结账',allFound:'你已找到所有商品！请点击"结账"继续。',
 q1:'找到清单上的商品有多容易？',q1a:'非常困难',q1b:'非常容易',
 q2:'你有多确定购物车里的所有商品都是纯素的？',q2a:'完全不确定',q2b:'完全确定',
 q3:'在这家店寻找纯素商品时，你觉得自己有多少选择？',q3a:'选择很少',q3b:'选择非常多',
 next:'继续',doneT:'谢谢！',doneP:'购物已完成。接下来请填写一份简短问卷。',doneB:'前往问卷',restart:'重新开始',skip:'跳过本店',restartQ:'要从头重新开始吗？',
 bar:function(n){return '第 '+n+'/3 家店 · 购物清单：';}},
he:{introT:"מחקר קנייה אונליין",
 gTag:'מדריך קצר · הטיימר עוד לא פועל',gNext:'הבא',gBack:'הקודם',gGo:'הבנתי',gSkip:'דילוג על המדריך',gBtn:'מדריך',gBtnT:'מדריך קצר: איך החנות עובדת (הטיימר נעצר)',gKey:'הקישו ← לשלב הבא',gKeyEnd:'הקישו ← כדי להמשיך',
 g:[['רשימת הקניות שלכם','לכל פריט ברשימה, מצאו מוצר טבעוני אחד והוסיפו אותו לעגלה.'],
  ['חפשו את הפריט','הקלידו את הפריט בתיבת החיפוש והקישו Enter.'],
  ['בדקו את הרכיבים','לחצו על התמונה של מוצר כדי לראות את הרכיבים שלו. מוצרים טבעוניים אינם מכילים רכיבים מן החי: בלי בשר, דגים, מוצרי חלב, ביצים או דבש.','הפסטה הזו מכילה ביצים, ולכן היא לא טבעונית.'],
  ['הוסיפו מוצר טבעוני','סגרו את המוצר ובדקו את הבא.','אין רכיבים מן החי: הפסטה הזו טבעונית. הוסיפו אותה לעגלה.']],
 intro:["תעשו קניות בסופרמרקט אונליין מדומה שלוש פעמים, ובכל פעם החנות תעבוד קצת אחרת. בכל פעם המשימה היא להוסיף לעגלה מוצר טבעוני אחד לכל פריט ברשימת קניות קצרה. המחקר כולו נמשך כ-12–16 דקות, ולא תבצעו רכישה אמיתית.",
  "נתעד את פעילות הקנייה שלכם (כמו זמן, לחיצות והמוצרים שבחרתם), את התשובות לשאלון ואת מזהה ה-Prolific שלכם, לצורך המחקר הזה בלבד. ההשתתפות היא מרצון, ואפשר להפסיק בכל שלב.",
  "{INFO}",
  "בבחירה ב\"אני מסכים/ה להשתתף\" אתם מאשרים שקראתם את המידע על המחקר ומסכימים להשתתף בו."],

 dlistT:'רשימת קניות <span class="vg">טבעונית</span>',allVegan:'כל הסופרמרקט טבעוני עכשיו! 🌱',dgo:'להתחיל לקנות',notVd:'המוצר הזה אינו טבעוני.',allFoundD:'כל הפריטים מהרשימה בעגלה!',dDoneT:'יש! הצלחתם!',dDoneP:'כל מה שבעגלה טבעוני ב-100% 💚',dDoneS:'קנייה טבעונית מעולם לא הייתה קלה כל כך!',dAgain:'לקנות שוב',
 info:'מידע נוסף',infoS:' על התשלום, הפרישה מהמחקר ואופן הטיפול בנתונים (באנגלית).',prepT:'מכינים את המחקר…',prepP:'זה ייקח כמה שניות.',connT:'בעיית חיבור',connP:'לא הצלחנו להתחבר לשרת המחקר. בדקו את החיבור לאינטרנט ונסו שוב.',connP2:'אם זה עדיין לא עובד, אפשר להמשיך בכל זאת.',retry:'נסו שוב',goLocal:'להמשיך בכל זאת',agree:'אני מסכים/ה להשתתף',disagree:'אני לא מסכים/ה',exitT:'בחרתם לא להשתתף',exitP:'תודה על הזמן שהקדשתם. אפשר לסגור את הדף. אם הגעתם מ-Prolific, אנא החזירו (Return) את המחקר שם.',back:'חזרה',
 start:'התחלה',taskT:function(n){return 'חנות '+n+' מתוך 3';},
 control:'אין כלים טבעוניים: בדקו את רשימת הרכיבים בעמוד של כל מוצר.',ctype:'חנות רגילה',ctypeS:'חנות רגילה',ftypeS:'פילטר טבעוני',ltypeS:'תוויות טבעוני',ktypeS:'קטגוריה טבעונית',ftype:'חנות עם פילטר טבעוני',ltype:'חנות עם תוויות טבעוני',ktype:'חנות עם קטגוריה טבעונית',task:'המשימה: מצאו מוצר טבעוני אחד לכל פריט:',vlist:'רשימת קניות טבעונית:',slist:'רשימת קניות:',offL:function(){return 'המוצר הזה לא נמצא ברשימת הקניות.';},close:'סגירה',notV:'<b>המוצר הזה אינו טבעוני.</b> מוצרים טבעוניים אינם מכילים רכיבים מן החי: לא בשר, מוצרי חלב, ביצים או דבש. אפשר ללחוץ על המוצרים כדי לבדוק את רשימת הרכיבים.',needAll:function(h,n){return 'הוסיפו קודם לעגלה את כל '+n+' הפריטים ברשימה (עד כה '+h+' מתוך '+n+').';},
 filter:'כשהפילטר הטבעוני מופעל, מוצגים רק מוצרים טבעוניים.',
 label:'למוצרים טבעוניים יש תווית "טבעוני" מתחת לרשימת הרכיבים בעמוד המוצר.',
 category:'בקטגוריית "מבוסס צמחים" יש תחליפי חלב ובשר טבעוניים.',
 listP:'קנו מוצר טבעוני אחד לכל פריט:',go:'כניסה לחנות',finish:'לקופה',finishedT:'סיימתם!',timeUpT:'הזמן נגמר!',timeUpP:function(x,n){return x?'כל הכבוד! מצאתם '+x+' מתוך '+n+' הפריטים בחנות הזו!':'ממשיכים הלאה.';},mist:'טעויות',
 confirm:function(h,n){return 'עדיין לא מצאתם את כל הפריטים ברשימה (נמצאו '+h+' מתוך '+n+'). אתם בטוחים שאתם רוצים לעבור לקופה?';},keep:'המשך קנייה',fin:'לקופה',allFound:'מצאתם את כל הפריטים! לחצו על "לקופה" כדי להמשיך.',
 q1:'עד כמה היה קל למצוא את הפריטים ברשימה?',q1a:'קשה מאוד',q1b:'קל מאוד',
 q2:'עד כמה אתם בטוחים שכל המוצרים בעגלה טבעוניים?',q2a:'בכלל לא בטוח/ה',q2b:'בטוח/ה לגמרי',
 q3:'כמה אפשרויות בחירה הרגשתם שיש לכם כשחיפשתם מוצרים טבעוניים בחנות הזו?',q3a:'מעט מאוד אפשרויות',q3b:'הרבה מאוד אפשרויות',
 next:'המשך',doneT:'תודה!',doneP:'סיימתם את הקניות. עכשיו נשמח שתענו על שאלון קצר.',doneB:'מעבר לשאלון',restart:'התחלה מחדש',skip:'דילוג על החנות',restartQ:'להתחיל את המחקר מחדש מההתחלה?',
 bar:function(n){return 'חנות '+n+'/3 · רשימת קניות:';}}};
function st(k){var v=ST[lang][k];return v===undefined?ST.en[k]:v;}
function secIs(p,n){return p.s.en===n;}
var ITEMS={
 milk:{en:'<b>Vegan</b> milk',zh:'<b>纯素</b>牛奶',he:'חלב <b>טבעוני</b>',m:function(p){return secIs(p,'Milk')&&!/chocolate/i.test(p.b.en);}}, // chocolate milk is its own item
 chocmilk:{en:'<b>Vegan</b> chocolate milk',zh:'<b>纯素</b>巧克力牛奶',he:'שוקו <b>טבעוני</b>',m:function(p){return secIs(p,'Milk')&&/chocolate/i.test(p.b.en);}},
 sausages:{en:'<b>Vegan</b> sausage',zh:'<b>纯素</b>香肠',he:'נקניק <b>טבעוני</b>',m:function(p){return secIs(p,'Sausages, Burgers & Deli')&&/sausage|dog|frank|link|brat|chorizo|kielbasa|andouille|wiener/i.test(p.b.en);}},
 bread:{en:'<b>Vegan</b> bread',zh:'<b>纯素</b>面包',he:'לחם <b>טבעוני</b>',m:function(p){return secIs(p,'Bread');}},
 chocolate:{en:'<b>Vegan</b> chocolate',zh:'<b>纯素</b>巧克力',he:'שוקולד <b>טבעוני</b>',m:function(p){return (secIs(p,'Candy, Gum & Mints')||secIs(p,'Baking'))&&/chocolate|cacao/i.test(p.b.en)&&!/\bmix\b|frosting|icing|syrup|pudding|\bcake|brownie|cookie|sprinkles/i.test(p.b.en);}},
 yogurt:{en:'<b>Vegan</b> yogurt',zh:'<b>纯素</b>酸奶',he:'יוגורט <b>טבעוני</b>',m:function(p){return secIs(p,'Yogurt');}},
 burgers:{en:'<b>Vegan</b> burger',zh:'<b>纯素</b>汉堡肉饼',he:'המבורגר <b>טבעוני</b>',m:function(p){return p.d.k==='meat'&&/burger|patt(y|ies)/i.test(p.b.en)&&!/sausage|limburger|marburger|\bmac\b/i.test(p.b.en);}},
 icecream:{en:'<b>Vegan</b> ice cream',zh:'<b>纯素</b>冰淇淋',he:'גלידה <b>טבעונית</b>',m:function(p){return secIs(p,'Ice Cream & Frozen Desserts')&&(/ice cream|frozen dessert|gelato/i.test(p.b.en)||!/\bpies?\b|crusts?\b|cobbler|cookie dough|whipped|topping|cakes?\b/i.test(p.b.en));}},
 carrots:{en:'Carrots',zh:'胡萝卜',he:'גזר',m:function(p){return p.d.k==='produce'&&/\bcarrots?\b/i.test(p.b.en);}},
 potatoes:{en:'Potatoes',zh:'土豆',he:'תפוחי אדמה',m:function(p){return p.d.k==='produce'&&/\bpotato(es)?\b/i.test(p.b.en);}},
 cookies:{en:'<b>Vegan</b> cookies',zh:'<b>纯素</b>曲奇饼干',he:'עוגיות <b>טבעוניות</b>',m:function(p){return secIs(p,'Cookies');}},
 cereal:{en:'<b>Vegan</b> cereal',zh:'<b>纯素</b>麦片',he:'דגני בוקר <b>טבעוניים</b>',m:function(p){return secIs(p,'Breakfast & Cereal')&&!/pancake|waffle|flapjack|syrup/i.test(p.b.en);}},
 creamer:{en:'<b>Vegan</b> creamer',zh:'<b>纯素</b>奶精',he:'מלבין <b>טבעוני</b>',m:function(p){return /creamer/i.test(p.b.en);}},
 bacon:{en:'<b>Vegan</b> bacon',zh:'<b>纯素</b>培根',he:'בייקון <b>טבעוני</b>',m:function(p){return /bacon/i.test(p.b.en);}},
 crackers:{en:'<b>Vegan</b> crackers',zh:'<b>纯素</b>咸饼干',he:'קרקרים <b>טבעוניים</b>',m:function(p){return secIs(p,'Crackers');}},
 pasta:{en:'<b>Vegan</b> pasta',zh:'<b>纯素</b>意大利面',he:'פסטה <b>טבעונית</b>',m:function(p){return secIs(p,'Pasta');}}, // the guide's practice item only
 bars:{en:'<b>Vegan</b> granola bar',zh:'<b>纯素</b>燕麦棒',he:'חטיף גרנולה <b>טבעוני</b>',m:function(p){return secIs(p,'Bars');}}};
var NSYN={en:{icecream:["frozen dessert"],sausages:["hot dog","frank"],bars:["nut butter bar","snack bar"]},
 he:{milk:["משקה שקדים","משקה סויה","משקה שיבולת","משקה אורז","משקה קוקוס","משקה קשיו","משקה קנבוס"],icecream:["קינוח קפוא"],crackers:["קרקרי"],bread:["פיתה","פיתות"],cereal:["גרנולה","דייסה"],bars:["חטיפי גרנולה","חטיפי דגנים","חטיף דגנים","חטיפי חלבון","חטיף חלבון"]},
 zh:{milk:["豆奶","杏仁奶","燕麦奶","椰奶","米奶","腰果奶","大麻籽奶"],chocmilk:["巧克力豆奶","巧克力杏仁奶","巧克力椰奶","巧克力大麻籽奶","巧克力牛奶饮品"],icecream:["冷冻甜点","雪糕"],sausages:["热狗","肉肠"],bread:["皮塔饼"],cereal:["谷物","燕麦"],bars:["格兰诺拉棒","谷物棒"]}};
var TERMS={"milk": {"en": "milk", "zh": "牛奶", "he": "חלב"}, "sausages": {"en": "sausage", "zh": "香肠", "he": "נקניק"}, "bread": {"en": "bread", "zh": "面包", "he": "לחם"}, "chocolate": {"en": "chocolate", "zh": "巧克力", "he": "שוקולד"}, "yogurt": {"en": "yogurt", "zh": "酸奶", "he": "יוגורט"}, "burgers": {"en": "burger", "zh": "汉堡", "he": "המבורגר"}, "cookies": {"en": "cookie", "zh": "曲奇", "he": "עוגיות"}, "cereal": {"en": "cereal", "zh": "麦片", "he": "דגני בוקר"}, "creamer": {"en": "creamer", "zh": "奶精", "he": "מלבין"}, "bacon": {"en": "bacon", "zh": "培根", "he": "בייקון"}, "crackers": {"en": "cracker", "zh": "饼干", "he": "קרקרים"}, "bars": {"en": "granola bar", "zh": "燕麦棒", "he": "חטיף גרנולה"}, "icecream": {"en": "ice cream", "zh": "冰淇淋", "he": "גלידה"}, "chocmilk": {"en": "chocolate milk", "zh": "巧克力牛奶", "he": "שוקו"}};
var LISTS=[['milk','sausages','bread','chocolate'],['burgers','yogurt','cookies','cereal'],['icecream','chocmilk','crackers','bars'],
  ['bread','cookies','burgers']]; // LISTS[3]: the demo list (demo.html)
TERMS.carrots={en:'carrot',zh:'胡萝卜',he:'גזר'};TERMS.potatoes={en:'potato',zh:'土豆',he:'תפוחי אדמה'};
var TYPE={control:'ctype',filter:'ftype',label:'ltype',category:'ktype'};
var VK={control:'c',filter:'f',label:'a',category:'a'};
var SS=null,TASK=null,AUTO=null,TEST=false;
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=a[i];a[i]=a[j];a[j]=x;}return a;}
function ssave(){if(DEMO)return;try{localStorage.setItem(STORE_KEY,JSON.stringify(SS));}catch(e){}}
/* ---------- balanced allocation (v2) ---------- */
var ALJOB=null,ALST=null; // the pending allocation, and the screen shown until a configuration is held
// live = a real Prolific participant; test = everything else (test=1, reset=1, group=..., or no Prolific ID)
function allocPool(qs,PF){if(qs.get('test')==='1'||qs.get('reset')==='1'||qs.get('group'))return 'test';return /^[0-9a-f]{24}$/i.test(PF.PROLIFIC_PID||'')?'live':'test';}
function sha256hex(s){return crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)).then(function(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2);}).join('');});}
function isPerm(s,sorted){s=String(s);return s.length===3&&s.split('').sort().join('')===sorted;}
function allocCall(tok,pool,fn){fn=fn||'vf_allocate';
  var ctl=window.AbortController?new AbortController():null,timer=setTimeout(function(){if(ctl)ctl.abort();},ALLOC.timeout);
  var h={'Content-Type':'application/json','apikey':ALLOC.key};if(/^eyJ/.test(ALLOC.key))h.Authorization='Bearer '+ALLOC.key;
  return fetch(ALLOC.url.replace(/\/+$/,'')+'/rest/v1/rpc/'+fn,{method:'POST',headers:h,body:JSON.stringify({p_token:tok,p_pool:pool}),cache:'no-store',credentials:'omit',signal:ctl?ctl.signal:undefined})
    .then(function(r){clearTimeout(timer);if(!r.ok){var e=new Error('HTTP '+r.status);e.status=r.status;throw e;}return r.json();},function(e){clearTimeout(timer);throw e;})
    .then(function(d){if(fn!=='vf_allocate')return d;if(!d||(d.group!=='A'&&d.group!=='B')||!isPerm(d.store_order,'acf')||!isPerm(d.list_order,'123')||!(d.seq>=1))throw new Error('unexpected reply');return d;});
}
// network errors, time-outs, 408, 429 and 5xx are retried with growing pauses; other errors are not
function allocTry(hash,pool,n){return allocCall(hash,pool).catch(function(e){var again=!e.status||e.status>=500||e.status===429||e.status===408;if(!again||n+1>=ALLOC.tries)throw e;return new Promise(function(ok){setTimeout(ok,700*Math.pow(2,n));}).then(function(){return allocTry(hash,pool,n+1);});});}
function allocRun(){
  var job=ALJOB;ALST={phase:'wait',fails:ALST?ALST.fails:0};studyRender();
  allocTry(job.tok,job.pool,0).then(function(d){
    if(SS)return;
    newSS(job.id,d,{mode:job.pool,seq:d.seq,block:d.block,slot:d.slot,config:d.config,returning:!!d.returning,tok:job.tok});beginStudy(job.PF);
  },function(err){if(SS)return;allocLocal('connection');}); // no answer: straight to a random configuration
}
function allocLocal(reason){
  var job=ALJOB,g=job.forced||(Math.random()<0.5?'A':'B');
  newSS(job.id,{group:g,store_order:shuffle(['c','f','a']).join(''),list_order:shuffle(['1','2','3']).join('')},{mode:'local',reason:reason,pool:job.pool});
  beginStudy(job.PF);
}
// finished check: the database slot of this session is marked finished at the end of the third store.
// A slot not finished within 40 minutes is cleared in the database and given to the next participant.
function allocFinish(){var al=SS&&SS.alloc;if(!al||!al.tok||al.fin||al.mode==='local'||!ALLOC.url||!ALLOC.key||!window.fetch)return;
  if(SS.phase!=='done'&&SS.phase!=='survey')return;
  allocCall(al.tok,al.mode,'vf_finish').then(function(d){if(SS&&SS.alloc===al){al.fin=d&&d.finished?1:-1;ssave();}},function(){});}
function newSS(id,c,info){
  var alt=c.group==='A'?'label':'category',map={c:'control',f:'filter',a:alt};
  SS={pid:id,group:c.group,alt:alt,order:String(c.store_order).split('').map(function(x){return map[x];}),lists:String(c.list_order).split('').map(function(x){return +x-1;}),step:0,phase:'intro',res:{},t0:Date.now(),alloc:info};
  ALST=null;ssave();try{localStorage.removeItem(PEND_KEY);}catch(e){}
}
function beginStudy(PF){
  if(!SS.sid&&window.crypto&&crypto.getRandomValues)SS.sid=uuid4(); // random ID of this session, for the backup
  setTimeout(bkFlush,1500); // records from an earlier visit that could not be sent yet
  setTimeout(allocFinish,1000); // finished check not yet confirmed (e.g. the connection dropped at the end)
  if(!SS.cfg)SS.cfg={lc:CFG.listClick?1:0,gd:CFG.guide?1:0};for(var ck in CFGQ)SS.cfg[ck]=CFGQ[ck]; // settings: see cfgApply
  SS.prolific=SS.prolific||{};Object.keys(PF).forEach(function(k){SS.prolific[k]=PF[k];});
  if(PRE){if(SS.phase==='intro')SS.phase=PRE.agreed?'brief':PRE.v;PRE=null;}ssave();
  if(SS.phase==='guide'){delete SS.gRet;SS.phase='brief';} // a reload during the guide: like a reload during a store, back to the store's start screen
  if(SS.phase==='task'||SS.phase==='q'||SS.phase==='confirm')SS.phase='brief';
  applyVersion(curVer());
  studyRender();
}
// the consent screen (intro) and the "I do not agree" screen: shown at once on the first visit, while the settings and the
// allocation load in the background (PRE); the same screens once the session exists
function introHtml(ph){var langSel=langSelHtml();
  if(ph==='exit')return langSel+'<h2>'+st('exitT')+'</h2><p>'+st('exitP')+'</p><button class="cta ghost" data-act="sgo" data-to="intro">'+st('back')+'</button>';
  return langSel+'<h2>'+st('introT')+'</h2>'+st('intro').map(function(x){if(x==='{INFO}')return INFO_URL?'<p><a href="'+INFO_URL+'" target="_blank" rel="noopener">'+st('info')+'</a>'+st('infoS')+'</p>':'';if(x.slice(0,3)==='## ')return '<h3>'+x.slice(3)+'</h3>';return '<p>'+x+'</p>';}).join('')+'<div class="row2"><button class="cta ghost" data-act="sgo" data-to="exit">'+st('disagree')+'</button><button class="cta" data-act="sgo" data-to="brief">'+st('agree')+'</button></div>';}
var PRE=null; // before the session exists: {v:'intro'|'exit', agreed:0/1}
function langSelHtml(){return '<div class="lang"><select class="langsel" onchange="setLang(this.value)">'+[['en','English'],['zh','中文'],['he','עברית']].map(function(o){return '<option value="'+o[0]+'"'+(lang===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></div>';}
function allocRender(){
  var box=$('#study'),bar=$('#taskbar'),h;
  bar.classList.remove('show');bar.innerHTML='';document.documentElement.classList.remove('intask','inshop');
  var rb=document.getElementById('restartBtn');if(rb)rb.style.display='none';
  if(PRE&&(!PRE.agreed||!PRE.slow)&&(!ALST||ALST.phase==='wait'))h=introHtml(PRE.v); // after "I agree" the consent screen stays up to 0.6 s while the order arrives
  else if(!ALST||ALST.phase==='wait')h=langSelHtml()+'<h2>'+st('prepT')+'</h2><div class="spinner" role="status" aria-label="'+st('prepT')+'"></div><p>'+st('prepP')+'</p>';
  else{var more=ALLOC.fallback&&ALST.fails>=2;
    h=langSelHtml()+'<h2>'+st('connT')+'</h2><p>'+st('connP')+'</p>'+(more?'<p>'+st('connP2')+'</p>':'')+'<div class="row2">'+(more?'<button class="cta ghost" data-act="alocal">'+st('goLocal')+'</button>':'')+'<button class="cta" data-act="aretry">'+st('retry')+'</button></div>';}
  var was=box.classList.contains('show'),cur=box.querySelector('.sbox');if(was&&cur&&cur._h===h)return; // the same screen: left as it is
  box.innerHTML='<div class="sbox'+(was?' swap':'')+'">'+h+'</div>';box.firstChild._h=h;
  if(!was)requestAnimationFrame(function(){requestAnimationFrame(function(){box.classList.add('show');});});
}
document.addEventListener('click',function(e){
  if(!STUDY||SS)return;var el=e.target.closest('[data-act]');if(!el)return;
  if(el.dataset.act==='sgo'&&PRE){e.stopImmediatePropagation();var to=el.dataset.to;if(to==='brief'){if(PRE.agreed)return;PRE.agreed=1;setTimeout(function(){if(PRE){PRE.slow=1;allocRender();}},600);if(ALJOB&&ALJOB.hold)allocGo();}else PRE.v=to;allocRender();return;}
  if(el.dataset.act==='aretry'){e.stopImmediatePropagation();allocRun();}
  else if(el.dataset.act==='alocal'){e.stopImmediatePropagation();allocLocal('connection');}
},true);
function curVer(){return SS.order[SS.step];}
function curList(){return SS.phase==='guide'&&!DEMO?GLIST:LISTS[SS.lists[SS.step]];} // the guide has its own practice list
function covered(onlyVegan){var l=curList();return l.filter(function(k){for(var id in cart){var p=PRODUCTS[id];if(ITEMS[k].m(p)&&(!onlyVegan||p.v))return true;}return false;});}
function applyVersion(v){
  document.documentElement.classList.toggle('nofilter',v!=='filter');
  LABELS=v==='label';
  var i=DEPTS.indexOf(PLANT);if(v==='category'&&i<0){var di=DEPTS.findIndex(function(d){return d.k==='dairy';});DEPTS.splice(di<0?DEPTS.length:di+1,0,PLANT);}if(v!=='category'&&i>=0)DEPTS.splice(i,1);
  vegan=false;document.documentElement.classList.remove('vg');cart={};badge();closeAll();
  chrome();if(location.hash&&location.hash!=='#/')location.hash='#/';else route();
}
function studyInit(qs){
  if(DEMO)return demoInit(qs);
  document.documentElement.classList.add('instudy');
  TEST=qs.get('test')==='1';document.documentElement.classList.toggle('stest',TEST);
  if(qs.get('reset')==='1'){try{localStorage.removeItem(STORE_KEY);localStorage.removeItem(PEND_KEY);}catch(e){}}
  try{SS=JSON.parse(localStorage.getItem(STORE_KEY)||'null');}catch(e){SS=null;}
  var PF={};['PROLIFIC_PID','STUDY_ID','SESSION_ID'].forEach(function(k){var v=qs.get(k);if(v)PF[k]=v;});
  if(SS&&PF.PROLIFIC_PID&&SS.prolific&&SS.prolific.PROLIFIC_PID&&SS.prolific.PROLIFIC_PID!==PF.PROLIFIC_PID)SS=null; // another Prolific participant on this device: start fresh
  if(SS&&(!SS.alloc||!SS.order))SS=null;
  if(SS)return beginStudy(PF); // refresh or return on this device: same configuration, no new allocation
  // one participant ID: Prolific's, else ?pid= from the link, else one generated for this browser (starts with 'gen_')
  var pend=null;try{pend=JSON.parse(localStorage.getItem(PEND_KEY)||'null');}catch(e){}
  var id=PF.PROLIFIC_PID||qs.get('pid')||qs.get('id')||(pend&&pend.id)||('gen_'+Date.now().toString(36)+Math.random().toString(36).slice(2,8));
  try{localStorage.setItem(PEND_KEY,JSON.stringify({id:id}));}catch(e){}
  var g=(qs.get('group')||'').toUpperCase();
  ALJOB={id:id,pool:allocPool(qs,PF),PF:PF,forced:(g==='A'||g==='B')?g:''};
  applyVersion('control'); // the plain store behind the start screen
  if(ALJOB.forced)return allocLocal('forced-group');
  if(!ALLOC.url||!ALLOC.key)return allocLocal('not-set-up');
  if(!(window.crypto&&crypto.getRandomValues&&window.fetch))return allocLocal('old-browser');
  ALJOB.tok=(pend&&pend.tok)||'';
  if(!PRE)PRE={v:'intro',agreed:0};
  if(!PRE.agreed){ALJOB.hold=1;ALST={phase:'wait',fails:0};document.documentElement.classList.add('instudy');allocRender();return;} // wait for "I agree"
  allocGo();
}
function allocGo(){var job=ALJOB;job.hold=0;
  if(!job.tok){job.tok=uuid4();try{localStorage.setItem(PEND_KEY,JSON.stringify({id:job.id,tok:job.tok}));}catch(e){}}
  allocRun();
}
// ---------- settings from the mod page (mod.html saves config.json next to study.html) ----------
// listClick: the items of the shopping list in the task bar are buttons that search for the item; guide: the quick guide before
// the first store; survey: the follow-up survey link. listClick and guide are saved with the session when it starts, so a participant
// keeps them if they are changed later; the survey link is read on every page load. In a link, ?listclick=0/1 and ?guide=0/1 override
// config.json (handy for testing, or for a separate Prolific study with other settings). Without config.json the defaults below apply.
var CFG={listClick:false,guide:true,survey:SURVEY_URL},CFGQ={};
function cfgApply(c){if(!c||typeof c!=='object')return;if(typeof c.listClick==='boolean')CFG.listClick=c.listClick;if(typeof c.guide==='boolean')CFG.guide=c.guide;
  if(typeof c.survey==='string'&&/^https:\/\/[^\s"'<>]+$/i.test(c.survey.trim()))SURVEY_URL=CFG.survey=c.survey.trim();
  // the study database (allocation and backup): its URL and PUBLIC key. A secret key is ignored.
  if(c.db&&typeof c.db==='object'){var du=String(c.db.url||'').trim().replace(/\/+$/,'').replace(/\/rest\/v1$/i,''),dk=String(c.db.key||'').trim();
    if(/^(https:\/\/[a-z0-9.-]+|http:\/\/(127\.0\.0\.1|localhost))(:\d+)?\/?$/i.test(du)&&/^[A-Za-z0-9._-]{12,}$/.test(dk)&&!dbSecretKey(dk)){ALLOC.url=du;ALLOC.key=dk;}}}
function dbSecretKey(k){if(/^sb_secret_/i.test(k))return true;if(!/^eyJ/.test(k))return false;
  try{var p=k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');while(p.length%4)p+='=';return JSON.parse(atob(p)).role!=='anon';}catch(e){return true;}}
var _studyInit=studyInit;studyInit=function(qs){if(DEMO)return _studyInit(qs);
  ['listclick','guide'].forEach(function(k){var v=qs.get(k);if(v==='0'||v==='1')CFGQ[k==='guide'?'gd':'lc']=+v;});
  var slow,cap,go=function(){if(go.done)return;go.done=1;clearTimeout(slow);clearTimeout(cap);_studyInit(qs);};
  if(!window.fetch||location.protocol==='file:')return go();
  var fresh=qs.get('reset')==='1';if(!fresh)try{fresh=!localStorage.getItem(STORE_KEY);}catch(e){fresh=true;}
  if(fresh){PRE={v:'intro',agreed:0};document.documentElement.classList.add('instudy');ALST={phase:'wait',fails:0};allocRender();}
  else slow=setTimeout(function(){if(!SS){document.documentElement.classList.add('instudy');ALST={phase:'wait',fails:0};allocRender();}},600);
  cap=setTimeout(go,5000);
  fetch('config.json?v='+Date.now(),{cache:'no-store',credentials:'omit'}).then(function(r){return r.ok?r.json():null;}).then(cfgApply,function(){}).then(go,go);};
// demo.html: the vegan-filter store on its own, starting at the grocery list; every load starts afresh
// demo only: small easter eggs for the video (269 g bread, $6.70 / $2.69, 42 results, 80,000 reviews, a waving cow)
function demoEggs(){
  PRODUCTS.forEach(function(p){if(!p)return;if(p.oid===493){p.size='269 g';p.price=6.70;}if(p.oid===14119)p.price=2.69;});
  var it=T.en.items,hd=T.en.hidden,isB=function(){return /^#\/s\/bread$/.test(location.hash);};
  T.en.items=function(n){return it(isB()&&n===35?42:n);};T.en.hidden=function(n){return hd(isB()&&n===29?36:n);};}
function demoCow(){var c=document.getElementById('dcow');if(!c){c=document.createElement('div');c.id='dcow';c.setAttribute('aria-hidden','true');c.innerHTML='<span>🐮</span><i>👋</i>';document.body.appendChild(c);}
  c.classList.remove('show');void c.offsetWidth;c.classList.add('show');}
function demoInit(qs){
  demoEggs();
  NSYN.zh.cookies=[]; // demo: the 5 vegan cookies are all named 曲奇, so 饼干 (crackers, baking mixes) is not needed
  document.documentElement.classList.add('instudy','demo');
  AUTOQ=qs.get('auto')==='1';AP.speed=Math.max(0.25,Math.min(4,parseFloat(qs.get('speed'))||1));
  var dl=parseFloat(qs.get('delay'));if(AUTOQ&&dl>=0)setTimeout(apRun,dl*1000);
  SS={pid:'demo',group:'A',alt:'label',order:['filter'],lists:[3],step:0,phase:'intro',res:{},t0:Date.now(),alloc:{mode:'demo'}};
  applyVersion('filter');
  studyRender();
}
function taskBarHtml(){var got=covered(false);
  return '<div class="wrap tb"><div class="tb1">'+(SS.phase==='guide'?'<span class="tbs">'+st('gTag')+'</span>':'<span class="tbs"><span class="tbsl">'+st('taskT')(SS.step+1)+'</span><span class="tbss">'+(SS.step+1)+'/3</span></span><span class="tbx"><b><span class="tbtl">'+st(TYPE[curVer()])+'</span><span class="tbts">'+st(TYPE[curVer()]+'S')+'</span></b><span class="tbd"> - '+st(curVer())+'</span></span>')+STATS()+'</div><div class="tb2"><span class="tbl"><span class="tbll">'+st('vlist')+'</span><span class="tbls">'+st('slist')+'</span></span>'+curList().map(function(k){var ok=got.indexOf(k)>=0,tg=SS.phase==='task'&&SS.cfg&&SS.cfg.lc?'button':'span';return '<'+tg+' class="ti'+(ok?' ok':'')+'"'+(tg==='button'?' data-act="slist"':'')+' data-k="'+k+'">'+(ok?'✓ ':'')+L(ITEMS[k])+'</'+tg+'>';}).join('')+STATS()+'</div></div>';}
function studyRender(){
  if(!SS)return allocRender();
  var box=$('#study'),bar=$('#taskbar'),h='';var rt=document.getElementById('restartT');if(rt)rt.textContent=st('skip');var rb=document.getElementById('restartBtn');if(rb)rb.style.display=(TEST&&SS.phase!=='intro'&&SS.phase!=='done')?'':'none';var ft=document.getElementById('finishT');if(ft)ft.textContent=st('finish');var fs=document.getElementById('finishS');if(fs)fs.textContent=st('fin');document.querySelectorAll('.finS2').forEach(function(e){e.textContent=st('fin');});var pre=!DEMO&&(SS.phase==='intro'||SS.phase==='exit');tbMin();document.documentElement.classList.toggle('intask',!pre);document.documentElement.classList.toggle('inshop',SS.phase==='task');
  if(DEMO){var gotD=covered(false); // demo: the shopping list only, no store name, timer or mistakes
    bar.innerHTML='<div class="wrap tb"><div class="tb2"><span class="tbl"><span class="tbls dls">'+st('slist')+'</span></span>'+curList().map(function(k){var ok=gotD.indexOf(k)>=0;return '<button class="ti'+(ok?' ok':'')+'" data-act="slist" data-k="'+k+'">'+(ok?'✓ ':(DICON[k]?'<span class="dico">'+DICON[k]+'</span> ':''))+L(ITEMS[k])+'</button>';}).join('')+'</div></div>';
    bar.classList.add('show');if(SS.phase==='task'){box.classList.remove('show');return;}}
  else if(pre){bar.classList.remove('show');bar.innerHTML='';} // consent screens: no task bar yet (as before the session exists)
  else{
    bar.innerHTML=taskBarHtml();
    bar.classList.add('show');if(SS.phase==='task'){box.classList.remove('show');return;}
    if(SS.phase==='guide'){box.classList.remove('show');gShow();return;}}
  if(G.on)gEnd(true);
  var langSel=langSelHtml();
  if(DEMO&&SS.phase==='intro')h='<div class="paper"><span class="tape"></span><h2 class="hand">'+st('dlistT')+'</h2><ul class="dlist hand">'+curList().map(function(k){return '<li><span class="tick"></span>'+L(ITEMS[k])+(DICON[k]?' <span class="dico">'+DICON[k]+'</span>':'')+'</li>';}).join('')+'</ul><button class="cta" data-act="sgo" data-to="task">'+st('dgo')+'</button></div>';
  else if(SS.phase==='intro'||SS.phase==='exit')h=introHtml(SS.phase);
  else if(SS.phase==='brief')h=langSel+'<h2>'+st('taskT')(SS.step+1)+'</h2><div class="ver"><b>'+st(TYPE[curVer()])+'</b><br>'+st(curVer())+'</div><p>'+st('task')+'</p><ul>'+curList().map(function(k){return '<li>'+L(ITEMS[k])+'</li>';}).join('')+'</ul><button class="cta" data-act="sgo" data-to="task">'+st('go')+'</button>';
  else if(SS.phase==='confirm')h='<p style="font-size:16px;font-weight:600">'+st('confirm')(covered(true).length,curList().length)+'</p><div class="row2"><button class="cta ghost" data-act="sgo" data-to="task">'+st('keep')+'</button><button class="cta" data-act="sgo" data-to="q">'+st('fin')+'</button></div>';
  else if(SS.phase==='q'){var r=SS.res[VK[curVer()]]||{};
    var sc=function(key,qa,qb,q){return '<div class="q">'+st(q)+'</div><div class="scale">'+[1,2,3,4,5,6,7].map(function(n){return '<button data-act="sans" data-k="'+key+'" data-v="'+n+'" class="'+(r[key]===n?'on':'')+'">'+n+'</button>';}).join('')+'</div><div class="scl"><span>'+st(qa)+'</span><span>'+st(qb)+'</span></div>';};
    h=(r.timeout?'<h2>'+st('timeUpT')+'</h2><p class="tup">'+st('timeUpP')(r.found||0,curList().length)+'</p>':'<h2>'+st('finishedT')+'</h2>')+sc('ease','q1a','q1b','q1')+sc('choice','q3a','q3b','q3')+'<button class="cta" data-act="snext"'+(r.ease&&r.choice?'':' disabled')+'>'+st('next')+'</button>';}
  else if(DEMO&&SS.phase==='done'){h='<div class="dhero" aria-hidden="true"><span>🎉</span><span>🌱</span><span>🥳</span></div><h2>'+st('dDoneT')+'</h2><p class="dbig">'+st('dDoneP')+'</p><p class="dsub">'+st('dDoneS')+'</p>';
    if(!studyRender.partied){studyRender.partied=1;setTimeout(function(){party(true);},250);}} // demo finale: one more confetti burst
  else if(SS.phase==='done')h='<h2>'+st('doneT')+'</h2><p>'+st('doneP')+'</p><button class="cta" data-act="ssurvey">'+st('doneB')+'</button>';
  var was=box.classList.contains('show'),cur=box.querySelector('.sbox');if(was&&cur&&cur._h===h&&!DEMO)return; // the same screen (e.g. the consent screen once the session exists): left as it is
  box.innerHTML='<div class="sbox'+(was?' swap':'')+(DEMO&&SS.phase==='intro'?' note'+(AUTOQ&&!AP.on?' hold':''):'')+(DEMO&&SS.phase==='done'?' ddone':'')+'">'+h+'</div>';box.firstChild._h=h;
  if(!was)requestAnimationFrame(function(){requestAnimationFrame(function(){box.classList.add('show');});});
}
function startTask(){
  TASK={t0:Date.now(),last:Date.now(),paused:0,npause:0,clicks:0,pages:0,searches:0,feature:0,mistakes:0,offlist:0};SS.phase='task';ssave();studyRender();
  if(SS.step===0&&DEMO)setTimeout(introFirst,320); // the study: the guide has just shown the shopping list, so it is not highlighted again
  if(!DEMO)setTimeout(introTool,320); // in the demo the filter glows when Z is pressed
}
// demo.html: press R to restart: empty cart, filter off, Home page, and the grocery list again (not while typing)
function demoRestart(){
  if(AP.on){location.reload();return;} // self-playing run in progress: start over from a fresh page
  document.querySelectorAll('.party,#vprompt,#apcur').forEach(function(e){e.remove();});
  document.documentElement.classList.remove('autoplay');
  var q=document.getElementById('q');if(q){q.value='';q.blur();}
  studyRender.partied=0;AP.done=false;
  SS={pid:'demo',group:'A',alt:'label',order:['filter'],lists:[3],step:0,phase:'intro',res:{},t0:Date.now(),alloc:{mode:'demo'}};
  applyVersion('filter');window.scrollTo(0,0);studyRender();
}
document.addEventListener('keydown',function(e){
  if(!DEMO||e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.code!=='KeyR')return;
  var t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
  e.preventDefault();demoRestart();
});
// demo.html: press X to clear the search box and start typing a new search (not while already typing in a field)
document.addEventListener('keydown',function(e){
  if(!DEMO||e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.code!=='KeyX')return;
  var t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
  var q=document.getElementById('q');if(!q)return;e.preventDefault();q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));q.focus();
});
// demo.html: press Z to make the vegan filter glow (not while typing in a field)
function glowFilter(){document.querySelectorAll('.hrow .vegan, .mveg .vegan').forEach(function(x){if(!x.offsetParent)return;x.classList.remove('tooli');void x.offsetWidth;x.classList.add('tooli');setTimeout(function(){x.classList.remove('tooli');},2500);});}
/* ---------- demo.html?auto=1: a simulated cursor plays the scenario. Press P to start (or &delay=N seconds); &speed=1.5 = faster ---------- */
var AUTOQ=false,AP={on:false,done:false,x:0,y:0,el:null,speed:1};
var AP_VQ={en:'vegan bread',zh:'纯素面包',he:'לחם טבעוני'};
function apWait(ms){return new Promise(function(r){setTimeout(r,ms/AP.speed);});}
function apPlace(){AP.el.style.transform='translate('+Math.round(AP.x)+'px,'+Math.round(AP.y)+'px)';}
function apCursor(){if(AP.el)return;var d=document.createElement('div');d.id='apcur';
  d.innerHTML='<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><path d="M4 3 L4 24 L9.6 18.6 L13.6 27.4 L17.4 25.8 L13.4 17.2 L21.2 17.2 Z" fill="#fff" stroke="#111" stroke-width="1.7" stroke-linejoin="round"/></svg>';
  document.body.appendChild(d);AP.el=d;AP.x=innerWidth*0.66;AP.y=innerHeight*0.74;apPlace();}
function apMoveTo(x,y,fixed,eo){return new Promise(function(res){var x0=AP.x,y0=AP.y,dx=x-x0,dy=y-y0,dist=Math.sqrt(dx*dx+dy*dy),dur=(fixed||Math.min(1000,Math.max(450,250+dist*0.9)))/AP.speed,t0=null,cx=x0+dx/2-dy*0.12,cy=y0+dy/2+dx*0.12;
  function step(t){if(t0===null)t0=t;var k=Math.min(1,(t-t0)/dur),e=eo?1-Math.pow(1-k,4):k<0.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,a=(1-e)*(1-e),b=2*(1-e)*e,c=e*e;AP.x=a*x0+b*cx+c*x;AP.y=a*y0+b*cy+c*y;apPlace();if(k<1)requestAnimationFrame(step);else res();}
  requestAnimationFrame(step);});}
function apTo(el){if(!el)return Promise.resolve(false);var r=el.getBoundingClientRect(),p=Promise.resolve();
  if(r.top<70||r.bottom>innerHeight-70){el.scrollIntoView({block:'center',behavior:'smooth'});p=apWait(650);}
  return p.then(function(){var r2=el.getBoundingClientRect();return apMoveTo(r2.left+r2.width/2,r2.top+r2.height*0.55);}).then(function(){return true;});}
function apNatClick(el,extra,pre){if(!el)return Promise.resolve(); // human-ish: a slightly curved move that lands a few px off, then a small correction
  var r=el.getBoundingClientRect(),tx=r.left+r.width/2,ty=r.top+r.height*0.55,dist=Math.hypot(tx-AP.x,ty-AP.y),d=Math.min(1000,Math.max(450,250+dist*0.9))+(extra||0);
  return apMoveTo(tx+11,ty+7,d-190).then(function(){return apMoveTo(tx+2,ty+1,190,true);}).then(function(){return apWait(pre||0);})
    .then(function(){apRipple();el.classList.add('appress');setTimeout(function(){el.classList.remove('appress');},200);return apWait(110);}).then(function(){el.click();return apWait(180);});}
function apRipple(){var c=document.createElement('div');c.className='apclick';c.style.left=AP.x+'px';c.style.top=AP.y+'px';document.body.appendChild(c);setTimeout(function(){c.remove();},650);
  AP.el.classList.add('press');setTimeout(function(){AP.el.classList.remove('press');},170);}
function apClick(el,pre){return apTo(el).then(function(ok){if(!ok)return;return apWait(pre||0).then(function(){apRipple();if(el.getBoundingClientRect().width<240)el.classList.add('appress');setTimeout(function(){el.classList.remove('appress');},200);return apWait(110);}).then(function(){el.click();return apWait(180);});});} // pre: ms to rest on the target before clicking
function apType(input,text){input.focus();var p=Promise.resolve();text.split('').forEach(function(ch){p=p.then(function(){input.value+=ch;input.dispatchEvent(new Event('input',{bubbles:true}));return apWait(ch===' '?190:95+Math.random()*110);});});return p;}
// click just before the last word in the box and backspace what comes before it ("vegan bread" -> "bread"); falls back to erase + type
function apDelLead(input,term){var v=input.value,i=v.toLowerCase().lastIndexOf(term.toLowerCase());
  if(i<=0||i+term.length!==v.length||getComputedStyle(input).direction==='rtl')return apErase(input).then(function(){return apWait(200);}).then(function(){return apType(input,term);});
  var cs=getComputedStyle(input),cv=document.createElement('canvas').getContext('2d');cv.font=cs.font;var r=input.getBoundingClientRect(),x=r.left+parseFloat(cs.paddingLeft)+parseFloat(cs.borderLeftWidth)+cv.measureText(v.slice(0,i)).width-input.scrollLeft;
  return apMoveTo(x,r.top+r.height*0.55,700).then(function(){apRipple();input.focus();input.setSelectionRange(i,i);return apWait(220);}).then(function(){var p=Promise.resolve();
    for(var k=0;k<i;k++)p=p.then(function(){var w=input.value,c=input.selectionStart;input.value=w.slice(0,c-1)+w.slice(c);input.setSelectionRange(c-1,c-1);input.dispatchEvent(new Event('input',{bubbles:true}));return apWait(70+Math.random()*40);});
    return p;}).then(function(){return apWait(200);});}
function apErase(input){input.focus();var p=Promise.resolve();input.value.split('').forEach(function(){p=p.then(function(){input.value=input.value.slice(0,-1);input.dispatchEvent(new Event('input',{bubbles:true}));return apWait(55+Math.random()*35);});});return p;}
function apSubmit(){var b=document.querySelector('#searchForm button');if(b&&b.offsetParent)return apClick(b).then(function(){return apWait(320);}); // click the Search button
  var f=$('#searchForm');if(f.requestSubmit)f.requestSubmit();else f.dispatchEvent(new Event('submit',{cancelable:true}));return apWait(500);}
function apEnter(w){var b=document.querySelector('#searchForm button');if(b){b.classList.add('appress');setTimeout(function(){b.classList.remove('appress');},160);} // press Enter: the Search button dips, no mouse trip
  var f=$('#searchForm');if(f.requestSubmit)f.requestSubmit();else f.dispatchEvent(new Event('submit',{cancelable:true}));return apWait(w==null?300:w);}
function apCircles(turns,rad,ms){return new Promise(function(res){var cx=AP.x-rad,cy=AP.y,t0=null,dur=ms/AP.speed;function step(t){if(t0===null)t0=t;var k=Math.min(1,(t-t0)/dur),a=k*turns*2*Math.PI,r=rad*(0.75+0.25*Math.sin(k*9));AP.x=cx+r*Math.cos(a);AP.y=cy+r*Math.sin(a)*0.8;apPlace();if(k<1)requestAnimationFrame(step);else res();}requestAnimationFrame(step);});}
// annoyed scribble around a rect: replays a real recorded mouse path (frantic, uneven loops), centred on the rect and
// scaled so its average radius is rad px; dur = seconds of the 3.2 s recording to use. Smoothed with Catmull-Rom.
var AP_SCRIB=[0.000,-0.19,0.71,0.109,0.18,-0.79,0.176,0.62,-0.05,0.209,0.66,0.84,0.276,0.44,1.25,0.343,-0.03,1.13,0.376,-0.58,0.41,0.443,-0.65,-0.37,0.476,-0.34,-0.81,0.543,0.05,-0.81,0.609,0.49,-0.35,0.643,0.66,0.54,0.709,0.34,1.28,0.743,0.11,1.23,0.809,-0.44,0.72,0.876,-0.60,-0.11,0.909,-0.40,-0.87,0.976,-0.01,-1.17,1.009,0.77,-0.54,1.076,1.12,0.47,1.143,1.01,1.41,1.176,0.65,1.67,1.243,0.09,1.29,1.276,-0.80,0.19,1.343,-0.93,-0.47,1.409,-0.64,-0.67,1.443,0.08,-0.38,1.509,0.54,0.18,1.543,0.51,0.57,1.609,0.03,1.00,1.676,-0.40,0.67,1.709,-0.72,-0.11,1.776,-0.59,-1.23,1.809,-0.15,-1.62,1.876,0.47,-0.98,1.943,0.98,0.07,1.976,0.66,0.70,2.043,0.13,0.81,2.076,-0.67,0.20,2.143,-0.86,-0.75,2.209,-0.56,-1.54,2.243,0.03,-1.56,2.309,0.65,-0.36,2.343,0.63,0.24,2.409,0.16,0.73,2.476,-0.57,0.59,2.509,-1.12,-0.14,2.576,-1.02,-1.05,2.609,-0.57,-1.55,2.676,0.25,-1.09,2.743,0.76,0.09,2.776,0.51,0.85,2.843,0.14,1.11,2.876,-0.44,0.62,2.943,-0.90,-0.70,3.009,-0.68,-1.26,3.043,-0.18,-1.12,3.109,0.47,-0.24,3.143,0.59,0.34,3.209,0.29,0.75];
function apOrbit(r,rad,dur,rate,lead){rate=rate||1.7;lead=lead||0.2;var cx=r.left+r.width/2,cy=r.top+r.height/2,P=[];for(var i=0;i<AP_SCRIB.length;i+=3)P.push(AP_SCRIB.slice(i,i+3));
  dur=Math.min((dur||9)*rate,P[P.length-1][0]);
  var at=function(t){var i=1;while(i<P.length-1&&P[i][0]<t)i++;var p1=P[i-1],p2=P[i],p0=P[Math.max(0,i-2)],p3=P[Math.min(P.length-1,i+1)],u=Math.max(0,Math.min(1,(t-p1[0])/(p2[0]-p1[0]||1)));
    var cr=function(a,b,c,d){return 0.5*(2*b+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u*u*u);};
    return [cx+rad*cr(p0[1],p1[1],p2[1],p3[1]),cy+rad*cr(p0[2],p1[2],p2[2],p3[2])];};
  var st=at(0),ox=AP.x-st[0],oy=AP.y-st[1]; // offset from the cursor's spot, fades out in the first 0.2 s: a quick flick in, no slow approach
  return new Promise(function(res){var t0=null;
    function step(t){if(t0===null)t0=t;var tt=Math.min(dur,(t-t0)/1000*AP.speed*rate),q=at(tt),f=Math.max(0,1-tt/(lead*rate));f*=f;AP.x=q[0]+ox*f;AP.y=q[1]+oy*f;apPlace();if(tt<dur)requestAnimationFrame(step);else res();}
    requestAnimationFrame(step);});}
// glow a shopping-list item (top bar) before searching for it
function apHiList(k){var x=document.querySelector('#taskbar .ti[data-k="'+k+'"]');if(!x)return apWait(200);x.classList.remove('tooli');void x.offsetWidth;x.classList.add('tooli');setTimeout(function(){x.classList.remove('tooli');},2500);return apWait(1100);}
function apRect(r){return {left:r.left,top:r.top,width:r.width,height:r.height};}
function apDbl(){apRipple();return apWait(130).then(function(){apRipple();return apWait(150);});}
var DPIN=[493,629];
var DPICK={cookies:5160,burgers:8381}; // demo: Back to Nature Classic Creme cookies (the last one), Beyond Meat Beast Burger
// look at the second product slowly, as if choosing
function apBrowse(skip,steps){var seen={},cards=apVisible('[data-act="open"][data-id]').filter(function(e){var id=e.dataset.id;if(seen[id]||PRODUCTS[id].oid===skip)return false;seen[id]=1;var r=e.getBoundingClientRect();return r.top>90&&r.bottom<innerHeight-20;}),p=Promise.resolve();
  (steps||[[1,1400,700]]).forEach(function(st){var c=cards[st[0]];if(!c)return;p=p.then(function(){var r=c.getBoundingClientRect();return apMoveTo(r.left+r.width*(st[3]||0.5),r.top+r.height*0.5,st[1]);}).then(function(){return apWait(st[2]);});});return p;} // demo: weigh up a few options before picking
function apAddOid(oid,fast){var b=apVisible('button[data-act="inc"][data-id]',function(e){return PRODUCTS[e.dataset.id].oid===oid;})[0];if(!b)return Promise.resolve();
  if(!fast)return apClick(b);var r=b.getBoundingClientRect();return apMoveTo(r.left+r.width/2,r.top+r.height*0.55,700,true).then(function(){apRipple();return apWait(110);}).then(function(){b.click();return apWait(180);});} // demo: these breads lead the 'bread' results
var DICON={bread:'🍞',cookies:'🍪',burgers:'🍔',carrots:'🥕',potatoes:'🥔'}; // demo list icons
var AP_W={whey:{en:'whey',zh:'乳清',he:'מי גבינה'},milk:{en:'milk',zh:'奶',he:'חלב'}};
function apWordRange(dd,w){var tn=dd.firstChild;if(!tn||tn.nodeType!==3)return null;var i=tn.data.toLowerCase().indexOf(w.toLowerCase());if(i<0)return null;var r=document.createRange();r.setStart(tn,i);r.setEnd(tn,i+w.length);return {r:r,tn:tn,i:i};}
function apCharRect(tn,i){var r=document.createRange();r.setStart(tn,i);r.setEnd(tn,Math.min(tn.data.length,i+1));return r.getBoundingClientRect();}
function apInspect(oid,wk,cut){cut=cut||0; /* cut: ms taken off the reading moves */var pr=Object.values(PRODUCTS).find(function(x){return x.oid===oid;});if(!pr)return Promise.resolve();var id=pr.id,card=apVisible('[data-act="open"][data-id="'+id+'"]')[0]||document.querySelector('[data-act="open"][data-id="'+id+'"]');if(!card)return Promise.resolve();
  return apClick(card).then(function(){return apWait(560);}).then(function(){
    var dd=document.querySelector('#modal dd');if(!dd)return;var f=apWordRange(dd,AP_W[wk][lang]||AP_W[wk].en);
    var d0=dd.getBoundingClientRect(),p=apMoveTo(d0.left+6,d0.top+12,1050);
    if(f){[0.3,0.62,0.85].forEach(function(fr){p=p.then(function(){var c=apCharRect(f.tn,Math.floor(f.i*fr));return apMoveTo(c.left+c.width/2,c.top+c.height*0.6,1067-cut/3);});});
      p=p.then(function(){var c=f.r.getBoundingClientRect();return apMoveTo(c.left+c.width/2,c.top+c.height*0.6,900);})
        .then(function(){var c=apRect(f.r.getBoundingClientRect());AP.word={k:wk,r:c};return apOrbit(c,56,1.0);})
        .then(function(){return apWait(1100);}).then(function(){AP.word=null;});}
    return p.then(function(){return apClick(document.querySelector('#modal .x'));}).then(function(){var s=getSelection();if(s)s.removeAllRanges();return apWait(500);});});}
function apGrow(id){ /* self-play video: the product window grows smoothly out of the clicked card, like a slow zoom, instead of popping up */
  var m=$('#modal'),ov=$('#ov'),card=apVisible('[data-act="open"][data-id="'+id+'"]')[0];if(!m||!card)return;
  var c=card.getBoundingClientRect();m.style.transition='none';m.style.opacity='1';m.style.transform='translate(-50%,-50%)';var r=m.getBoundingClientRect();
  var sc=c.width/r.width,dx=(c.left+c.width/2)-(r.left+r.width/2),dy=(c.top+c.height/2)-(r.top+r.height/2);
  m.style.transform='translate(-50%,-50%) translate('+dx+'px,'+dy+'px) scale('+sc+')';m.style.opacity='0';ov.style.transition='opacity .5s ease';void m.offsetWidth;
  m.style.transition='transform .5s cubic-bezier(.4,0,.2,1),opacity .2s ease';m.style.transform='translate(-50%,-50%)';m.style.opacity='1';
  setTimeout(function(){m.style.transition='';m.style.transform='';m.style.opacity='';ov.style.transition='';},560);}
function apVisible(sel,test){return Array.prototype.filter.call(document.querySelectorAll(sel),function(e){var r=e.getBoundingClientRect();return !!e.offsetParent&&r.width>0&&(!test||test(e));});}
function apSearch(q){var input=$('#q');return apClick(input).then(function(){return apType(input,q);}).then(function(){return apWait(250);})
  .then(function(){return apClick(document.querySelector('#searchForm button'));}).then(function(){return apWait(650);});}
function apAdd(test){return apClick(apVisible('button[data-act="inc"][data-id]',function(e){return test(PRODUCTS[e.dataset.id]);})[0]);}
function apTerm(k){return (TERMS[k]&&(TERMS[k][lang]||TERMS[k].en))||k;}
function apRun(){if(AP.on||!DEMO)return;AP.on=true;AP.done=false;document.documentElement.classList.add('autoplay');apCursor();
  var list=curList(),first=list[0],input=$('#q'),p=apWait(SS.phase==='intro'?1400:700);
  if(SS.phase==='intro')p=p.then(function(){var n=document.querySelector('.sbox.note.hold');if(n)n.classList.remove('hold');return apWait(950);}).then(function(){return apNatClick(document.querySelector('#study [data-to="task"]'),67,50);}).then(function(){return apWait(250);}); // the first list item glows (introFirst) while the cursor heads for the search bar
  else p=p.then(function(){return apHiList(first);});
  p=p.then(function(){return apClick(input);}).then(function(){return apType(input,AP_VQ[lang]||AP_VQ.en);}).then(function(){return apWait(350);}).then(apSubmit) // "vegan bread": nothing
    .then(function(){return apWait(700);}).then(function(){var e=document.querySelector('#view .empty b')||document.querySelector('.empty b');if(!e)return apCircles(2.5,24,1700);e.classList.add('aphl');return apOrbit(apRect(e.getBoundingClientRect()),87,1.0,1.7,0.4);}).then(function(){return apWait(300);})                       // annoyed
    .then(function(){return apDelLead(input,apTerm(first));}).then(function(){return apEnter(60);})  // "bread"
    .then(function(){input.blur();return apInspect(493,'milk',240);})                                               // Arnold: milk
    .then(function(){return apInspect(629,'whey',-260);})                                                           // Bunny Bread: whey
    .then(function(){glowFilter();return apWait(1500);})
    .then(function(){var f=apVisible('.vegan[data-act="vegan"]')[0];return apTo(f).then(function(){apRipple();f.classList.add('appress');setTimeout(function(){f.classList.remove('appress');},200);return apWait(110);}).then(function(){var h=document.documentElement;h.classList.add('vswap');setTimeout(function(){h.classList.remove('vswap');},1300);f.click();return apWait(180);});}).then(function(){return apWait(867);})                                 // filter on + prompt
    .then(function(){return apAdd(function(p){return p.v&&ITEMS[first].m(p);});}).then(function(){return apWait(700);});
  list.slice(1).forEach(function(k,ki){p=p.then(function(){return apHiList(k);}).then(function(){return apErase(input);}).then(function(){return apType(input,apTerm(k));}).then(function(){return apWait(150);}).then(apEnter).then(function(){input.blur();return apWait(k==='burgers'?450:350);})
    .then(function(){var pk=DPICK[k];if(!pk)return apAdd(function(p){return p.v&&ITEMS[k].m(p);});
      return apBrowse(pk,k==='cookies'?[[0,850,400],[1,950,500,0.45]]:[[0,900,450],[2,950,450]]).then(function(){return apAddOid(pk,true);});}).then(function(){return apWait(ki===list.length-2?200:600);});});
  p.then(function(){return apClick(apVisible('.finbtn')[0]);}).then(function(){return apWait(1000);})
   .then(function(){var b=document.querySelector('#study .sbox');if(b){var r=b.getBoundingClientRect();return apMoveTo(r.right+80,r.bottom+40);}})
   .then(function(){AP.on=false;AP.done=true;},function(err){AP.on=false;if(window.console)console.error(err);});
}
/* demo: party when the list is complete, and a prompt when the filter goes on */
function party(noHi){var cols=['#f43f5e','#f59e0b','#10b981','#3b82f6','#a855f7','#facc15','#22c55e','#ec4899'],box=document.createElement('div');box.className='party';
  for(var i=0;i<150;i++){var c=document.createElement('i');c.style.left=(Math.random()*100)+'vw';c.style.background=cols[i%cols.length];c.style.setProperty('--d',(2.2+Math.random()*1.8)+'s');c.style.setProperty('--w',(Math.random()*0.9)+'s');c.style.setProperty('--x',(Math.random()*160-80)+'px');c.style.setProperty('--r',(Math.random()*900-450)+'deg');if(i%3===0)c.style.borderRadius='50%';box.appendChild(c);}
  var e=document.createElement('div');e.className='partyhi';e.textContent='🎉';if(!noHi)box.appendChild(e);document.body.appendChild(box);setTimeout(function(){box.remove();},4800);}
function veganPrompt(){var e=document.getElementById('vprompt');if(!e){e=document.createElement('div');e.id='vprompt';document.body.appendChild(e);}e.textContent=st('allVegan');e.classList.remove('show');void e.offsetWidth;e.classList.add('show');clearTimeout(veganPrompt.t);veganPrompt.t=setTimeout(function(){e.classList.remove('show');},3200);}
document.addEventListener('keydown',function(e){if(!DEMO||!AUTOQ||e.code!=='KeyP'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;var t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;e.preventDefault();apRun();});
document.addEventListener('keydown',function(e){
  if(!DEMO||e.ctrlKey||e.metaKey||e.altKey||e.repeat||!(e.code==='KeyZ'||e.key==='z'||e.key==='Z'))return;
  var t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
  e.preventDefault();glowFilter();
});
function introTool(){var v=curVer(),sel=v==='filter'?'.hrow .vegan, .mveg .vegan':v==='category'?'#deptbar a[data-k=plant], .depts a[href="#/c/plant"] i, .side>a[href="#/c/plant"]':'';if(!sel)return;
  document.querySelectorAll(sel).forEach(function(x){if(!x.offsetParent)return;x.classList.remove('tooli');void x.offsetWidth;x.classList.add('tooli');setTimeout(function(){x.classList.remove('tooli');},2500);});}
function introFirst(){var x=document.querySelector('#taskbar .ti[data-k="'+curList()[0]+'"]');if(!x)return;x.classList.remove('tooli');void x.offsetWidth;x.classList.add('tooli');setTimeout(function(){x.classList.remove('tooli');},2600);}
function introList(){var t=document.querySelector('.tb2');if(!t)return;t.classList.remove('intro');void t.offsetWidth;t.classList.add('intro');setTimeout(function(){t.classList.remove('intro');},2600);}
var errT;function hideErr(){clearTimeout(errT);$('#toast').classList.remove('show','err','warn');}
function errToast(m,kind,html){var e=$('#toast');e.innerHTML='<span class="tmsg"></span><button class="tx" data-act="tclose" aria-label="'+st('close')+'">✕</button>';if(html)e.firstChild.innerHTML=m;else e.firstChild.textContent=m;
  e.classList.remove('err','warn');e.classList.add('show',kind||'err');clearTimeout(errT);clearTimeout(toastT);errT=setTimeout(hideErr,kind==='warn'?4500:DEMO?3500:7000);} // the not-vegan message is long: 7 s (it can be closed)
function flashList(){var t=document.querySelector('.tb2');if(!t)return;t.classList.remove('flash');void t.offsetWidth;t.classList.add('flash');setTimeout(function(){t.classList.remove('flash');},1600);}
// Checkout glows when the whole list is in the cart, then again every 6 seconds until it is clicked (it stops if an item is taken out, and starts again when the list is complete)
var FINT=null;
function finGlow(){document.querySelectorAll('.finbtn').forEach(function(x){if(!x.offsetParent)return;x.classList.remove('tooli','tooli3');void x.offsetWidth;x.classList.add('tooli3');setTimeout(function(){x.classList.remove('tooli3');},3800);});}
function finLoop(){clearInterval(FINT);FINT=setInterval(function(){if(!SS||SS.phase!=='task'||!TASK||covered(true).length<curList().length){clearInterval(FINT);FINT=null;return;}finGlow();},6000);}
function onList(p){return curList().some(function(k){return ITEMS[k].m(p);});}
/* ---------- quick guide before the first store (the timer is not running): a practice list with one item (vegan pasta) and four stages,
   each with its own short animation; nothing moves on by itself: Next or → for the next stage, Back or ← for the one before ---------- */
var G={i:0,on:false,at:[],tok:0,sp:null};
var GLIST=['pasta'],GQ={en:'pasta',zh:'意大利面',he:'פסטה'},GEGG={en:'Eggs',zh:'鸡蛋',he:'ביצים'};
var GEX=6779,GOK=6749; // the first two results: Bechtle egg pasta ("Durum Wheat Semolina, Eggs."), then Alma's organic farfalle (vegan: "Organic Whole Wheat Durum Semolina.")
var GSTEPS=['list','search','check','add'];
function gTxt(x){return x.replace(/\{MIST\}/g,st('mist')).replace(/\{FIN\}/g,st('fin')).replace(/\{ADD\}/g,t('add'));}
function gVis(sel){return Array.prototype.filter.call(document.querySelectorAll(sel),function(e){var r=e.getBoundingClientRect();var cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'&&(e.offsetParent!==null||cs.position==='fixed');});}
function gQ(){return GQ[lang]||GQ.en;}
function gHash(){return '#/s/'+encodeURIComponent(gQ());}
function gProd(oid){for(var k in PRODUCTS){if(PRODUCTS[k]&&PRODUCTS[k].oid===oid)return PRODUCTS[k];}return null;}
function gThumb(oid){var p=gProd(oid);return p&&document.querySelector('#app .thumb[data-id="'+p.id+'"]');}
function gCard(oid){var x=gThumb(oid);return x&&x.closest('article');}
function gPair(){return [gCard(GEX),gCard(GOK)].filter(Boolean);}
function gModal(){var m=$('#modal');return m&&m.classList.contains('show')?m:null;}
function gListEls(){var r=gVis('.tb2')[0];return r?[].slice.call(r.querySelectorAll('.tbl,.ti')):[];} // the list's label and items only
function gEls(){return G.sp?G.sp().filter(Boolean):[];}
function gPt(el,fx,fy){if(!el)return null;var r=el.getBoundingClientRect();return {x:r.left+r.width*(fx===undefined?.5:fx),y:r.top+r.height*(fy===undefined?.5:fy)};}
function gRed(){return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);}
// the practice list only lives in the guide: the cart is emptied at the start of every stage and when the guide ends
function gBar(){if(SS&&SS.phase==='guide')$('#taskbar').innerHTML=taskBarHtml();}
function gClear(){var any=false;for(var k in cart){any=true;break;}if(any){cart={};save();badge();document.querySelectorAll('[data-ctl]').forEach(function(x){x.innerHTML=ctl(x.dataset.ctl);});}gBar();}
// timeline: [wait ms, step] pairs; a stage change (Next/Back/Skip) stops whatever is still to come
function gSeq(list){var tok=G.tok,tm=0;list.forEach(function(x){tm+=x[0];G.at.push(setTimeout(function(){if(G.on&&G.tok===tok)x[1]();},tm));});}
function gLater(f,ms){var tok=G.tok;G.at.push(setTimeout(function(){if(G.on&&G.tok===tok)f();},ms));}
function gReplace(){gPlace();gLater(gPlace,60);gLater(gPlace,330);}
// go to a page and wait until the store has drawn it (the store closes any product window when the page changes)
function gNav(h,cb){var same=decodeURIComponent(location.hash||'#/')===decodeURIComponent(h)||(h==='#/'&&(location.hash===''||location.hash==='#'));
  if(same){cb();return;}
  var tok=G.tok,done=false,tm,f=function(){if(done)return;done=true;window.removeEventListener('hashchange',f);clearTimeout(tm);if(G.on&&G.tok===tok)cb();};
  window.addEventListener('hashchange',f);tm=setTimeout(f,450);location.hash=h;}
function gSeen(el){if(!el)return;var r=el.getBoundingClientRect(),top=innerWidth>760?150:120;if(r.top<top||r.bottom>innerHeight-10)window.scrollBy(0,r.top-Math.max(top,(innerHeight-r.height)/2));}
// the cursor and the click ring
function gCur(){return document.getElementById('gcur');}
function gAt(x,y,glide){var c=gCur();if(!c)return;c.classList.toggle('move',!!glide&&!gRed());c.style.transform='translate('+Math.round(x-4)+'px,'+Math.round(y-3)+'px)';} // the arrow's tip is about 4,3 px from its corner
function gCurOn(p){var c=gCur();if(!c||!p)return;c.className='';gAt(Math.max(12,Math.min(innerWidth-36,p.x)),Math.max(12,Math.min(innerHeight-36,p.y)));void c.offsetWidth;c.className='on';}
function gCurOff(){var c=gCur();if(c)c.className='';}
function gGlide(p){if(p)gAt(p.x,p.y,true);}
function gPress(p,el,cls){var c=gCur(),r=document.getElementById('gring');if(!p||!c||!r)return;c.className='on press';r.style.left=p.x+'px';r.style.top=p.y+'px';r.className='';void r.offsetWidth;r.className='go';
  if(el&&cls==='bpush'){bPush(el);el=null;}if(el)el.classList.add(cls||'gpress');gLater(function(){c.className='on';if(el)el.classList.remove(cls||'gpress');},230);}
// highlights in the product window's ingredient list
function gIngDd(){return document.querySelector('#modal.show .pinfo dl dd');}
function gMarkWord(){var dd=gIngDd(),w=GEGG[lang]||GEGG.en;if(dd&&!dd.querySelector('.gmark')&&dd.innerHTML.indexOf(w)>=0)dd.innerHTML=dd.innerHTML.replace(w,'<mark class="gmark">'+w+'</mark>');}
function gMarkAll(){var dd=gIngDd();if(dd&&!dd.querySelector('.gok'))dd.innerHTML='<mark class="gok">'+dd.innerHTML+'</mark>';}
// the tip: title, explanation, and a status line that appears as the animation gets there
function gR(el){if(!el)return null;var r=el.getBoundingClientRect();return r.width||r.height?{l:r.left,t:r.top,r:r.right,b:r.bottom}:null;}
function gHit(a,b,m){m=m||0;return a.l<b.r+m&&b.l<a.r+m&&a.t<b.b+m&&b.t<a.b+m;}
// the box: title, explanation, a status line that appears as the animation gets there, and (with a keyboard) "Press → for next";
// it keeps one size for the whole stage (room is kept for its longest status line), so it never grows or moves
function gTipHtml(i){var n=GSTEPS.length,tx=st('g')[i],last=i===n-1;
  return '<div class="gdots">'+GSTEPS.map(function(x,j){return '<span'+(j===i?' class="on"':j<i?' class="done"':'')+'></span>';}).join('')+'</div><h3>'+gTxt(tx[0])+'</h3><p>'+gTxt(tx[1])+'</p><p class="gst" hidden></p><div class="gbtns">'+(last?'<span></span>':'<button class="gskip" data-act="gskip">'+st('gSkip')+'</button>')+'<span class="gnav">'+(i?'<button class="cta ghost" data-act="gback">'+st('gBack')+'</button>':'')+'<button class="cta" data-act="gnext">'+(last?st('gGo'):st('gNext'))+'</button></span></div><div class="ghint">'+st(last?'gKeyEnd':'gKey')+'</div>';}
// stages 3 and 4 (check, add) get the same box size, so the box, and the egg pasta window placed next to it, stay put on Next/Back
function gTip(){var tip=document.getElementById('gtip'),k=GSTEPS[G.i],grp=(k==='check'||k==='add')?[GSTEPS.indexOf('check'),GSTEPS.indexOf('add')]:[G.i],h=0;tip.style.minHeight='';
  grp.forEach(function(gi){var tx=st('g')[gi];tip.innerHTML=gTipHtml(gi);var e=tip.querySelector('.gst');h=Math.max(h,tip.offsetHeight);
    for(var j=2;j<tx.length;j++){e.hidden=false;e.className='gst ok';e.textContent='✓ '+gTxt(tx[j]);h=Math.max(h,tip.offsetHeight);}});
  tip.innerHTML=gTipHtml(G.i);tip.style.minHeight=h+'px';G.th=h;
  var b=tip.querySelector('[data-act="gnext"]');if(b)try{b.focus({preventScroll:true});}catch(err){}}
function gSay(j,kind){var tx=st('g')[G.i],e=document.querySelector('#gtip .gst');if(!e||!tx[j])return;e.className='gst '+kind;e.textContent=(kind==='ok'?'✓ ':'✗ ')+gTxt(tx[j]);e.hidden=false;}
// everything a stage highlights or clicks; the box is put where it covers none of it, with room left for the product window
function gZones(k,tight){var z=[],cz=function(oid){return gR(tight?gThumb(oid):gCard(oid));}; // tight: only the picture (what the cursor clicks), when no place clears the whole card
  if(k==='list')z.push(gR(gVis('.tb2')[0]));
  else if(k==='search'){z.push(gR($('#searchForm')));var br=gR($('#searchForm button'));if(br){var cx=(br.l+br.r)/2;z.push({l:cx-52,r:cx+52,t:br.b+6,b:br.b+50});}} // the Enter key pops up under the Search button
  else if(k==='check'||k==='add'){z.push(cz(GEX));z.push(cz(GOK));} // the same for both, so the box keeps its place
  return z.filter(Boolean);}
// the product windows a stage opens: their height, and the least height they can do with (on phones the picture can shrink)
function gMeasure(oids){var m=$('#modal'),tr=m.style.transition,o={h:0,min:0,single:false};m.style.transition='none';m.style.top='';m.style.maxHeight='';
  oids.forEach(function(oid){var p=gProd(oid);if(!p)return;openProduct(p.id);var h=m.scrollHeight,pi=m.querySelector('.pimg'),ph=pi?pi.offsetHeight:0,single=!!pi&&pi.offsetWidth>m.offsetWidth*0.7;
    o.h=Math.max(o.h,h);o.min=Math.max(o.min,single?h-ph+Math.min(ph,120):h);o.single=o.single||single;});
  closeAll();void m.offsetWidth;m.style.transition=tr;return o;}
function gSolve(zones,mod){var vw=innerWidth,vh=innerHeight,tw=document.getElementById('gtip').offsetWidth,th=G.th,gap=16,c=[];
  var add=function(l,t){l=Math.max(10,Math.min(vw-tw-10,l));if(t<8||t+th>vh-8)return;c.push({l:l,t:t,r:l+tw,b:t+th});};
  var lb=gR(gVis('.tb2')[0]);if(lb)add((vw-tw)/2,lb.b+gap); // first choice: just under the shopping list, in the middle
  zones.forEach(function(z){var cx=(z.l+z.r)/2,cy=(z.t+z.b)/2;[cx-tw/2,z.l,z.r-tw].forEach(function(l){add(l,z.b+gap);add(l,z.t-gap-th);});[z.t,cy-th/2].forEach(function(t){add(z.r+gap,t);add(z.l-gap-tw,t);});});
  add((vw-tw)/2,8);add((vw-tw)/2,vh-th-8);
  var best=null,bs=Infinity;c.forEach(function(x){var s=0;zones.forEach(function(z){if(gHit(x,z,6))s+=1e6;});
    if(mod){var band=Math.max(x.t-35,vh-12-(x.b+23));if(band<mod.min)s+=1e5+mod.min-band;}
    if(s<bs){bs=s;best=x;}});
  return best?(best.s=bs,best):{l:Math.max(10,(vw-tw)/2),t:8,r:0,b:0,s:Infinity};}
function gLayout(measure){var k=GSTEPS[G.i],tip=document.getElementById('gtip');if(measure)G.mod=(k==='check'||k==='add')?gMeasure([GEX,GOK]):null;
  G.tip=gSolve(gZones(k),G.mod);if(G.tip.s>=1e6&&(k==='check'||k==='add')){var t2=gSolve(gZones(k,true),G.mod);if(t2.s<G.tip.s)G.tip=t2;}tip.style.left=G.tip.l+'px';tip.style.top=G.tip.t+'px';}
// open a product window in the free space above or below the box (centred as usual when the box is not in its way)
function gOpen(oid){var p=gProd(oid),m=$('#modal');if(!p)return;m.style.top='';m.style.maxHeight='';openProduct(p.id);
  var vh=innerHeight,h=m.offsetHeight,t=G.tip,tb={l:t.l,r:t.l+document.getElementById('gtip').offsetWidth,t:t.t,b:t.t+G.th},nat={l:0,r:innerWidth,t:(vh-h)/2,b:(vh+h)/2};
  if(!gHit(nat,tb,23))return;
  var up=[12,tb.t-23],dn=[tb.b+23,vh-12],bd=up[1]-up[0]>=dn[1]-dn[0]?up:dn,bh=bd[1]-bd[0],pi=m.querySelector('.pimg');
  if(m.scrollHeight>bh&&G.mod&&G.mod.single&&pi){pi.style.minHeight='0px';pi.style.height=Math.max(120,pi.offsetHeight-(m.scrollHeight-bh))+'px';}
  m.style.top=((bd[0]+bd[1])/2)+'px';m.style.maxHeight=bh+'px';
  if(m.scrollHeight>bh){var hd=m.querySelector('.pinfo h2'),dd=m.querySelector('.pinfo dl dd'),sc=m.getBoundingClientRect().height/(m.offsetHeight||1)||1; // sc: the window may still be growing in (scaled)
    if(hd)m.scrollTop=(hd.getBoundingClientRect().top-m.getBoundingClientRect().top)/sc-12;
    if(dd){var over=(dd.getBoundingClientRect().bottom-m.getBoundingClientRect().bottom)/sc+12;if(over>0)m.scrollTop+=over;}}} // the ingredient list always in view
function gStart(){G.on=true;G.i=0;applyVersion('control');
  var d=document.getElementById('guide');if(!d){d=document.createElement('div');d.id='guide';d.innerHTML='<div class="gblock"></div><div id="gspot"></div><div id="gptr"></div><div id="gtip" role="dialog" aria-live="polite"></div><div id="gring"></div><div id="gkey" aria-hidden="true">Enter ↵</div><div id="gcur" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 2.5v17.2l4.6-4.3 3.3 7.1 3-1.4-3.3-7h6.3z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg></div>';document.body.appendChild(d);}
  document.documentElement.classList.add('inguide');}
function gStop(){G.tok++;G.at.forEach(clearTimeout);G.at=[];gCurOff();var k=document.getElementById('gkey');if(k)k.className='';
  document.querySelectorAll('.gpress,.appress,.bpush').forEach(function(a){a.classList.remove('gpress','appress','bpush');});var sf=$('#searchForm');if(sf)sf.classList.remove('gfoc');}
function gShow(){if(!G.on)gStart();gStop();gTip();hideErr();$('#toast').classList.remove('show');
  var k=GSTEPS[G.i],q=$('#q'),ex=gProd(GEX),ok=gProd(GOK);
  if(!ex||!ok){if(k==='check'||k==='add')k='search';} // (both are in the study store)
  gClear();
  // each stage starts from the same scene, whichever way you arrive, so Back and Next work at any moment
  if(k==='list'||k==='search')gNav('#/',function(){closeAll();q.value='';window.scrollTo(0,0);
    G.sp=k==='list'?gListEls:function(){return [$('#searchForm')];};gLayout(true);gReplace();gPlay(k);});
  else gNav(gHash(),function(){var md=$('#modal'),ov=$('#ov');if(k==='add'){md.style.transition='none';ov.style.transition='none';} // from stage 3 the egg pasta window just stays where it is
    var eb=md.classList.contains('show')&&md.querySelector('.buy .cta[data-id="'+ex.id+'"]'),est=eb?md.scrollTop:null; // (scrolled as it was)
    closeAll();gSeen(gCard(GEX));G.sp=function(){return [gCard(k==='add'?GOK:GEX)];};gLayout(true);
    if(k==='add'){gOpen(GEX);if(est!==null)md.scrollTop=est;gMarkWord();G.sp=function(){return [gModal()];};void md.offsetWidth;md.style.transition='';ov.style.transition='';}
    gReplace();gPlay(k);});}
function gPlay(k){
  if(k==='list')gSeq([[350,function(){var x=document.querySelector('#taskbar .ti[data-k="pasta"]');if(x){x.classList.remove('tooli');void x.offsetWidth;x.classList.add('tooli');}}]]);
  // 2. click the search box, type the item, wait a second, press Enter (the search box stays highlighted)
  else if(k==='search'){var w=gQ(),inp=function(){return $('#q');},rtl=document.documentElement.dir==='rtl',at=function(){var r=inp().getBoundingClientRect();return {x:rtl?r.right-46:r.left+46,y:r.top+r.height/2};};
    var steps=[[350,function(){var p=at(),tb=G.tip.t+G.th,below=tb>p.y;gCurOn({x:p.x+(rtl?-1:1)*Math.min(160,innerWidth*0.25),y:below?Math.min(innerHeight-60,tb+50):p.y+120});}],
      [450,function(){gGlide(at());}],
      [950,function(){gPress(at());$('#searchForm').classList.add('gfoc');}],
      [450,function(){gCurOff();}]];
    for(var i=1;i<=w.length;i++)(function(i){steps.push([i===1?150:(w.length>4?120:180),function(){inp().value=w.slice(0,i);}]);})(i);
    steps.push([1000,function(){var b=$('#searchForm button'),k=document.getElementById('gkey'),r=b.getBoundingClientRect();k.style.left=(r.left+r.width/2)+'px';k.style.top=(r.bottom+12)+'px';k.className='on';}],
      [380,function(){document.getElementById('gkey').className='on press';bPush($('#searchForm button'));}],
      [200,function(){$('#searchForm').classList.remove('gfoc');gNav(gHash(),function(){gReplace();});}],
      [700,function(){document.getElementById('gkey').className='';}]);
    gSeq(steps);}
  // 3. the first product is highlighted; a second later it is clicked and its window opens; a second later the animal ingredient is highlighted
  else if(k==='check'){
    gSeq([[250,function(){gCurOn(gPt(gThumb(GOK),.5,.55));}],
      [150,function(){gGlide(gPt(gThumb(GEX),.5,.55));}],
      [1000,function(){gPress(gPt(gThumb(GEX),.5,.55),gCard(GEX));}],
      [260,function(){gOpen(GEX);G.sp=function(){return [gModal()];};gReplace();}],
      [450,function(){gCurOff();}],
      [550,function(){gMarkWord();gSay(2,'no');}]]);}
  // 4. close it; the second product is highlighted and a second later opened; two seconds later: no animal ingredients, so Add to cart is clicked (and turns green)
  else if(k==='add'){var ok=gProd(GOK),x=function(){var m=gModal(),b=m&&m.querySelector('.x');if(m&&b&&b.getBoundingClientRect().top<m.getBoundingClientRect().top)m.scrollTop=0;return gPt(b);};
    gSeq([[500,function(){var m=document.querySelector('#modal.show .gmark')||gIngDd();gCurOn(gPt(m,1,1.4));}],
      [450,function(){gGlide(x());}],
      [1000,function(){gPress(x(),gModal()&&gModal().querySelector('.x'),'bpush');}],
      [260,function(){closeAll();G.sp=function(){return [gCard(GOK)];};gReplace();}],
      [1000,function(){gGlide(gPt(gThumb(GOK),.5,.55));}],
      [1000,function(){gPress(gPt(gThumb(GOK),.5,.55),gCard(GOK));}],
      [260,function(){gOpen(GOK);G.sp=function(){return [gModal()];};gReplace();}],
      [450,function(){gCurOff();}],
      [1550,function(){gMarkAll();gSay(2,'ok');}],
      [900,function(){var b=document.querySelector('#modal.show .buy .cta');if(b&&b.scrollIntoView)b.scrollIntoView({block:'nearest'});gCurOn(gPt(gIngDd(),.5,1.3));}],
      [450,function(){gGlide(gPt(document.querySelector('#modal.show .buy .cta')));}],
      [1000,function(){var b=document.querySelector('#modal.show .buy .cta');gPress(gPt(b),b,'bpush');}],
      [200,function(){setQty(ok.id,1);gBar();}],
      [700,function(){gCurOff();}]]);}} // the stage ends here: the button has turned green, "Added"
// the spotlight follows what is highlighted; the box stays put and only its pointer moves, to the side that faces the highlight
function gPlace(){if(!G.on)return;var els=gEls(),spot=document.getElementById('gspot'),tip=document.getElementById('gtip');if(!spot||!tip)return;
  var vw=innerWidth,vh=innerHeight,a=document.getElementById('gptr');
  if(!els.length){spot.className='gnone';spot.style.left=vw/2+'px';spot.style.top=vh/2+'px';spot.style.width='0px';spot.style.height='0px';if(a)a.style.opacity='0';return;}
  var L=1e9,T=1e9,R=-1e9,B=-1e9;els.forEach(function(e){var r=e.getBoundingClientRect();L=Math.min(L,r.left);T=Math.min(T,r.top);R=Math.max(R,r.right);B=Math.max(B,r.bottom);});
  var pad=7;L=Math.max(4,L-pad);T=Math.max(4,T-pad);R=Math.min(vw-4,R+pad);B=Math.min(vh-4,B+pad);
  spot.className='';spot.style.left=L+'px';spot.style.top=T+'px';spot.style.width=(R-L)+'px';spot.style.height=(B-T)+'px';
  // the pointer: a triangle from the box's edge to the highlight's edge; it stretches (and widens a little) as the highlight moves away
  if(!G.tip||!a)return;var tr={l:G.tip.l,t:G.tip.t,r:G.tip.l+tip.offsetWidth,b:G.tip.t+tip.offsetHeight},cl=function(v,lo,hi){return hi<lo?(lo+hi)/2:Math.max(lo,Math.min(hi,v));},
    wd=function(n){return cl(9+n*0.06,10,20);},dx=R<=tr.l?R-tr.l:L>=tr.r?L-tr.r:0,dy=B<=tr.t?B-tr.t:T>=tr.b?T-tr.b:0,pts=null,w,bx,by,ax,ay;
  if(dx||dy){if(Math.abs(dy)>=Math.abs(dx)){ // above or below the box (straight down/up when they overlap sideways, else to the near corner)
      by=dy>0?tr.b-2:tr.t+2;ay=dy>0?T-4:B+4;w=wd(Math.abs(ay-by));bx=dx?(dx<0?tr.l+18+w:tr.r-18-w):cl((Math.max(L,tr.l)+Math.min(R,tr.r))/2,tr.l+18+w,tr.r-18-w);ax=cl(bx,L+12,R-12);pts=[[bx-w,by],[bx+w,by],[ax,ay]];}
    else{bx=dx>0?tr.r-2:tr.l+2;ax=dx>0?L-4:R+4;w=wd(Math.abs(ax-bx));by=dy?(dy<0?tr.t+18+w:tr.b-18-w):cl((Math.max(T,tr.t)+Math.min(B,tr.b))/2,tr.t+18+w,tr.b-18-w);ay=cl(by,T+12,B-12);pts=[[bx,by-w],[bx,by+w],[ax,ay]];}
    if(Math.max(Math.abs(dx),Math.abs(dy))<5)pts=null;} // touching (or only a corner apart): no pointer needed
  if(!pts){a.style.opacity='0';return;}
  var cp='polygon('+pts.map(function(q){return Math.round(q[0])+'px '+Math.round(q[1])+'px';}).join(',')+')';a.style.webkitClipPath=cp;a.style.clipPath=cp;a.style.opacity='1';}
function gGo(d){if(!G.on)return;var n=GSTEPS.length;if(G.i+d>=n)return gEnd();G.i=Math.max(0,G.i+d);gShow();}
function gEnd(quiet){gStop();G.on=false;G.sp=null;G.tip=null;var g=document.getElementById('guide');if(g)g.remove();document.documentElement.classList.remove('inguide');
  hideErr();$('#toast').classList.remove('show');closeAll();var m=$('#modal');m.style.top='';m.style.maxHeight='';cart={};save();badge();
  var q=document.getElementById('q');if(q)q.value='';if(SS.gRet&&!quiet&&gBack2())return;if(quiet)return;
  SS.guided=1;SS.phase='brief';applyVersion(curVer());window.scrollTo(0,0);ssave();studyRender();}
window.addEventListener('resize',function(){if(G.on){gLayout(false);gPlace();}});
window.addEventListener('scroll',function(){if(G.on)gPlace();},{passive:true});
document.addEventListener('keydown',function(e){if(!G.on)return;var t=e.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))t.blur();
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopImmediatePropagation();gGo((e.key==='ArrowRight')!==(document.documentElement.dir==='rtl')?1:-1);}
  else if(e.key==='Escape'||e.key==='Tab'&&!(t&&t.closest&&t.closest('#gtip'))){e.preventDefault();e.stopImmediatePropagation();}},true);
function studyFinish(){
  if(SS.phase!=='task')return;
  var h=covered(true).length,n=curList().length;if(REQUIRE_ALL&&h<n){toast(st('needAll')(h,n));return;}
  if(h<n){closeAll();if(TASK)TASK.pauseAt=Date.now();SS.phase='confirm';studyRender();return;}
  endTask();
}
function endTask(up){
  var ids=Object.keys(cart),k=VK[curVer()],o=SS.res[k]||{};
  o.list=SS.lists[SS.step]+1;o.pos=SS.step+1;
  if(TASK){o.time=Math.round((tNow()-TASK.t0)/1000);o.paused=Math.round(TASK.paused/1000);o.pauses=TASK.npause;o.clicks=TASK.clicks;o.pages=TASK.pages;o.search=TASK.searches;o.feature=TASK.feature;}
  o.items=ids.length;o.found=covered(true).length;o.nonvegan=TASK?TASK.mistakes:0;o.offlist=TASK?TASK.offlist:0;
  o.cart=ids.map(function(id){return DATA[id][0];}).join('-');
  if(up){o.timeout=1;o.rtime=o.time;o.time=TIME_LIMIT;} // time limit reached: time = 480
  hideErr();
  SS.res[k]=o;TASK=null;SS.phase=DEMO?'done':'q';closeAll();ssave();studyRender();
}
function surveyParams(){
  var pf=SS.prolific||{};
  var q={PROLIFIC_PID:pf.PROLIFIC_PID||SS.pid,STUDY_ID:pf.STUDY_ID||'',SESSION_ID:pf.SESSION_ID||'',group:SS.group,alt:SS.alt,order:SS.order.map(function(v){return VK[v];}).join(''),lang:lang,total:SS.t0?Math.round(((SS.doneAt||Date.now())-SS.t0)/1000):''};
  ['c','f','a'].forEach(function(k){var o=SS.res[k]||{};['list','pos','time','clicks','pages','search','feature','items','found','nonvegan','offlist','paused','ease','choice','cart'].forEach(function(f){if(f==='paused'&&k!=='c')return;q[k+'_'+f]=o[f]===undefined?'':o[f];});}); // of the stop data only c_paused is sent
  var al=SS.alloc||{};q.alloc=al.mode||'local';q.seq=al.seq||'';
  return q;
}
function surveyUrl(){var q=surveyParams();
  return SURVEY_URL+(SURVEY_URL.indexOf('?')<0?'?':'&')+Object.keys(q).map(function(k){return k+'='+encodeURIComponent(q[k]);}).join('&');
}
/* ---------- backup of the survey data (study database, part 2: allocation/supabase_setup.sql) ---------- */
// Everything the survey link passes to Zoho is also saved in the study database, with a timestamp: after each
// store's questions, on the end screen, and when the participant leaves for the survey (the redirect waits up to
// 2.5 s for it). The Prolific ID and Prolific session ID are sent only as SHA-256 hashes of 'vfstudy:' + ID, the
// same coding as the allocation. Records that cannot be sent wait in this browser and are sent with the next
// record or on the next page load. Nothing is sent until the database is set up (ALLOC url and key, normally
// from config.json), and never in the demo. A failed backup never blocks or delays the study beyond 2.5 s.
var BK_KEY='vf_backup_q',BKBUSY=null;
var BACKUP=false; // the backup of the survey data in the study database is switched off: the database only does the allocation
function bkOn(){return !!(BACKUP&&STUDY&&!DEMO&&ALLOC.url&&ALLOC.key&&window.fetch&&window.crypto&&crypto.subtle&&window.TextEncoder);}
function uuid4(){if(crypto.randomUUID)return crypto.randomUUID();var b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;
  var h=Array.prototype.map.call(b,function(x){return ('0'+x.toString(16)).slice(-2);}).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);}
function bkQ(v){try{if(v===undefined)return JSON.parse(localStorage.getItem(BK_KEY)||'[]')||[];localStorage.setItem(BK_KEY,JSON.stringify(v.slice(-30)));}catch(e){}return v||[];}
function bkPost(rec){
  var ctl=window.AbortController?new AbortController():null,timer=setTimeout(function(){if(ctl)ctl.abort();},8000);
  var h={'Content-Type':'application/json','apikey':ALLOC.key};if(/^eyJ/.test(ALLOC.key))h.Authorization='Bearer '+ALLOC.key;
  return fetch(ALLOC.url.replace(/\/+$/,'')+'/rest/v1/rpc/vf_save',{method:'POST',headers:h,body:JSON.stringify({p_save:rec}),cache:'no-store',credentials:'omit',keepalive:true,signal:ctl?ctl.signal:undefined})
    .then(function(r){clearTimeout(timer);return r.status;},function(){clearTimeout(timer);return 0;});}
// send waiting records one by one, oldest first; a record the database refuses as invalid (400) is dropped; others
// (no connection, database paused, not set up yet, …) wait, up to the latest 30
function bkFlush(){if(!bkOn())return Promise.resolve();if(BKBUSY)return BKBUSY;
  var next=function(){var q=bkQ();if(!q.length)return null;var it=q[0];
    return bkPost(it.rec).then(function(st){if((st>=200&&st<300)||st===400){bkQ(bkQ().filter(function(x){return x.qid!==it.qid;}));return next();}});};
  var fin=function(){BKBUSY=null;};BKBUSY=Promise.resolve().then(next).then(fin,fin);return BKBUSY;}
function bkSave(stage){if(!bkOn()||!SS)return Promise.resolve();
  if(!SS.sid){SS.sid=uuid4();ssave();}
  var q=surveyParams(),pid=String(q.PROLIFIC_PID||''),ses=String(q.SESSION_ID||''),al=SS.alloc||{},at=new Date().toISOString(),cf=SS.cfg||{};
  delete q.PROLIFIC_PID;delete q.SESSION_ID;
  return Promise.all([sha256hex('vfstudy:'+pid),ses?sha256hex('vfstudy:'+ses):null]).then(function(h){
    var rec={session:SS.sid,pool:(al.mode==='live'||al.pool==='live')?'live':'test',pid_hash:h[0],session_hash:h[1],stage:stage,client_at:at,
      survey:SURVEY_URL,settings:{listClick:cf.lc?1:0,guide:cf.gd===0?0:1},data:q};
    var id=uuid4(),Q=bkQ();Q.push({qid:id,rec:rec});bkQ(Q);
    return bkFlush().then(function(){if(bkQ().some(function(x){return x.qid===id;}))return bkFlush();});}).then(null,function(){});} // twice: a send already running may have missed it
document.addEventListener('click',function(e){
  if(!STUDY||!SS)return;
  var ge=e.target.closest&&e.target.closest('[data-act="gopen"]');if(ge){e.stopImmediatePropagation();gTask();return;} // the Guide button (not counted as a click)
  if(TASK&&SS.phase==='task')TASK.clicks++;
  var el=e.target.closest('[data-act]');if(!el)return;var a=el.dataset.act;
  if(a==='gnext'||a==='gback'){e.stopImmediatePropagation();gGo(a==='gnext'?1:-1);return;}
  if(a==='gskip'){e.stopImmediatePropagation();gEnd();return;}
  if(a==='slist'){e.stopImmediatePropagation();closeAll();var sh='#/s/'+encodeURIComponent(L(TERMS[el.dataset.k]));if(!DEMO){if(TASK)TASK.searches++;if(location.hash===sh){route();window.scrollTo(0,0);return;}}location.hash=sh;return;}
  if(a==='tclose'){e.stopImmediatePropagation();hideErr();return;}
  if(a==='inc'&&SS.phase==='task'&&!cart[el.dataset.id]){var pr=PRODUCTS[el.dataset.id];
    if(!pr.v){e.stopImmediatePropagation();e.preventDefault();if(TASK)TASK.mistakes++;updStats();if(DEMO)errToast(st('notVd'));else errToast(st('notV'),'err',true);return;}
    if(!DEMO&&!onList(pr)){e.stopImmediatePropagation();e.preventDefault();if(TASK)TASK.offlist++;errToast(st('offL')(pname(pr)),'warn');flashList();return;}}
  if(a==='sgo'){var to=el.dataset.to;if(to==='exit'||to==='intro'){SS.phase=to;ssave();studyRender();return;}
    if(to==='task'){if(SS.phase==='confirm'){if(TASK&&TASK.pauseAt){TASK.t0+=Date.now()-TASK.pauseAt;delete TASK.pauseAt;}SS.phase='task';studyRender();}else startTask();}
    else if(to==='q')endTask();
    else{SS.phase=to;ssave();studyRender();}}
  else if(a==='sfinish')studyFinish();
  else if(a==='sans'){var r=SS.res[VK[curVer()]];r[el.dataset.k]=+el.dataset.v;ssave();
    el.parentNode.querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===el);});var nb=document.querySelector('[data-act=snext]');if(nb)nb.disabled=!(r.ease&&r.choice);}
  else if(a==='snext'){bkSave('store'+(SS.step+1));if(SS.step<2){SS.step++;SS.phase='brief';applyVersion(curVer());}else{SS.phase='done';SS.doneAt=Date.now();bkSave('done');allocFinish();}ssave();studyRender();}
  else if(a==='sskip'){clearTimeout(AUTO);AUTO=null;TASK=null;hideErr();closeAll();var o=SS.res[VK[curVer()]]||{};o.skipped=1;SS.res[VK[curVer()]]=o;
    if(SS.step<2){SS.step++;SS.phase='brief';applyVersion(curVer());}else{SS.phase='done';SS.doneAt=Date.now();bkSave('done');allocFinish();}ssave();studyRender();}
  else if(a==='srestart'){if(el.dataset.noask||confirm(st('restartQ'))){try{localStorage.removeItem(STORE_KEY);localStorage.removeItem(PEND_KEY);}catch(e){}var u=new URLSearchParams(location.search);u.delete('reset');u.delete('group');var q=u.toString();location.href=location.pathname+(q?'?'+q:'')+'#/';setTimeout(function(){location.reload();},50);}}
  else if(a==='ssurvey'){if(el.disabled)return;el.disabled=true;setTimeout(function(){el.disabled=false;},6000);
    var su=surveyUrl(),go=function(){if(go.d)return;go.d=1;(window.top||window).location.href=su;}; // the backup first (at most 2.5 s)
    if(bkOn()){bkSave('survey').then(go,go);setTimeout(go,2500);}else go();}
  else if(a==='drestart'){demoRestart();}
},true);
// the product window's "Add to cart" turns green and says "Added" once the product is really in the cart (a blocked add never gets here)
var ADDED={en:'✓ Added',zh:'✓ 已加入',he:'✓ נוסף'};
function addBtn(id){if(DEMO)return;document.querySelectorAll('#modal .buy .cta[data-id="'+id+'"]').forEach(function(b){var on=!!cart[id];b.classList.toggle('added',on);b.textContent=on?(ADDED[lang]||ADDED.en):t('add');});}
// every button looks pushed when it is clicked (mouse, touch or keyboard; Enter in the search box pushes the Search button)
function bPush(b){if(!b)return;b.classList.remove('bpush');void b.offsetWidth;b.classList.add('bpush');clearTimeout(b._bp);b._bp=setTimeout(function(){b.classList.remove('bpush');},320);}
if(!DEMO){document.addEventListener('pointerdown',function(e){var b=e.target.closest&&e.target.closest('button');if(b&&!b.disabled)bPush(b);},true);
  document.addEventListener('click',function(e){if(e.detail)return;var b=e.target.closest&&e.target.closest('button');if(b&&!b.disabled)bPush(b);},true);}
if(true){
  var _op=openProduct;openProduct=function(id){if(STUDY&&TASK&&SS.phase==='task'){TASK.pages++;if(LABELS&&PRODUCTS[id].v)TASK.feature++;}_op(id);addBtn(id);};
  var _sv=setVegan;setVegan=function(on){if(STUDY&&TASK&&on&&curVer()==='filter')TASK.feature++;_sv(on);if(DEMO&&on){veganPrompt();demoCow();}};
  if(DEMO){var _opD=openProduct;openProduct=function(id){_opD(id);var dl=document.querySelector('#modal dl');if(dl&&!document.querySelector('#modal .dingh'))dl.insertAdjacentHTML('beforebegin','<div class="dingh">'+({en:'Ingredient list',zh:'配料表',he:'רשימת רכיבים'}[lang]||'Ingredient list')+'</div>');;var pp=PRODUCTS[id],pr=document.querySelector('#modal .pinfo .price');if(pp&&pp.oid===493&&pr&&!document.querySelector('#modal .drev'))pr.insertAdjacentHTML('afterend','<span class="drev">★★★★☆<u>80,000 reviews</u></span>');if(AP.on)apGrow(id);};}
  var _sq=setQty;setQty=function(id,q){_sq(id,q);addBtn(id);if(STUDY&&SS&&SS.phase==='task'){studyRender();if(TASK&&!TASK.allf&&covered(true).length>=curList().length){TASK.allf=1;setTimeout(function(){if(SS.phase!=='task')return;if(!DEMO)toast(st('allFound'));finGlow();if(!DEMO)finLoop();},700);}
    else if(TASK&&TASK.allf&&!DEMO&&!FINT&&covered(true).length>=curList().length){setTimeout(function(){if(SS.phase!=='task'||FINT)return;finGlow();finLoop();},700);}}};
  $('#searchForm').addEventListener('submit',function(){if(STUDY&&TASK&&SS.phase==='task')TASK.searches++;});
  var _bpG=byPop;byPop=function(a,b){if(G.on){var i=a.oid===GEX?0:a.oid===GOK?1:9,j=b.oid===GEX?0:b.oid===GOK?1:9;if(i!==j)return i-j;}return _bpG(a,b);}; // gPin: during the guide, egg pasta then Alma's farfalle lead the pasta results
  window.addEventListener('hashchange',function(){if(STUDY&&TASK&&curVer()==='category'&&/^#\/c\/plant(\/|$)/.test(location.hash))TASK.feature++;});
}

/* ---------- translated names, ingredients and metric sizes (Chinese / Hebrew) ---------- */
function pname(p){var n=lang!=='en'&&TRD.n[lang]&&TRD.n[lang][p.oid];return n||p.b.en;}
function ingOf(p){var s=p.b.ingEn||'';var d=lang!=='en'&&TRD.i[lang];if(!d)return s;
  var out=s.split(/([,;.()\[\]{}:])/).map(function(t){if(/^[,;.()\[\]{}:]$/.test(t)){if(lang==='zh')return {',':'、',';':'；','.':'。','(':'（',')':'）','[':'【',']':'】','{':'（','}':'）',':':'：'}[t];return t;}
    var k=t.trim().toLowerCase().replace(/\s+/g,' ');if(!k)return t;var v=d[k];if(!v)return t;return (lang==='zh'?'':(/^\s/.test(t)?' ':''))+v;}).join('');
  return lang==='zh'?out.replace(/\s*([、；。（）【】：])\s*/g,'$1'):out;}
function sizeT(s){if(lang==='en'||!s)return s;
  var U=lang==='he'?{g:'גרם',kg:'ק"ג',ml:'מ"ל',l:'ליטר',pc:'יח\''}:{g:'g',kg:'kg',ml:'ml',l:'L',pc:'个'};
  var r=function(v){return (Math.round(v*10)/10).toString();};
  var fmt=function(v,u){if(u==='g'&&v>=1000)return r(v/1000)+' '+U.kg;if(u==='ml'&&v>=1000)return r(v/1000)+' '+U.l;return Math.round(v)+' '+U[u];};
  var pre='',m0=s.match(/^(\d+)\s*(?:-|x|×|ct\b)\s*(?=\d)/i);if(m0)pre=m0[1]+' × ';
  var m;
  if((m=s.match(/(\d+(?:\.\d+)?)\s*(kg|g|ml|lt|l)\b/i))){var u=m[2].toLowerCase(),v=parseFloat(m[1]);if(u==='kg')return pre+fmt(v*1000,'g');if(u==='lt'||u==='l')return pre+fmt(v*1000,'ml');return pre+fmt(v,u);}
  if((m=s.match(/(\d+(?:\.\d+)?)\s*fl\.?\s*oz/i)))return pre+fmt(parseFloat(m[1])*29.57,'ml');
  if((m=s.match(/(\d+(?:\.\d+)?)\s*(?:gl|gal)/i)))return pre+fmt(parseFloat(m[1])*3785,'ml');
  if((m=s.match(/(\d+(?:\.\d+)?)\s*qt/i)))return pre+fmt(parseFloat(m[1])*946,'ml');
  if((m=s.match(/(\d+(?:\.\d+)?)\s*pt\b/i)))return pre+fmt(parseFloat(m[1])*473,'ml');
  if((m=s.match(/(\d+(?:\.\d+)?)\s*oz/i)))return pre+fmt(parseFloat(m[1])*28.35,'g');
  if((m=s.match(/(\d+(?:\.\d+)?)\s*lbs?\b/i)))return pre+fmt(parseFloat(m[1])*453.6,'g');
  if((m=s.match(/^(\d+)\s*(?:each|ct|count|pk|pack|bags?)\b/i)))return m[1]+' '+U.pc;
  return s;}
// the shopping-list item a search is for: its search word or list label, any language, with or without "vegan" (English plurals too)
var ITN=null;function itemOf(q){if(!ITN){ITN={};var ks=[];LISTS.slice(0,3).forEach(function(l){l.forEach(function(x){if(ks.indexOf(x)<0)ks.push(x);});});
  ks.forEach(function(ik){var T_=TERMS[ik]||{};['en','zh','he'].forEach(function(L){[T_[L],ITEMS[ik][L]].forEach(function(n){if(!n)return;
    n=n.replace(/<[^>]+>/g,'').toLowerCase().replace(/\bvegan\b|纯素|素食|全素|טבעוני(?:ים|ות|ת)?/g,' ').replace(/\s+/g,' ').trim();if(!n)return;
    if(!ITN[n])ITN[n]=ik;if(L==='en'&&!ITN[n+'s'])ITN[n+'s']=ik;});});});}
 return ITN[q.replace(/\s+/g,' ')]||null;}
// searching a list item (filter off): the places of the first three vegan products that count for the item, the same for everyone,
// in every language and every store (weighted effort per list: 62, 85 and 107 for the 1st, 2nd and 3rd)
var LEADPOS={bread:[6,9,11],chocolate:[7,9,13],sausages:[9,12,14],milk:[10,13,15],cereal:[6,8,10],cookies:[7,10,13],burgers:[8,12,14],yogurt:[11,13,17],
  bars:[7,10,12],crackers:[9,12,16],chocmilk:[11,15,19],icecream:[12,16,20]};
// the order: non-vegan products in popularity order fill every other place up to the 3rd (before the 1st, none whose name sounds
// vegetarian, e.g. MorningStar); vegan products of other kinds (e.g. a granola bar in a "chocolate" search) come only after the 3rd;
// after it, everything left in popularity order
function leadItem(list,ks){ks=[].concat(ks);var slot={},first=1e9,last=0,E={},NV=list.filter(function(p){return !p.v;}),used={},out=[];
  // two list items on one page (e.g. crackers and bars on Snacks): each keeps its places; if both want the same place, the later one moves down one
  ks.forEach(function(k){var ok=ITEMS[k].m;E[k]=list.filter(function(p){return p.v&&ok(p);});LEADPOS[k].forEach(function(q){while(slot[q])q++;slot[q]=k;if(q<first)first=q;if(q>last)last=q;});});
  var next=function(k){var a=E[k];while(a.length&&used[a[0].id])a.shift();return a.length?a.shift():null;};
  var take=function(plain){for(var i=0;i<NV.length;i++){var p=NV[i];if(!used[p.id]&&!(plain&&ALTRX.test(p.b.en))){used[p.id]=1;return p;}}return plain?take(false):null;};
  for(var pos=1;pos<=last;pos++){var p=slot[pos]?next(slot[pos]):null;if(!p)p=take(pos<first);if(!p){for(var i=0;i<ks.length&&!p;i++)p=next(ks[i]);if(!p)break;}used[p.id]=1;out.push(p);}
  return out.concat(list.filter(function(p){return !used[p.id];}));}
var _leadNV=leadNV;leadNV=function(list,n,x){var ks=typeof x==='string'?[x]:x;return ks&&ks.length&&ks.every(function(k){return LEADPOS[k];})?leadItem(list,ks):_leadNV(list,n,x);}; // x: list item(s)
// category pages: on a page that holds vegan products of an item on the current shopping list (its shelf, e.g. Dairy > Milk, or its
// department), that item gets the same places as in a search. Shelves shared by two items (Milk: milk and chocolate milk; Sausages,
// Burgers & Deli) follow whichever item is on the current list, so vegan products of the other kind come only after its 3rd place.
// Pages with no current-list item, Fruit & Veg, the Plant-based category, the guide and the demo keep the general rule.
function catLead(d,sk){if(DEMO||!STUDY||!SS||!SS.lists||SS.phase==='guide'||LEADS[d.k]===0)return;
  var sub=null;d.subs.forEach(function(s){if(s.k===sk)sub=s;});
  var ks=(curList()||[]).filter(function(k){return LEADPOS[k]&&PRODUCTS.some(function(p){return p&&p.v&&ITEMS[k].m(p)&&inDept(p,d)&&(!sub||inSub(p,sub));});});
  if(ks.length){LEAD=1;LEADX=ks;}}
// other words for a list item (same products, nothing that says vegan): searched exactly like the item's own word, so they get the same results and places
var QALIAS={en:{'hot dog':'sausages','hot dogs':'sausages','frank':'sausages','franks':'sausages','frankfurter':'sausages','frankfurters':'sausages','hamburger':'burgers','hamburgers':'burgers',
    'frozen dessert':'icecream','frozen desserts':'icecream','ice-cream':'icecream','icecream':'icecream','yoghurt':'yogurt','yoghurts':'yogurt','granola':'bars','snack bar':'bars','snack bars':'bars'},
  zh:{'热狗':'sausages','肉肠':'sausages','汉堡包':'burgers','冷冻甜点':'icecream','雪糕':'icecream','格兰诺拉':'bars','格兰诺拉棒':'bars','谷物棒':'bars'},
  he:{'נקניקיות':'sausages','נקניקייה':'sausages','נקניקיה':'sausages','המבורגרים':'burgers','קינוח קפוא':'icecream','קרקר':'crackers','חטיפי גרנולה':'bars'}};
function viewSearch(q){LEAD=5;LEADX=0;
  if(G.on&&!DEMO&&q.trim()===gQ()){LEAD=0;return '<div class="crumb"><a href="#/">'+t('home')+'</a> › '+t('search')+'</div>'+listView(PRODUCTS.filter(function(p){return p&&secIs(p,'Pasta');}),'<h1>'+esc(t('results')(q))+'</h1>','',null);} // the guide's practice search (see gPin)
  // words must all match (AND); if nothing matches, any word may match (OR)
  var k=q.toLowerCase().trim();
  if(!DEMO){var ak=k.replace(/\bvegan\b|纯素|素食|全素|טבעוני(?:ים|ות|ת)?/g,' ').replace(/\s+/g,' ').trim(),ai=QALIAS[lang]&&QALIAS[lang][ak];if(ai)k=TERMS[ai][lang].toLowerCase();}
  var words=k.replace(/(纯素|素食)/g,' $1 ').split(/\s+/).filter(Boolean);
  var NAT=lang!=='en';
  // English store: Hebrew/Chinese list words map to the English word. Hebrew/Chinese stores: search only the names people see,
  // plus a few same-language words for products named differently (e.g. plant milks are called משקה / 豆奶)
  // (study store, English: a plural also counts, e.g. "cookies", and a few English words for products named differently, e.g. "frozen dessert" for ice cream)
  var isT=function(x,w){x=x.toLowerCase();return x===w||(!DEMO&&!NAT&&x+'s'===w);};
  // the item's name on the shopping list (without "vegan") counts as its search word too, e.g. 汉堡肉饼 finds what 汉堡 finds
  var isL=function(tk,w){var l=!DEMO&&ITEMS[tk]&&ITEMS[tk][lang];return !!l&&l.replace(/<[^>]+>/g,'').toLowerCase().replace(/\bvegan\b|纯素|素食|全素|טבעוני(?:ים|ות|ת)?/g,' ').replace(/\s+/g,' ').trim()===w;};
  var syn=function(w){var out=[w];for(var tk in TERMS){var T_=TERMS[tk],lb=isL(tk,w);if(lb||[T_.en,T_.zh,T_.he].some(function(x){return isT(x,w);})){if(NAT){if(lb)out.push(T_[lang]);if(lb||isT(T_[lang],w))out=out.concat(NSYN[lang][tk]||[]);}else{out.push(T_.en);if(!DEMO)out=out.concat(NSYN.en[tk]||[]);}}}return out;};
  // in the Hebrew and Chinese stores the brand is not shown, so it must not match either (e.g. 'Hamburger Helper' for המבורגר)
  var noBrand=function(p){var b=lang!=='en'&&TRD.br&&TRD.br[p.oid];if(!b)return p.b.en;var i=p.b.en.toLowerCase().indexOf(b.toLowerCase());return i<0?p.b.en:p.b.en.slice(0,i)+p.b.en.slice(i+b.length);};
  var hay=function(p,w){return (NAT&&!/[a-z]/.test(w||'')?pname(p):noBrand(p)+' '+pname(p)).toLowerCase();};
  var has=function(p,w){var h=hay(p,w);return syn(w).some(function(a){return h.indexOf(a)>=0;});};
  var all=PRODUCTS.filter(function(p){return has(p,k);});
  if(!all.length&&words.length>1)all=PRODUCTS.filter(function(p){return words.every(function(w){return has(p,w);});});
  // "vegan ..." searches: no product name says vegan, so search for the rest (e.g. "vegan ice cream" finds ice cream, not everything with "ice" or "cream")
  var core=k.replace(/\bvegan\b|纯素|素食|全素|טבעוני(?:ים|ות|ת)?/g,' ').replace(/\s+/g,' ').trim(),cw=core.split(' ');
  var lk=DEMO?null:itemOf(core||k);if(lk&&LEADPOS[lk]){LEAD=1;LEADX=lk;}
  if(!all.length&&!DEMO&&core&&core!==k){all=PRODUCTS.filter(function(p){return has(p,core);});
    if(!all.length&&cw.length>1)all=PRODUCTS.filter(function(p){return cw.every(function(w){return has(p,w);});});}
  var strict=DEMO&&/\bvegan\b|纯素|素食|טבעונ/i.test(k); // demo only: no looser matches for a "vegan …" search
  if(!all.length&&words.length>1&&!strict)all=PRODUCTS.filter(function(p){return words.some(function(w){return has(p,w);});});
  // Chinese has no spaces: fall back to 2-character pieces, then single characters
  if(!all.length&&!strict&&/[\u4e00-\u9fff]/.test(k)){var cj=k.replace(/[^\u4e00-\u9fff]/g,''),bi=[];for(var i=0;i<cj.length-1;i++)bi.push(cj.substr(i,2));
    all=PRODUCTS.filter(function(p){var h=hay(p);return bi.some(function(w){return h.indexOf(w)>=0;});});
    if(!all.length)all=PRODUCTS.filter(function(p){var h=hay(p);return cj.split('').some(function(c){return h.indexOf(c)>=0;});});}
  // a "chocolate" or "milk" search leaves out chocolate milk (its own list item); "chocolate milk", 巧克力牛奶 or שוקו still find it
  if(!DEMO){var CW=/chocolate|cocoa|cacao|巧克力|可可|שוקו/,MW=/milk|奶|חלב|משקה/;
    if((CW.test(k)||MW.test(k))&&!(CW.test(k)&&MW.test(k))&&!/שוקו(?!לד)/.test(k)){var nc=all.filter(function(p){return !ITEMS.chocmilk.m(p);});if(nc.length)all=nc;}}
  if(DEMO&&!byPop.pin){var bp0=byPop;byPop=function(a,b){var i=DPIN.indexOf(a.oid),j=DPIN.indexOf(b.oid);return (i>=0||j>=0)?(i<0?99:i)-(j<0?99:j):bp0(a,b);};byPop.pin=1;} // demo: Arnold, then Bunny Bread first
  return '<div class="crumb"><a href="#/">'+t('home')+'</a> › '+t('search')+'</div>'+listView(all,'<h1>'+esc(t('results')(q))+'</h1>','',null);
}

/* ---------- timer and mistake counter in the task bar ---------- */
function STATS(){return '<span class="tbst"><span class="tbt">⏱ <b class="tbTime">'+fmtT(statT())+'</b></span><span class="tbm">'+st('mist')+': <b class="tbMist">'+statM()+'</b></span>'+(gAvail()?'<button class="tbg" data-act="gopen" title="'+st('gBtnT')+'">'+st('gBtn')+'</button>':'')+'</span>';}
// the quick guide is optional: a Guide button next to the timer in every store (guide setting on). It stops the timer, puts the
// participant's cart aside (the guide has its own practice list and cart) and, when it ends, brings back the same page and cart and
// starts the timer again. Clicks, product pages and searches during the guide are not counted. Whether it was used is not recorded.
// phones: once the participant scrolls down in a store, the task bar keeps only the shopping list (html.tbmin; the first
// line comes back near the top of the page). The two thresholds keep it from flickering when the bar's height changes.
function tbMin(){var on=STUDY&&!DEMO&&SS&&SS.phase==='task'&&window.matchMedia&&matchMedia('(max-width:760px)').matches,c=document.documentElement.classList,y=window.scrollY||0;
  if(!on){c.remove('tbmin');return;}if(y>90)c.add('tbmin');else if(y<20)c.remove('tbmin');}
window.addEventListener('scroll',tbMin,{passive:true});window.addEventListener('resize',tbMin);
function gAvail(){return STUDY&&!DEMO&&SS&&SS.phase==='task'&&!!TASK&&!(SS.cfg&&!SS.cfg.gd);}
function gTask(){if(!gAvail())return;idleGo();closeAll();hideErr();TASK.pauseAt=Date.now();
  SS.gRet={cart:cart,hash:location.hash||'#/',y:window.scrollY||0,vg:vegan,sort:sort,deal:onlyDeal,limit:limit};cart={};save();badge();G.i=0;SS.phase='guide';ssave();studyRender();}
function gBack2(){var r=SS.gRet;delete SS.gRet;if(!r)return false;
  if(TASK){if(TASK.pauseAt){TASK.t0+=Date.now()-TASK.pauseAt;delete TASK.pauseAt;}TASK.last=Date.now();}
  SS.phase=TASK?'task':'brief';applyVersion(curVer()); // (this empties the cart and turns the filter off: both are put back as they were)
  cart=r.cart||{};save();badge();vegan=!!r.vg;document.documentElement.classList.toggle('vg',vegan);if(r.sort)sort=r.sort;onlyDeal=!!r.deal;if(r.limit)limit=r.limit;chrome();
  ssave();studyRender();
  if(decodeURIComponent(location.hash||'#/')===decodeURIComponent(r.hash))route();else location.hash=r.hash;
  setTimeout(function(){window.scrollTo(0,r.y);},60);return true;}
function curRes(){return (SS&&SS.res[VK[curVer()]])||{};}
function statT(){if(TASK)return (tNow()-TASK.t0)/1000;var o=curRes();return SS&&SS.phase==='brief'?0:(o.rtime||o.time||0);} // rtime: the real time when the time limit was reached
function statM(){if(TASK)return TASK.mistakes;var o=curRes();return SS&&SS.phase==='brief'?0:(o.nonvegan||0);}
function fmtT(s){s=Math.floor(s);return Math.floor(s/60)+':'+('0'+s%60).slice(-2);}
function updStats(){var tt=fmtT(statT()),m=String(statM());document.querySelectorAll('.tbTime').forEach(function(a){a.textContent=tt;});document.querySelectorAll('.tbMist').forEach(function(b){if(b.textContent!==m){b.textContent=m;var w=b.parentNode;w.classList.remove('bump');void w.offsetWidth;w.classList.add('bump');}});}
setInterval(function(){if(!TASK)document.documentElement.classList.remove('tpaused');if(STUDY&&TASK&&!DEMO&&SS.phase==='task'&&statT()>=TIME_LIMIT){endTask(true);return;}if(STUDY&&TASK){if(SS.phase==='task'&&!TASK.idleAt&&Date.now()-TASK.last>IDLE_MS)idleStop(TASK.last+IDLE_MS);updStats();}},500);
// the store's timer stops while the participant is away (tab hidden, window minimised, phone locked) and when there has been no
// input for 30 seconds (it then stops as of the 30th second); any mouse, touch, scroll or key input starts it again.
// The time stopped is sent as X_paused (seconds) and the number of stops as X_pauses. Not in the demo, which plays itself.
var IDLE_MS=30000,TIME_LIMIT=480; // TIME_LIMIT: after 8 minutes on the store's timer, an automatic checkout
function tNow(){return TASK.pauseAt||TASK.idleAt||Date.now();}
function idleStop(at){if(DEMO||!TASK||TASK.idleAt||TASK.pauseAt||SS.phase!=='task')return;TASK.idleAt=Math.min(at,Date.now());TASK.npause++;document.documentElement.classList.add('tpaused');updStats();}
function idleGo(){var now=Date.now();TASK.last=now;if(!TASK.idleAt)return;var d=now-TASK.idleAt;TASK.t0+=d;TASK.paused+=d;delete TASK.idleAt;document.documentElement.classList.remove('tpaused');updStats();}
['pointerdown','pointermove','keydown','wheel','touchstart','scroll'].forEach(function(ev){window.addEventListener(ev,function(){if(STUDY&&TASK&&!document.hidden)idleGo();},{capture:true,passive:true});});
document.addEventListener('visibilitychange',function(){if(!STUDY||!TASK)return;if(document.hidden)idleStop(Date.now());else idleGo();});
