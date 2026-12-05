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
    id: 'affect-effect',
    category: 'spelling',
    title: 'affect / effect',
    tip_zh: '口訣：A（Action）當動詞「影響」；E（End result）常當名詞「效果／結果」，當動詞則解作「使實現、促成」。',
    items: [
      {
        word: 'affect',
        pos: 'vt.',
        meaning_zh: '影響（＝ influence）；使感動',
        collocation: 'deeply affect / affect one’s mood',
        example_en: 'Air pollution can seriously affect the respiratory health of children.',
        example_zh: '空氣污染會嚴重影響兒童的呼吸道健康。',
      },
      {
        word: 'effect',
        pos: 'n./vt.',
        meaning_zh: '效果、影響；使發生、促成',
        collocation: 'have an effect on + N / take effect',
        example_en: 'The new traffic law will take effect starting next month.',
        example_zh: '新的交通法規將於下個月開始生效。',
      },
    ],
    quizzes: [
      {
        sentence: 'Staying up late before an exam can negatively ______ your memory and focus.',
        options: ['affect', 'effect', 'effort', 'afford'],
        answer: 'affect',
        explanation_zh: '句中缺少動詞「影響」，直接接受詞 your memory and focus，故選動詞 affect。',
      },
      {
        sentence: 'Social media has a profound ______ on how teenagers perceive themselves.',
        options: ['affect', 'effect', 'affection', 'infect'],
        answer: 'effect',
        explanation_zh: 'have an effect on 為學測必考名詞搭配句型，故選名詞 effect。',
      },
    ],
  },
  {
    id: 'assure-ensure-insure',
    category: 'spelling',
    title: 'assure / ensure / insure',
    tip_zh: '口訣：assure「告訴人」使安心（assure sb）；ensure「確保事」一定發生（ensure sth）；insure「花錢買」保險（insurance）。',
    items: [
      {
        word: 'assure',
        pos: 'vt.',
        meaning_zh: '向（某人）保證、使確信',
        collocation: 'assure sb of sth / assure sb that...',
        example_en: 'The doctor assured the patient that the surgery was completely safe.',
        example_zh: '醫生向病人保證這場手術完全安全。',
      },
      {
        word: 'ensure',
        pos: 'vt.',
        meaning_zh: '確保、保證（某事發生）',
        collocation: 'ensure safety / ensure that...',
        example_en: 'Please double-check your answers to ensure accuracy.',
        example_zh: '請再三檢查你的答案以確保準確性。',
      },
      {
        word: 'insure',
        pos: 'vt.',
        meaning_zh: '為……投保、保險',
        collocation: 'insure one’s car / house against fire',
        example_en: 'It is wise to insure your luggage before traveling abroad.',
        example_zh: '出國旅遊前為行李投保是明智的。',
      },
    ],
    quizzes: [
      {
        sentence: 'The airline staff ______ the anxious passengers that the flight would depart shortly.',
        options: ['assured', 'ensured', 'insured', 'assumed'],
        answer: 'assured',
        explanation_zh: '受詞是「人」（the anxious passengers），assure sb that... 表示「向某人保證使之安心」。',
      },
      {
        sentence: 'Strict food safety inspections are carried out to ______ the health of consumers.',
        options: ['assure', 'ensure', 'insure', 'endure'],
        answer: 'ensure',
        explanation_zh: '受詞為抽象事物 the health of consumers，表示「確保某事」，故選 ensure。',
      },
    ],
  },
  {
    id: 'conscience-conscious',
    category: 'spelling',
    title: 'conscience / conscious',
    tip_zh: '口訣：con + science（內心的科學）是名詞「良心」；字尾 -ous 是形容詞「有意識的／清醒的」。',
    items: [
      {
        word: 'conscience',
        pos: 'n.',
        meaning_zh: '良心、道德心',
        collocation: 'a guilty / clear conscience',
        example_en: 'His conscience prevented him from cheating on the final exam.',
        example_zh: '他的良心阻止他在期末考作弊。',
      },
      {
        word: 'conscious',
        pos: 'adj.',
        meaning_zh: '有意識的、清醒的、在意的',
        collocation: 'be conscious of + N（意識到……）',
        example_en: 'Consumers today are increasingly conscious of environmental sustainability.',
        example_zh: '現今消費者越來越意識到環境永續的重要性。',
      },
    ],
    quizzes: [
      {
        sentence: 'More young people are becoming health-______ and choosing low-sugar drinks.',
        options: ['conscious', 'conscience', 'cautious', 'curious'],
        answer: 'conscious',
        explanation_zh: 'health-conscious 為複合形容詞「注重健康的」，故選形容詞 conscious。',
      },
      {
        sentence: 'After returning the lost wallet, the boy walked home with a clear ______.',
        options: ['conscience', 'conscious', 'confidence', 'consequence'],
        answer: 'conscience',
        explanation_zh: 'with a clear conscience 意為「問心無愧、良心清白」，須填名詞 conscience。',
      },
    ],
  },
  {
    id: 'intense-intensive',
    category: 'spelling',
    title: 'intense / intensive',
    tip_zh: '口訣：intense 指「情感／光線／程度強烈」；intensive 指「在短時間內高度集中的（密集課程／加護病房 ICU）」。',
    items: [
      {
        word: 'intense',
        pos: 'adj.',
        meaning_zh: '強烈的、劇烈的、熱切的',
        collocation: 'intense heat / intense competition',
        example_en: 'Athletes face intense pressure when competing in the Olympic Games.',
        example_zh: '運動員在參加奧運時面臨巨大的壓力。',
      },
      {
        word: 'intensive',
        pos: 'adj.',
        meaning_zh: '密集的、精深的、集約的',
        collocation: 'an intensive course / intensive care unit (ICU)',
        example_en: 'She took a two-week intensive English course before studying abroad.',
        example_zh: '她出國留學前上了為期兩週的密集英文課程。',
      },
    ],
    quizzes: [
      {
        sentence: 'During the summer camp, students received ______ training in public speaking for five hours a day.',
        options: ['intense', 'intensive', 'extensive', 'expensive'],
        answer: 'intensive',
        explanation_zh: '指短時間內高強度的「密集訓練」，用 intensive training。',
      },
      {
        sentence: 'The ______ heat of the desert made it almost impossible to walk at noon.',
        options: ['intense', 'intensive', 'intent', 'internal'],
        answer: 'intense',
        explanation_zh: '形容高溫、疼痛或壓力的「劇烈、強烈」，用 intense。',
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
    id: 'phrasal-call',
    category: 'phrasal',
    title: 'call 家族片語（off / for / on / up）',
    tip_zh: '口訣：off 喊停「取消」；for 喊著要「要求／需要」；on 順道「拜訪／呼籲」；up 打電話／喚起回憶。',
    items: [
      {
        word: 'call off',
        pos: 'phr.',
        meaning_zh: '取消（會議、比賽）（= cancel）',
        collocation: 'call off the match / meeting',
        example_en: 'The baseball game was called off because of the heavy rain.',
        example_zh: '這場棒球賽因為大雨而取消了。',
      },
      {
        word: 'call for',
        pos: 'phr.',
        meaning_zh: '需要、要求、公開呼籲',
        collocation: 'call for immediate action / patience',
        example_en: 'Solving the global climate crisis calls for international cooperation.',
        example_zh: '解決全球氣候危機需要國際合作。',
      },
      {
        word: 'call on',
        pos: 'phr.',
        meaning_zh: '呼籲；拜訪（某人）',
        collocation: 'call on citizens to recycle',
        example_en: 'The mayor called on citizens to save water during the drought.',
        example_zh: '市長呼籲市民在乾旱期間節約用水。',
      },
    ],
    quizzes: [
      {
        sentence: 'The urgent situation ______ immediate action from both the government and the public.',
        options: ['calls for', 'calls off', 'calls in', 'calls away'],
        answer: 'calls for',
        explanation_zh: '主詞是 situation（情勢），表示「需要立即行動」，故選 calls for（＝ requires）。',
      },
      {
        sentence: 'Due to the approaching typhoon, the school had no choice but to ______ the sports day.',
        options: ['call off', 'call for', 'call on', 'call up'],
        answer: 'call off',
        explanation_zh: '因颱風逼近而「取消」運動會，故選 call off（＝ cancel）。',
      },
    ],
  },
  {
    id: 'phrasal-make',
    category: 'phrasal',
    title: 'make 家族片語（up / up for / out / of）',
    tip_zh: '口訣：up 向上捏造／組成／化妝；up for 補上去「彌補」；out 努力看出「辨認／理解」；of 思考「對……的看法」。',
    items: [
      {
        word: 'make up',
        pos: 'phr.',
        meaning_zh: '組成、佔（比例）；編造；和好',
        collocation: 'make up 30% / make up an excuse',
        example_en: 'Women make up nearly half of the workforce in this tech company.',
        example_zh: '女性在這間科技公司中佔了將近一半的勞動力。',
      },
      {
        word: 'make up for',
        pos: 'phr.',
        meaning_zh: '彌補、補償（= compensate for）',
        collocation: 'make up for lost time',
        example_en: 'He worked extra hours over the weekend to make up for lost time.',
        example_zh: '他週末加班以彌補失去的時間。',
      },
      {
        word: 'make out',
        pos: 'phr.',
        meaning_zh: '勉強辨認出、理解、開立（支票）',
        collocation: 'barely make out the handwriting',
        example_en: 'It was so foggy that we could barely make out the road signs ahead.',
        example_zh: '霧氣太濃，我們幾乎無法辨認前方的路標。',
      },
    ],
    quizzes: [
      {
        sentence: 'Nothing can ______ the precious time we lost because of poor communication.',
        options: ['make up for', 'make out', 'make of', 'make into'],
        answer: 'make up for',
        explanation_zh: '語意為「彌補失去的寶貴時間」，故選 make up for。',
      },
      {
        sentence: 'Through the heavy rain, the driver could hardly ______ the traffic lights.',
        options: ['make out', 'make up', 'make over', 'make for'],
        answer: 'make out',
        explanation_zh: '語意為「透過大雨幾乎無法看清／辨認交通號誌」，故選 make out。',
      },
    ],
  },
];
