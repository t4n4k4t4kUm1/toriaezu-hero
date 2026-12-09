# 作業中に出るモンスターは「倒れる演出」にすべきか：集中を助けるゲーミフィケーションWebアプリの見せ方調査

## 結論：このアプリにおすすめの見せ方

モンスターは「作業中は倒れきらず、帰還ボタンを押した瞬間に必ず倒れる」見せ方（候補c）を軸にするのがおすすめです。作業中の画面には「残りHP」ではなく「与えたダメージの合計（増えていくだけの数字や戦利品の山）」を出してください。こうすれば、いつやめても「あと少しだったのに」という場面が画面に一度も出ません。30分・60分の節目は、モンスターが倒れることではなく、宝箱の見た目（銀・金）が静かに変わることで示します。1分の「先制攻撃成功」だけは小さなヒット演出をはっきり見せます。動きは「その場で小さく、ゆっくり、ときどき」にとどめ、止める・隠すボタンと prefers-reduced-motion への対応を必ず入れてください。

## TL;DR

- **おすすめは(c)「帰還時に必ず倒れる」＋「ダメージ累計（得た量）だけを見せる」の組み合わせです。** (a)「一定時間ごとに倒れる」は、利用の中心になる1〜29分の短いセッションで一度も勝利演出が出ません。やめた時点で「倒しかけの敵」が残るので、損失回避やサンクコストが働き、「1分でも勝ち」という前提と正面からぶつかります。
- **実在アプリの多くは、途中でやめると失うしくみを動機づけに使っています。** Forestは木が枯れ、Focus Friendは豆が悲しみ、Pomodoro RPGはクエストを失います。一方でFinch、Focus Buddy、Habitica（保留ダメージ）、Focus Monster（溜めたダメージを終了時に放つ）のように、得た分は失わない設計もあります。ペナルティゼロのこのアプリが参考にすべきなのは後者です。
- **アニメーションの根拠としては、Bartramらの実験（2003）とMaglio & Campbellの実験（2000）が中心になります。** 前者では、画面を横切る動きや拡大・縮小（ポップ）が最も気を散らし、「その場でゆっくり上下する」動きが最も邪魔になりませんでした。後者では、流れ続ける表示が止まったり動いたりする表示より作業を妨げました。WCAG 2.2.2（5秒を超えて自動で動くものには停止・非表示の手段が必要、レベルA）も満たす必要があります。

---

## 1. 事例：作業時間と「敵・成長対象・進み具合」の結びつけ方

【事実】以下は公式サイト、公式ヘルプ、公式Wiki、App Storeの説明文で確認できた内容です。App Storeの説明は開発者自身による説明で、実際の挙動までは検証していません。

