# 音频来源

本站的录音来自 [Wikimedia Commons](https://commons.wikimedia.org/)（使用 Commons 提供的 MP3 转码版本）和开源识字游戏 [Feed the Monster](https://github.com/curiouslearning/FeedTheMonster)（原始 WAV 文件），都未做其他修改。各文件的作者和许可证见下表；CC BY-SA 许可的文件以同样的许可证再分发。

本文件由 `npm run fetch:audio`（scripts/fetch-commons-audio.mjs）根据 `content/audio-sources.json` 自动生成，请不要手工修改。

- 共 927 个文件：CC BY-SA 3.0 793 个，CC0 44 个，Public domain 46 个，CC BY 4.0 28 个，CC BY-SA 4.0 15 个，CC BY 3.0 1 个
- **单词**（S0 拼读词、对立词、高频词、S1/S2/S3 词汇和 S2 不规则动词的原形与过去式）：美式英语真人录音，默认用 Commons 上的 `En-us-<单词>` 系列。没有 En-us 录音或录音有问题的词，改用其他美式录音（见 `content/audio-sources.json` 的 `wordOverrides`）；American、address、beef、black、bored、cancel、cheap、clinic、come、concert、conference、customer、did、downtown、elevator、exam、fan、focus、food、fool、glasses、gym、invite、look、loyal、neighbor、pack、personality、piano、restaurant、school、to、wallet 是 Lingua Libre 上 Grendelkhan 的录音，美国 Connecticut 口音（据 Wiktionary 对其录音的口音标注）；T-shirt、website 是 Lingua Libre 上 Persent101 的录音，美国口音（据 Wiktionary 对其录音的口音标注）；boil、charger、cookie、karaoke、picnic、semester、supermarket、tofu 是 Lingua Libre 上 Simplificationalizer 的录音，美国 New Jersey 口音（据 Wiktionary 对其录音的口音标注）；checkup 是 Lingua Libre 上 NaomiAmethyst 的录音，美国通用口音（General American，据 Wiktionary 对其录音的口音标注；和 Naomi Persephone Amethyst 是同一位发音人，较新的录音用这个短名）；shelf 是 Lingua Libre 上 Naomi Persephone Amethyst (NaomiAmethyst) 的录音，美国通用口音（General American，据 Wiktionary 对其录音的口音标注）；soccer 是 Lingua Libre 上 StalJosA 的录音，美国通用口音（General American，据 Wiktionary 对其录音的口音标注）。
- **the、a**：用弱读录音（En-us-the-unstressed /ðə/、En-us-a-unstressed /ə/），和高频词页面上的音标一致。
- **音素和字母音**：美式英语的单音录音（每个文件只有一个音，来自 Feed the Monster，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，许可声明见其 [LICENSE](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/LICENSE)），用于字母音、拼读和拼写题。
- **/θ/、/ð/、/ŋ/、/ə/**：Feed the Monster 没有这几个音，暂用语音学的 IPA 标准音样本（不是美式英语录音；辅音样本约 2 秒，把这个辅音放在几个音节里示范，所以拼读时这三个辅音只高亮、不发声）。双元音还没有样本，继续用例词代读。
- **字母名、语块、慢速拼读、多词词条和 S3 短语**（如 find out、make plans）：还没有录音，使用设备的语音合成（TTS）。

## 还缺的录音

无

## 留给语音合成（TTS）的单词

- **Canadian**：Commons 只有加拿大口音的录音（En-ca-Canadian.oga，En-us-Canadian.ogg 只是跳转到它），没有美式录音。
- **notebook**：Commons 上只有英格兰南部口音的 Lingua Libre 录音（Vealhurl），没有美式录音。
- **hobby**：Commons 上只有英国口音的 Lingua Libre 录音，没有美式录音。
- **drugstore**：Commons 上只有英式录音（En-uk-drugstore.ogg），没有美式录音。
- **spicy**：Commons 上只有英格兰南部口音的 Lingua Libre 录音（Vealhurl）和口音未核实的录音，没有可确认的美式录音。
- **fridge**：Commons 上只有英式录音（En-uk-fridge.ogg）和口音未核实的 Lingua Libre 录音，没有可确认的美式录音。
- **garlic**：Commons 上只有英式录音（En-uk-garlic.ogg）和口音未核实的录音，没有可确认的美式录音。
- **chili**：Commons 上只有英格兰南部口音的 Lingua Libre 录音（Vealhurl）和口音未核实的录音（En-us 只有 chili pepper 等词组），没有可确认的美式录音。
- **kilo**：Commons 上只有英格兰南部口音的 Lingua Libre 录音（Vealhurl）和口音未核实的录音，没有可确认的美式录音。
- **salty**：Commons 上只有澳大利亚口音的录音（En-au-salty.ogg），没有美式录音。
- **hometown**：Commons 上只有英格兰南部口音的 Lingua Libre 录音（Vealhurl），没有美式录音。
- **oversleep**：Commons 上只有英格兰南部口音的 Lingua Libre 录音（Vealhurl），没有美式录音。
- **backpack**：Commons 上只有英式录音（En-uk-backpack.ogg），没有美式录音。
- **jeans**：Commons 上只有英格兰南部口音的 Lingua Libre 录音（Vealhurl）和口音未核实的录音，没有可确认的美式录音。
- **scarf**：Commons 上只有澳大利亚口音的录音（En-au-scarf.ogg）和口音未核实的 Lingua Libre 录音，没有可确认的美式录音。
- **tennis**：Commons 上只有英格兰南部口音的 Lingua Libre 录音（Vealhurl）和口音未核实的录音，没有可确认的美式录音。
- **tourist**：Commons 上只有英格兰南部口音的 Lingua Libre 录音（Vealhurl）和口音未核实的录音，没有可确认的美式录音。
- **windy**：Commons 上只有澳大利亚口音的录音（En-au-windy.ogg）和口音未核实的 Lingua Libre 录音，没有可确认的美式录音。
- **countryside**：Commons 上只有英式录音（En-uk-countryside.ogg），没有美式录音。
- **grandparents**：Commons 上没有这个词的录音（En-us-grandparents.ogg 不存在，Lingua Libre 的美国发音人也没有录）。
- **snack**：Commons 上只有英格兰南部口音的 Lingua Libre 录音（Vealhurl）和口音未核实的录音（Wodencafe），没有可确认的美式录音。
- **outdoors**：Commons 上只有英格兰南部口音的 Lingua Libre 录音（Vealhurl）和口音未核实的录音（Wodencafe），没有可确认的美式录音。
- **bowling**：Commons 上只有澳大利亚口音（En-au-bowling.ogg）和加拿大口音（En-ca-bowling.ogg）的录音，没有美式录音。
- **vegetarian**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **polite**：Commons 上没有 En-us 录音，只有口音未标注的 En-polite.ogg，没有可确认的美式录音。
- **relaxed**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **carry-on**：Commons 上没有这个词的录音（En-us-carry-on.ogg 不存在，Lingua Libre 的美国发音人也没有录）。
- **inside**：S3 教副词 /ˌɪnˈsaɪd/（重音在第二个音节），Commons 上的美式录音 En-us-inside.ogg 重音在第一个音节（/ˈɪnsaɪd/，第二个音节音高明显下降、音量更小），没有可确认的第二音节重音录音。
- **visa**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **check-in**：Commons 上没有 En-us 录音；只有 Lingua Libre 上 Flame, not lame 的录音（Wiktionary 标为美国口音，但这位发音人还没有核实，不在 "speakers" 名单里）。
- **confirmation**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **reservation**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **luggage**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **lobby**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **souvenir**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **symptom**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **allergic**：Commons 上没有 En-us 录音；只有 Lingua Libre 上 Vininn126 的录音（Wiktionary 标为美国口音，但这位发音人还没有核实，不在 "speakers" 名单里）。
- **stomachache**：Commons 上没有 En-us 录音；只有 Lingua Libre 上 Flame, not lame 的录音（Wiktionary 标为美国口音，但这位发音人还没有核实，不在 "speakers" 名单里），另有英格兰南部口音的 Vealhurl 录音。
- **trainer**：Commons 上只有澳大利亚口音的录音（En-au-trainer.ogg），没有美式录音。
- **sneakers**：Commons 上没有这个词的录音（En-us-sneakers.ogg 不存在，En-us-sneaker.ogg 是单数，Lingua Libre 的美国发音人也没有录）。
- **stressed**：Commons 上只有英格兰南部口音的 Lingua Libre 录音（Vealhurl）；En-us-stressed-dinoroki.ogg 录的是另一个词（dinoroki），不是 stressed。
- **printer**：Commons 上只有澳大利亚口音的录音（En-au-printer.ogg），没有美式录音。
- **hardworking**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **easygoing**：Commons 上没有这个词的录音（En-us-easygoing.ogg 不存在，Lingua Libre 的美国发音人也没有录）。
- **project**：S3 教名词 /ˈprɑːdʒekt/（项目），Commons 上的美式录音 En-us-project.ogg 是动词 /prəˈdʒekt/（重音在第二个音节，Wiktionary 也标在动词读音下），没有美式的名词录音。
- **deadline**：Commons 上只有英国口音的 Lingua Libre 录音（Back ache），没有美式录音。
- **classmate**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **commute**：Commons 上没有 En-us 录音；只有英格兰南部口音（Vealhurl）和 Lingua Libre 上 Wodencafe 的录音（Wiktionary 标为 Texas 口音，但这位发音人还没有核实，不在 "speakers" 名单里）。
- **cafeteria**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **picky**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **takeout**：Commons 上没有 En-us 录音；只有 Lingua Libre 上 Flame, not lame 的录音（Wiktionary 标为 Milwaukee, Wisconsin 口音，但这位发音人还没有核实，不在 "speakers" 名单里）。
- **microwave**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **leftovers**：Commons 上没有 En-us 录音；只有 Lingua Libre 上 Flame, not lame 的录音（Wiktionary 标为美国口音，但这位发音人还没有核实，不在 "speakers" 名单里）。
- **curly**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **outgoing**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **rainy**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **sunrise**：Commons 上只有加拿大口音的录音（En-ca-sunrise.ogg），没有美式录音。
- **sunscreen**：Commons 上没有 En-us 录音；只有 Lingua Libre 上 Flame, not lame 的录音（Wiktionary 标为美国口音，但这位发音人还没有核实，不在 "speakers" 名单里）。
- **password**：Commons 上没有美式录音，Wiktionary 只收了英格兰南部口音的 Lingua Libre 录音（Vealhurl）。
- **update**：S3 教动词 /ˌʌpˈdeɪt/（重音在第二个音节），Commons 上的美式录音 En-us-update.ogg 重音在第一个音节（/ˈʌpdeɪt/，第二个音节音高明显下降、音量更小；Wiktionary 把它同时标在名词和动词读音下），没有可确认的动词重音录音。
- **headphones**：Commons 上没有 En-us 录音；只有 Lingua Libre 上 Aadenboy 的录音（Wiktionary 标为美国口音，但这位发音人还没有核实，不在 "speakers" 名单里），另有英格兰南部口音的 Vealhurl 录音；En-us-headphone.oga 是单数。
- 多词词条和短语（the US、the UK、living room、next to、get up、take a shower、have breakfast、go to work、go home、have dinner、go to bed、at home、have lunch、watch TV、take the bus、do homework、wake up、video game、stay home、listen to music、go out、ride a bike、hardly ever、do the dishes、do the laundry、get dressed、brush my teeth、take out the trash、go for a walk、look for、wait for、bus stop、work from home、take a nap、lunch break、take photos、play cards、fly a kite、hot pot、a lot of、across from、in front of、post office、police station、convenience store、traffic light、get on、get off、on foot、day trip、all day、at work、the day before yesterday、go shopping、go hiking、sleep in、hang out、lost and found、go back、find out、get back、stay up、fall asleep、swimming pool、go fishing、put on、take off、turn on、turn off、pick up、air conditioner、catch a cold、go for a drive、play mahjong、clean up、spend time with、take a day off、make plans、get together、business trip、get a haircut、meet up、set the table、eat out、night market、street food、wait in line、housewarming party、of course、look forward to、come over、a bit、take a look、save money、grow up、for example、look after、make a choice、speak up、wrong number、call back、hang up、make a phone call、leave a message、time difference、direct flight、jet lag、aisle seat、single room、double room、per night、fully booked、make a reservation、front desk、key card、change rooms、check out、check in、right away、baggage claim、drop off、have a good flight、boarding pass、window seat、go sightseeing、take a taxi、in the end、look around、sore throat、runny nose、have a fever、get better、take medicine、make an appointment、doctor's note、call in sick、lie down、throw up、locker room、work out、warm up、take a deep breath、cut down on、give up、calm down、get enough sleep、slow down、go for a run、show around、make copies、feel like、get along with、in charge of、fill out、set up、do a good job、work overtime、go to class、take a class、make progress、hand in、lunch box、heat up、vending machine、catch up、do well、have a meeting、make a decision、take notes、put off、make a mistake、do a project、do your best、take a break、have a chat、look like、red panda、take care of、cable car、get wet、have fun、video call、log in、back up、plug in、turn up、turn down、run out of、by the way、I mean、in fact、sign up、look up、make friends）：只有单词有录音，多词词条和短语一律用 TTS。

## 单词与对立词（S0 拼读）

| 文件 | 来源 | 作者 | 许可证 |
|---|---|---|---|
| `pairs/bad.mp3` | [En-us-bad.ogg](https://commons.wikimedia.org/wiki/File:En-us-bad.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/bed.mp3` | [En-us-bed.ogg](https://commons.wikimedia.org/wiki/File:En-us-bed.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/cap.mp3` | [En-us-cap.ogg](https://commons.wikimedia.org/wiki/File:En-us-cap.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/cup.mp3` | [En-us-cup.ogg](https://commons.wikimedia.org/wiki/File:En-us-cup.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/day.mp3` | [En-us-day.ogg](https://commons.wikimedia.org/wiki/File:En-us-day.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/fool.mp3` | [LL-Q1860 (eng)-Grendelkhan-fool.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-fool.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `pairs/free.mp3` | [En-us-free.ogg](https://commons.wikimedia.org/wiki/File:En-us-free.ogg) | Dvortygirl | Public domain |
| `pairs/full.mp3` | [En-us-full.ogg](https://commons.wikimedia.org/wiki/File:En-us-full.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/light.mp3` | [En-us-light.ogg](https://commons.wikimedia.org/wiki/File:En-us-light.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/man.mp3` | [En-us-man.ogg](https://commons.wikimedia.org/wiki/File:En-us-man.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/men.mp3` | [En-us-men.ogg](https://commons.wikimedia.org/wiki/File:En-us-men.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/night.mp3` | [En-us-night.ogg](https://commons.wikimedia.org/wiki/File:En-us-night.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/right.mp3` | [En-us-right.ogg](https://commons.wikimedia.org/wiki/File:En-us-right.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/sheep.mp3` | [En-us-sheep.ogg](https://commons.wikimedia.org/wiki/File:En-us-sheep.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/ship.mp3` | [En-us-ship.ogg](https://commons.wikimedia.org/wiki/File:En-us-ship.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/sink.mp3` | [En-us-sink.ogg](https://commons.wikimedia.org/wiki/File:En-us-sink.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/they.mp3` | [En-us-they.ogg](https://commons.wikimedia.org/wiki/File:En-us-they.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/think.mp3` | [En-us-think.ogg](https://commons.wikimedia.org/wiki/File:En-us-think.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/three.mp3` | [En-us-three.ogg](https://commons.wikimedia.org/wiki/File:En-us-three.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/vest.mp3` | [En-us-vest.ogg](https://commons.wikimedia.org/wiki/File:En-us-vest.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/west.mp3` | [En-us-west.ogg](https://commons.wikimedia.org/wiki/File:En-us-west.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/back.mp3` | [En-us-back.ogg](https://commons.wikimedia.org/wiki/File:En-us-back.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bag.mp3` | [En-us-bag.ogg](https://commons.wikimedia.org/wiki/File:En-us-bag.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bath.mp3` | [En-us-bath.ogg](https://commons.wikimedia.org/wiki/File:En-us-bath.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bed.mp3` | [En-us-bed.ogg](https://commons.wikimedia.org/wiki/File:En-us-bed.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bell.mp3` | [En-us-bell.ogg](https://commons.wikimedia.org/wiki/File:En-us-bell.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/best.mp3` | [En-us-best.ogg](https://commons.wikimedia.org/wiki/File:En-us-best.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/big.mp3` | [En-us-big.ogg](https://commons.wikimedia.org/wiki/File:En-us-big.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/black.mp3` | [LL-Q1860 (eng)-Grendelkhan-black.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-black.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/block.mp3` | [En-us-block.ogg](https://commons.wikimedia.org/wiki/File:En-us-block.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/box.mp3` | [En-us-box.ogg](https://commons.wikimedia.org/wiki/File:En-us-box.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bug.mp3` | [En-us-bug.ogg](https://commons.wikimedia.org/wiki/File:En-us-bug.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bus.mp3` | [En-us-bus.ogg](https://commons.wikimedia.org/wiki/File:En-us-bus.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cap.mp3` | [En-us-cap.ogg](https://commons.wikimedia.org/wiki/File:En-us-cap.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cat.mp3` | [En-us-cat.ogg](https://commons.wikimedia.org/wiki/File:En-us-cat.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/chin.mp3` | [En-us-chin.ogg](https://commons.wikimedia.org/wiki/File:En-us-chin.ogg) | Muke Tever (User:Muke) | Public domain |
| `words/chip.mp3` | [En-us-chip.ogg](https://commons.wikimedia.org/wiki/File:En-us-chip.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/chop.mp3` | [En-us-chop.ogg](https://commons.wikimedia.org/wiki/File:En-us-chop.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cup.mp3` | [En-us-cup.ogg](https://commons.wikimedia.org/wiki/File:En-us-cup.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dig.mp3` | [En-us-dig.ogg](https://commons.wikimedia.org/wiki/File:En-us-dig.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dish.mp3` | [En-us-dish.ogg](https://commons.wikimedia.org/wiki/File:En-us-dish.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dog.mp3` | [En-us-dog.ogg](https://commons.wikimedia.org/wiki/File:En-us-dog.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dolphin.mp3` | [En-us-dolphin.ogg](https://commons.wikimedia.org/wiki/File:En-us-dolphin.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/duck.mp3` | [En-us-duck.ogg](https://commons.wikimedia.org/wiki/File:En-us-duck.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/end.mp3` | [En-us-end.ogg](https://commons.wikimedia.org/wiki/File:En-us-end.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/fan.mp3` | [LL-Q1860 (eng)-Grendelkhan-fan.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-fan.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/fish.mp3` | [En-us-fish.ogg](https://commons.wikimedia.org/wiki/File:En-us-fish.ogg) | Dvortygirl | Public domain |
| `words/fox.mp3` | [En-us-fox.ogg](https://commons.wikimedia.org/wiki/File:En-us-fox.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/fun.mp3` | [En-us-fun.ogg](https://commons.wikimedia.org/wiki/File:En-us-fun.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hand.mp3` | [En-us-hand.ogg](https://commons.wikimedia.org/wiki/File:En-us-hand.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hat.mp3` | [En-us-hat.ogg](https://commons.wikimedia.org/wiki/File:En-us-hat.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hen.mp3` | [En-us-hen.ogg](https://commons.wikimedia.org/wiki/File:En-us-hen.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hill.mp3` | [En-us-hill.ogg](https://commons.wikimedia.org/wiki/File:En-us-hill.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hit.mp3` | [En-us-hit.ogg](https://commons.wikimedia.org/wiki/File:En-us-hit.ogg) | Muke Tever (User:Muke) | Public domain |
| `words/hop.mp3` | [En-us-hop.ogg](https://commons.wikimedia.org/wiki/File:En-us-hop.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hot.mp3` | [En-us-hot.ogg](https://commons.wikimedia.org/wiki/File:En-us-hot.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hug.mp3` | [En-us-hug.ogg](https://commons.wikimedia.org/wiki/File:En-us-hug.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/job.mp3` | [En-us-job.ogg](https://commons.wikimedia.org/wiki/File:En-us-job.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/just.mp3` | [En-us-just.ogg](https://commons.wikimedia.org/wiki/File:En-us-just.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/kid.mp3` | [En-us-kid.ogg](https://commons.wikimedia.org/wiki/File:En-us-kid.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/leg.mp3` | [En-us-leg.ogg](https://commons.wikimedia.org/wiki/File:En-us-leg.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/lip.mp3` | [En-us-lip.ogg](https://commons.wikimedia.org/wiki/File:En-us-lip.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/list.mp3` | [En-us-list.ogg](https://commons.wikimedia.org/wiki/File:En-us-list.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/long.mp3` | [En-us-long.ogg](https://commons.wikimedia.org/wiki/File:En-us-long.ogg) | Muke Tever (User:Muke) | Public domain |
| `words/man.mp3` | [En-us-man.ogg](https://commons.wikimedia.org/wiki/File:En-us-man.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/map.mp3` | [En-us-map.ogg](https://commons.wikimedia.org/wiki/File:En-us-map.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/mat.mp3` | [En-us-mat.ogg](https://commons.wikimedia.org/wiki/File:En-us-mat.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/math.mp3` | [En-us-math.ogg](https://commons.wikimedia.org/wiki/File:En-us-math.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/mess.mp3` | [En-us-mess.ogg](https://commons.wikimedia.org/wiki/File:En-us-mess.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/miss.mp3` | [En-us-miss.ogg](https://commons.wikimedia.org/wiki/File:En-us-miss.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/mop.mp3` | [En-us-mop.ogg](https://commons.wikimedia.org/wiki/File:En-us-mop.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/moth.mp3` | [En-us-moth.ogg](https://commons.wikimedia.org/wiki/File:En-us-moth.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/mud.mp3` | [En-us-mud.ogg](https://commons.wikimedia.org/wiki/File:En-us-mud.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/mug.mp3` | [En-us-mug.ogg](https://commons.wikimedia.org/wiki/File:En-us-mug.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/neck.mp3` | [En-us-neck.ogg](https://commons.wikimedia.org/wiki/File:En-us-neck.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/nest.mp3` | [En-us-nest.ogg](https://commons.wikimedia.org/wiki/File:En-us-nest.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/net.mp3` | [En-us-net.ogg](https://commons.wikimedia.org/wiki/File:En-us-net.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/not.mp3` | [En-us-not.ogg](https://commons.wikimedia.org/wiki/File:En-us-not.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/nut.mp3` | [En-us-nut.ogg](https://commons.wikimedia.org/wiki/File:En-us-nut.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/off.mp3` | [En-us-off.ogg](https://commons.wikimedia.org/wiki/File:En-us-off.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/pan.mp3` | [En-us-pan.ogg](https://commons.wikimedia.org/wiki/File:En-us-pan.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/pen.mp3` | [En-us-pen.ogg](https://commons.wikimedia.org/wiki/File:En-us-pen.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/pig.mp3` | [En-us-pig.ogg](https://commons.wikimedia.org/wiki/File:En-us-pig.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/pin.mp3` | [En-us-pin.ogg](https://commons.wikimedia.org/wiki/File:En-us-pin.ogg) | Muke Tever (User:Muke) | Public domain |
| `words/pond.mp3` | [En-us-pond.ogg](https://commons.wikimedia.org/wiki/File:En-us-pond.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/quick.mp3` | [En-us-quick.ogg](https://commons.wikimedia.org/wiki/File:En-us-quick.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/quiz.mp3` | [En-us-quiz.ogg](https://commons.wikimedia.org/wiki/File:En-us-quiz.ogg) | Sylvanmoon | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `words/red.mp3` | [En-us-red.ogg](https://commons.wikimedia.org/wiki/File:En-us-red.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/rich.mp3` | [En-us-rich.ogg](https://commons.wikimedia.org/wiki/File:En-us-rich.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sand.mp3` | [En-us-sand.ogg](https://commons.wikimedia.org/wiki/File:En-us-sand.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/ship.mp3` | [En-us-ship.ogg](https://commons.wikimedia.org/wiki/File:En-us-ship.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/shop.mp3` | [En-us-shop.ogg](https://commons.wikimedia.org/wiki/File:En-us-shop.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sing.mp3` | [En-us-sing.ogg](https://commons.wikimedia.org/wiki/File:En-us-sing.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sit.mp3` | [En-us-sit.ogg](https://commons.wikimedia.org/wiki/File:En-us-sit.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/six.mp3` | [En-us-six.ogg](https://commons.wikimedia.org/wiki/File:En-us-six.ogg) | TheDaveRoss | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sock.mp3` | [En-us-sock.ogg](https://commons.wikimedia.org/wiki/File:En-us-sock.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/spell.mp3` | [En-us-spell.ogg](https://commons.wikimedia.org/wiki/File:En-us-spell.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/spin.mp3` | [En-us-spin.ogg](https://commons.wikimedia.org/wiki/File:En-us-spin.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/stand.mp3` | [En-us-stand.ogg](https://commons.wikimedia.org/wiki/File:En-us-stand.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/step.mp3` | [En-us-step.ogg](https://commons.wikimedia.org/wiki/File:En-us-step.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/stop.mp3` | [En-us-stop.ogg](https://commons.wikimedia.org/wiki/File:En-us-stop.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sun.mp3` | [En-us-sun.ogg](https://commons.wikimedia.org/wiki/File:En-us-Sun.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/ten.mp3` | [En-us-ten.ogg](https://commons.wikimedia.org/wiki/File:En-us-ten.ogg) | TheDaveRoss | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/that.mp3` | [En-us-that.ogg](https://commons.wikimedia.org/wiki/File:En-us-that.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/them.mp3` | [En-us-them.ogg](https://commons.wikimedia.org/wiki/File:En-us-them.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/then.mp3` | [En-us-then.ogg](https://commons.wikimedia.org/wiki/File:En-us-then.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/thin.mp3` | [En-us-thin.ogg](https://commons.wikimedia.org/wiki/File:En-us-thin.ogg) | Muke Tever (User:Muke) | Public domain |
| `words/thing.mp3` | [En-us-thing.ogg](https://commons.wikimedia.org/wiki/File:En-us-thing.ogg) | Muke Tever (User:Muke) | Public domain |
| `words/think.mp3` | [En-us-think.ogg](https://commons.wikimedia.org/wiki/File:En-us-think.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/this.mp3` | [En-us-this.ogg](https://commons.wikimedia.org/wiki/File:En-us-this.ogg) | Muke Tever (User:Muke) | Public domain |
| `words/top.mp3` | [En-us-top.ogg](https://commons.wikimedia.org/wiki/File:En-us-top.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/trip.mp3` | [En-us-trip.ogg](https://commons.wikimedia.org/wiki/File:En-us-trip.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/truck.mp3` | [En-us-truck.ogg](https://commons.wikimedia.org/wiki/File:En-us-truck.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/van.mp3` | [En-us-van.ogg](https://commons.wikimedia.org/wiki/File:En-us-van.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/web.mp3` | [En-us-web.ogg](https://commons.wikimedia.org/wiki/File:En-us-web.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/wet.mp3` | [En-us-wet.ogg](https://commons.wikimedia.org/wiki/File:En-us-wet.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/when.mp3` | [En-us-when.ogg](https://commons.wikimedia.org/wiki/File:En-us-when.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/which.mp3` | [En-us-which.ogg](https://commons.wikimedia.org/wiki/File:En-us-which.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/yes.mp3` | [En-us-yes.ogg](https://commons.wikimedia.org/wiki/File:En-us-yes.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/zip.mp3` | [En-us-zip.ogg](https://commons.wikimedia.org/wiki/File:En-us-zip.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |

## 高频词与 S1/S2/S3 词汇

| 文件 | 来源 | 作者 | 许可证 |
|---|---|---|---|
| `words/American.mp3` | [LL-Q1860 (eng)-Grendelkhan-American.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-American.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/British.mp3` | [En-us-British.ogg](https://commons.wikimedia.org/wiki/File:En-us-British.ogg) | Persent101 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `words/Canada.mp3` | [En-us-Canada.ogg](https://commons.wikimedia.org/wiki/File:En-us-Canada.ogg) | EncycloPetey | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `words/China.mp3` | [En-us-China.ogg](https://commons.wikimedia.org/wiki/File:En-us-China.ogg) | EncycloPetey | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `words/Chinese.mp3` | [En-us-Chinese.ogg](https://commons.wikimedia.org/wiki/File:En-us-Chinese.ogg) | Muke Tever (User:Muke) | Public domain |
| `words/English.mp3` | [En-us-English.ogg](https://commons.wikimedia.org/wiki/File:En-us-English.ogg) | Muke Tever (User:Muke) | Public domain |
| `words/Friday.mp3` | [En-us-Friday.ogg](https://commons.wikimedia.org/wiki/File:En-us-Friday.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/Monday.mp3` | [En-us-Monday.ogg](https://commons.wikimedia.org/wiki/File:En-us-Monday.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/Saturday.mp3` | [En-us-Saturday.ogg](https://commons.wikimedia.org/wiki/File:En-us-Saturday.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/Sunday.mp3` | [En-us-Sunday.ogg](https://commons.wikimedia.org/wiki/File:En-us-Sunday.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/T-shirt.mp3` | [LL-Q1860 (eng)-Persent101-T-shirt.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Persent101-T-shirt.wav) | Persent101 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `words/Thursday.mp3` | [En-us-Thursday.ogg](https://commons.wikimedia.org/wiki/File:En-us-Thursday.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/Tuesday.mp3` | [En-us-Tuesday.ogg](https://commons.wikimedia.org/wiki/File:En-us-Tuesday.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/Wednesday.mp3` | [En-us-Wednesday.ogg](https://commons.wikimedia.org/wiki/File:En-us-Wednesday.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/Wi-Fi.mp3` | [En-us-wifi.ogg](https://commons.wikimedia.org/wiki/File:En-us-wifi.ogg) | Gated-verb | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `words/a.mp3` | [En-us-a-unstressed.ogg](https://commons.wikimedia.org/wiki/File:En-us-a-unstressed.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/about.mp3` | [En-us-about.ogg](https://commons.wikimedia.org/wiki/File:En-us-about.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/abroad.mp3` | [En-us-abroad.ogg](https://commons.wikimedia.org/wiki/File:En-us-abroad.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/accept.mp3` | [En-us-accept.ogg](https://commons.wikimedia.org/wiki/File:En-us-accept.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/actually.mp3` | [En-us-actually.ogg](https://commons.wikimedia.org/wiki/File:En-us-actually.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/add.mp3` | [En-us-add.ogg](https://commons.wikimedia.org/wiki/File:En-us-add.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/address.mp3` | [LL-Q1860 (eng)-Grendelkhan-address.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-address.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/advice.mp3` | [En-us-advice.ogg](https://commons.wikimedia.org/wiki/File:En-us-advice.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/after.mp3` | [En-us-after.ogg](https://commons.wikimedia.org/wiki/File:En-us-after.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/afternoon.mp3` | [En-us-afternoon.ogg](https://commons.wikimedia.org/wiki/File:En-us-afternoon.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/ago.mp3` | [En-us-ago.ogg](https://commons.wikimedia.org/wiki/File:En-us-ago.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/agree.mp3` | [En-us-agree.ogg](https://commons.wikimedia.org/wiki/File:En-us-agree.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/airport.mp3` | [En-us-airport.ogg](https://commons.wikimedia.org/wiki/File:En-us-airport.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/alone.mp3` | [En-us-alone.ogg](https://commons.wikimedia.org/wiki/File:En-us-alone.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/along.mp3` | [En-us-along.ogg](https://commons.wikimedia.org/wiki/File:En-us-along.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/already.mp3` | [En-us-already.ogg](https://commons.wikimedia.org/wiki/File:En-us-already.ogg) | Dvortygirl | Public domain |
| `words/also.mp3` | [En-us-also.ogg](https://commons.wikimedia.org/wiki/File:En-us-also.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/always.mp3` | [En-us-always.ogg](https://commons.wikimedia.org/wiki/File:En-us-always.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/an.mp3` | [En-us-an.ogg](https://commons.wikimedia.org/wiki/File:En-us-an.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/and.mp3` | [En-us-and.ogg](https://commons.wikimedia.org/wiki/File:En-us-and.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/angry.mp3` | [En-us-angry.ogg](https://commons.wikimedia.org/wiki/File:En-us-angry.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/animal.mp3` | [En-us-animal.ogg](https://commons.wikimedia.org/wiki/File:En-us-animal.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/another.mp3` | [En-us-another.ogg](https://commons.wikimedia.org/wiki/File:En-us-another.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/answer.mp3` | [En-us-answer.ogg](https://commons.wikimedia.org/wiki/File:En-us-answer.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/any.mp3` | [En-us-any.ogg](https://commons.wikimedia.org/wiki/File:En-us-any.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/anything.mp3` | [En-us-anything.ogg](https://commons.wikimedia.org/wiki/File:En-us-anything.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/anyway.mp3` | [En-us-anyway.ogg](https://commons.wikimedia.org/wiki/File:En-us-anyway.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/apartment.mp3` | [En-us-apartment.ogg](https://commons.wikimedia.org/wiki/File:En-us-apartment.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/app.mp3` | [En-us-app.ogg](https://commons.wikimedia.org/wiki/File:En-us-app.ogg) | BirdHopper | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `words/apple.mp3` | [En-us-apple.ogg](https://commons.wikimedia.org/wiki/File:En-us-apple.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/are.mp3` | [En-us-are.ogg](https://commons.wikimedia.org/wiki/File:En-us-are.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/arm.mp3` | [En-us-arm.ogg](https://commons.wikimedia.org/wiki/File:En-us-arm.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/arrive.mp3` | [En-us-arrive.ogg](https://commons.wikimedia.org/wiki/File:En-us-arrive.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/art.mp3` | [En-us-art.ogg](https://commons.wikimedia.org/wiki/File:En-us-art.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/artist.mp3` | [En-us-artist.ogg](https://commons.wikimedia.org/wiki/File:En-us-artist.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/ask.mp3` | [En-us-ask.ogg](https://commons.wikimedia.org/wiki/File:En-us-ask.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/asleep.mp3` | [En-us-asleep.ogg](https://commons.wikimedia.org/wiki/File:En-us-asleep.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/available.mp3` | [En-us-available.ogg](https://commons.wikimedia.org/wiki/File:En-us-available.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/avoid.mp3` | [En-us-avoid.ogg](https://commons.wikimedia.org/wiki/File:En-us-avoid.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/baby.mp3` | [En-us-baby.ogg](https://commons.wikimedia.org/wiki/File:En-us-baby.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/badly.mp3` | [En-us-badly.ogg](https://commons.wikimedia.org/wiki/File:En-us-badly.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/badminton.mp3` | [En-us-badminton.ogg](https://commons.wikimedia.org/wiki/File:En-us-badminton.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bamboo.mp3` | [En-us-bamboo.ogg](https://commons.wikimedia.org/wiki/File:En-us-bamboo.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/banana.mp3` | [En-us-banana.ogg](https://commons.wikimedia.org/wiki/File:En-us-banana.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bank.mp3` | [En-us-bank.ogg](https://commons.wikimedia.org/wiki/File:En-us-bank.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/barbecue.mp3` | [En-us-barbecue.ogg](https://commons.wikimedia.org/wiki/File:En-us-barbecue.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/basketball.mp3` | [En-us-basketball.ogg](https://commons.wikimedia.org/wiki/File:En-us-basketball.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bathroom.mp3` | [En-us-bathroom.ogg](https://commons.wikimedia.org/wiki/File:En-us-bathroom.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/battery.mp3` | [En-us-battery.ogg](https://commons.wikimedia.org/wiki/File:En-us-battery.ogg) | EncycloPetey | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/beach.mp3` | [En-us-beach.ogg](https://commons.wikimedia.org/wiki/File:En-us-beach.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/beard.mp3` | [En-us-beard.ogg](https://commons.wikimedia.org/wiki/File:En-us-beard.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/beautiful.mp3` | [En-us-beautiful.ogg](https://commons.wikimedia.org/wiki/File:En-us-beautiful.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/because.mp3` | [En-us-because.ogg](https://commons.wikimedia.org/wiki/File:En-us-because.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bedroom.mp3` | [En-us-bedroom.ogg](https://commons.wikimedia.org/wiki/File:En-us-bedroom.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/beef.mp3` | [LL-Q1860 (eng)-Grendelkhan-beef.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-beef.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/before.mp3` | [En-us-before.ogg](https://commons.wikimedia.org/wiki/File:En-us-before.ogg) | Dvortygirl | Public domain |
| `words/behind.mp3` | [En-us-behind.ogg](https://commons.wikimedia.org/wiki/File:En-us-behind.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/between.mp3` | [En-us-between.ogg](https://commons.wikimedia.org/wiki/File:En-us-between.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bird.mp3` | [En-us-bird.ogg](https://commons.wikimedia.org/wiki/File:En-us-bird.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/birthday.mp3` | [En-us-birthday.ogg](https://commons.wikimedia.org/wiki/File:En-us-birthday.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/blanket.mp3` | [En-us-blanket.ogg](https://commons.wikimedia.org/wiki/File:En-us-blanket.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/blue.mp3` | [En-us-blue.ogg](https://commons.wikimedia.org/wiki/File:En-us-blue.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/boat.mp3` | [En-us-boat.ogg](https://commons.wikimedia.org/wiki/File:En-us-boat.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/boil.mp3` | [LL-Q1860 (eng)-Simplificationalizer-boil.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Simplificationalizer-boil.wav) | Simplificationalizer | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/book.mp3` | [En-us-book.ogg](https://commons.wikimedia.org/wiki/File:En-us-book.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bored.mp3` | [LL-Q1860 (eng)-Grendelkhan-bored.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-bored.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/boring.mp3` | [En-us-boring.ogg](https://commons.wikimedia.org/wiki/File:En-us-boring.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/born.mp3` | [En-us-born.ogg](https://commons.wikimedia.org/wiki/File:En-us-born.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/borrow.mp3` | [En-us-borrow.ogg](https://commons.wikimedia.org/wiki/File:En-us-borrow.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/boss.mp3` | [En-us-boss.ogg](https://commons.wikimedia.org/wiki/File:En-us-boss.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bottle.mp3` | [En-us-bottle.ogg](https://commons.wikimedia.org/wiki/File:En-us-bottle.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bowl.mp3` | [En-us-bowl.ogg](https://commons.wikimedia.org/wiki/File:En-us-bowl.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/boy.mp3` | [En-us-boy.ogg](https://commons.wikimedia.org/wiki/File:En-us-boy.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/brain.mp3` | [En-us-brain.ogg](https://commons.wikimedia.org/wiki/File:En-us-brain.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bread.mp3` | [En-us-bread.ogg](https://commons.wikimedia.org/wiki/File:En-us-bread.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/breathe.mp3` | [En-us-breathe.ogg](https://commons.wikimedia.org/wiki/File:En-us-breathe.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bridge.mp3` | [En-us-bridge.ogg](https://commons.wikimedia.org/wiki/File:En-us-bridge.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/broken.mp3` | [En-us-broken.ogg](https://commons.wikimedia.org/wiki/File:En-us-broken.ogg) | Dvortygirl | Public domain |
| `words/brother.mp3` | [En-us-brother.ogg](https://commons.wikimedia.org/wiki/File:En-us-brother.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/brown.mp3` | [En-us-brown.ogg](https://commons.wikimedia.org/wiki/File:En-us-brown.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/building.mp3` | [En-us-building.ogg](https://commons.wikimedia.org/wiki/File:En-us-building.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/busy.mp3` | [En-us-busy.ogg](https://commons.wikimedia.org/wiki/File:En-us-busy.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/but.mp3` | [En-us-but.ogg](https://commons.wikimedia.org/wiki/File:En-us-but.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/butter.mp3` | [En-us-butter.ogg](https://commons.wikimedia.org/wiki/File:En-us-butter.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/buy.mp3` | [En-us-buy.ogg](https://commons.wikimedia.org/wiki/File:En-us-buy.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/by.mp3` | [En-us-by.ogg](https://commons.wikimedia.org/wiki/File:En-us-by.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/caffeine.mp3` | [En-us-caffeine.ogg](https://commons.wikimedia.org/wiki/File:En-us-caffeine.ogg) | 0x0077BE | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/cake.mp3` | [En-us-cake.ogg](https://commons.wikimedia.org/wiki/File:En-us-cake.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/calendar.mp3` | [En-us-calendar.ogg](https://commons.wikimedia.org/wiki/File:En-us-calendar.ogg) | Goshzilla | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/call.mp3` | [En-us-call.ogg](https://commons.wikimedia.org/wiki/File:En-us-call.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/calm.mp3` | [En-us-calm.ogg](https://commons.wikimedia.org/wiki/File:En-us-calm.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/camera.mp3` | [En-us-camera.ogg](https://commons.wikimedia.org/wiki/File:En-us-camera.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/can.mp3` | [En-us-can.ogg](https://commons.wikimedia.org/wiki/File:En-us-can.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cancel.mp3` | [LL-Q1860 (eng)-Grendelkhan-cancel.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-cancel.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/candle.mp3` | [En-us-candle.ogg](https://commons.wikimedia.org/wiki/File:En-us-candle.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/car.mp3` | [En-us-car.ogg](https://commons.wikimedia.org/wiki/File:En-us-car.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/card.mp3` | [En-us-card.ogg](https://commons.wikimedia.org/wiki/File:En-us-card.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/careful.mp3` | [En-us-careful.ogg](https://commons.wikimedia.org/wiki/File:En-us-careful.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/carefully.mp3` | [En-us-carefully.ogg](https://commons.wikimedia.org/wiki/File:En-us-carefully.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/carrot.mp3` | [En-us-carrot.ogg](https://commons.wikimedia.org/wiki/File:En-us-carrot.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/carry.mp3` | [En-us-carry.ogg](https://commons.wikimedia.org/wiki/File:En-us-carry.ogg) | Dvortygirl | Public domain |
| `words/cash.mp3` | [En-us-cash.ogg](https://commons.wikimedia.org/wiki/File:En-us-cash.ogg) | Neskaya | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/celebrate.mp3` | [En-us-celebrate.ogg](https://commons.wikimedia.org/wiki/File:En-us-celebrate.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cent.mp3` | [En-us-cent.ogg](https://commons.wikimedia.org/wiki/File:En-us-cent.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/chair.mp3` | [En-us-chair.ogg](https://commons.wikimedia.org/wiki/File:En-us-chair.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/chance.mp3` | [En-us-chance.ogg](https://commons.wikimedia.org/wiki/File:En-us-chance.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/change.mp3` | [En-us-change.ogg](https://commons.wikimedia.org/wiki/File:En-us-change.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/charge.mp3` | [En-us-charge.ogg](https://commons.wikimedia.org/wiki/File:En-us-charge.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/charger.mp3` | [LL-Q1860 (eng)-Simplificationalizer-charger.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Simplificationalizer-charger.wav) | Simplificationalizer | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/chat.mp3` | [En-us-chat.ogg](https://commons.wikimedia.org/wiki/File:En-us-chat.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cheap.mp3` | [LL-Q1860 (eng)-Grendelkhan-cheap.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-cheap.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/check.mp3` | [En-us-check.ogg](https://commons.wikimedia.org/wiki/File:En-us-check.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/checkup.mp3` | [LL-Q1860 (eng)-NaomiAmethyst-checkup.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-NaomiAmethyst-checkup.wav) | NaomiAmethyst | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `words/cheese.mp3` | [En-us-cheese.ogg](https://commons.wikimedia.org/wiki/File:En-us-cheese.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/chicken.mp3` | [En-us-chicken.ogg](https://commons.wikimedia.org/wiki/File:En-us-chicken.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/child.mp3` | [En-us-child.ogg](https://commons.wikimedia.org/wiki/File:En-us-child.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/choose.mp3` | [En-us-choose.ogg](https://commons.wikimedia.org/wiki/File:En-us-choose.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/city.mp3` | [En-us-city.ogg](https://commons.wikimedia.org/wiki/File:En-us-city.ogg) | Muke Tever (User:Muke) | Public domain |
| `words/class.mp3` | [En-us-class.ogg](https://commons.wikimedia.org/wiki/File:En-us-class.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/clean.mp3` | [En-us-clean.ogg](https://commons.wikimedia.org/wiki/File:En-us-clean.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/client.mp3` | [En-us-client.ogg](https://commons.wikimedia.org/wiki/File:En-us-client.ogg) | Neskaya | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/climb.mp3` | [En-us-climb.ogg](https://commons.wikimedia.org/wiki/File:En-us-climb.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/clinic.mp3` | [LL-Q1860 (eng)-Grendelkhan-clinic.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-clinic.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/closed.mp3` | [En-us-closed.ogg](https://commons.wikimedia.org/wiki/File:En-us-closed.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/clothes.mp3` | [En-us-clothes.ogg](https://commons.wikimedia.org/wiki/File:En-us-clothes.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cloud.mp3` | [En-us-cloud.ogg](https://commons.wikimedia.org/wiki/File:En-us-cloud.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cloudy.mp3` | [En-us-cloudy.ogg](https://commons.wikimedia.org/wiki/File:En-us-cloudy.ogg) | Sylvanmoon | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `words/coat.mp3` | [En-us-coat.ogg](https://commons.wikimedia.org/wiki/File:En-us-coat.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/coffee.mp3` | [En-us-coffee.ogg](https://commons.wikimedia.org/wiki/File:En-us-coffee.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cold.mp3` | [En-us-cold.ogg](https://commons.wikimedia.org/wiki/File:En-us-cold.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/colleague.mp3` | [En-us-colleague.ogg](https://commons.wikimedia.org/wiki/File:En-us-colleague.ogg) | Neskaya | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/college.mp3` | [En-us-college.ogg](https://commons.wikimedia.org/wiki/File:En-us-college.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/color.mp3` | [En-us-color.ogg](https://commons.wikimedia.org/wiki/File:En-us-color.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/come.mp3` | [LL-Q1860 (eng)-Grendelkhan-come.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-come.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/comfortable.mp3` | [En-us-comfortable.ogg](https://commons.wikimedia.org/wiki/File:En-us-comfortable.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/company.mp3` | [En-us-company.ogg](https://commons.wikimedia.org/wiki/File:En-us-company.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/compare.mp3` | [En-us-compare.ogg](https://commons.wikimedia.org/wiki/File:En-us-compare.ogg) | TreeMama | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/concert.mp3` | [LL-Q1860 (eng)-Grendelkhan-concert.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-concert.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/conference.mp3` | [LL-Q1860 (eng)-Grendelkhan-conference.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-conference.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/confident.mp3` | [En-us-confident.ogg](https://commons.wikimedia.org/wiki/File:En-us-confident.ogg) | TreeMama | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/confirm.mp3` | [En-us-confirm.ogg](https://commons.wikimedia.org/wiki/File:En-us-confirm.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/convenient.mp3` | [En-us-convenient.ogg](https://commons.wikimedia.org/wiki/File:En-us-convenient.ogg) | Dvortygirl | Public domain |
| `words/cook.mp3` | [En-us-cook.ogg](https://commons.wikimedia.org/wiki/File:En-us-cook.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cookie.mp3` | [LL-Q1860 (eng)-Simplificationalizer-cookie.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Simplificationalizer-cookie.wav) | Simplificationalizer | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/corner.mp3` | [En-us-corner.ogg](https://commons.wikimedia.org/wiki/File:En-us-corner.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cough.mp3` | [En-us-cough.ogg](https://commons.wikimedia.org/wiki/File:En-us-cough.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/could.mp3` | [En-us-could.ogg](https://commons.wikimedia.org/wiki/File:En-us-could.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/country.mp3` | [En-us-country.ogg](https://commons.wikimedia.org/wiki/File:En-us-country.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/course.mp3` | [En-us-course.ogg](https://commons.wikimedia.org/wiki/File:En-us-course.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cousin.mp3` | [En-us-cousin.ogg](https://commons.wikimedia.org/wiki/File:En-us-cousin.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/coworker.mp3` | [En-us-coworker.ogg](https://commons.wikimedia.org/wiki/File:En-us-coworker.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cross.mp3` | [En-us-cross.ogg](https://commons.wikimedia.org/wiki/File:En-us-cross.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/crowded.mp3` | [En-us-crowded.ogg](https://commons.wikimedia.org/wiki/File:En-us-crowded.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cry.mp3` | [En-us-cry.ogg](https://commons.wikimedia.org/wiki/File:En-us-cry.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/customer.mp3` | [LL-Q1860 (eng)-Grendelkhan-customer.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-customer.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/cute.mp3` | [En-us-cute.ogg](https://commons.wikimedia.org/wiki/File:En-us-cute.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dad.mp3` | [En-us-dad.ogg](https://commons.wikimedia.org/wiki/File:En-us-dad.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dance.mp3` | [En-us-dance.ogg](https://commons.wikimedia.org/wiki/File:En-us-dance.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dangerous.mp3` | [En-us-dangerous.ogg](https://commons.wikimedia.org/wiki/File:En-us-dangerous.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/date.mp3` | [En-us-date.ogg](https://commons.wikimedia.org/wiki/File:En-us-date.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/day.mp3` | [En-us-day.ogg](https://commons.wikimedia.org/wiki/File:En-us-day.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/decide.mp3` | [En-us-decide.ogg](https://commons.wikimedia.org/wiki/File:En-us-decide.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/degree.mp3` | [En-us-degree.ogg](https://commons.wikimedia.org/wiki/File:En-us-degree.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/delay.mp3` | [En-us-delay.ogg](https://commons.wikimedia.org/wiki/File:En-us-delay.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/delicious.mp3` | [En-us-delicious.ogg](https://commons.wikimedia.org/wiki/File:En-us-delicious.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dentist.mp3` | [En-us-dentist.ogg](https://commons.wikimedia.org/wiki/File:En-us-dentist.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/department.mp3` | [En-us-department.ogg](https://commons.wikimedia.org/wiki/File:En-us-department.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/design.mp3` | [En-us-design.ogg](https://commons.wikimedia.org/wiki/File:En-us-design.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/desk.mp3` | [En-us-desk.ogg](https://commons.wikimedia.org/wiki/File:En-us-desk.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dessert.mp3` | [En-us-dessert.ogg](https://commons.wikimedia.org/wiki/File:En-us-dessert.ogg) | Dvortygirl | Public domain |
| `words/detail.mp3` | [En-us-detail.ogg](https://commons.wikimedia.org/wiki/File:En-us-detail.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/diary.mp3` | [En-us-diary.ogg](https://commons.wikimedia.org/wiki/File:En-us-diary.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/different.mp3` | [En-us-different.ogg](https://commons.wikimedia.org/wiki/File:En-us-different.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dirty.mp3` | [En-us-dirty.ogg](https://commons.wikimedia.org/wiki/File:En-us-dirty.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dizzy.mp3` | [En-us-dizzy.ogg](https://commons.wikimedia.org/wiki/File:En-us-dizzy.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/do.mp3` | [En-us-do-verb.ogg](https://commons.wikimedia.org/wiki/File:En-us-do-verb.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/doctor.mp3` | [En-us-doctor.ogg](https://commons.wikimedia.org/wiki/File:En-us-doctor.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/does.mp3` | [En-us-does-todo.ogg](https://commons.wikimedia.org/wiki/File:En-us-does-todo.ogg) | Dvortygirl | Public domain |
| `words/dollar.mp3` | [En-us-dollar.ogg](https://commons.wikimedia.org/wiki/File:En-us-dollar.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/door.mp3` | [En-us-door.ogg](https://commons.wikimedia.org/wiki/File:En-us-door.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/download.mp3` | [En-us-download.ogg](https://commons.wikimedia.org/wiki/File:En-us-download.ogg) | EncycloPetey | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/downtown.mp3` | [LL-Q1860 (eng)-Grendelkhan-downtown.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-downtown.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/drawer.mp3` | [En-us-drawer.ogg](https://commons.wikimedia.org/wiki/File:En-us-drawer.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dress.mp3` | [En-us-dress.ogg](https://commons.wikimedia.org/wiki/File:En-us-dress.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/drink.mp3` | [En-us-drink.ogg](https://commons.wikimedia.org/wiki/File:En-us-drink.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/drive.mp3` | [En-us-drive.ogg](https://commons.wikimedia.org/wiki/File:En-us-drive.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/driver.mp3` | [En-us-driver.ogg](https://commons.wikimedia.org/wiki/File:En-us-driver.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/drop.mp3` | [En-us-drop.ogg](https://commons.wikimedia.org/wiki/File:En-us-drop.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dumpling.mp3` | [En-us-dumpling.ogg](https://commons.wikimedia.org/wiki/File:En-us-dumpling.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/early.mp3` | [En-us-early.ogg](https://commons.wikimedia.org/wiki/File:En-us-early.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/easily.mp3` | [En-us-easily.ogg](https://commons.wikimedia.org/wiki/File:En-us-easily.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/easy.mp3` | [En-us-easy.ogg](https://commons.wikimedia.org/wiki/File:En-us-easy.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/eat.mp3` | [En-us-eat.ogg](https://commons.wikimedia.org/wiki/File:En-us-eat.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/egg.mp3` | [En-us-egg.ogg](https://commons.wikimedia.org/wiki/File:En-us-egg.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/eighty.mp3` | [En-us-eighty.ogg](https://commons.wikimedia.org/wiki/File:En-us-eighty.ogg) | TheDaveRoss | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/elevator.mp3` | [LL-Q1860 (eng)-Grendelkhan-elevator.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-elevator.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/email.mp3` | [En-us-email.ogg](https://commons.wikimedia.org/wiki/File:En-us-email.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/energy.mp3` | [En-us-energy.ogg](https://commons.wikimedia.org/wiki/File:En-us-energy.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/engineer.mp3` | [En-us-engineer.ogg](https://commons.wikimedia.org/wiki/File:En-us-engineer.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/enjoy.mp3` | [En-us-enjoy.ogg](https://commons.wikimedia.org/wiki/File:En-us-enjoy.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/enough.mp3` | [En-us-enough.ogg](https://commons.wikimedia.org/wiki/File:En-us-enough.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/entrance.mp3` | [En-us-entrance-noun.ogg](https://commons.wikimedia.org/wiki/File:En-us-entrance-noun.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/evening.mp3` | [En-us-evening (noun).ogg](https://commons.wikimedia.org/wiki/File:En-us-evening_(noun).ogg) | Muke Tever (User:Muke) | Public domain |
| `words/everyone.mp3` | [En-us-everyone.ogg](https://commons.wikimedia.org/wiki/File:En-us-everyone.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/everywhere.mp3` | [En-us-everywhere.ogg](https://commons.wikimedia.org/wiki/File:En-us-everywhere.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/exam.mp3` | [LL-Q1860 (eng)-Grendelkhan-exam.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-exam.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/excited.mp3` | [En-us-excited.ogg](https://commons.wikimedia.org/wiki/File:En-us-excited.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/exercise.mp3` | [En-us-exercise.ogg](https://commons.wikimedia.org/wiki/File:En-us-exercise.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/exhibition.mp3` | [En-us-exhibition.ogg](https://commons.wikimedia.org/wiki/File:En-us-exhibition.ogg) | Neskaya | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/exit.mp3` | [En-us-exit.ogg](https://commons.wikimedia.org/wiki/File:En-us-exit.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/expensive.mp3` | [En-us-expensive.ogg](https://commons.wikimedia.org/wiki/File:En-us-expensive.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/eye.mp3` | [En-us-eye.ogg](https://commons.wikimedia.org/wiki/File:En-us-eye.ogg) | Muke Tever (User:Muke) | Public domain |
| `words/fail.mp3` | [En-us-fail.ogg](https://commons.wikimedia.org/wiki/File:En-us-fail.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/fall.mp3` | [En-us-fall.ogg](https://commons.wikimedia.org/wiki/File:En-us-fall.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/family.mp3` | [En-us-family.ogg](https://commons.wikimedia.org/wiki/File:En-us-family.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/famous.mp3` | [En-us-famous.ogg](https://commons.wikimedia.org/wiki/File:En-us-famous.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/far.mp3` | [En-us-far.ogg](https://commons.wikimedia.org/wiki/File:En-us-far.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/fast.mp3` | [En-us-fast.ogg](https://commons.wikimedia.org/wiki/File:En-us-fast.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/father.mp3` | [En-us-father.ogg](https://commons.wikimedia.org/wiki/File:En-us-father.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/favorite.mp3` | [En-us-favorite.ogg](https://commons.wikimedia.org/wiki/File:En-us-favorite.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/feed.mp3` | [En-us-feed.ogg](https://commons.wikimedia.org/wiki/File:En-us-feed.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/fifteenth.mp3` | [En-us-fifteenth.ogg](https://commons.wikimedia.org/wiki/File:En-us-fifteenth.ogg) | BirdHopper | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `words/fifty.mp3` | [En-us-fifty.ogg](https://commons.wikimedia.org/wiki/File:En-us-fifty.ogg) | TheDaveRoss | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/file.mp3` | [En-us-file.ogg](https://commons.wikimedia.org/wiki/File:En-us-file.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/finally.mp3` | [En-us-finally.ogg](https://commons.wikimedia.org/wiki/File:En-us-finally.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/finish.mp3` | [En-us-finish.ogg](https://commons.wikimedia.org/wiki/File:En-us-finish.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/first.mp3` | [En-us-first.ogg](https://commons.wikimedia.org/wiki/File:En-us-first.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/fit.mp3` | [En-us-fit.ogg](https://commons.wikimedia.org/wiki/File:En-us-fit.ogg) | Dvortygirl | Public domain |
| `words/fix.mp3` | [En-us-fix.ogg](https://commons.wikimedia.org/wiki/File:En-us-fix.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/flight.mp3` | [En-us-flight.ogg](https://commons.wikimedia.org/wiki/File:En-us-flight.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/floor.mp3` | [En-us-floor.ogg](https://commons.wikimedia.org/wiki/File:En-us-floor.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/flu.mp3` | [En-us-flu.ogg](https://commons.wikimedia.org/wiki/File:En-us-flu.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/focus.mp3` | [LL-Q1860 (eng)-Grendelkhan-focus.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-focus.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/food.mp3` | [LL-Q1860 (eng)-Grendelkhan-food.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-food.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/foot.mp3` | [En-us-foot.ogg](https://commons.wikimedia.org/wiki/File:En-us-foot.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/forecast.mp3` | [En-us-forecast.ogg](https://commons.wikimedia.org/wiki/File:En-us-forecast.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/forest.mp3` | [En-us-forest.ogg](https://commons.wikimedia.org/wiki/File:En-us-forest.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/fork.mp3` | [En-us-fork.ogg](https://commons.wikimedia.org/wiki/File:En-us-fork.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/form.mp3` | [En-us-form.ogg](https://commons.wikimedia.org/wiki/File:En-us-form.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/forty.mp3` | [En-us-forty.ogg](https://commons.wikimedia.org/wiki/File:En-us-forty.ogg) | TheDaveRoss | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/free.mp3` | [En-us-free.ogg](https://commons.wikimedia.org/wiki/File:En-us-free.ogg) | Dvortygirl | Public domain |
| `words/fresh.mp3` | [En-us-fresh.ogg](https://commons.wikimedia.org/wiki/File:En-us-fresh.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/friend.mp3` | [En-us-friend.ogg](https://commons.wikimedia.org/wiki/File:En-us-friend.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/friendly.mp3` | [En-us-friendly.ogg](https://commons.wikimedia.org/wiki/File:En-us-friendly.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/from.mp3` | [En-us-from.ogg](https://commons.wikimedia.org/wiki/File:En-us-from.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/fruit.mp3` | [En-us-fruit.ogg](https://commons.wikimedia.org/wiki/File:En-us-fruit.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/fry.mp3` | [En-us-fry.ogg](https://commons.wikimedia.org/wiki/File:En-us-fry.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/full.mp3` | [En-us-full.ogg](https://commons.wikimedia.org/wiki/File:En-us-full.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/garden.mp3` | [En-us-garden.ogg](https://commons.wikimedia.org/wiki/File:En-us-garden.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/gate.mp3` | [En-us-gate.ogg](https://commons.wikimedia.org/wiki/File:En-us-gate.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/gift.mp3` | [En-us-gift.ogg](https://commons.wikimedia.org/wiki/File:En-us-gift.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/girl.mp3` | [En-us-girl.ogg](https://commons.wikimedia.org/wiki/File:En-us-girl.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/glass.mp3` | [En-us-glass.ogg](https://commons.wikimedia.org/wiki/File:En-us-glass.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/glasses.mp3` | [LL-Q1860 (eng)-Grendelkhan-glasses.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-glasses.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/goal.mp3` | [En-us-goal.ogg](https://commons.wikimedia.org/wiki/File:En-us-goal.ogg) | Neskaya | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/grade.mp3` | [En-us-grade.ogg](https://commons.wikimedia.org/wiki/File:En-us-grade.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/gray.mp3` | [En-us-gray.ogg](https://commons.wikimedia.org/wiki/File:En-us-gray.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/great.mp3` | [En-us-great.ogg](https://commons.wikimedia.org/wiki/File:En-us-great.ogg) | Dvortygirl | Public domain |
| `words/green.mp3` | [En-us-green.ogg](https://commons.wikimedia.org/wiki/File:En-us-green.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/guest.mp3` | [En-us-guest.ogg](https://commons.wikimedia.org/wiki/File:En-us-guest.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/guitar.mp3` | [En-us-guitar.ogg](https://commons.wikimedia.org/wiki/File:En-us-guitar.ogg) | TheDaveRoss | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/gym.mp3` | [LL-Q1860 (eng)-Grendelkhan-gym.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-gym.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/habit.mp3` | [En-us-habit.ogg](https://commons.wikimedia.org/wiki/File:En-us-habit.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hair.mp3` | [En-us-hair.ogg](https://commons.wikimedia.org/wiki/File:En-us-hair.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/half.mp3` | [En-us-half.ogg](https://commons.wikimedia.org/wiki/File:En-us-half.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/handle.mp3` | [En-us-handle.ogg](https://commons.wikimedia.org/wiki/File:En-us-handle.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/happen.mp3` | [En-us-happen.ogg](https://commons.wikimedia.org/wiki/File:En-us-happen.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/happy.mp3` | [En-us-happy.ogg](https://commons.wikimedia.org/wiki/File:En-us-happy.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hard.mp3` | [En-us-hard.ogg](https://commons.wikimedia.org/wiki/File:En-us-hard.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/has.mp3` | [En-us-has.ogg](https://commons.wikimedia.org/wiki/File:En-us-has.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hate.mp3` | [En-us-hate.ogg](https://commons.wikimedia.org/wiki/File:En-us-hate.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/have.mp3` | [En-us-have.ogg](https://commons.wikimedia.org/wiki/File:En-us-have.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/he.mp3` | [En-us-he.ogg](https://commons.wikimedia.org/wiki/File:En-us-he.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/head.mp3` | [En-us-head.ogg](https://commons.wikimedia.org/wiki/File:En-us-head.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/headache.mp3` | [En-us-headache.ogg](https://commons.wikimedia.org/wiki/File:En-us-headache.ogg) | Dvortygirl | Public domain |
| `words/health.mp3` | [En-us-health.ogg](https://commons.wikimedia.org/wiki/File:En-us-health.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/healthy.mp3` | [En-us-healthy.ogg](https://commons.wikimedia.org/wiki/File:En-us-healthy.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/heater.mp3` | [En-us-heater.ogg](https://commons.wikimedia.org/wiki/File:En-us-heater.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/heavy.mp3` | [En-us-heavy.ogg](https://commons.wikimedia.org/wiki/File:En-us-heavy.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/help.mp3` | [En-us-help.ogg](https://commons.wikimedia.org/wiki/File:En-us-help.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/helpful.mp3` | [En-us-helpful.ogg](https://commons.wikimedia.org/wiki/File:En-us-helpful.ogg) | Willy Skillets | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `words/her.mp3` | [En-us-her.ogg](https://commons.wikimedia.org/wiki/File:En-us-her.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/here.mp3` | [En-us-here.ogg](https://commons.wikimedia.org/wiki/File:En-us-here.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/him.mp3` | [En-us-him.ogg](https://commons.wikimedia.org/wiki/File:En-us-him.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/his.mp3` | [En-us-his.ogg](https://commons.wikimedia.org/wiki/File:En-us-his.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hold.mp3` | [En-us-hold.ogg](https://commons.wikimedia.org/wiki/File:En-us-hold.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/honest.mp3` | [En-us-honest.ogg](https://commons.wikimedia.org/wiki/File:En-us-honest.ogg) | Dvortygirl | Public domain |
| `words/hope.mp3` | [En-us-hope.ogg](https://commons.wikimedia.org/wiki/File:En-us-hope.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hospital.mp3` | [En-us-hospital.ogg](https://commons.wikimedia.org/wiki/File:En-us-hospital.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hotel.mp3` | [En-us-hotel.ogg](https://commons.wikimedia.org/wiki/File:En-us-hotel.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hour.mp3` | [En-us-hour.ogg](https://commons.wikimedia.org/wiki/File:En-us-hour.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/house.mp3` | [En-us-house-noun.ogg](https://commons.wikimedia.org/wiki/File:En-us-house-noun.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/how.mp3` | [En-us-how.ogg](https://commons.wikimedia.org/wiki/File:En-us-how.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/huge.mp3` | [En-us-huge.ogg](https://commons.wikimedia.org/wiki/File:En-us-huge.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/humid.mp3` | [En-us-humid.ogg](https://commons.wikimedia.org/wiki/File:En-us-humid.ogg) | Sylvanmoon | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `words/hundred.mp3` | [En-us-hundred.ogg](https://commons.wikimedia.org/wiki/File:En-us-hundred.ogg) | TheDaveRoss | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hungry.mp3` | [En-us-hungry.ogg](https://commons.wikimedia.org/wiki/File:En-us-hungry.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hurry.mp3` | [En-us-hurry.ogg](https://commons.wikimedia.org/wiki/File:En-us-hurry.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hurt.mp3` | [En-us-hurt.ogg](https://commons.wikimedia.org/wiki/File:En-us-hurt.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/i.mp3` | [En-us-I.ogg](https://commons.wikimedia.org/wiki/File:En-us-I.ogg) | Muke Tever (User:Muke) | Public domain |
| `words/ice.mp3` | [En-us-ice.ogg](https://commons.wikimedia.org/wiki/File:En-us-ice.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/idea.mp3` | [En-us-idea.ogg](https://commons.wikimedia.org/wiki/File:En-us-idea.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/important.mp3` | [En-us-important.ogg](https://commons.wikimedia.org/wiki/File:En-us-important.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/in.mp3` | [En-us-in.ogg](https://commons.wikimedia.org/wiki/File:En-us-in.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/include.mp3` | [En-us-include.ogg](https://commons.wikimedia.org/wiki/File:En-us-include.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/independent.mp3` | [En-us-independent.ogg](https://commons.wikimedia.org/wiki/File:En-us-independent.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/insect.mp3` | [En-us-insect.ogg](https://commons.wikimedia.org/wiki/File:En-us-insect.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/instead.mp3` | [En-us-instead.ogg](https://commons.wikimedia.org/wiki/File:En-us-instead.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/instructions.mp3` | [En-us-instructions.ogg](https://commons.wikimedia.org/wiki/File:En-us-instructions.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/insurance.mp3` | [En-us-insurance.ogg](https://commons.wikimedia.org/wiki/File:En-us-insurance.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/interesting.mp3` | [En-us-interesting.ogg](https://commons.wikimedia.org/wiki/File:En-us-interesting.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/internet.mp3` | [En-us-internet.ogg](https://commons.wikimedia.org/wiki/File:En-us-internet.ogg) | Gbeebani | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/introduce.mp3` | [En-us-introduce.ogg](https://commons.wikimedia.org/wiki/File:En-us-introduce.ogg) | TreeMama | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/invitation.mp3` | [En-us-invitation.ogg](https://commons.wikimedia.org/wiki/File:En-us-invitation.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/invite.mp3` | [LL-Q1860 (eng)-Grendelkhan-invite.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-invite.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/is.mp3` | [En-us-is.ogg](https://commons.wikimedia.org/wiki/File:En-us-is.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/it.mp3` | [En-us-it.ogg](https://commons.wikimedia.org/wiki/File:En-us-it.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/its.mp3` | [En-us-its.ogg](https://commons.wikimedia.org/wiki/File:En-us-its.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/jacket.mp3` | [En-us-jacket.ogg](https://commons.wikimedia.org/wiki/File:En-us-jacket.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/join.mp3` | [En-us-join.ogg](https://commons.wikimedia.org/wiki/File:En-us-join.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/juice.mp3` | [En-us-juice.ogg](https://commons.wikimedia.org/wiki/File:En-us-juice.ogg) | Dominic | Public domain |
| `words/karaoke.mp3` | [LL-Q1860 (eng)-Simplificationalizer-karaoke.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Simplificationalizer-karaoke.wav) | Simplificationalizer | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/key.mp3` | [En-us-key.ogg](https://commons.wikimedia.org/wiki/File:En-us-key.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/kind.mp3` | [En-us-kind.ogg](https://commons.wikimedia.org/wiki/File:En-us-kind.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/kitchen.mp3` | [En-us-kitchen.ogg](https://commons.wikimedia.org/wiki/File:En-us-kitchen.ogg) | EncycloPetey | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/knife.mp3` | [En-us-knife.ogg](https://commons.wikimedia.org/wiki/File:En-us-knife.ogg) | Dvortygirl | Public domain |
| `words/know.mp3` | [En-us-know.ogg](https://commons.wikimedia.org/wiki/File:En-us-know.ogg) | Dvortygirl | Public domain |
| `words/lake.mp3` | [En-us-lake.ogg](https://commons.wikimedia.org/wiki/File:En-us-lake.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/lamp.mp3` | [En-us-lamp.ogg](https://commons.wikimedia.org/wiki/File:En-us-lamp.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/land.mp3` | [En-us-land.ogg](https://commons.wikimedia.org/wiki/File:En-us-land.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/laptop.mp3` | [En-us-laptop.ogg](https://commons.wikimedia.org/wiki/File:En-us-laptop.ogg) | G. Allen Morris III | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `words/large.mp3` | [En-us-large.ogg](https://commons.wikimedia.org/wiki/File:En-us-large.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/last.mp3` | [En-us-last.ogg](https://commons.wikimedia.org/wiki/File:En-us-last.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/late.mp3` | [En-us-late.ogg](https://commons.wikimedia.org/wiki/File:En-us-late.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/later.mp3` | [En-us-later.ogg](https://commons.wikimedia.org/wiki/File:En-us-later.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/laugh.mp3` | [En-us-laugh.ogg](https://commons.wikimedia.org/wiki/File:En-us-laugh.ogg) | Dvortygirl | Public domain |
| `words/lazy.mp3` | [En-us-lazy.ogg](https://commons.wikimedia.org/wiki/File:En-us-lazy.ogg) | Neoglitch | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `words/leaf.mp3` | [En-us-leaf.ogg](https://commons.wikimedia.org/wiki/File:En-us-leaf.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/learn.mp3` | [En-us-learn.ogg](https://commons.wikimedia.org/wiki/File:En-us-learn.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/left.mp3` | [En-us-left.ogg](https://commons.wikimedia.org/wiki/File:En-us-left.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/lesson.mp3` | [En-us-lesson.ogg](https://commons.wikimedia.org/wiki/File:En-us-lesson.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/library.mp3` | [En-us-library.ogg](https://commons.wikimedia.org/wiki/File:En-us-library.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/life.mp3` | [En-us-life.ogg](https://commons.wikimedia.org/wiki/File:En-us-life.ogg) | Neskaya | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/light.mp3` | [En-us-light.ogg](https://commons.wikimedia.org/wiki/File:En-us-light.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/like.mp3` | [En-us-like.ogg](https://commons.wikimedia.org/wiki/File:En-us-like.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/line.mp3` | [En-us-line.ogg](https://commons.wikimedia.org/wiki/File:En-us-line.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/live.mp3` | [En-us-live-verb.ogg](https://commons.wikimedia.org/wiki/File:En-us-live-verb.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/local.mp3` | [En-us-local.ogg](https://commons.wikimedia.org/wiki/File:En-us-local.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/lock.mp3` | [En-us-lock.ogg](https://commons.wikimedia.org/wiki/File:En-us-lock.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/lonely.mp3` | [En-us-lonely.ogg](https://commons.wikimedia.org/wiki/File:En-us-lonely.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/look.mp3` | [LL-Q1860 (eng)-Grendelkhan-look.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-look.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/loud.mp3` | [En-us-loud.ogg](https://commons.wikimedia.org/wiki/File:En-us-loud.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/love.mp3` | [En-us-love.ogg](https://commons.wikimedia.org/wiki/File:En-us-love.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/loyal.mp3` | [LL-Q1860 (eng)-Grendelkhan-loyal.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-loyal.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/machine.mp3` | [En-us-machine.ogg](https://commons.wikimedia.org/wiki/File:En-us-machine.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/make.mp3` | [En-us-make.ogg](https://commons.wikimedia.org/wiki/File:En-us-make.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/mall.mp3` | [En-us-mall.ogg](https://commons.wikimedia.org/wiki/File:En-us-mall.ogg) | Sylvanmoon | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `words/manager.mp3` | [En-us-manager.ogg](https://commons.wikimedia.org/wiki/File:En-us-manager.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/many.mp3` | [En-us-many.ogg](https://commons.wikimedia.org/wiki/File:En-us-many.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/maybe.mp3` | [En-us-maybe.ogg](https://commons.wikimedia.org/wiki/File:En-us-maybe.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/me.mp3` | [En-us-me.ogg](https://commons.wikimedia.org/wiki/File:En-us-me.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/meat.mp3` | [En-us-meat.ogg](https://commons.wikimedia.org/wiki/File:En-us-meat.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/medicine.mp3` | [En-us-medicine.ogg](https://commons.wikimedia.org/wiki/File:En-us-medicine.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/medium.mp3` | [En-us-medium.ogg](https://commons.wikimedia.org/wiki/File:En-us-medium.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/meeting.mp3` | [En-us-meeting.ogg](https://commons.wikimedia.org/wiki/File:En-us-meeting.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/member.mp3` | [En-us-member.ogg](https://commons.wikimedia.org/wiki/File:En-us-member.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/menu.mp3` | [En-us-menu.ogg](https://commons.wikimedia.org/wiki/File:En-us-menu.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/message.mp3` | [En-us-message.ogg](https://commons.wikimedia.org/wiki/File:En-us-message.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/meter.mp3` | [En-us-meter.ogg](https://commons.wikimedia.org/wiki/File:En-us-meter.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/midnight.mp3` | [En-us-midnight.ogg](https://commons.wikimedia.org/wiki/File:En-us-midnight.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/mild.mp3` | [En-us-mild.ogg](https://commons.wikimedia.org/wiki/File:En-us-mild.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/milk.mp3` | [En-us-milk.ogg](https://commons.wikimedia.org/wiki/File:En-us-milk.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/million.mp3` | [En-us-million.ogg](https://commons.wikimedia.org/wiki/File:En-us-million.ogg) | TheDaveRoss | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/mind.mp3` | [En-us-mind.ogg](https://commons.wikimedia.org/wiki/File:En-us-mind.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/minute.mp3` | [En-us-minute-noun.ogg](https://commons.wikimedia.org/wiki/File:En-us-minute-noun.ogg) | Dvortygirl | Public domain |
| `words/model.mp3` | [En-us-model.ogg](https://commons.wikimedia.org/wiki/File:En-us-model.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/modern.mp3` | [En-us-modern.ogg](https://commons.wikimedia.org/wiki/File:En-us-modern.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/mom.mp3` | [En-us-mom.ogg](https://commons.wikimedia.org/wiki/File:En-us-mom.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/money.mp3` | [En-us-money.ogg](https://commons.wikimedia.org/wiki/File:En-us-money.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/month.mp3` | [En-us-month.ogg](https://commons.wikimedia.org/wiki/File:En-us-month.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/moon.mp3` | [En-us-moon.ogg](https://commons.wikimedia.org/wiki/File:En-us-moon.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/more.mp3` | [En-us-more.ogg](https://commons.wikimedia.org/wiki/File:En-us-more.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/morning.mp3` | [En-us-morning.ogg](https://commons.wikimedia.org/wiki/File:En-us-morning.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/mother.mp3` | [En-us-mother.ogg](https://commons.wikimedia.org/wiki/File:En-us-mother.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/mountain.mp3` | [En-us-mountain.ogg](https://commons.wikimedia.org/wiki/File:En-us-mountain.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/move.mp3` | [En-us-move.ogg](https://commons.wikimedia.org/wiki/File:En-us-move.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/movie.mp3` | [En-us-movie.ogg](https://commons.wikimedia.org/wiki/File:En-us-movie.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/much.mp3` | [En-us-much.ogg](https://commons.wikimedia.org/wiki/File:En-us-much.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/museum.mp3` | [En-us-museum.ogg](https://commons.wikimedia.org/wiki/File:En-us-museum.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/mushroom.mp3` | [En-us-mushroom.ogg](https://commons.wikimedia.org/wiki/File:En-us-mushroom.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/my.mp3` | [En-us-my.ogg](https://commons.wikimedia.org/wiki/File:En-us-my.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/name.mp3` | [En-us-name.ogg](https://commons.wikimedia.org/wiki/File:En-us-name.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/nature.mp3` | [En-us-nature.ogg](https://commons.wikimedia.org/wiki/File:En-us-nature.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/near.mp3` | [En-us-near.ogg](https://commons.wikimedia.org/wiki/File:En-us-near.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/nearby.mp3` | [En-us-nearby.ogg](https://commons.wikimedia.org/wiki/File:En-us-nearby.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/need.mp3` | [En-us-need.ogg](https://commons.wikimedia.org/wiki/File:En-us-need.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/neighbor.mp3` | [LL-Q1860 (eng)-Grendelkhan-neighbor.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-neighbor.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/neighborhood.mp3` | [En-us-neighborhood.ogg](https://commons.wikimedia.org/wiki/File:En-us-neighborhood.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/nervous.mp3` | [En-us-nervous.ogg](https://commons.wikimedia.org/wiki/File:En-us-nervous.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/never.mp3` | [En-us-never.ogg](https://commons.wikimedia.org/wiki/File:En-us-never.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/new.mp3` | [En-us-new.ogg](https://commons.wikimedia.org/wiki/File:En-us-new.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/news.mp3` | [En-us-news.ogg](https://commons.wikimedia.org/wiki/File:En-us-news.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/next.mp3` | [En-us-next.ogg](https://commons.wikimedia.org/wiki/File:En-us-next.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/nice.mp3` | [En-us-nice.ogg](https://commons.wikimedia.org/wiki/File:En-us-nice.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/night.mp3` | [En-us-night.ogg](https://commons.wikimedia.org/wiki/File:En-us-night.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/ninety.mp3` | [En-us-ninety.ogg](https://commons.wikimedia.org/wiki/File:En-us-ninety.ogg) | TheDaveRoss | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/no.mp3` | [En-us-no.ogg](https://commons.wikimedia.org/wiki/File:En-us-no.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/noise.mp3` | [En-us-noise.ogg](https://commons.wikimedia.org/wiki/File:En-us-noise.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/noisy.mp3` | [En-us-noisy.ogg](https://commons.wikimedia.org/wiki/File:En-us-noisy.ogg) | Neskaya | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/noodles.mp3` | [En-us-noodles.ogg](https://commons.wikimedia.org/wiki/File:En-us-noodles.ogg) | Dvortygirl | Public domain |
| `words/now.mp3` | [En-us-now.ogg](https://commons.wikimedia.org/wiki/File:En-us-now.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/number.mp3` | [En-us-number.ogg](https://commons.wikimedia.org/wiki/File:En-us-number.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/nurse.mp3` | [En-us-nurse.ogg](https://commons.wikimedia.org/wiki/File:En-us-nurse.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/o_clock.mp3` | [En-us-o'clock.ogg](https://commons.wikimedia.org/wiki/File:En-us-o%27clock.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/of.mp3` | [En-us-of.ogg](https://commons.wikimedia.org/wiki/File:En-us-of.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/office.mp3` | [En-us-office.ogg](https://commons.wikimedia.org/wiki/File:En-us-office.ogg) | Dvortygirl | Public domain |
| `words/often.mp3` | [En-us-often.ogg](https://commons.wikimedia.org/wiki/File:En-us-often.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/oil.mp3` | [En-us-oil.ogg](https://commons.wikimedia.org/wiki/File:En-us-oil.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/old.mp3` | [En-us-old.ogg](https://commons.wikimedia.org/wiki/File:En-us-old.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/on.mp3` | [En-us-on.ogg](https://commons.wikimedia.org/wiki/File:En-us-on.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/one.mp3` | [En-us-one.ogg](https://commons.wikimedia.org/wiki/File:En-us-one.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/onion.mp3` | [En-us-onion.ogg](https://commons.wikimedia.org/wiki/File:En-us-onion.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/online.mp3` | [En-us-online.ogg](https://commons.wikimedia.org/wiki/File:En-us-online.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/only.mp3` | [En-us-only.ogg](https://commons.wikimedia.org/wiki/File:En-us-only.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/open.mp3` | [En-us-open.ogg](https://commons.wikimedia.org/wiki/File:En-us-open.ogg) | TheDaveRoss | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/order.mp3` | [En-us-order.ogg](https://commons.wikimedia.org/wiki/File:En-us-order.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/outside.mp3` | [En-us-outside.ogg](https://commons.wikimedia.org/wiki/File:En-us-outside.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/own.mp3` | [En-us-own.ogg](https://commons.wikimedia.org/wiki/File:En-us-own.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/pack.mp3` | [LL-Q1860 (eng)-Grendelkhan-pack.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-pack.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/paint.mp3` | [En-us-paint.ogg](https://commons.wikimedia.org/wiki/File:En-us-paint.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/pair.mp3` | [En-us-pair.ogg](https://commons.wikimedia.org/wiki/File:En-us-pair.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/panda.mp3` | [En-us-panda.ogg](https://commons.wikimedia.org/wiki/File:En-us-panda.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/pants.mp3` | [En-us-pants.ogg](https://commons.wikimedia.org/wiki/File:En-us-pants.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/parents.mp3` | [En-us-parents.ogg](https://commons.wikimedia.org/wiki/File:En-us-parents.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/park.mp3` | [En-us-park.ogg](https://commons.wikimedia.org/wiki/File:En-us-park.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/partner.mp3` | [En-us-partner.ogg](https://commons.wikimedia.org/wiki/File:En-us-partner.ogg) | TreeMama | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/party.mp3` | [En-us-party.ogg](https://commons.wikimedia.org/wiki/File:En-us-party.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/pass.mp3` | [En-us-pass.ogg](https://commons.wikimedia.org/wiki/File:En-us-pass.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/passport.mp3` | [En-us-passport.ogg](https://commons.wikimedia.org/wiki/File:En-us-passport.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/path.mp3` | [En-us-path.ogg](https://commons.wikimedia.org/wiki/File:En-us-path.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/pencil.mp3` | [En-us-pencil.ogg](https://commons.wikimedia.org/wiki/File:En-us-pencil.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/people.mp3` | [En-us-people.ogg](https://commons.wikimedia.org/wiki/File:En-us-people.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/person.mp3` | [En-us-person.ogg](https://commons.wikimedia.org/wiki/File:En-us-person.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/personality.mp3` | [LL-Q1860 (eng)-Grendelkhan-personality.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-personality.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/pet.mp3` | [En-us-pet.ogg](https://commons.wikimedia.org/wiki/File:En-us-pet.ogg) | EncycloPetey | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/pharmacy.mp3` | [En-us-pharmacy.ogg](https://commons.wikimedia.org/wiki/File:En-us-pharmacy.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/phone.mp3` | [En-us-phone.ogg](https://commons.wikimedia.org/wiki/File:En-us-phone.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/photo.mp3` | [En-us-photo.ogg](https://commons.wikimedia.org/wiki/File:En-us-photo.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/piano.mp3` | [LL-Q1860 (eng)-Grendelkhan-piano.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-piano.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/picnic.mp3` | [LL-Q1860 (eng)-Simplificationalizer-picnic.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Simplificationalizer-picnic.wav) | Simplificationalizer | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/piece.mp3` | [En-us-piece.ogg](https://commons.wikimedia.org/wiki/File:En-us-piece.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/pill.mp3` | [En-us-pill.ogg](https://commons.wikimedia.org/wiki/File:En-us-pill.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/ping-pong.mp3` | [En-us-ping-pong.ogg](https://commons.wikimedia.org/wiki/File:En-us-ping-pong.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/place.mp3` | [En-us-place.ogg](https://commons.wikimedia.org/wiki/File:En-us-place.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/plan.mp3` | [En-us-plan.ogg](https://commons.wikimedia.org/wiki/File:En-us-plan.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/plane.mp3` | [En-us-plane.ogg](https://commons.wikimedia.org/wiki/File:En-us-plane.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/plant.mp3` | [En-us-plant.ogg](https://commons.wikimedia.org/wiki/File:En-us-plant.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/plate.mp3` | [En-us-plate.ogg](https://commons.wikimedia.org/wiki/File:En-us-plate.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/play.mp3` | [En-us-play.ogg](https://commons.wikimedia.org/wiki/File:En-us-play.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/pocket.mp3` | [En-us-pocket.ogg](https://commons.wikimedia.org/wiki/File:En-us-pocket.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/popular.mp3` | [En-us-popular.ogg](https://commons.wikimedia.org/wiki/File:En-us-popular.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/population.mp3` | [En-us-population.ogg](https://commons.wikimedia.org/wiki/File:En-us-population.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/pork.mp3` | [En-us-pork.ogg](https://commons.wikimedia.org/wiki/File:En-us-pork.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/portion.mp3` | [En-us-portion.ogg](https://commons.wikimedia.org/wiki/File:En-us-portion.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/post.mp3` | [En-us-post.ogg](https://commons.wikimedia.org/wiki/File:En-us-post.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/potato.mp3` | [En-us-potato.ogg](https://commons.wikimedia.org/wiki/File:En-us-potato.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/practice.mp3` | [En-us-practice.ogg](https://commons.wikimedia.org/wiki/File:En-us-practice.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/prepare.mp3` | [En-us-prepare.ogg](https://commons.wikimedia.org/wiki/File:En-us-prepare.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/prescription.mp3` | [En-us-prescription.ogg](https://commons.wikimedia.org/wiki/File:En-us-prescription.ogg) | Steve Shives | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/presentation.mp3` | [En-us-presentation.ogg](https://commons.wikimedia.org/wiki/File:En-us-presentation.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/pretty.mp3` | [En-us-pretty.ogg](https://commons.wikimedia.org/wiki/File:En-us-pretty.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/price.mp3` | [En-us-price.ogg](https://commons.wikimedia.org/wiki/File:En-us-price.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/print.mp3` | [En-us-print.ogg](https://commons.wikimedia.org/wiki/File:En-us-print.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/promise.mp3` | [En-us-promise.ogg](https://commons.wikimedia.org/wiki/File:En-us-promise.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/question.mp3` | [En-us-question.ogg](https://commons.wikimedia.org/wiki/File:En-us-question.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/quickly.mp3` | [En-us-quickly.ogg](https://commons.wikimedia.org/wiki/File:En-us-quickly.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/quiet.mp3` | [En-us-quiet.ogg](https://commons.wikimedia.org/wiki/File:En-us-quiet.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/quietly.mp3` | [En-us-quietly.ogg](https://commons.wikimedia.org/wiki/File:En-us-quietly.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/rabbit.mp3` | [En-us-rabbit.ogg](https://commons.wikimedia.org/wiki/File:En-us-rabbit.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/rain.mp3` | [En-us-rain.ogg](https://commons.wikimedia.org/wiki/File:En-us-rain.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/rare.mp3` | [En-us-rare.ogg](https://commons.wikimedia.org/wiki/File:En-us-rare.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/read.mp3` | [En-us-read.ogg](https://commons.wikimedia.org/wiki/File:En-us-read.ogg) | Dvortygirl | Public domain |
| `words/receipt.mp3` | [En-us-receipt.ogg](https://commons.wikimedia.org/wiki/File:En-us-receipt.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/recipe.mp3` | [En-us-recipe.ogg](https://commons.wikimedia.org/wiki/File:En-us-recipe.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/refund.mp3` | [En-us-refund-noun.ogg](https://commons.wikimedia.org/wiki/File:En-us-refund-noun.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/regularly.mp3` | [En-us-regularly.ogg](https://commons.wikimedia.org/wiki/File:En-us-regularly.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/relative.mp3` | [En-us-relative.ogg](https://commons.wikimedia.org/wiki/File:En-us-relative.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/relax.mp3` | [En-us-relax.ogg](https://commons.wikimedia.org/wiki/File:En-us-relax.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/remember.mp3` | [En-us-remember.ogg](https://commons.wikimedia.org/wiki/File:En-us-remember.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/repeat.mp3` | [En-us-repeat.ogg](https://commons.wikimedia.org/wiki/File:En-us-repeat.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/reply.mp3` | [En-us-reply.ogg](https://commons.wikimedia.org/wiki/File:En-us-reply.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/report.mp3` | [En-us-report.ogg](https://commons.wikimedia.org/wiki/File:En-us-report.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/rest.mp3` | [En-us-rest.ogg](https://commons.wikimedia.org/wiki/File:En-us-rest.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/restaurant.mp3` | [LL-Q1860 (eng)-Grendelkhan-restaurant.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-restaurant.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/review.mp3` | [En-us-review.ogg](https://commons.wikimedia.org/wiki/File:En-us-review.ogg) | The New Mikemoral ♪♫ | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| `words/rice.mp3` | [En-us-rice.ogg](https://commons.wikimedia.org/wiki/File:En-us-rice.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/right.mp3` | [En-us-right.ogg](https://commons.wikimedia.org/wiki/File:En-us-right.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/river.mp3` | [En-us-river.ogg](https://commons.wikimedia.org/wiki/File:En-us-river.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/room.mp3` | [En-us-room.ogg](https://commons.wikimedia.org/wiki/File:En-us-room.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/rule.mp3` | [En-us-rule.ogg](https://commons.wikimedia.org/wiki/File:En-us-rule.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/run.mp3` | [En-us-run.ogg](https://commons.wikimedia.org/wiki/File:En-us-run.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sad.mp3` | [En-us-sad.ogg](https://commons.wikimedia.org/wiki/File:En-us-sad.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/safe.mp3` | [En-us-safe.ogg](https://commons.wikimedia.org/wiki/File:En-us-safe.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/said.mp3` | [En-us-said.ogg](https://commons.wikimedia.org/wiki/File:En-us-said.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/salad.mp3` | [En-us-salad.ogg](https://commons.wikimedia.org/wiki/File:En-us-salad.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/salt.mp3` | [En-us-salt.ogg](https://commons.wikimedia.org/wiki/File:En-us-salt.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/same.mp3` | [En-us-same.ogg](https://commons.wikimedia.org/wiki/File:En-us-same.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sandwich.mp3` | [En-us-sandwich.ogg](https://commons.wikimedia.org/wiki/File:En-us-sandwich.ogg) | Rappo | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/schedule.mp3` | [En-us-schedule.ogg](https://commons.wikimedia.org/wiki/File:En-us-schedule.ogg) | Dvortygirl | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `words/school.mp3` | [LL-Q1860 (eng)-Grendelkhan-school.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-school.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/screen.mp3` | [En-us-screen.ogg](https://commons.wikimedia.org/wiki/File:En-us-screen.ogg) | Jelkner | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `words/second.mp3` | [En-us-second.ogg](https://commons.wikimedia.org/wiki/File:En-us-second.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/semester.mp3` | [LL-Q1860 (eng)-Simplificationalizer-semester.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Simplificationalizer-semester.wav) | Simplificationalizer | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/service.mp3` | [En-us-service.ogg](https://commons.wikimedia.org/wiki/File:En-us-service.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/seventy.mp3` | [En-us-seventy.ogg](https://commons.wikimedia.org/wiki/File:En-us-seventy.ogg) | TheDaveRoss | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/she.mp3` | [En-us-she.ogg](https://commons.wikimedia.org/wiki/File:En-us-she.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/shelf.mp3` | [LL-Q1860 (eng)-Naomi Persephone Amethyst (NaomiAmethyst)-shelf.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Naomi_Persephone_Amethyst_(NaomiAmethyst)-shelf.wav) | Naomi Persephone Amethyst (recorded by NaomiAmethyst) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `words/shirt.mp3` | [En-us-shirt.ogg](https://commons.wikimedia.org/wiki/File:En-us-shirt.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/shoes.mp3` | [En-us-shoes.ogg](https://commons.wikimedia.org/wiki/File:En-us-shoes.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/short.mp3` | [En-us-short.ogg](https://commons.wikimedia.org/wiki/File:En-us-short.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/show.mp3` | [En-us-show.ogg](https://commons.wikimedia.org/wiki/File:En-us-show.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/shuttle.mp3` | [En-us-shuttle.ogg](https://commons.wikimedia.org/wiki/File:En-us-shuttle.ogg) | Gbeebani | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/shy.mp3` | [En-us-shy.ogg](https://commons.wikimedia.org/wiki/File:En-us-shy.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sick.mp3` | [En-us-sick.ogg](https://commons.wikimedia.org/wiki/File:En-us-sick.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sign.mp3` | [En-us-sign.ogg](https://commons.wikimedia.org/wiki/File:En-us-sign.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/signal.mp3` | [En-us-signal.ogg](https://commons.wikimedia.org/wiki/File:En-us-signal.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/simple.mp3` | [En-us-simple.ogg](https://commons.wikimedia.org/wiki/File:En-us-simple.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sister.mp3` | [En-us-sister.ogg](https://commons.wikimedia.org/wiki/File:En-us-sister.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sixty.mp3` | [En-us-sixty.ogg](https://commons.wikimedia.org/wiki/File:En-us-sixty.ogg) | TheDaveRoss | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/size.mp3` | [En-us-size.ogg](https://commons.wikimedia.org/wiki/File:En-us-size.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/skirt.mp3` | [En-us-skirt.ogg](https://commons.wikimedia.org/wiki/File:En-us-skirt.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sky.mp3` | [En-us-sky.ogg](https://commons.wikimedia.org/wiki/File:En-us-sky.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sleep.mp3` | [En-us-sleep.ogg](https://commons.wikimedia.org/wiki/File:En-us-sleep.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/slide.mp3` | [En-us-slide.ogg](https://commons.wikimedia.org/wiki/File:En-us-slide.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/slippery.mp3` | [En-us-slippery.ogg](https://commons.wikimedia.org/wiki/File:En-us-slippery.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/slow.mp3` | [En-us-slow.ogg](https://commons.wikimedia.org/wiki/File:En-us-slow.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/small.mp3` | [En-us-small.ogg](https://commons.wikimedia.org/wiki/File:En-us-small.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/smart.mp3` | [En-us-smart.ogg](https://commons.wikimedia.org/wiki/File:En-us-smart.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/smile.mp3` | [En-us-smile.ogg](https://commons.wikimedia.org/wiki/File:En-us-smile.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sneeze.mp3` | [En-us-sneeze.ogg](https://commons.wikimedia.org/wiki/File:En-us-sneeze.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/snow.mp3` | [En-us-snow.ogg](https://commons.wikimedia.org/wiki/File:En-us-snow.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/so.mp3` | [En-us-so.ogg](https://commons.wikimedia.org/wiki/File:En-us-so.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/soccer.mp3` | [LL-Q1860 (eng)-StalJosA-Soccer.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-StalJosA-Soccer.wav) | StalJosA | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/sofa.mp3` | [En-us-sofa.ogg](https://commons.wikimedia.org/wiki/File:En-us-sofa.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/some.mp3` | [En-us-some.ogg](https://commons.wikimedia.org/wiki/File:En-us-some.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/someone.mp3` | [En-us-someone.ogg](https://commons.wikimedia.org/wiki/File:En-us-someone.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/something.mp3` | [En-us-something.ogg](https://commons.wikimedia.org/wiki/File:En-us-something.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sometimes.mp3` | [En-us-sometimes.ogg](https://commons.wikimedia.org/wiki/File:En-us-sometimes.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/soon.mp3` | [En-us-soon.ogg](https://commons.wikimedia.org/wiki/File:En-us-soon.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/soup.mp3` | [En-us-soup.ogg](https://commons.wikimedia.org/wiki/File:En-us-soup.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sour.mp3` | [En-us-sour.ogg](https://commons.wikimedia.org/wiki/File:En-us-sour.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/space.mp3` | [En-us-space.ogg](https://commons.wikimedia.org/wiki/File:En-us-space.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/speak.mp3` | [En-us-speak.ogg](https://commons.wikimedia.org/wiki/File:En-us-speak.ogg) | Dvortygirl | Public domain |
| `words/sport.mp3` | [En-us-sport.ogg](https://commons.wikimedia.org/wiki/File:En-us-sport.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/spring.mp3` | [En-us-spring.ogg](https://commons.wikimedia.org/wiki/File:En-us-spring.ogg) | Dvortygirl | Public domain |
| `words/star.mp3` | [En-us-star.ogg](https://commons.wikimedia.org/wiki/File:En-us-star.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/start.mp3` | [En-us-start.ogg](https://commons.wikimedia.org/wiki/File:En-us-start.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/station.mp3` | [En-us-station.ogg](https://commons.wikimedia.org/wiki/File:En-us-station.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/stay.mp3` | [En-us-stay.ogg](https://commons.wikimedia.org/wiki/File:En-us-stay.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/steep.mp3` | [En-us-steep.ogg](https://commons.wikimedia.org/wiki/File:En-us-steep.ogg) | Dvortygirl | Public domain |
| `words/still.mp3` | [En-us-still.ogg](https://commons.wikimedia.org/wiki/File:En-us-still.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/stomach.mp3` | [En-us-stomach.ogg](https://commons.wikimedia.org/wiki/File:En-us-stomach.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/storm.mp3` | [En-us-storm.ogg](https://commons.wikimedia.org/wiki/File:En-us-storm.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/story.mp3` | [En-us-story.ogg](https://commons.wikimedia.org/wiki/File:En-us-story.ogg) | Celestianpower | Public domain |
| `words/strange.mp3` | [En-us-strange.ogg](https://commons.wikimedia.org/wiki/File:En-us-strange.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/street.mp3` | [En-us-street.ogg](https://commons.wikimedia.org/wiki/File:En-us-street.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/stretch.mp3` | [En-us-stretch.ogg](https://commons.wikimedia.org/wiki/File:En-us-stretch.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/strong.mp3` | [En-us-strong.ogg](https://commons.wikimedia.org/wiki/File:En-us-strong.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/student.mp3` | [En-us-student.ogg](https://commons.wikimedia.org/wiki/File:En-us-student.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/study.mp3` | [En-us-study.ogg](https://commons.wikimedia.org/wiki/File:En-us-study.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/subject.mp3` | [En-us-subject-noun.ogg](https://commons.wikimedia.org/wiki/File:En-us-subject-noun.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/subway.mp3` | [En-us-subway.ogg](https://commons.wikimedia.org/wiki/File:En-us-subway.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/suddenly.mp3` | [En-us-suddenly.ogg](https://commons.wikimedia.org/wiki/File:En-us-suddenly.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sugar.mp3` | [En-us-sugar.ogg](https://commons.wikimedia.org/wiki/File:En-us-sugar.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/suggestion.mp3` | [En-us-suggestion.ogg](https://commons.wikimedia.org/wiki/File:En-us-suggestion.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/suitcase.mp3` | [En-us-suitcase.ogg](https://commons.wikimedia.org/wiki/File:En-us-suitcase.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/summer.mp3` | [En-us-summer.ogg](https://commons.wikimedia.org/wiki/File:En-us-summer.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sunny.mp3` | [En-us-sunny.ogg](https://commons.wikimedia.org/wiki/File:En-us-sunny.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/supermarket.mp3` | [LL-Q1860 (eng)-Simplificationalizer-supermarket.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Simplificationalizer-supermarket.wav) | Simplificationalizer | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/surprise.mp3` | [En-us-surprise.ogg](https://commons.wikimedia.org/wiki/File:En-us-surprise.ogg) | Muke Tever (User:Muke) | Public domain |
| `words/sweater.mp3` | [En-us-sweater.ogg](https://commons.wikimedia.org/wiki/File:En-us-sweater.ogg) | Spacecat2 | Public domain |
| `words/sweet.mp3` | [En-us-sweet.ogg](https://commons.wikimedia.org/wiki/File:En-us-sweet.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/swim.mp3` | [En-us-swim.ogg](https://commons.wikimedia.org/wiki/File:En-us-swim.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/table.mp3` | [En-us-table.ogg](https://commons.wikimedia.org/wiki/File:En-us-table.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/tail.mp3` | [En-us-tail.ogg](https://commons.wikimedia.org/wiki/File:En-us-tail.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/talk.mp3` | [En-us-talk.ogg](https://commons.wikimedia.org/wiki/File:En-us-talk.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/tall.mp3` | [En-us-tall.ogg](https://commons.wikimedia.org/wiki/File:En-us-tall.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/task.mp3` | [En-us-task.ogg](https://commons.wikimedia.org/wiki/File:En-us-task.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/taste.mp3` | [En-us-taste.ogg](https://commons.wikimedia.org/wiki/File:En-us-taste.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/taxi.mp3` | [En-us-taxi.ogg](https://commons.wikimedia.org/wiki/File:En-us-taxi.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/tea.mp3` | [En-us-tea.ogg](https://commons.wikimedia.org/wiki/File:En-us-tea.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/teach.mp3` | [En-us-teach.ogg](https://commons.wikimedia.org/wiki/File:En-us-teach.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/teacher.mp3` | [En-us-teacher.ogg](https://commons.wikimedia.org/wiki/File:En-us-teacher.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/teahouse.mp3` | [En-us-teahouse.ogg](https://commons.wikimedia.org/wiki/File:En-us-teahouse.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/team.mp3` | [En-us-team.ogg](https://commons.wikimedia.org/wiki/File:En-us-team.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/temperature.mp3` | [En-us-temperature.ogg](https://commons.wikimedia.org/wiki/File:En-us-temperature.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/temple.mp3` | [En-us-temple.ogg](https://commons.wikimedia.org/wiki/File:En-us-temple.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/terrible.mp3` | [En-us-terrible.ogg](https://commons.wikimedia.org/wiki/File:En-us-terrible.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/test.mp3` | [En-us-test.ogg](https://commons.wikimedia.org/wiki/File:En-us-test.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/the.mp3` | [En-us-the-unstressed.ogg](https://commons.wikimedia.org/wiki/File:En-us-the-unstressed.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/theater.mp3` | [En-us-theater.ogg](https://commons.wikimedia.org/wiki/File:En-us-theater.ogg) | Neskaya | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/there.mp3` | [En-us-there.ogg](https://commons.wikimedia.org/wiki/File:En-us-there.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/these.mp3` | [En-us-these.ogg](https://commons.wikimedia.org/wiki/File:En-us-these.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/they.mp3` | [En-us-they.ogg](https://commons.wikimedia.org/wiki/File:En-us-they.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/third.mp3` | [En-us-third.ogg](https://commons.wikimedia.org/wiki/File:En-us-third.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/thirty.mp3` | [En-us-thirty.ogg](https://commons.wikimedia.org/wiki/File:En-us-thirty.ogg) | TheDaveRoss | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/those.mp3` | [En-us-those.ogg](https://commons.wikimedia.org/wiki/File:En-us-those.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/ticket.mp3` | [En-us-ticket.ogg](https://commons.wikimedia.org/wiki/File:En-us-ticket.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/time.mp3` | [En-us-time.ogg](https://commons.wikimedia.org/wiki/File:En-us-time.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/tired.mp3` | [En-us-tired.ogg](https://commons.wikimedia.org/wiki/File:En-us-tired.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/tissue.mp3` | [En-us-tissue.ogg](https://commons.wikimedia.org/wiki/File:En-us-tissue.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/to.mp3` | [LL-Q1860 (eng)-Grendelkhan-to.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-to.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/today.mp3` | [En-us-today.ogg](https://commons.wikimedia.org/wiki/File:En-us-today.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/tofu.mp3` | [LL-Q1860 (eng)-Simplificationalizer-tofu.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Simplificationalizer-tofu.wav) | Simplificationalizer | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/together.mp3` | [En-us-together.ogg](https://commons.wikimedia.org/wiki/File:En-us-together.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/tomato.mp3` | [En-us-tomato.ogg](https://commons.wikimedia.org/wiki/File:En-us-tomato.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/tomorrow.mp3` | [En-us-tomorrow.ogg](https://commons.wikimedia.org/wiki/File:En-us-tomorrow.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/tonight.mp3` | [En-us-tonight.ogg](https://commons.wikimedia.org/wiki/File:En-us-tonight.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/too.mp3` | [En-us-too.ogg](https://commons.wikimedia.org/wiki/File:En-us-too.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/total.mp3` | [En-us-total.ogg](https://commons.wikimedia.org/wiki/File:En-us-total.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/towel.mp3` | [En-us-towel.ogg](https://commons.wikimedia.org/wiki/File:En-us-towel.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/traffic.mp3` | [En-us-traffic.ogg](https://commons.wikimedia.org/wiki/File:En-us-traffic.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/train.mp3` | [En-us-train.ogg](https://commons.wikimedia.org/wiki/File:En-us-train.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/travel.mp3` | [En-us-travel.ogg](https://commons.wikimedia.org/wiki/File:En-us-travel.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/tray.mp3` | [En-us-tray.ogg](https://commons.wikimedia.org/wiki/File:En-us-tray.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/tree.mp3` | [En-us-tree.ogg](https://commons.wikimedia.org/wiki/File:En-us-tree.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/try.mp3` | [En-us-try.ogg](https://commons.wikimedia.org/wiki/File:En-us-try.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/turn.mp3` | [En-us-turn.ogg](https://commons.wikimedia.org/wiki/File:En-us-turn.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/turtle.mp3` | [En-us-turtle.ogg](https://commons.wikimedia.org/wiki/File:En-us-turtle.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/twice.mp3` | [En-us-twice.ogg](https://commons.wikimedia.org/wiki/File:En-us-twice.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/two.mp3` | [En-us-two.ogg](https://commons.wikimedia.org/wiki/File:En-us-two.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/umbrella.mp3` | [En-us-umbrella.ogg](https://commons.wikimedia.org/wiki/File:En-us-umbrella.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/under.mp3` | [En-us-under.ogg](https://commons.wikimedia.org/wiki/File:En-us-under.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/understand.mp3` | [En-us-understand.ogg](https://commons.wikimedia.org/wiki/File:En-us-understand.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/unfortunately.mp3` | [En-us-unfortunately.ogg](https://commons.wikimedia.org/wiki/File:En-us-unfortunately.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/uniform.mp3` | [En-us-uniform.ogg](https://commons.wikimedia.org/wiki/File:En-us-uniform.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/until.mp3` | [En-us-until.ogg](https://commons.wikimedia.org/wiki/File:En-us-until.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/us.mp3` | [En-us-us.ogg](https://commons.wikimedia.org/wiki/File:En-us-us.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/use.mp3` | [En-us-use.ogg](https://commons.wikimedia.org/wiki/File:En-us-use.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/usually.mp3` | [En-us-usually.ogg](https://commons.wikimedia.org/wiki/File:En-us-usually.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/vacation.mp3` | [En-us-vacation.ogg](https://commons.wikimedia.org/wiki/File:En-us-vacation.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/vegetable.mp3` | [En-us-vegetable.ogg](https://commons.wikimedia.org/wiki/File:En-us-vegetable.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/view.mp3` | [En-us-view.ogg](https://commons.wikimedia.org/wiki/File:En-us-view.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/visit.mp3` | [En-us-visit.ogg](https://commons.wikimedia.org/wiki/File:En-us-visit.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/waiter.mp3` | [En-us-waiter.ogg](https://commons.wikimedia.org/wiki/File:En-us-waiter.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/walk.mp3` | [En-us-walk.ogg](https://commons.wikimedia.org/wiki/File:En-us-walk.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/wall.mp3` | [En-us-wall.ogg](https://commons.wikimedia.org/wiki/File:En-us-wall.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/wallet.mp3` | [LL-Q1860 (eng)-Grendelkhan-wallet.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-wallet.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/want.mp3` | [En-us-want.ogg](https://commons.wikimedia.org/wiki/File:En-us-want.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/warm.mp3` | [En-us-warm.ogg](https://commons.wikimedia.org/wiki/File:En-us-warm.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/was.mp3` | [En-us-was.ogg](https://commons.wikimedia.org/wiki/File:En-us-was.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/wash.mp3` | [En-us-wash.ogg](https://commons.wikimedia.org/wiki/File:En-us-wash.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/watch.mp3` | [En-us-watch.ogg](https://commons.wikimedia.org/wiki/File:En-us-watch.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/water.mp3` | [En-us-water.ogg](https://commons.wikimedia.org/wiki/File:En-us-water.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/wave.mp3` | [En-us-wave.ogg](https://commons.wikimedia.org/wiki/File:En-us-wave.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/way.mp3` | [En-us-way.ogg](https://commons.wikimedia.org/wiki/File:En-us-way.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/we.mp3` | [En-us-we.ogg](https://commons.wikimedia.org/wiki/File:En-us-we.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/wear.mp3` | [En-us-wear.ogg](https://commons.wikimedia.org/wiki/File:En-us-wear.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/weather.mp3` | [En-us-weather.ogg](https://commons.wikimedia.org/wiki/File:En-us-weather.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/website.mp3` | [LL-Q1860 (eng)-Persent101-website.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Persent101-website.wav) | Persent101 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `words/wedding.mp3` | [En-us-wedding.ogg](https://commons.wikimedia.org/wiki/File:En-us-wedding.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/week.mp3` | [En-us-week.ogg](https://commons.wikimedia.org/wiki/File:En-us-week.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/weekday.mp3` | [En-us-weekday.ogg](https://commons.wikimedia.org/wiki/File:En-us-weekday.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/weekend.mp3` | [En-us-weekend.ogg](https://commons.wikimedia.org/wiki/File:En-us-weekend.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/well.mp3` | [En-us-well.ogg](https://commons.wikimedia.org/wiki/File:En-us-well.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/what.mp3` | [En-us-what.ogg](https://commons.wikimedia.org/wiki/File:En-us-what.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/wheel.mp3` | [En-us-wheel.ogg](https://commons.wikimedia.org/wiki/File:En-us-wheel.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/where.mp3` | [En-us-where.ogg](https://commons.wikimedia.org/wiki/File:En-us-where.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/white.mp3` | [En-us-white.ogg](https://commons.wikimedia.org/wiki/File:En-us-white.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/who.mp3` | [En-us-who.ogg](https://commons.wikimedia.org/wiki/File:En-us-who.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/whose.mp3` | [En-us-whose.ogg](https://commons.wikimedia.org/wiki/File:En-us-whose.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/wide.mp3` | [En-us-wide.ogg](https://commons.wikimedia.org/wiki/File:En-us-wide.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/wild.mp3` | [En-us-wild.ogg](https://commons.wikimedia.org/wiki/File:En-us-wild.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/window.mp3` | [En-us-window.ogg](https://commons.wikimedia.org/wiki/File:En-us-window.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/winter.mp3` | [En-us-winter.ogg](https://commons.wikimedia.org/wiki/File:En-us-winter.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/woman.mp3` | [En-us-woman.ogg](https://commons.wikimedia.org/wiki/File:En-us-woman.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/work.mp3` | [En-us-work.ogg](https://commons.wikimedia.org/wiki/File:En-us-work.ogg) | Dvortygirl | Public domain |
| `words/world.mp3` | [En-us-world.oga](https://commons.wikimedia.org/wiki/File:En-us-world.oga) | Dsm.wiki | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `words/worried.mp3` | [En-us-worried.ogg](https://commons.wikimedia.org/wiki/File:En-us-worried.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/would.mp3` | [En-us-would.ogg](https://commons.wikimedia.org/wiki/File:En-us-would.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/write.mp3` | [En-us-write.ogg](https://commons.wikimedia.org/wiki/File:En-us-write.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/year.mp3` | [En-us-year.ogg](https://commons.wikimedia.org/wiki/File:En-us-year.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/yesterday.mp3` | [En-us-yesterday.ogg](https://commons.wikimedia.org/wiki/File:En-us-yesterday.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/yoga.mp3` | [En-us-yoga.ogg](https://commons.wikimedia.org/wiki/File:En-us-yoga.ogg) | Sylvanmoon | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `words/you.mp3` | [En-us-you.ogg](https://commons.wikimedia.org/wiki/File:En-us-you.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/young.mp3` | [En-us-young.ogg](https://commons.wikimedia.org/wiki/File:En-us-young.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/your.mp3` | [En-us-your.ogg](https://commons.wikimedia.org/wiki/File:En-us-your.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/zoo.mp3` | [En-us-zoo.ogg](https://commons.wikimedia.org/wiki/File:En-us-zoo.ogg) | Neoglitch | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |

## 不规则动词（S2，原形和过去式）

和上面词汇共用的文件（如 make、come）只列在上面一次。

| 文件 | 来源 | 作者 | 许可证 |
|---|---|---|---|
| `words/ate.mp3` | [En-us-ate.ogg](https://commons.wikimedia.org/wiki/File:En-us-ate.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bought.mp3` | [En-us-bought.ogg](https://commons.wikimedia.org/wiki/File:En-us-bought.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bring.mp3` | [En-us-bring.ogg](https://commons.wikimedia.org/wiki/File:En-us-bring.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/brought.mp3` | [En-us-brought.ogg](https://commons.wikimedia.org/wiki/File:En-us-brought.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/came.mp3` | [En-us-came.ogg](https://commons.wikimedia.org/wiki/File:En-us-came.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/catch.mp3` | [En-us-catch.ogg](https://commons.wikimedia.org/wiki/File:En-us-catch.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/caught.mp3` | [En-us-caught.ogg](https://commons.wikimedia.org/wiki/File:En-us-caught.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cost.mp3` | [En-us-cost.ogg](https://commons.wikimedia.org/wiki/File:En-us-cost.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cut.mp3` | [En-us-cut.ogg](https://commons.wikimedia.org/wiki/File:En-us-cut.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/did.mp3` | [LL-Q1860 (eng)-Grendelkhan-did.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-did.wav) | Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/drank.mp3` | [En-us-drank.ogg](https://commons.wikimedia.org/wiki/File:En-us-drank.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/draw.mp3` | [En-us-draw.ogg](https://commons.wikimedia.org/wiki/File:En-us-draw.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/drew.mp3` | [En-us-drew.ogg](https://commons.wikimedia.org/wiki/File:En-us-drew.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/drove.mp3` | [En-us-drove.ogg](https://commons.wikimedia.org/wiki/File:En-us-drove.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/feel.mp3` | [En-us-feel.ogg](https://commons.wikimedia.org/wiki/File:En-us-feel.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/felt.mp3` | [En-us-felt.ogg](https://commons.wikimedia.org/wiki/File:En-us-felt.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/find.mp3` | [En-us-find.ogg](https://commons.wikimedia.org/wiki/File:En-us-find.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/flew.mp3` | [En-us-flew.ogg](https://commons.wikimedia.org/wiki/File:En-us-flew.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/fly.mp3` | [En-us-fly.ogg](https://commons.wikimedia.org/wiki/File:En-us-fly.ogg) | Dvortygirl | Public domain |
| `words/forget.mp3` | [En-us-forget.ogg](https://commons.wikimedia.org/wiki/File:En-us-forget.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/forgot.mp3` | [En-us-forgot.ogg](https://commons.wikimedia.org/wiki/File:En-us-forgot.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/found.mp3` | [En-us-found.ogg](https://commons.wikimedia.org/wiki/File:En-us-found.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/gave.mp3` | [En-us-gave.ogg](https://commons.wikimedia.org/wiki/File:En-us-gave.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/get.mp3` | [En-us-get.ogg](https://commons.wikimedia.org/wiki/File:En-us-get.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/give.mp3` | [En-us-give.ogg](https://commons.wikimedia.org/wiki/File:En-us-give.ogg) | Muke Tever (User:Muke) | Public domain |
| `words/go.mp3` | [En-us-go.ogg](https://commons.wikimedia.org/wiki/File:En-us-go.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/got.mp3` | [En-us-got.ogg](https://commons.wikimedia.org/wiki/File:En-us-got.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/grew.mp3` | [En-us-grew.ogg](https://commons.wikimedia.org/wiki/File:En-us-grew.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/grow.mp3` | [En-us-grow.ogg](https://commons.wikimedia.org/wiki/File:En-us-grow.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/had.mp3` | [En-us-had.ogg](https://commons.wikimedia.org/wiki/File:En-us-had.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hear.mp3` | [En-us-hear.ogg](https://commons.wikimedia.org/wiki/File:En-us-hear.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/heard.mp3` | [En-us-heard.ogg](https://commons.wikimedia.org/wiki/File:En-us-heard.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/keep.mp3` | [En-us-keep.ogg](https://commons.wikimedia.org/wiki/File:En-us-keep.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/kept.mp3` | [En-us-kept.ogg](https://commons.wikimedia.org/wiki/File:En-us-kept.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/knew.mp3` | [En-us-knew.ogg](https://commons.wikimedia.org/wiki/File:En-us-knew.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/leave.mp3` | [En-us-leave.ogg](https://commons.wikimedia.org/wiki/File:En-us-leave.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/lose.mp3` | [En-us-lose.ogg](https://commons.wikimedia.org/wiki/File:En-us-lose.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/lost.mp3` | [En-us-lost.ogg](https://commons.wikimedia.org/wiki/File:En-us-lost.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/made.mp3` | [En-us-made.ogg](https://commons.wikimedia.org/wiki/File:En-us-made.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/meet.mp3` | [En-us-meet.ogg](https://commons.wikimedia.org/wiki/File:En-us-meet.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/met.mp3` | [En-us-met.ogg](https://commons.wikimedia.org/wiki/File:En-us-met.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/paid.mp3` | [En-us-paid.ogg](https://commons.wikimedia.org/wiki/File:En-us-paid.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/pay.mp3` | [En-us-pay.ogg](https://commons.wikimedia.org/wiki/File:En-us-pay.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/put.mp3` | [En-us-put.ogg](https://commons.wikimedia.org/wiki/File:En-us-put.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/ran.mp3` | [En-us-ran.ogg](https://commons.wikimedia.org/wiki/File:En-us-ran.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/read_past.mp3` | [En-us-read-past.ogg](https://commons.wikimedia.org/wiki/File:En-us-read-past.ogg) | Dvortygirl | Public domain |
| `words/ride.mp3` | [En-us-ride.ogg](https://commons.wikimedia.org/wiki/File:En-us-ride.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/rode.mp3` | [En-us-rode.ogg](https://commons.wikimedia.org/wiki/File:En-us-rode.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sang.mp3` | [En-us-sang.ogg](https://commons.wikimedia.org/wiki/File:En-us-sang.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sat.mp3` | [En-us-sat.ogg](https://commons.wikimedia.org/wiki/File:En-us-sat.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/saw.mp3` | [En-us-saw.ogg](https://commons.wikimedia.org/wiki/File:En-us-saw.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/say.mp3` | [En-us-say.ogg](https://commons.wikimedia.org/wiki/File:En-us-say.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/see.mp3` | [En-us-see.ogg](https://commons.wikimedia.org/wiki/File:En-us-see.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/send.mp3` | [En-us-send.ogg](https://commons.wikimedia.org/wiki/File:En-us-send.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/sent.mp3` | [En-us-sent.ogg](https://commons.wikimedia.org/wiki/File:En-us-sent.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/slept.mp3` | [En-us-slept.ogg](https://commons.wikimedia.org/wiki/File:En-us-slept.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/spend.mp3` | [En-us-spend.ogg](https://commons.wikimedia.org/wiki/File:En-us-spend.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/spent.mp3` | [En-us-spent.ogg](https://commons.wikimedia.org/wiki/File:En-us-spent.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/spoke.mp3` | [En-us-spoke.ogg](https://commons.wikimedia.org/wiki/File:En-us-spoke.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/stood.mp3` | [En-us-stood.ogg](https://commons.wikimedia.org/wiki/File:En-us-stood.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/swam.mp3` | [En-us-swam.ogg](https://commons.wikimedia.org/wiki/File:En-us-swam.ogg) | Sylvanmoon | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `words/take.mp3` | [En-us-take.ogg](https://commons.wikimedia.org/wiki/File:En-us-take.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/taught.mp3` | [En-us-taught.ogg](https://commons.wikimedia.org/wiki/File:En-us-taught.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/tell.mp3` | [En-us-tell.ogg](https://commons.wikimedia.org/wiki/File:En-us-tell.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/thought.mp3` | [En-us-thought.ogg](https://commons.wikimedia.org/wiki/File:En-us-thought.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/told.mp3` | [En-us-told.ogg](https://commons.wikimedia.org/wiki/File:En-us-told.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/took.mp3` | [En-us-took.ogg](https://commons.wikimedia.org/wiki/File:En-us-took.ogg) | Dvortygirl | Public domain |
| `words/understood.mp3` | [En-us-understood.ogg](https://commons.wikimedia.org/wiki/File:En-us-understood.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/wake.mp3` | [En-us-wake.ogg](https://commons.wikimedia.org/wiki/File:En-us-wake.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/went.mp3` | [En-us-went.ogg](https://commons.wikimedia.org/wiki/File:En-us-went.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/woke.mp3` | [En-us-woke.ogg](https://commons.wikimedia.org/wiki/File:En-us-woke.ogg) | Neskaya | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/wrote.mp3` | [En-us-wrote.ogg](https://commons.wikimedia.org/wiki/File:En-us-wrote.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |

## 单音录音（Feed the Monster，音素和字母音）

| 文件 | 来源 | 作者 | 许可证 |
|---|---|---|---|
| `sounds/ae.wav` | [Feed the Monster · a.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/a.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/b.wav` | [Feed the Monster · b.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/b.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/ch.wav` | [Feed the Monster · ch.wav](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/ch.wav) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/d.wav` | [Feed the Monster · d.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/d.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/dzh.wav` | [Feed the Monster · j.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/j.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/e.wav` | [Feed the Monster · e.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/e.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/ee.wav` | [Feed the Monster · ee.wav](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/ee.wav) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/f.wav` | [Feed the Monster · f.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/f.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/g.wav` | [Feed the Monster · g.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/g.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/h.wav` | [Feed the Monster · h.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/h.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/i.wav` | [Feed the Monster · i.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/i.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/j.wav` | [Feed the Monster · y.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/y.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/k.wav` | [Feed the Monster · k.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/k.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/ks.wav` | [Feed the Monster · x.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/x.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/kw.wav` | [Feed the Monster · qu.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/qu.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/l.wav` | [Feed the Monster · l.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/l.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/m.wav` | [Feed the Monster · m.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/m.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/n.wav` | [Feed the Monster · n.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/n.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/o.wav` | [Feed the Monster · o.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/o.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/p.wav` | [Feed the Monster · p.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/p.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/r.wav` | [Feed the Monster · r.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/r.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/s.wav` | [Feed the Monster · s.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/s.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/sh.wav` | [Feed the Monster · sh.wav](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/sh.wav) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/t.wav` | [Feed the Monster · t.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/t.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/u.wav` | [Feed the Monster · u.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/u.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/v.wav` | [Feed the Monster · v.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/v.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/w.wav` | [Feed the Monster · w.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/w.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `sounds/z.wav` | [Feed the Monster · z.WAV](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/Feed%20the%20Monster/Assets/Resources/Sounds/Voice/Letters/z.WAV) | Feed the Monster — Apps Factory consortium (2016); English version © 2017–2022 Curious Learning | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

## IPA 标准音样本（/θ/、/ð/、/ŋ/、/ə/）

| 文件 | 来源 | 作者 | 许可证 |
|---|---|---|---|
| `phonemes/dh.mp3` | [Voiced dental fricative.ogg](https://commons.wikimedia.org/wiki/File:Voiced_dental_fricative.ogg) | Peter Isotalo | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `phonemes/ng.mp3` | [Velar nasal.ogg](https://commons.wikimedia.org/wiki/File:Velar_nasal.ogg) | Peter Isotalo | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `phonemes/schwa.mp3` | [Mid-central vowel.ogg](https://commons.wikimedia.org/wiki/File:Mid-central_vowel.ogg) | Denelson83 | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `phonemes/th.mp3` | [Voiceless dental fricative.ogg](https://commons.wikimedia.org/wiki/File:Voiceless_dental_fricative.ogg) | Peter Isotalo | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
