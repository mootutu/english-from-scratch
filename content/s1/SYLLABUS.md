# S1 · 我和我的身边 — 课程大纲（M2b）

24 节课 = 6 个单元 × 4 课，外加 12 篇读物（每单元 2 篇）和 S1 关卡。
文件名 `lessons/uU-lL.json`，id `s1-uU-lL`，`order = (U-1)*4 + L`。
目标与预算见 docs/ROADMAP.md「S1」一节：每课 ≤16 个新项（A、B 日各 ≤8），约 11 个词 + 5 条语块。

## 单元与课

| 课 | id | 中文标题 | 场景 / 能做到 | 语法卡 | 发音点 |
|---|---|---|---|---|---|
| 1 | s1-u1-l1 | 认识新朋友 | （已上线） | g_be_present | |
| 2 | s1-u1-l2 | 你从哪里来 | （已上线） | g_be_questions | |
| 3 | s1-u1-l3 | 你做什么工作 | （已上线） | g_articles_a_an | |
| 4 | s1-u1-l4 | 这是我的家人 | （已上线） | g_pronouns_possessives | |
| **U2** | | **数字与时间** | | | |
| 5 | s1-u2-l1 | 你多大了 | 数字 11–100，问答年龄 How old…? | g_wh_questions | thirTEEN / THIRty 重音 |
| 6 | s1-u2-l2 | 有几个 | How many…? 名词复数（含 man/men, child/children） | g_plurals | -s/-es 的三种读音 |
| 7 | s1-u2-l3 | 几点了 | What time is it? It's 7:45.（美式数字读法，say 字段） | g_telling_time | 数字连读的节奏 |
| 8 | s1-u2-l4 | 我的一周 | 星期、月份，What day is it today? on Monday / in May / at 9 | g_prep_time | 星期名的重音 |
| **U3** | | **我的家和东西** | | | |
| 9 | s1-u3-l1 | 这是什么 | What's this/that? These are… 日常物品 | g_this_that | /ð/ 在 this, that 里 |
| 10 | s1-u3-l2 | 我的房间 | There is a bed… 房间和家具（纠正 There have） | g_there_be | 双音节词重音 TAble |
| 11 | s1-u3-l3 | 东西在哪里 | Where is my phone? It's on the table. | g_prep_place | 词尾辅音完整发出 |
| 12 | s1-u3-l4 | 我有…… | I have a cat. She has two brothers. 宠物、物品 | g_have_has | /æ/ 在 have, has 里 |
| **U4** | | **日常生活** | | | |
| 13 | s1-u4-l1 | 我的一天 | I get up at 7… 日常动作（I/you/we/they） | g_present_simple | 意群停顿 |
| 14 | s1-u4-l2 | 她的一天 | She gets up… works, watches | g_third_person_s | -s/-es：/s/ /z/ /ɪz/ |
| 15 | s1-u4-l3 | 你……吗 | Do you…? Does he…? 简短回答 | g_do_does | Do you…? 升调 |
| 16 | s1-u4-l4 | 周末和爱好 | I don't… / She doesn't… 爱好、频率副词 | g_present_negative | don't / doesn't 的 t |
| **U5** | | **吃喝和购物** | | | |
| 17 | s1-u5-l1 | 在咖啡店 | Can I have a coffee, please? 饮料 | g_can_requests | 礼貌请求的语调 |
| 18 | s1-u5-l2 | 我喜欢吃什么 | I like rice. Is there any milk? 食物 | g_some_any | 词尾辅音 + 元音连读 |
| 19 | s1-u5-l3 | 多少钱 | How much is it? It's $3.50.（say 字段） | g_how_much_many | 价格的读法 |
| 20 | s1-u5-l4 | 买衣服 | 衣服、颜色、形容词：a red shirt, It's too big. | g_adjectives | 形容词 + 名词的重音 |
| **U6** | | **身体、能力和出门** | | | |
| 21 | s1-u6-l1 | 我会…… | I can swim. Can you drive? 运动、乐器 | g_can_ability | can /kən/ 与 can't /kænt/ |
| 22 | s1-u6-l2 | 哪里不舒服 | 身体部位，I have a headache. 建议：Drink water. Don't… | g_imperatives | 祈使句降调 |
| 23 | s1-u6-l3 | 问路 | Is there a bank near here? Go straight, turn left. 城里的地方 | g_there_be_questions | Is there…? 升调 |
| 24 | s1-u6-l4 | 介绍我自己 | 总复习：姓名、家人、工作、日常、爱好，写 5–8 句 | g_and_but | 长句的意群和降调 |

## 单元词汇分工（避免重复）

已有：S0 的 99 个拼读词、42 条语块、30 个视觉词，U1 的 44 个词和 20 条语块（content/s1/lexicon/u1.json、chunks/u1.json）。新词不得与这些重复（同词不同义项除外，id 加后缀，如 lx_watch_v）。

| 单元 | 负责的词类 | 文件 |
|---|---|---|
| U2 | 数字 11–100、时间表达、星期、月份、today/tomorrow 等时间词、年龄 | lexicon/u2.json, chunks/u2.json |
| U3 | 日常物品、房间、家具、方位介词、宠物、old/new 以外的基本形容词 big/small/long 等 | lexicon/u3.json, chunks/u3.json |
| U4 | 日常动作动词、频率副词、爱好和周末活动 | lexicon/u4.json, chunks/u4.json |
| U5 | 饮料、食物、餐具、钱和购物、衣服、颜色、尺寸形容词 | lexicon/u5.json, chunks/u5.json |
| U6 | 身体部位、健康、运动和乐器、能力动词、城里的地方、问路 | lexicon/u6.json, chunks/u6.json |

一个词明显属于别的单元的主题时，不要提前收进来；对话里可以出现已学的词和简单的 S0 词。

## 读物（12 篇，每单元 2 篇）

| id | 放在哪一课之后 | 题材 |
|---|---|---|
| s1-r01 | s1-u1-l2 | 来自不同国家的朋友 |
| s1-r02 | s1-u1-l4 | 一张全家福 |
| s1-r03 | s1-u2-l2 | 生日聚会：几个人、几岁 |
| s1-r04 | s1-u2-l4 | 一周的时间表 |
| s1-r05 | s1-u3-l2 | 我的新公寓 |
| s1-r06 | s1-u3-l4 | 我的猫和它的东西 |
| s1-r07 | s1-u4-l2 | 护士的一天 |
| s1-r08 | s1-u4-l4 | 两个朋友的周末 |
| s1-r09 | s1-u5-l2 | 早餐吃什么 |
| s1-r10 | s1-u5-l4 | 在市场买东西 |
| s1-r11 | s1-u6-l2 | 一个会很多事的人 |
| s1-r12 | s1-u6-l4 | 我的自我介绍 |

每篇 50–80 词，用已学的词和语块写成，新词 4–8 个（放在 glossary，只要求认读，不进复习），新词比例 ≤10%。