| アプリ名 | 見せ方 | 作業時間との結びつけ方 | 出典URL |
|---|---|---|---|
| Forest | 種を植えると、集中している間に木がリアルタイムで育つ | 集中時間＝木の成長。アプリを離れると木が枯れる（App Storeの説明では「アプリを離れると木は枯れる」、iOS 15以下では離脱で枯れると明記）。公式サイトは「別のアプリを開くと木は死ぬ」\[1\]\[2\] | https://forestapp.cc/ ／ https://apps.apple.com/app/id866450515 |
| Habitica | パーティでボスと戦う。ボスのHP、残りダメージ、赤いHPバーが表示され、その下に「保留ダメージ（pending damage）」が出る\[3\] | 時間ではなくタスク完了でダメージが溜まり、次の日付更新（cron）でまとめてボスに入る。HPが0になるとクエスト完了。日課をやり残すと、ボスがパーティ全員にダメージを与える罰もある。「宿屋で休む」を使うと、ダメージはチェックアウトまで保留される\[3\]\[4\]\[5\] | https://habitica.fandom.com/wiki/Boss ／ https://habitica.fandom.com/wiki/Quests ／ https://habitica.fandom.com/wiki/Rest_in_the_Inn |
| Finch | 自分の鳥（birb）が冒険に出て、物語を持ち帰る | ゴールを達成するとエネルギーが溜まる。満タンで「冒険ボタン」が出て、押すと冒険タイマーが始まる。戻ると物語を話してくれる。ファンWikiによると、冒険の基本時間は赤ちゃん期で8時間、エネルギーを足すと早く戻る\[6\]\[7\]\[8\]\[9\] | https://help.finchcare.com/hc/en-us/articles/37779979512845-Going-on-an-Adventure ／ https://finchcare.com/about-finch ／ https://finch.fandom.com/wiki/Adventuring |
| Focus Friend（Hank Green） | 集中している間、豆のキャラクターが編み物をする | タイマー中は豆が作業する。タイマーを止めて中断すると豆が「とても悲しむ」。完了すると部屋の飾りに使える賞品がもらえる。ロック画面のライブアクティビティで進み具合を確認できる\[10\] | https://apps.apple.com/US/app/id6742278016 |
| Focumon | ピクセルのモンスターを集めて育てる | 集中中にモンスターが経験値を得る。セッションは「5分でも2時間でも」自然な長さでよく、休憩は作業時間の1/3まで（Third Time方式）。月ごとのワールドボスもある\[11\]\[12\] | https://www.focumon.com/about |
| Focus Monster: Gamified Timer | 画面にピクセルのモンスターがいる | 集中した1分ごとにダメージが「溜まる」。セッションを終えると溜めたダメージを一気に放ち、倒すと経験値が入る\[13\] | https://apps.apple.com/gr/app/focus-monster-gamified-timer/id6761299735 |
| Focus Buddy: Flow Study Timer | ピクセルの勇者が「気が散るモンスター」と戦う | タイマー中に戦闘が進む。「中断されても稼いだコインは失わない」「ストレスになる罰はない」と明記している\[14\] | https://apps.apple.com/us/app/focus-buddy-study-timer-game/id6745396890 |
| Pomodoro RPG - Focus Timer | 酒場の画面で勇者が敵の群れとリアルタイムで戦う | 一時停止すると勇者は休み、タイマーに失敗するとクエストを失う。画面はミニマルなタイマーカードに折りたためる\[15\] | https://apps.apple.com/hn/app/pomodoro-rpg-focus-timer/id6783080061 |
| Focus RPG: Gamified Timer | 塔を登りながら自動で狩りをする放置型RPG | 10・25・60分のセッション中にキャラが自動でモンスターを狩る。10階ごとにボスがいる\[16\] | https://apps.apple.com/vn/app/focus-rpg-gamified-timer/id6761639896 |
| Focus Quest: Study buddy（Shikudo） | 勇者がFocuslandでモンスターと戦う | 集中時間を資源に変え、勇者の訓練や装備の強化に使う\[17\] | https://apps.apple.com/us/app/focus-quest-study-buddy/id1516624331 |
| AFK Arena（放置RPG） | メイン画面で宝箱が少しずつ満ちていく | 時間とともに資源が溜まり、いつタップしても回収できる。12時間で満杯になり、それ以上は溜まらない\[18\] | https://www.gamedeveloper.com/design/flexible-time-session-design-in-afk-arena |
| Clicker Heroes（クリッカー） | 敵を倒してレベルが進む | 5レベルごとにボスがいて、制限時間内に倒す必要がある\[19\] | https://en.wikipedia.org/wiki/Clicker_Heroes |

【推測・意見】これらは大きく3つの型に分けられます。

1. **成長型**（Forest、Focus Friend、Focumon）：時間とともに何かが育つ。途中でやめると「枯れる・悲しむ」という形で失う設計が多い。
2. **溜めて放つ型**（Habitica、Focus Monster）：途中の努力は「保留」として溜まり、区切りで一気に反映される。
3. **送り出して帰ってくる型**（Finch、AFK Arenaの宝箱）：画面を見ていなくても進み、戻ったときに成果をまとめて受け取る。

「画面を伏せて使う」「いつやめてもよい」という前提に一番合うのは、2と3の型です。

---

## 2. 「倒れる（区切りがある）」見せ方と「倒れない（ずっと戦っている）」見せ方

### 2-1. 倒れる見せ方の長所

- 【事実】**目標勾配効果**：ゴールが近づくほど人は頑張ります。Kivetz・Urminsky・Zheng（2006, Journal of Marketing Research 43(1)）は、カフェの「10杯で1杯無料」カードの利用者が、無料に近づくほど頻繁にコーヒーを買うことを示しました。12マスのカードに最初から2つスタンプを押しておくと、実質的な残りが同じ10マスのカードより早く達成されることも示しています（見かけの進み具合の効果）。\[20\]\[21\]
  - 例え：スタンプカードが「あと1個」になると、つい今週もう一度店に行きたくなる、あの感覚です。
- 【推測・意見】区切りがあると達成感が生まれ、「1体倒した」という数えられる成果が残ります。

