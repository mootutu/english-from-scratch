# 音频来源

本站的录音来自 [Wikimedia Commons](https://commons.wikimedia.org/)（使用 Commons 提供的 MP3 转码版本）和开源识字游戏 [Feed the Monster](https://github.com/curiouslearning/FeedTheMonster)（原始 WAV 文件），都未做其他修改。各文件的作者和许可证见下表；CC BY-SA 许可的文件以同样的许可证再分发。

本文件由 `npm run fetch:audio`（scripts/fetch-commons-audio.mjs）根据 `content/audio-sources.json` 自动生成，请不要手工修改。

- 共 152 个文件：CC BY-SA 3.0 111 个，CC0 3 个，Public domain 9 个，CC BY 4.0 28 个，CC BY-SA 4.0 1 个
- **单词与对立词**：美式英语真人录音（Commons 上的 `En-us-*` 系列；fan、black、fool 用的是 Lingua Libre 的录音，文件信息里没有注明说话人的口音）。
- **音素和字母音**：美式英语的单音录音（每个文件只有一个音，来自 Feed the Monster，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，许可声明见其 [LICENSE](https://github.com/curiouslearning/FeedTheMonster/blob/60ab8c058026a2543c8187bdd59e4218358db6b6/LICENSE)），用于字母音、拼读和拼写题。
- **/θ/、/ð/、/ŋ/、/ə/**：Feed the Monster 没有这几个音，暂用语音学的 IPA 标准音样本（不是美式英语录音；辅音样本约 2 秒，把这个辅音放在几个音节里示范，所以拼读时这三个辅音只高亮、不发声）。双元音还没有样本，继续用例词代读。
- **字母名、语块、慢速拼读**：还没有录音，使用设备的语音合成（TTS）。

## 还缺的录音

无

## 单词与对立词

| 文件 | 来源 | 作者 | 许可证 |
|---|---|---|---|
| `pairs/bad.mp3` | [En-us-bad.ogg](https://commons.wikimedia.org/wiki/File:En-us-bad.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/bed.mp3` | [En-us-bed.ogg](https://commons.wikimedia.org/wiki/File:En-us-bed.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/cap.mp3` | [En-us-cap.ogg](https://commons.wikimedia.org/wiki/File:En-us-cap.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/cup.mp3` | [En-us-cup.ogg](https://commons.wikimedia.org/wiki/File:En-us-cup.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/day.mp3` | [En-us-day.ogg](https://commons.wikimedia.org/wiki/File:En-us-day.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `pairs/fool.mp3` | [LL-Q1860 (eng)-Grendelkhan-fool.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-fool.wav) | Speaker: Grendelkhan Recorder: Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `pairs/free.mp3` | [En-us-free.ogg](https://commons.wikimedia.org/wiki/File:En-us-free.ogg) | Dvortygirl, 13 August 2005 | Public domain |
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
| `words/black.mp3` | [LL-Q1860 (eng)-Grendelkhan-black.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-black.wav) | Speaker: Grendelkhan Recorder: Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/block.mp3` | [En-us-block.ogg](https://commons.wikimedia.org/wiki/File:En-us-block.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/box.mp3` | [En-us-box.ogg](https://commons.wikimedia.org/wiki/File:En-us-box.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bug.mp3` | [En-us-bug.ogg](https://commons.wikimedia.org/wiki/File:En-us-bug.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/bus.mp3` | [En-us-bus.ogg](https://commons.wikimedia.org/wiki/File:En-us-bus.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cap.mp3` | [En-us-cap.ogg](https://commons.wikimedia.org/wiki/File:En-us-cap.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cat.mp3` | [En-us-cat.ogg](https://commons.wikimedia.org/wiki/File:En-us-cat.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/chin.mp3` | [En-us-chin.ogg](https://commons.wikimedia.org/wiki/File:En-us-chin.ogg) | unknown | Public domain |
| `words/chip.mp3` | [En-us-chip.ogg](https://commons.wikimedia.org/wiki/File:En-us-chip.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/chop.mp3` | [En-us-chop.ogg](https://commons.wikimedia.org/wiki/File:En-us-chop.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/cup.mp3` | [En-us-cup.ogg](https://commons.wikimedia.org/wiki/File:En-us-cup.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dig.mp3` | [En-us-dig.ogg](https://commons.wikimedia.org/wiki/File:En-us-dig.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dish.mp3` | [En-us-dish.ogg](https://commons.wikimedia.org/wiki/File:En-us-dish.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dog.mp3` | [En-us-dog.ogg](https://commons.wikimedia.org/wiki/File:En-us-dog.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/dolphin.mp3` | [En-us-dolphin.ogg](https://commons.wikimedia.org/wiki/File:En-us-dolphin.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/duck.mp3` | [En-us-duck.ogg](https://commons.wikimedia.org/wiki/File:En-us-duck.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/end.mp3` | [En-us-end.ogg](https://commons.wikimedia.org/wiki/File:En-us-end.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/fan.mp3` | [LL-Q1860 (eng)-Grendelkhan-fan.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-fan.wav) | Speaker: Grendelkhan Recorder: Grendelkhan | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `words/fish.mp3` | [En-us-fish.ogg](https://commons.wikimedia.org/wiki/File:En-us-fish.ogg) | Dvortygirl, 13 August 2005 | Public domain |
| `words/fox.mp3` | [En-us-fox.ogg](https://commons.wikimedia.org/wiki/File:En-us-fox.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/fun.mp3` | [En-us-fun.ogg](https://commons.wikimedia.org/wiki/File:En-us-fun.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hand.mp3` | [En-us-hand.ogg](https://commons.wikimedia.org/wiki/File:En-us-hand.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hat.mp3` | [En-us-hat.ogg](https://commons.wikimedia.org/wiki/File:En-us-hat.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hen.mp3` | [En-us-hen.ogg](https://commons.wikimedia.org/wiki/File:En-us-hen.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hill.mp3` | [En-us-hill.ogg](https://commons.wikimedia.org/wiki/File:En-us-hill.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hit.mp3` | [En-us-hit.ogg](https://commons.wikimedia.org/wiki/File:En-us-hit.ogg) | unknown | Public domain |
| `words/hop.mp3` | [En-us-hop.ogg](https://commons.wikimedia.org/wiki/File:En-us-hop.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hot.mp3` | [En-us-hot.ogg](https://commons.wikimedia.org/wiki/File:En-us-hot.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/hug.mp3` | [En-us-hug.ogg](https://commons.wikimedia.org/wiki/File:En-us-hug.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/job.mp3` | [En-us-job.ogg](https://commons.wikimedia.org/wiki/File:En-us-job.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/just.mp3` | [En-us-just.ogg](https://commons.wikimedia.org/wiki/File:En-us-just.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/kid.mp3` | [En-us-kid.ogg](https://commons.wikimedia.org/wiki/File:En-us-kid.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/leg.mp3` | [En-us-leg.ogg](https://commons.wikimedia.org/wiki/File:En-us-leg.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/lip.mp3` | [En-us-lip.ogg](https://commons.wikimedia.org/wiki/File:En-us-lip.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/list.mp3` | [En-us-list.ogg](https://commons.wikimedia.org/wiki/File:En-us-list.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/long.mp3` | [En-us-long.ogg](https://commons.wikimedia.org/wiki/File:En-us-long.ogg) | unknown | Public domain |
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
| `words/pin.mp3` | [En-us-pin.ogg](https://commons.wikimedia.org/wiki/File:En-us-pin.ogg) | unknown | Public domain |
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
| `words/thin.mp3` | [En-us-thin.ogg](https://commons.wikimedia.org/wiki/File:En-us-thin.ogg) | unknown | Public domain |
| `words/thing.mp3` | [En-us-thing.ogg](https://commons.wikimedia.org/wiki/File:En-us-thing.ogg) | unknown | Public domain |
| `words/think.mp3` | [En-us-think.ogg](https://commons.wikimedia.org/wiki/File:En-us-think.ogg) | Dvortygirl | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `words/this.mp3` | [En-us-this.ogg](https://commons.wikimedia.org/wiki/File:En-us-this.ogg) | unknown | Public domain |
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
