// Уроки вчительки англійської.
// Кожен приклад: [англійською, вимова українськими літерами, переклад].

export const LESSON_GROUPS = [
    {
        title: 'Tenses: теперішні часи',
        lessons: [
            {
                id: 'present-simple',
                title: 'Present Simple',
                name: 'Простий теперішній',
                explain: 'Кажемо про те, що буває завжди або часто. Якщо робить він, вона чи воно, до дії додаємо -s.',
                formula: 'I / you / we / they + дія;  he / she / it + дія-s',
                examples: [
                    ['I play with my ball.', 'ай плей віз май бол', 'Я граюся своїм м’ячем.'],
                    ['My cat likes milk.', 'май кет лайкс мілк', 'Мій кіт любить молоко.'],
                    ['We usually read at night.', 'ві южуелі рід ет найт', 'Зазвичай ми читаємо ввечері.']
                ]
            },
            {
                id: 'present-continuous',
                title: 'Present Continuous',
                name: 'Теперішній тривалий',
                explain: 'Кажемо про те, що відбувається саме зараз.',
                formula: 'am / is / are + дія-ing',
                examples: [
                    ['I am drawing a sun.', 'ай ем дроїнґ е сан', 'Я зараз малюю сонце.'],
                    ['The dog is running.', 'зе доґ із ранінґ', 'Собака зараз біжить.'],
                    ['They are building a tower.', 'зей а білдінґ е тауер', 'Вони зараз будують вежу.']
                ]
            },
            {
                id: 'present-perfect',
                title: 'Present Perfect',
                name: 'Теперішній доконаний',
                explain: 'Уже зробили, і результат видно зараз.',
                formula: 'have / has + третя форма дієслова',
                examples: [
                    ['I have washed my hands.', 'ай хев вошт май хендз', 'Я вже помив руки.'],
                    ['She has made a cake.', 'ші хез мейд е кейк', 'Вона спекла торт.'],
                    ['We have never seen a whale.', 'ві хев невер сін е вейл', 'Ми ніколи не бачили кита.']
                ]
            },
            {
                id: 'present-perfect-continuous',
                title: 'Present Perfect Continuous',
                name: 'Теперішній доконано-тривалий',
                explain: 'Почали раніше і досі робимо. Часто зі словами for (протягом) і since (з якогось часу).',
                formula: 'have / has been + дія-ing',
                examples: [
                    ['I have been reading for ten minutes.', 'ай хев бін рідінґ фор тен мінітс', 'Я читаю вже десять хвилин.'],
                    ['It has been raining since morning.', 'іт хез бін рейнінґ сінс морнінґ', 'Дощ іде з самого ранку.'],
                    ['We have been playing all day.', 'ві хев бін плеїнґ ол дей', 'Ми граємося весь день.']
                ]
            }
        ]
    },
    {
        title: 'Narratives: як розповідати історію',
        lessons: [
            {
                id: 'past-simple',
                title: 'Past Simple',
                name: 'Простий минулий',
                explain: 'Дія вже сталася. Так розповідаємо події історії по черзі: одна, потім друга.',
                formula: 'дія-ed або друга форма (go, went)',
                examples: [
                    ['We went to the zoo.', 'ві вент ту зе зу', 'Ми ходили в зоопарк.'],
                    ['The bear opened the door.', 'зе беар оупенд зе дор', 'Ведмідь відчинив двері.'],
                    ['He looked at us and smiled.', 'хі лукт ет ас енд смайлд', 'Він подивився на нас і усміхнувся.']
                ]
            },
            {
                id: 'past-continuous',
                title: 'Past Continuous',
                name: 'Минулий тривалий',
                explain: 'Щось тривало в ту мить. Так починаємо казку і малюємо картину.',
                formula: 'was / were + дія-ing',
                examples: [
                    ['It was getting dark.', 'іт воз ґетінґ дарк', 'Темніло.'],
                    ['I was sleeping at nine.', 'ай воз сліпінґ ет найн', 'О дев’ятій я спав.'],
                    ['The birds were singing.', 'зе бердз вер сінґінґ', 'Співали пташки.']
                ]
            },
            {
                id: 'past-perfect',
                title: 'Past Perfect',
                name: 'Давноминулий',
                explain: 'Те, що сталося ще раніше за іншу минулу подію.',
                formula: 'had + третя форма дієслова',
                examples: [
                    ['The mouse had eaten the cheese before we came.', 'зе маус хед ітен зе чіз біфор ві кейм', 'Мишка з’їла сир ще до того, як ми прийшли.'],
                    ['I had never seen snow before.', 'ай хед невер сін сноу біфор', 'Раніше я ніколи не бачив снігу.'],
                    ['Mum saw that I had cleaned my room.', 'мам со зет ай хед клінд май рум', 'Мама побачила, що я прибрав кімнату.']
                ]
            },
            {
                id: 'past-perfect-continuous',
                title: 'Past Perfect Continuous',
                name: 'Давноминулий тривалий',
                explain: 'Щось довго тривало до іншої минулої події.',
                formula: 'had been + дія-ing',
                examples: [
                    ['I had been waiting for an hour.', 'ай хед бін вейтінґ фор ен ауер', 'Я чекав уже цілу годину.'],
                    ['We had been walking when we saw a fox.', 'ві хед бін вокінґ вен ві со е фокс', 'Ми вже довго гуляли, коли побачили лисицю.'],
                    ['She had been drawing all morning.', 'ші хед бін дроїнґ ол морнінґ', 'До того вона малювала весь ранок.']
                ]
            }
        ]
    },
    {
        title: 'Conditionals: якщо… то…',
        lessons: [
            {
                id: 'zero-conditional',
                title: 'Zero Conditional',
                name: 'Те, що завжди правда',
                explain: 'Якщо зробити одне, завжди станеться друге.',
                formula: 'If + Present Simple, Present Simple',
                examples: [
                    ['If you heat ice, it melts.', 'іф ю хіт айс, іт мелтс', 'Якщо нагріти лід, він тане.'],
                    ['If I am tired, I go to bed.', 'іф ай ем тайєд, ай ґоу ту бед', 'Якщо я втомлений, я йду спати.']
                ]
            },
            {
                id: 'first-conditional',
                title: 'First Conditional',
                name: 'Те, що може статися',
                explain: 'Це цілком може бути в майбутньому. Після if не ставимо will.',
                formula: 'If + Present Simple, will + дія',
                examples: [
                    ['If it rains, we will stay home.', 'іф іт рейнз, ві віл стей хоум', 'Якщо піде дощ, ми залишимося вдома.'],
                    ['If you help me, we will finish fast.', 'іф ю хелп мі, ві віл фініш фаст', 'Якщо ти мені допоможеш, ми швидко закінчимо.']
                ]
            },
            {
                id: 'second-conditional',
                title: 'Second Conditional',
                name: 'Мрія або уява',
                explain: 'Уявляємо те, чого зараз немає. Дія після if стоїть у минулій формі.',
                formula: 'If + Past Simple, would + дія',
                examples: [
                    ['If I had wings, I would fly.', 'іф ай хед вінґз, ай вуд флай', 'Якби я мав крила, я б літав.'],
                    ['If I were a lion, I would roar.', 'іф ай вер е лайон, ай вуд рор', 'Якби я був левом, я б гарчав.']
                ]
            },
            {
                id: 'third-conditional',
                title: 'Third Conditional',
                name: 'Якби тоді було інакше',
                explain: 'Уявляємо інше минуле. Змінити його вже не можна.',
                formula: 'If + Past Perfect, would have + третя форма',
                examples: [
                    ['If we had left earlier, we would have caught the bus.', 'іф ві хед лефт ерліер, ві вуд хев кот зе бас', 'Якби ми вийшли раніше, ми б встигли на автобус.'],
                    ['If I had taken an umbrella, I would not have got wet.', 'іф ай хед тейкен ен амбрела, ай вуд нот хев ґот вет', 'Якби я взяв парасольку, я б не змок.']
                ]
            },
            {
                id: 'mixed-conditional-past-present',
                title: 'Mixed Conditional 3/2',
                name: 'Минуле змінює теперішнє',
                explain: 'Якби тоді було інакше, то зараз було б по-іншому.',
                formula: 'If + Past Perfect, would + дія',
                examples: [
                    ['If I had slept well, I would feel better now.', 'іф ай хед слепт вел, ай вуд філ бетер нау', 'Якби я добре виспався, зараз почувався б краще.']
                ]
            },
            {
                id: 'mixed-conditional-present-past',
                title: 'Mixed Conditional 2/3',
                name: 'Теперішнє пояснює минуле',
                explain: 'Якби я зараз був іншим, то й тоді все пішло б інакше.',
                formula: 'If + Past Simple, would have + третя форма',
                examples: [
                    ['If I were more careful, I would not have broken the cup.', 'іф ай вер мор кеарфул, ай вуд нот хев броукен зе кап', 'Якби я був уважнішим, я б не розбив чашку.']
                ]
            }
        ]
    }
];