### 2-2. 倒れる見せ方の短所（このアプリの前提と衝突する点）

- 【事実】**損失回避**：Tversky & Kahneman（1991, QJE）は「損失は、同じ大きさの利得より大きく感じられる（losses loom larger than corresponding gains）」と定式化しました。\[22\]
  - 例え：1000円拾ったうれしさより、1000円落としたショックのほうが大きい、ということです。
- 【事実】**サンクコスト効果**：Arkes & Blumer（1985）は、お金・労力・時間をいったん投資すると、それを続けようとする傾向が強まり、その背景には「無駄にしたと見られたくない」気持ちがあることを示しました。\[23\]
  - 例え：つまらない映画でも「チケット代がもったいない」と最後まで観てしまうことです。
- 【事実】**目標達成後の減速**：Kivetzら（2006）の論文自体が、報酬を得た直後に客の活動が落ち込み（post-reward resetting）、離脱する可能性も最も高かったと報告しています。目標勾配は「開いている目標」にだけ働き、目標が閉じると引っぱる力は消えます。
- 【推測・意見】まとめると、敵が「HP残り2割」の状態でやめると、画面には「倒しかけ＝得られたはずのものを失った」という情報が残ります。その結果、次の2つが同時に起こります。
  - 「1分でも勝ち」という公式メッセージと、「敵を倒せなかった」という画面の暗黙のメッセージが食い違う。
  - サンクコストのせいで、ユーザーが予定より長く作業を続けるよう押される。これは「作業を助ける」効果にも見えますが、「いつ終えてもいい」という約束を画面が裏切ることになります。

### 2-3. 倒れない（ずっと戦っている）見せ方の長所

- 【推測・意見】どこでやめても「倒しかけ」という状態がないので、損失として感じる場面が生まれにくいです。
- 【事実】静かで変化の少ない表示は、背景に置いておくのに向いています。Weiser & Brown（1995）の「Calm Technology」は、よい技術は「情報を伝えるが、注意を要求しない」もので、注意の中心と周辺を行き来できるべきだとしています。\[24\]\[25\]
  - 例え：窓の外の景色や、やかんの湯が沸いていく気配のように、気にしなくても分かるものです。

### 2-4. 倒れない見せ方の短所

- 【推測・意見】区切りや決着がないと「何をやっても終わらない」という徒労感が出ます。特に「HPバーが減るのに倒れない」は、ゴールを見せておきながら届かせない作りなので、むしろ不満の原因になります。
- 【事実】**Zeigarnik効果**（未完了の課題はよく覚えている）は、「終わらない敵がいると気になって戻ってくる」という設計の根拠としてよく持ち出されます。しかし、Ghibellini & Meier（2025, Humanities and Social Sciences Communications 12, 962）のメタ分析では、記憶の優位は一般的には支持されませんでした（「Zeigarnik効果は普遍的な妥当性を欠く」）。一方で、中断した課題を再開する傾向（Ovsiankina効果）は一般的な傾向として確認されています。同論文の統合値では、中断した課題の再開率は約66.79%（偶然水準50%に対して）と報告されています（論文本体は閲覧できず、論文を引用する二次資料で確認）。
  - 例え：ドラマの「つづく」を見ても、内容を特によく覚えているわけではありません。ただ、続きを見たくはなる、ということです。
- 【推測・意見】つまり「終わらない敵」は、戻ってくるきっかけにはなりえても、記憶に残る効果は期待できません。さらに、「やり残し感」が罪悪感に変わる危険も同時に抱えます。

---

## 3. 候補の評価

### (a) 一定時間ごとに敵が倒れて次の敵が出る（30分・60分の宝箱ランクアップと連動）

- **長所**【推測・意見】節目がはっきりしていて、目標勾配が働きます。「あと5分で銀」が具体的な動機になります。Focus RPGの「10階ごとのボス」やClicker Heroesのボス階のように、ゲームではよくある型です。
- **反論・リスク**【推測・意見】
  1. **一番大切なユーザーに勝利が届きません。** 取りかかりを助けるアプリの中心は、1〜29分の短いセッションだと考えられます。この人たちは一度も「敵が倒れる」場面を見られません。「1分で勝ち」と言いながら、勝利の絵は30分まで出てこないことになります。
  2. **やめた瞬間に「倒しかけ」が残ります。** 25分でやめると、HPが8割削れた敵が目の前に残り、損失回避とサンクコストの両方が働きます。
  3. **節目の瞬間が注意を奪います。** 倒れる・次の敵が現れるという変化はまさに「新しい物体の出現」で、Bartramらが注意を引きやすいと論じている種類のものです。\[26\]
  4. **節目を越えた直後にやめやすくなる**可能性があります（達成後の減速）。
