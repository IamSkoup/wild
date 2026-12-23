# Wild Kapani Forest 2 · авторы и лицензии

## Основа

Игра расширяет [Wild Kapani Forest от IamSkoup](https://github.com/IamSkoup/wild/tree/54a7b843395e6181a19d8423079cde1139e4b375). Основа картографии, сборка Three.js, шрифты, фототекстуры, природные шумы и игровые звуки взяты из этой версии. Подробный перечень и уведомления находятся в [licenses/Источники.txt](licenses/Источники.txt) и в остальных файлах каталога licenses. Лицензии ресурсов не устанавливают лицензию всего кода игры.

- [Three.js r174](https://github.com/mrdoob/three.js/tree/r174) и модули GLTFLoader, BufferGeometryUtils, SkeletonUtils, авторы Three.js, [MIT](licenses/three.txt). Дополнительная сборка assets/rig.js использует уже подключённый объект T.
- [Poly Haven](https://polyhaven.com/license), CC0. Земля, кора, камень, доски и штукатурка. Листья EZ-Tree, Daniel Greenheck, MIT. Шрифты Oswald, Golos Text, IBM Plex Mono, SIL OFL.
- В media.js сохранены полевые записи Thimras, эффекты OpenGameArt, звуки Luanti и других авторов. См. [Ambience](licenses/ambience.txt), [Luanti](licenses/default.md), [двери](licenses/doors.md), [огонь](licenses/fire.md), [животные](licenses/mobs_animal.txt), [дождь](licenses/snowdrift.txt), [гром](licenses/lightning.txt), [действия](licenses/stamina.txt). Сохранены исходные условия, включая CC BY и CC BY-SA у отдельных записей.

## Добавленные модели

Для запуска с диска рядом с каждым GLB лежит его копия в виде скрипта с данными Base64. Через HTTP браузер получает только GLB. Текстуры тканей, оттенки, масштаб и поведение настраиваются в игре. Разные жители могут использовать одну базовую модель.

| Файлы в assets | Автор, комплект и источник | Лицензия и обработка |
| --- | --- | --- |
| Male_Adventurer, Male_Farmer, Male_Casual_Hoodie, Male_Worker | Quaternius, [Ultimate Modular Characters](https://quaternius.com/packs/ultimatemodularcharacters.html), [конвертация Luan Michel Ducate](https://github.com/LuanDucate/Ducz.CharacterCreator/tree/fcd215b58eec5c9ed97d0ba5f696d0e7dc085e08/public/models/Male) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Удалены лишние клипы, оптимизированы данные |
| Female_Adventurer, Female_Casual, Female_Worker | Quaternius, [Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html), [конвертация Luan Michel Ducate](https://github.com/LuanDucate/Ducz.CharacterCreator/tree/fcd215b58eec5c9ed97d0ba5f696d0e7dc085e08/public/models/Female) | CC0 1.0. Та же обработка |
| deer, fox, Wolf | Quaternius, [Animated Animals](https://quaternius.com/packs/ultimateanimatedanimals.html), [GLB из Moorfall](https://github.com/Dallolz/moorfall-assets/tree/1e83864f55ff8646e929ac9b73faa75df29161de/enemies) | CC0 1.0. Отобраны циклы ходьбы, бега и покоя |
| bird, Eagle | Quaternius, Animals Pack (2016), Animal Pack Vol. 2 (2017), [архив FBX](https://github.com/beep2bleep/FreeAssetsByKenneyNLandQuaternius/tree/dea756baf3b3a4889d8c245e456a4791f961578a/FreeModels%20by%20Quaternius%5BPatreon%5D/Characters%20and%20Animals) | [CC0 1.0](licenses/quaternius.txt). Конвертированы в GLB. Ворона использует тонированную модель птицы |
| wild_boar | [Wild boar by Animundo (animundo.app)](https://animundo.app/animals/wild_boar/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| mountain_hare | [Mountain hare by Animundo (animundo.app)](https://animundo.app/animals/mountain_hare/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| mallard | [Mallard by Animundo (animundo.app)](https://animundo.app/animals/mallard/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| frog | [Common frog by Animundo (animundo.app)](https://animundo.app/animals/frog/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| squirrel | [Red squirrel by Animundo (animundo.app)](https://animundo.app/animals/squirrel/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

Оригинальные GLB Animundo сохранены без изменений. При отображении применяются масштаб, оттенок и выбор анимаций. Автобус, дома, мостки и вышка построены в Three.js средствами проекта.

В версии 2.4 инструменты, минералы, перчатки, торговый пункт и новые постройки созданы в Three.js. Миниатюры предметов и чертежей рисуются из игровых моделей. Огонь использует собственный шейдер и частицы. Карты шероховатости металла и минералов генерируются из шума. Интерфейс использует локальные шрифты, SVG и текстуру grain.svg.

## Музыка

Эрик Сати, «Гимнопедия № 1», вступительные такты. Первая публикация в Париже 18 августа 1888 года в La Musique des Familles. [Сведения о раннем издании и партитуре](https://imslp.org/wiki/3_Gymnop%C3%A9dies_(Satie,_Erik)). Произведение и раннее издание находятся в общественном достоянии. В src/score.js использовано сокращённое переложение для синтезированного клавишного тембра. Внешних фонограмм нет.
