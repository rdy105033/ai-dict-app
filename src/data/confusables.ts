export type ConfusableCategory = 'spelling' | 'phrasal';

export interface ConfusableWordDetail {
  word: string;
  pos: string;
  meaning_zh: string;
  collocation: string;
  example_en: string;
  example_zh: string;
}

export interface ConfusableQuizQuestion {
  sentence: string;
  options: string[];
  answer: string;
  explanation_zh: string;
}

export interface ConfusableGroup {
  id: string;
  category: ConfusableCategory;
  title: string;
  tip_zh: string;
  items: ConfusableWordDetail[];
  quizzes: ConfusableQuizQuestion[];
}

export const INITIAL_CONFUSABLE_GROUPS: ConfusableGroup[] = [
  {
    id: 'adapt-adopt-adept',
    category: 'spelling',
    title: 'adapt / adopt / adept',
    tip_zh: '口訣：a「pt」像「變」形適應（adapt）；o 像「抱」小孩領養（adopt）；e 像「專」家（adept）。',
    items: [
      {
        word: 'adapt',
        pos: 'v.',
        meaning_zh: '適應、改編',
        collocation: 'adapt (oneself) to + N/V-ing',
        example_en: 'Freshmen need time to adapt to the new high school environment.',
        example_zh: '高一新生需要時間適應新的高中環境。',
      },
      {
        word: 'adopt',
        pos: 'v.',
        meaning_zh: '採納（方法）、領養',
        collocation: 'adopt a policy / strategy',
        example_en: 'The school decided to adopt a new approach to English teaching.',
        example_zh: '學校決定採納新的英語教學方法。',
      },
      {
        word: 'adept',
        pos: 'adj.',
        meaning_zh: '熟練的、擅長的',
        collocation: 'be adept at + N/V-ing',
        example_en: 'She is adept at solving complex math problems under pressure.',
        example_zh: '她擅長在壓力下解決複雜的數學問題。',
      },
    ],
    quizzes: [
      {
        sentence: 'To survive in a rapidly changing market, companies must quickly ______ to new technologies.',
        options: ['adapt', 'adopt', 'adept', 'adore'],
        answer: 'adapt',
        explanation_zh: '後方搭配介系詞 to，語意為「適應新科技」，故選 adapt (v.)。',
      },
      {
        sentence: 'The city council voted to ______ stricter regulations to reduce plastic waste.',
        options: ['adapt', 'adopt', 'adept', 'adjust'],
        answer: 'adopt',
        explanation_zh: '後方直接接受詞 stricter regulations（更嚴格的法規），語意為「採納、通過」，故選 adopt。',
      },
    ],
  },
  {
    id: 'assure-ensure-insure',
    category: 'spelling',
    title: 'assure / ensure / insure',
    tip_zh: '口訣：assure「告訴人」使安心（assure sb of sth）；ensure「使某事確定發生」（ensure that...）；insure「花錢買保險」（insure against）。',
    items: [
      {
        word: 'assure',
        pos: 'vt.',
        meaning_zh: '向（某人）保證、使確信',
        collocation: 'assure sb of sth / assure sb that...',
        example_en: 'The coach assured the players that their hard work would pay off.',
        example_zh: '教練向球員保證他們的努力終會有回報。',
      },
      {
        word: 'ensure',
        pos: 'vt.',
        meaning_zh: '確保、保證（結果實現）',
        collocation: 'ensure safety / ensure that...',
        example_en: 'Please double-check your answers to ensure accuracy.',
        example_zh: '請再次檢查你的答案以確保準確性。',
      },
      {
        word: 'insure',
        pos: 'vt.',
        meaning_zh: '為……投保、上保險',
        collocation: 'insure one’s house against fire',
        example_en: 'It is wise to insure your luggage before traveling abroad.',
        example_zh: '出國旅遊前為行李投保是明智的。',
      },
    ],
    quizzes: [
      {
        sentence: 'Strict food safety inspections are carried out to ______ that every meal is clean and healthy.',
        options: ['assure', 'ensure', 'insure', 'endure'],
        answer: 'ensure',
        explanation_zh: '後接 that 子句且無「人」當受詞，表示「確保某事發生」，故選 ensure。',
      },
      {
        sentence: 'The doctor ______ the worried parents that the surgery had been completely successful.',
        options: ['assured', 'ensured', 'insured', 'assumed'],
        answer: 'assured',
        explanation_zh: 'assure sb that... 表示「向某人保證／讓某人安心」，受詞為人（the worried parents）。',
      },
    ],
  },
  {
    id: 'conscience-conscious',
    category: 'spelling',
    title: 'conscience / conscious / conscientious',
    tip_zh: '口訣：con + science（內心的科學規則）→ 良心（conscience）；-ous 形容詞「有意識的、察覺的」（conscious）；中間多 tient → 認真盡責的（conscientious）。',
    items: [
      {
        word: 'conscience',
        pos: 'n.',
        meaning_zh: '良心、道德心',
        collocation: 'a clear / guilty conscience',
        example_en: 'He returned the lost wallet because his conscience would not let him keep it.',
        example_zh: '他歸還了遺失的皮夾，因為他的良心不允許他留下它。',
      },
      {
        word: 'conscious',
        pos: 'adj.',
        meaning_zh: '有意識的、意識到的、清醒的',
        collocation: 'be conscious of + N',
        example_en: 'Young people today are becoming more conscious of environmental protection.',
        example_zh: '現今年輕人越來越有環保意識。',
      },
      {
        word: 'conscientious',
        pos: 'adj.',
        meaning_zh: '盡責的、認真的、一絲不苟的',
        collocation: 'a conscientious student / worker',
        example_en: 'As a conscientious team leader, Mia checks every detail before the presentation.',
        example_zh: '身為一位盡責的隊長，米亞在簡報前會檢查每一個細節。',
      },
    ],
    quizzes: [
      {
        sentence: 'Consumers are increasingly ______ of how fast fashion impacts global water resources.',
        options: ['conscience', 'conscious', 'conscientious', 'cautious'],
        answer: 'conscious',
        explanation_zh: 'be conscious of... 表示「意識到、察覺到……」，為學測克漏字常見搭配。',
      },
      {
        sentence: 'Even though nobody saw the accident, his ______ urged him to leave a note on the car.',
        options: ['conscience', 'conscious', 'consciousness', 'consequence'],
        answer: 'conscience',
        explanation_zh: '語意為「他的良心催促他留下紙條」，故選名詞 conscience。',
      },
    ],
  },
  {
    id: 'principal-principle',
    category: 'spelling',
    title: 'principal / principle',
    tip_zh: '口訣：結尾是 pal（朋友／人）→ 校長、主要的（principal）；結尾是 ple（rule 規則）→ 原則、原理（principle）。',
    items: [
      {
        word: 'principal',
        pos: 'n./adj.',
        meaning_zh: '校長、負責人；主要的、首要的',
        collocation: 'the school principal / the principal reason',
        example_en: 'Our high school principal delivered an inspiring speech at the graduation ceremony.',
        example_zh: '我們的高中校長在畢業典禮上發表了鼓舞人心的演說。',
      },
      {
        word: 'principle',
        pos: 'n.',
        meaning_zh: '原則、準則、科學原理',
        collocation: 'stick to one’s principles / in principle',
        example_en: 'Fairness is the fundamental principle behind this school policy.',
        example_zh: '公平是這項校規背後的基本原則。',
      },
    ],
    quizzes: [
      {
        sentence: 'Lack of sleep is one of the ______ causes of poor concentration during morning classes.',
        options: ['principal', 'principle', 'primary', 'private'],
        answer: 'principal',
        explanation_zh: '空格修飾名詞 causes，需要形容詞「主要的」，故選結尾為 -al 的 principal。',
      },
      {
        sentence: 'No matter how tempting the offer was, she refused to compromise her moral ______.',
        options: ['principals', 'principles', 'particles', 'privileges'],
        answer: 'principles',
        explanation_zh: '語意為「拒絕妥協自己的道德原則」，故選複數名詞 principles。',
      },
    ],
  },
  {
    id: 'arise-arouse-raise-rise',
    category: 'spelling',
    title: 'arise / arouse / raise / rise',
    tip_zh: '口訣：a 開頭多抽象——問題「出現」arise（不及物）、情緒「喚起」arouse（及物）；r 開頭多具體——rise 自己升（不及物）、raise 舉起/籌募（及物）。',
    items: [
      {
        word: 'arise',
        pos: 'vi.',
        meaning_zh: '（問題、機會）出現、產生',
        collocation: 'problems / conflicts arise',
        example_en: 'Unexpected problems may arise if we do not plan carefully.',
        example_zh: '如果我們不仔細規劃，可能會出現意想不到的問題。',
      },
      {
        word: 'arouse',
        pos: 'vt.',
        meaning_zh: '喚起、激起（興趣、懷疑）',
        collocation: 'arouse curiosity / suspicion',
        example_en: 'The documentary aroused public awareness of ocean pollution.',
        example_zh: '這部紀錄片喚起了大眾對海洋污染的意識。',
      },
      {
        word: 'raise',
        pos: 'vt.',
        meaning_zh: '舉起、提高、扶養、籌募',
        collocation: 'raise money / raise a question',
        example_en: 'Students held a charity sale to raise funds for stray animals.',
        example_zh: '學生舉辦義賣為流浪動物籌募資金。',
      },
      {
        word: 'rise',
        pos: 'vi.',
        meaning_zh: '上升、上漲、起身',
        collocation: 'prices / temperatures rise',
        example_en: 'Global sea levels continue to rise due to climate change.',
        example_zh: '由於氣候變遷，全球海平面持續上升。',
      },
    ],
    quizzes: [
      {
        sentence: 'The mysterious disappearance of the painting ______ the detective’s suspicion.',
        options: ['arose', 'aroused', 'rose', 'raised'],
        answer: 'aroused',
        explanation_zh: '後方接受詞 suspicion（懷疑），表示「激起／喚起懷疑」，需用及物動詞 aroused。',
      },
      {
        sentence: 'Whenever difficulties ______ in our team, we hold a meeting to discuss solutions.',
        options: ['arise', 'arouse', 'raise', 'lift'],
        answer: 'arise',
        explanation_zh: '主詞是 difficulties（困難），後方無受詞，表示「問題出現／產生」，用不及物動詞 arise。',
      },
    ],
  },
  {
    id: 'attribute-contribute-distribute',
    category: 'spelling',
    title: 'attribute / contribute / distribute',
    tip_zh: '字根 tribute（給予）：at- 給原因「歸因於」；con- 共同給「貢獻／促成」；dis- 分開給「分配／發送」。',
    items: [
      {
        word: 'attribute',
        pos: 'v./n.',
        meaning_zh: '把……歸因於；特質',
        collocation: 'attribute A to B（把A歸因於B）',
        example_en: 'The athlete attributed his success to daily discipline and teamwork.',
        example_zh: '這位運動員將他的成功歸因於每日的自律與團隊合作。',
      },
      {
        word: 'contribute',
        pos: 'v.',
        meaning_zh: '貢獻、捐獻、促成（導致）',
        collocation: 'contribute to + N/V-ing',
        example_en: 'Lack of sleep can contribute to poor concentration in class.',
        example_zh: '睡眠不足會導致上課注意力不集中。',
      },
      {
        word: 'distribute',
        pos: 'v.',
        meaning_zh: '分配、分發、散佈',
        collocation: 'distribute supplies to victims',
        example_en: 'Volunteers distributed food and clean water to the flood victims.',
        example_zh: '志工將食物與乾淨的水分發給水災災民。',
      },
    ],
    quizzes: [
      {
        sentence: 'Many doctors believe that excessive screen time ______ to sleep disorders among teenagers.',
        options: ['attributes', 'contributes', 'distributes', 'substitutes'],
        answer: 'contributes',
        explanation_zh: 'contribute to 表示「促成、導致（某結果）」，為學測克漏字超高頻搭配。',
      },
      {
        sentence: 'The teacher asked the monitor to ______ the exam papers before the bell rang.',
        options: ['attribute', 'contribute', 'distribute', 'constitute'],
        answer: 'distribute',
        explanation_zh: '語意為「發放考卷」，故選 distribute（分發、分配）。',
      },
    ],
  },
  {
    id: 'complement-compliment',
    category: 'spelling',
    title: 'complement / compliment',
    tip_zh: '口訣：中間是「e」像 complete（使完整）→ 互補、補充；中間是「i」像 I like you → 讚美、稱讚。',
    items: [
      {
        word: 'complement',
        pos: 'v./n.',
        meaning_zh: '補充、使完美結合；互補物',
        collocation: 'complement each other',
        example_en: 'Her practical skills complement his creative ideas perfectly.',
        example_zh: '她的實務能力與他的創意點子完美互補。',
      },
      {
        word: 'compliment',
        pos: 'n./v.',
        meaning_zh: '讚美、恭維；稱讚',
        collocation: 'pay a compliment to sb',
        example_en: 'The professor paid her a high compliment on her well-structured essay.',
        example_zh: '教授對她結構嚴謹的作文給予高度讚美。',
      },
    ],
    quizzes: [
      {
        sentence: 'The fresh lemon sauce really ______ the rich flavor of the grilled fish.',
        options: ['complements', 'compliments', 'implements', 'supplements'],
        answer: 'complements',
        explanation_zh: '語意為「清爽的檸檬醬與烤魚的濃郁風味相得益彰（互補）」，選中間為 e 的 complements。',
      },
      {
        sentence: 'Visitors often ______ the locals on their warm hospitality and delicious street food.',
        options: ['complement', 'compliment', 'compromise', 'comprehend'],
        answer: 'compliment',
        explanation_zh: 'compliment sb on sth 表示「因某事稱讚某人」，中間為 i。',
      },
    ],
  },
  {
    id: 'economic-economical',
    category: 'spelling',
    title: 'economic / economical',
    tip_zh: '口訣：字尾 -ic 較短，指國家大局的「經濟上的」；字尾 -ical 較長，指精打細算「節省的、實惠的」。',
    items: [
      {
        word: 'economic',
        pos: 'adj.',
        meaning_zh: '經濟（學）的、商業的',
        collocation: 'economic growth / crisis',
        example_en: 'Tourism plays a vital role in the island’s economic development.',
        example_zh: '觀光業在該島嶼的經濟發展中扮演關鍵角色。',
      },
      {
        word: 'economical',
        pos: 'adj.',
        meaning_zh: '節省的、省錢的、經濟實惠的',
        collocation: 'an economical car / way',
        example_en: 'Taking the MRT is much more economical than driving a car in Taipei.',
        example_zh: '在台北搭捷運比開車省錢得多。',
      },
    ],
    quizzes: [
      {
        sentence: 'Buying fruits in season is both healthy and ______ for college students on a tight budget.',
        options: ['economic', 'economical', 'electric', 'electronic'],
        answer: 'economical',
        explanation_zh: '後方提到「預算有限的大學生」，語意為「省錢、經濟實惠的」，故選 economical。',
      },
    ],
  },
  {
    id: 'phrasal-take',
    category: 'phrasal',
    title: 'take 家族片語（over / on / up / after）',
    tip_zh: '口訣：over 跨過去「接管」；on 扛上肩「承擔／雇用」；up 拿起來「開始從事／佔據」；after 跟在後面「長得像」。',
    items: [
      {
        word: 'take over',
        pos: 'phr.',
        meaning_zh: '接管、接任、佔領',
        collocation: 'take over the family business',
        example_en: 'AI is unlikely to completely take over jobs that require deep empathy.',
        example_zh: '人工智慧不太可能完全取代需要高度同理心的工作。',
      },
      {
        word: 'take on',
        pos: 'phr.',
        meaning_zh: '承擔（責任）、雇用、呈現',
        collocation: 'take on more responsibility',
        example_en: 'Never take on more tasks than you can handle before the exam.',
        example_zh: '考前千萬不要承擔超過自己負荷的任務。',
      },
      {
        word: 'take up',
        pos: 'phr.',
        meaning_zh: '開始從事（嗜好）、佔據（時間／空間）',
        collocation: 'take up jogging / take up space',
        example_en: 'My grandfather took up painting after he retired at sixty-five.',
        example_zh: '我爺爺在六十五歲退休後開始學畫畫。',
      },
      {
        word: 'take after',
        pos: 'phr.',
        meaning_zh: '（外貌或個性）像某位長輩',
        collocation: 'take after her mother',
        example_en: 'Everyone says Jason takes after his father in both looks and humor.',
        example_zh: '大家都說傑森在外貌和幽默感上都很像他爸爸。',
      },
    ],
    quizzes: [
      {
        sentence: 'To relieve academic stress, Emily decided to ______ yoga every weekend.',
        options: ['take up', 'take over', 'take after', 'take off'],
        answer: 'take up',
        explanation_zh: '後方接興趣嗜好 yoga，表示「開始從事某項活動」，故選 take up。',
      },
      {
        sentence: 'After the manager resigned, a young engineer was appointed to ______ the department.',
        options: ['take after', 'take over', 'take up', 'take in'],
        answer: 'take over',
        explanation_zh: '經理辭職後由工程師「接管」部門，故選 take over。',
      },
    ],
  },
  {
    id: 'phrasal-turn',
    category: 'phrasal',
    title: 'turn 家族片語（down / out / up / into）',
    tip_zh: '口訣：down 往下壓「拒絕／調小」；out 翻出來「結果是（prove）」；up 往上冒「出現／調大」；into 變成。',
    items: [
      {
        word: 'turn down',
        pos: 'phr.',
        meaning_zh: '拒絕（邀請、工作）、調低音量',
        collocation: 'turn down an offer / invitation',
        example_en: 'She turned down the job offer in Taipei to stay closer to her family.',
        example_zh: '為了離家人近一點，她拒絕了台北的工作錄取通知。',
      },
      {
        word: 'turn out',
        pos: 'phr.',
        meaning_zh: '結果是、證明是；出席',
        collocation: 'turn out to be + adj./N',
        example_en: 'The rainy morning eventually turned out to be a sunny afternoon.',
        example_zh: '下雨的早晨最終轉變為晴朗的下午。',
      },
      {
        word: 'turn up',
        pos: 'phr.',
        meaning_zh: '出現、露面、調高音量',
        collocation: 'turn up late / turn up the volume',
        example_en: 'We waited for an hour, but the guest speaker never turned up.',
        example_zh: '我們等了一個小時，但客座講者始終沒有露面。',
      },
    ],
    quizzes: [
      {
        sentence: 'Although the experiment looked hopeless at first, it ______ to be a major breakthrough.',
        options: ['turned down', 'turned out', 'turned up', 'turned off'],
        answer: 'turned out',
        explanation_zh: 'turn out to be... 為學測閱讀與作文極常考句型，意為「結果是、證明是」。',
      },
      {
        sentence: 'I had to ______ his invitation to the concert because I needed to prepare for finals.',
        options: ['turn down', 'turn out', 'turn on', 'turn into'],
        answer: 'turn down',
        explanation_zh: '因為要準備期末考而「拒絕」演唱會邀請，故選 turn down。',
      },
    ],
  },
  {
    id: 'phrasal-put',
    category: 'phrasal',
    title: 'put 家族片語（off / out / up with / forward）',
    tip_zh: '口訣：off 推開「延期」；out 弄熄「撲滅／出版」；up with 舉起來一起扛「忍受（tolerate）」；forward 往前放「提出（意見）」。',
    items: [
      {
        word: 'put off',
        pos: 'phr.',
        meaning_zh: '延期、推遲（= postpone）',
        collocation: 'put off + V-ing / meeting',
        example_en: 'The outdoor concert was put off until next Sunday due to the typhoon.',
        example_zh: '由於颱風來襲，戶外演唱會被延期到下週日。',
      },
      {
        word: 'put out',
        pos: 'phr.',
        meaning_zh: '撲滅（火）、熄滅、出版',
        collocation: 'put out a fire',
        example_en: 'Firefighters arrived within ten minutes and quickly put out the blaze.',
        example_zh: '消防員在十分鐘內趕到並迅速撲滅了大火。',
      },
      {
        word: 'put up with',
        pos: 'phr.',
        meaning_zh: '忍受、容忍（= tolerate / endure）',
        collocation: 'put up with the noise',
        example_en: 'It is hard to put up with constant construction noise early in the morning.',
        example_zh: '一大早很難忍受持續不斷的施工噪音。',
      },
      {
        word: 'put forward',
        pos: 'phr.',
        meaning_zh: '提出（計畫、理論、建議）',
        collocation: 'put forward a proposal',
        example_en: 'Scientists have put forward several theories to explain the phenomenon.',
        example_zh: '科學家已提出幾項理論來解釋這個現象。',
      },
    ],
    quizzes: [
      {
        sentence: 'I can no longer ______ my roommate’s messy habits; we need to have a serious talk.',
        options: ['put up with', 'put forward', 'put off', 'put out'],
        answer: 'put up with',
        explanation_zh: '語意為「再也無法忍受室友凌亂的習慣」，故選 put up with（忍受）。',
      },
      {
        sentence: 'Never ______ until tomorrow what you can finish today.',
        options: ['put off', 'put out', 'put on', 'put away'],
        answer: 'put off',
        explanation_zh: '名言「今日事，今日畢（不要把今天能完成的事拖延到明天）」，用 put off。',
      },
    ],
  },
  {
    id: 'phrasal-break',
    category: 'phrasal',
    title: 'break 家族片語（down / out / into / through）',
    tip_zh: '口訣：down 垮下來「故障／崩潰／拆解」；out 爆出來「突然爆發」；into 闖進去「破門而入」；through 穿過去「重大突破」。',
    items: [
      {
        word: 'break down',
        pos: 'phr.',
        meaning_zh: '（機器）故障、（情緒）崩潰、分解（物質）',
        collocation: 'the car broke down / break down plastics',
        example_en: 'Certain bacteria can break down plastic waste into harmless materials.',
        example_zh: '某些細菌能將塑膠廢料分解為無害物質。',
      },
      {
        word: 'break out',
        pos: 'phr.',
        meaning_zh: '（戰爭、火災、疫情）突然爆發',
        collocation: 'a fire / war broke out',
        example_en: 'A fierce wildfire broke out in the national park during the dry season.',
        example_zh: '乾燥季節期間，國家公園內突然爆發了一場猛烈的野火。',
      },
      {
        word: 'break into',
        pos: 'phr.',
        meaning_zh: '強行闖入、突然開始（笑／哭）',
        collocation: 'break into a house / break into laughter',
        example_en: 'Police are investigating who tried to break into the museum last night.',
        example_zh: '警方正在調查昨晚是誰企圖闖入博物館。',
      },
      {
        word: 'break through',
        pos: 'phr.',
        meaning_zh: '突破（障礙、防線）',
        collocation: 'break through the clouds / barriers',
        example_en: 'After years of research, the medical team finally broke through the barrier.',
        example_zh: '經過多年的研究，醫療團隊終於突破了障礙。',
      },
    ],
    quizzes: [
      {
        sentence: 'The delivery truck ______ on the highway, delaying all the packages by three hours.',
        options: ['broke down', 'broke out', 'broke into', 'broke off'],
        answer: 'broke down',
        explanation_zh: '交通工具或機器半路「故障抛錨」，用 break down。',
      },
      {
        sentence: 'When the fire alarm rang, panic ______ among the audience in the crowded theater.',
        options: ['broke out', 'broke down', 'broke up', 'broke into'],
        answer: 'broke out',
        explanation_zh: '戰爭、火災、恐慌或疫情「突然爆發」，使用不及物片語 break out。',
      },
    ],
  },
];