- **改善するなら**：節目で倒すのは「宝箱を守る小さな見張り役」程度にとどめます。主役の敵は(c)の方式で帰還時に倒し、節目の演出は宝箱の色の変化だけにします。

### (b) 敵は倒れず、HPバーやダメージの蓄積だけが見える

- **長所**【推測・意見】最も静かで、作業の邪魔になりにくいです。Habiticaの「保留ダメージ」表示に近く、どこでやめても状態が途切れません。
- **反論・リスク**【推測・意見】
  1. **「HPバー」と「累計ダメージ」はまったく別物です。** 残りHPが見えると「まだ倒せていない（＝未完了・損失）」という見方になり、累計ダメージなら「これだけ与えた（＝利得）」という見方になります。損失回避を踏まえると、HPバーは逆効果です。
  2. 決着がないので、達成の手応えが弱く、何度も使ううちに飽きられやすいです。
- **改善するなら**：HPバーはやめて、「与えたダメージ合計」「積み上がるコイン」「足元に増えていく戦利品」のように、増える一方の表示にします。

### (c) 帰還したときに初めて倒れる（どの時間で終えても倒せる）

- **長所**
  - 【事実】Focus Monsterは「1分ごとにダメージが溜まり、セッション終了時に溜めたダメージを放つ」型です。\[13\]Habiticaも、ダメージを保留しておいて次のcronでまとめて反映します。\[4\]同じ考え方の実例があります。
  - 【推測・意見】「帰還」という行動そのものが「とどめの一撃」になるので、やめる＝勝つ、という意味づけになります。「1分で勝ち」「いつ終えてもいい」というこのアプリの哲学と、構造がぴったり重なります。作業中に大きな変化がないため、集中も妨げません。
- **反論・リスク**【推測・意見】
  1. **勝利が安く見えるおそれがあります。** 1分でも2時間でも同じように倒れるなら、「倒した」ことの価値が薄れます。対策として、時間に応じて差をつけます。倒れ方そのものではなく、宝箱のランク、戦利品の量、モンスターの「格」（図鑑のレア度）で差を出します。
  2. **作業中の画面が単調になります。** 対策として、1分の「先制攻撃成功」を作業中で唯一のはっきりした演出にし、あとは累計ダメージがゆっくり増えるだけにします。
  3. 「帰還すれば勝ち」が強すぎると、早く帰還しようとする誘因になりうる、という見方もあります。ただ、このアプリはもともと1分で勝ちを認めているので、設計の意図とは矛盾しません（判断は依頼者に委ねます）。

### (d) その他の良い見せ方

- **d-1 「冒険に送り出す」型（Finch型）**【事実】Finchは鳥を冒険に送り出し、戻ったら物語を聞くという作りです。【推測・意見】スマホを伏せて使う前提に一番合います。\[27\]\[28\]アバターは画面の奥へ出かけていて、画面には小さな足あとや「冒険中」の札だけを表示します。帰還すると戦果（倒したモンスター、宝箱）が報告されます。見るものがほとんどないので、注意を奪いません。弱点は、「アバターがモンスターを攻撃している」という現在の世界観から変える必要があることです。
- **d-2 「宝箱が満ちていく」型（AFK Arena型）**【事実】AFK Arenaは、宝箱が時間とともに満ちていき、いつ回収してもよい作りです。【推測・意見】敵ではなく宝箱を進み具合の主役にすると、\[18\]30分・60分のランクアップと自然につながります。ただし、AFK Arenaの「12時間で満杯」は「早く回収しないと損」という圧力として機能しています。\[29\]このアプリの2時間で自動終了は、「満杯になったら帰還（報酬は確定）」と肯定的に見せるべきです。
- **d-3 「小さな敵がときどき倒れる」型**【推測・意見】1分目に最初の小さな敵が倒れ（＝先制攻撃成功）、その後は数分に1回、小さな敵が静かに倒れて撃破数がカウントされます。どこでやめても「最後に起きたこと」は勝利になります。弱点は、変化の回数が増えて注意を引きやすくなることです。間隔を長めにし、その場で起きる小さな動きにとどめる必要があります。
- **d-4 ダメージの持ち越し（Habitica型の応用）**【推測・意見】同じクエストに再挑戦すると、前回の累計ダメージが「すでに与えた分」として表示されます。Kivetzらの「最初から押してあるスタンプ」と同じで、再挑戦の後押しになりえます。一方で「前回倒しきれなかった敵」と受け取られると罪悪感の種になるので、(c)と組み合わせる場合は「毎回倒れる＋図鑑の経験値が持ち越される」程度にとどめるのが安全です。

---

## 4. 「途中でやめたら倒せなかった」と感じさせない工夫

【事実】まず、避けるべき現象として「どうにでもなれ効果（what-the-hell effect）」があります。Herman & Polivyが食事制限の研究で名づけたもので、自分で決めたルールを一度破ったと感じると、目標そのものを投げ出してしまう現象です。\[30\]\[31\]依存症研究の「禁欲違反効果」も同じ構造です。\[31\]

- 例え：ダイエット中にケーキを一口食べたら「もう今日はいいや」と全部食べてしまう、というものです。
- なお、Tomiyamaら（2009, Psychological Science 20(10)）は、日常生活での記録調査（127人の2日間、89人の8日間）で、ダイエット中の人がルール違反のあとに食べ過ぎることは確認されなかったと報告しており、日常ではこの効果が実験室ほど強くない可能性があります。

【推測・意見】このアプリの文脈では、「失敗したセッション」という認識が生まれないことが最大の予防策です。具体的な工夫は次のとおりです。

1. **画面に「残り」を出さず、「得た量」だけを出す。** 残りHP、「あと◯分で金」、進捗率の未達部分は、作業中にも結果画面にも出さないのが基本です。ゴールが近いことによる後押し（目標勾配）を使いたいなら、作業中にだけ小さく「次の宝箱：銀」と出し、結果画面には出しません。
2. **敵が「逃げる」「生き残る」演出を作らない。** Forestの枯れた木が記録に残る仕組み、Focus Friendの悲しむ豆、\[10\]\[32\]Pomodoro RPGの「クエストを失う」は、いずれも途中でやめたことを損失として見せる設計です。ペナルティゼロのアプリでこれを入れると、言っていることと見せていることが食い違います。
3. **帰還を「とどめ」として演出する。** 帰還ボタンの文言を「帰還する」ではなく「とどめを刺して帰還」のようにして、やめる行為を勝利の行為に変えます。
4. **結果画面は肯定の言葉だけで構成する。** 例：「12分の冒険で スライムを撃破！ 先制攻撃ボーナス獲得」。比較（「前回より短い」）や未達（「金まであと48分」）は出しません。
5. **節目は敵の生死ではなく宝箱に持たせる。** 宝箱は「上がる」ことはあっても「失う」ことがないので、損失の枠組みが生まれません。
6. **短い挑戦が積み重なったものを見せる。** 「今週の先制攻撃 7回」のように回数を数えると、短いセッションにも価値があると伝わります。連続日数（ストリーク）は途切れたときに損失になるので、使うなら途切れても減らない「累計」にするのが安全です。
7. **キャラクターに悲しい顔をさせない。** 帰還時のアバターは、どの時間でも同じように誇らしげにします。

---

## 5. 集中を邪魔しないアニメーションの条件（根拠つき）

### 5-1. 動きは視界の端でも気づかれる

【事実】Bartram・Ware・Calvert（2003, IJHCS 58(5)）は、周辺視野での検出を比べました。

- 色の変化は、離れた位置で検出ミスが24%（近くでは5.5%）に増えました。\[26\]
- 動きはほぼ0%で、位置に関係なく約1秒で気づかれました（色は近くで2.3秒、遠くで4.6秒）。\[26\]
- 振幅の大小（約1°と0.5°）で検出率に差はありませんでした。\[26\]

例え：本を読んでいるとき、視界の端をハエが横切ると、どうしても目が行ってしまうのと同じです。

【推測・意見】つまり「小さい動きなら気づかれない」は誤りで、動いていれば小さくても目に入ります。PCで別のウィンドウを見ながらこのアプリを横に置く場合が、まさにこの状況です。

### 5-2. どんな動きが気を散らすか

【事実】同じ論文の実験3では、文章閲覧、ソリティア、テトリスをしている人に周辺で動く合図を見せ、気の散りやすさを評価してもらいました。\[26\]

- 動きの種類が、速さ（約1Hzか約2Hzか）よりはるかに大きく影響しました。\[26\]
- 気が散りにくい順に、点滅、上下運動、拡大縮小、画面を横切る移動、でした。\[26\]
- 横切る移動は「圧倒的に最も気を散らす」と評価され、拡大縮小（特に速いもの）がそれに続きました。\[26\]
- 遅い点滅と遅い上下運動が最も気を散らしませんでした。\[26\]
- 著者らは「遅い上下の往復運動は、よく検出されるうえに邪魔にならない、よい折衷案」と結論しています。\[26\]
- ポップする（奥行き方向に拡大縮小する）動きも、気を散らすと評価されました。\[26\]

【事実】Maglio & Campbell（2000, CHI）は、文章を編集しながらニュースのティッカーを読む実験をしました。\[33\]

- 流れ続ける表示は、止まったり動いたりする表示より作業を妨げ、記憶への残り方は同じでした。\[33\]\[34\]
- 作業成績の低下は、止まったり動いたりする表示で26%、流れ続ける表示で43%でした。\[33\]
- 著者らの指針は「動きは最小限に」「動かすなら連続させない」です。\[33\]

### 5-3. アクセシビリティの基準

【事実】
- **WCAG 2.2.2 Pause, Stop, Hide（レベルA）**：自動で始まり、5秒を超えて続き、ほかのコンテンツと並んで表示される動き・点滅・スクロールには、一時停止・停止・非表示の手段が必要です。\[35\]
- **WCAG 2.3.3 Animation from Interactions（レベルAAA）**：操作をきっかけに起きる、本質的でない動きのアニメーションは無効にできるべきだとしています。色の変化、ぼかし、不透明度の変化は「動きのアニメーション」に含まれません。\[36\]\[37\]\[38\]
- **prefers-reduced-motion（MDN）**：端末で「視差効果を減らす」設定がされているかを検出するCSSメディア特性です。`@media (prefers-reduced-motion: reduce)` で動きを減らした表示に切り替えられます。\[39\]\[40\]

【推測・意見】作業中の画面で「アバターがずっと攻撃している」ループは、2.2.2の条件（自動で始まる・5秒を超える・タイマーと並んで表示される）に当てはまる可能性が高いです。「静止モード（止める・隠す）」の切り替えはレベルAの必須要件と考えて実装すべきです。

### 5-4. 具体的な実装条件（根拠を踏まえた推奨）

| 項目 | 推奨 | 根拠 |
|---|---|---|
| 動きの種類 | アバターと敵はその場で小さく上下・前後する「固定点の動き」だけにする。画面を横切る移動、飛んでいくダメージ数字、拡大縮小のポップは避ける | Bartramら2003（横切る移動と拡大縮小が最も気を散らす）【事実】\[26\] |
| 速さ | 遅め（1Hz以下を目安）。速さより種類のほうが重要 | Bartramら2003（種類が速さより支配的、遅い上下運動が最良）【事実】／1Hz以下という値は【推測】\[26\] |
| 量・振幅 | 小さくてよい。約1°（スマホを30cmほど離して持つと約5mm）でも十分に気づかれる | Bartramら2003（約1°で周辺でも高く検出）【事実】／mm換算は【推測】\[26\] |
| ループ | 流しっぱなしにせず、数秒動いたあと数十秒静止する「間欠」にする。1回の動きは5秒以内 | Maglio & Campbell 2000（連続より間欠）、\[33\]WCAG 2.2.2の5秒基準【事実】／間隔の数値は【推測】 |
| 変化の頻度 | 大きな状態変化（敵の出現・撃破）は作業中に1分目の1回だけにし、30分・60分は宝箱の色の切り替え（不透明度・色のみ）にする | Bartramら（新しい物体の出現は注意を引く）、WCAG 2.3.3（色・不透明度は動きに含まれない）【事実】／適用は【推測】\[26\]\[37\] |
| 点滅 | 避ける。Bartramらの評価では遅い点滅は気を散らしにくかったが、論文自身も点滅はいら立たせるという指摘を紹介しており、\[26\]WCAGでも制限の対象になる | Bartramら2003、WCAG 2.2.2【事実】 |
| 通知 | 30分・60分に音や振動の通知を出さない（出すなら初期設定はオフ） | Weiser & Brown（中心と周辺の移動を管理するのは環境ではなく本人）【事実】／適用は【推測】\[25\] |
| 停止手段 | 「静止モード」ボタンと、prefers-reduced-motionで自動的に静止画＋フェードに切り替える仕組み | WCAG 2.2.2／2.3.3、MDN【事実】\[41\] |
| 非表示時 | タブが非表示のときや画面を伏せているときは描画しない。経過時間は開始時刻から計算し、戻ったときに累計をまとめて反映する | 【推測】（Webの一般的な実装方針。出典では未確認） |

---

## 推奨仕様のまとめ（このアプリ向け）

【推測・意見】ここまでの根拠を組み合わせた提案です。

1. **0〜1分**：アバターがモンスターに近づき、小さく構える。1分になった瞬間に「先制攻撃成功！」の一撃と小さなヒット演出を見せる。作業中の画面で唯一のはっきりした演出にする。
2. **1分〜2時間**：アバターは間欠的に、その場で小さな攻撃モーションをする。画面には「与えたダメージ 1,240」のように増えるだけの数字か、足元の戦利品の山を出す。HPバーは出さない。
3. **30分・60分**：宝箱の色が銀・金へ静かに変わる（色と不透明度だけ）。モンスターは倒れない。
4. **帰還（いつでも）／2時間で自動終了**：帰還ボタンが「とどめ」になり、モンスターが倒れて宝箱が開く。差は倒れ方ではなく、宝箱のランク、戦利品の量、モンスターの図鑑登録で出す。
5. **再挑戦**：同じクエストでは、モンスター図鑑や「この敵を倒した回数」が増えていく。前回の倒しきれなかった敵という見せ方はしない。

---

## 注意点・限界

- **アプリ事例の確かさ**：Focus Monster、Focus Buddy、Pomodoro RPG、Focus RPGは、App Storeの開発者説明で確認したもので、実際に使っての検証はしていません。小規模な新しいアプリも含まれます。FinchとHabiticaの細かい数値（冒険8時間など）は、ファンWikiや公式Wikiによるものです。
- **研究の外的妥当性**：Bartramらの実験3は14人で、主観評価です。主作業の成績は測っていません。\[26\]Maglio & Campbellの各実験も18〜36人規模です。\[33\]どちらもニュースティッカーやアイコンを使った実験で、ゆるいキャラクターのアニメーションにそのまま当てはまる保証はありません。
- **効果の大きさ**：Zeigarnik効果は再現性が低いことが確認されています。\[42\]損失回避についても、よく引用される約2.25倍（Tversky & Kahneman 1992）という大きさを含め、Gal & Rucker（2018, Journal of Consumer Psychology）が「損失が利得より心理的に大きく効くという一般的傾向は、証拠全体からは支持されない」と主張するなど、近年は議論があります。概念の方向性は参考にしても、数値をそのまま設計値にしないでください。
- **推奨は検証すべき仮説です**：(c)が最適だというのは、根拠を組み合わせた推論であって、このアプリで実験した結果ではありません。授業の範囲でできる検証としては、(a)と(c)の2パターンを数人に1週間ずつ使ってもらい、「やめたときの気持ち」「次の日に再挑戦したか」を聞き取るのがおすすめです。

## 出典

1. [Forest — The #1 Focus App for Time Well Spent](https://forestapp.cc/)
2. [Forest: Focus for Productivity](https://apps.apple.com/app/id866450515)
3. [Quests](https://habitica.fandom.com/wiki/Quests)
4. [Boss](https://habitica.fandom.com/wiki/Boss)
5. [Rest in the Inn](https://habitica.fandom.com/wiki/Rest_in_the_Inn)
6. [Finch self-care pet review - Apps from iPhoner](https://iphoner.com/apps/finch-self-care-app/)
7. [Finch App Review: Is the Self-Care Pet Good for ADHD? - FOCO](https://www.tryfoco.com/finch-app-review/)
8. [Going on an Adventure](https://help.finchcare.com/hc/en-us/articles/37779979512845-Going-on-an-Adventure)
9. [Adventuring](https://finch.fandom.com/wiki/Adventuring)
10. [Focus Friend, by Hank Green](https://apps.apple.com/US/app/id6742278016)
11. [Focumon](https://www.focumon.com/on/studybunny)
12. [Focumon: Your Adventure Starts Here!](https://www.focumon.com/about)
13. [Focus Monster: Gamified Timer - App Store - Apple](https://apps.apple.com/gr/app/focus-monster-gamified-timer/id6761299735)
14. [Focus Buddy: Flow Study Timer App - App Store](https://apps.apple.com/us/app/focus-buddy-study-timer-game/id6745396890)
15. [Pomodoro RPG - Focus Timer App - App Store](https://apps.apple.com/hn/app/pomodoro-rpg-focus-timer/id6783080061?l=en-GB&mt=12)
16. [Focus RPG: Gamified Timer - App Store - Apple](https://apps.apple.com/vn/app/focus-rpg-gamified-timer/id6761639896)
17. [Focus Quest: Study buddy - App Store - Apple](https://apps.apple.com/us/app/focus-quest-study-buddy/id1516624331)
18. [Flexible time session design in AFK Arena](https://www.gamedeveloper.com/design/flexible-time-session-design-in-afk-arena)
19. [Clicker Heroes](https://en.wikipedia.org/wiki/Clicker_Heroes)
20. [The Goal-Gradient Hypothesis Resurrected: Purchase Acceleration, Illusionary Goal Progress, and Customer Retention](http://connection.ebscohost.com/c/articles/19625418/goal-gradient-hypothesis-resurrected-purchase-acceleration-illusionary-goal-progress-customer-retention)
21. [The Goal Gradient Effect: Progress Mechanics, Endowed Advancement, and the Post-Reward Reset](https://productphilosophy.com/articles/goal-gradient-progress-mechanics)
22. [Loss Aversion in Riskless Choice: A Reference-Dependent Model](https://bear.warrington.ufl.edu/brenner/mar7588/Papers/tversky-kahneman-qje1991.pdf)
23. [The Psychology of Sunk Cost](https://andrewclark.co.uk/all-media/the-psychology-of-sunk-cost)
24. [Calm technology](https://en.wikipedia.org/wiki/Calm_technology)
25. [Designing Calm Technology](https://people.csail.mit.edu/rudolph/Teaching/weiser.pdf)
26. <https://interruptions.net/literature/Bartram-IJHCS03-BW.pdf>
27. [Finch: Free Self-Care Pet App, Features & Finch Plus](https://finchcare.com/about-finch)
28. [Finch Self-Care Pet App Review: Is It Worth Downloading?](https://www.iphoneglance.com/2026/11/04/finch-self-care-pet-app-review/)
29. [AFK Arena Guide - Tips, Tricks & Strategy - Gamer Empire](https://gamerempire.net/afk-arena-guide-tips-tricks-strategy/)
30. [Why the What The Hell Effect Makes You Quit Completely](https://www.reachlink.com/advice/willpower/what-the-hell-effect/)
31. [Peter Herman: Restraint Theory and Eating](https://kuakua.app/docs/psychologists/peter-herman)
32. [Forest App Review: Does a Virtual Tree Beat Willpower Alone?](https://makeheadway.com/blog/forest-app-review/)
33. <https://interruptions.net/literature/Maglio-CHI00-p241-maglio.pdf>
34. [\[PDF\] Awareness beyond the desktop: exploring attention and distraction with a projected peripheral-vision display](https://www.semanticscholar.org/paper/Awareness-beyond-the-desktop:-exploring-attention-a-Birnholtz-Reynolds/01defceadd2f29cc86d96991724ffff5d12bd809)
35. [Pause, Stop, Hide - : - Understanding SC 2.2.2](https://www.w3.org/TR/UNDERSTANDING-WCAG20/time-limits-pause.html)
36. [WCAG 2.3.3: Animation from Interactions](https://accsible.com/kb/wcag-2-3-3-animation-from-interactions)
37. [Understanding Success Criterion 2.3.3: Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)
38. [WCAG 2.3.3 Animation from Interactions — Reduce Motion](https://accessibility.build/wcag/2-3-3)
39. [prefers-reduced-motion CSS media feature - MDN Web Docs](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)
40. [WCAG 2.3.3 Animation from Interactions - How to Meet It](https://www.equalweb.com/wcag/criteria/2-3-3/)
41. [WCAG 2.3.3 Animation from Interactions - Level AAA Success Criterion](https://playground.halfaccessible.com/wcag-details/2-3-3-animation-from-interactions)
42. [Interruption, recall and resumption: a meta-analysis of the Zeigarnik and Ovsiankina effects](https://www.semanticscholar.org/paper/Interruption,-recall-and-resumption:-a-of-the-and-Ghibellini-Meier/c98a41f13fd6f3b0b86047ecf92eeb03ac458626)
