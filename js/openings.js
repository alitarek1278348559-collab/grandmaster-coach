/**
 * Curated ECO Opening Database, Trap Guide, Interactive Line Matcher,
 * Opening Auditor, and Instructive Sample Game.
 */
(function (global) {
  const OPENINGS = [
    {
      id: 'italian',
      eco: 'C50',
      style: 'classical',
      forColor: 'w',
      levelMin: 1,
      levelMax: 10,
      name: { ar: 'الافتتاح الإيطالي', en: 'Italian Game' },
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4', 'exd4', 'cxd4', 'Bb4+'],
      idea: {
        ar: 'السيطرة السريعة على الوسط وتوجيه الفيل نحو أضعف نقطة في معسكر الأسود (f7) مع تبييت مبكر وبناء مركز بيادق قوي عبر c3 و d4.',
        en: 'Rapidly claim the center, aim the bishop at f7, castle early, and prepare a strong pawn center with c3 and d4.'
      },
      dev: {
        ar: 'انشر الحصان إلى f3 ثم الفيل إلى c4، جهّز التبييت القصير O-O، وبعدها ادعم الوسط بنقلة c3 ثم d4 وأكمل انتشار الحصان b1 إلى d2.',
        en: 'Develop Nf3 and Bc4, castle kingside early, support the center with c3 then d4, and route Nb1-d2.'
      },
      trap: {
        name: { ar: 'فخ الغابة (Fried Liver Attack)', en: 'Fried Liver Setup' },
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Nxd5', 'Nxf7'],
        desc: {
          ar: 'إذا لعب الأسود Nf6 ثم أخذ بـ Nxd5 بدل Na5، يضحي الأبيض بـ Nxf7! ساحباً ملك الأسود إلى الوسط بهجوم مدمر.',
          en: 'If Black meets Ng5 d5 exd5 with Nxd5 instead of Na5, White can sacrifice Nxf7! dragging the Black king into the open.'
        }
      }
    },
    {
      id: 'ruy-lopez',
      eco: 'C65',
      style: 'classical',
      forColor: 'w',
      levelMin: 3,
      levelMax: 10,
      name: { ar: 'روي لوبيز (الافتتاح الإسباني)', en: 'Ruy Lopez (Spanish)' },
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3'],
      idea: {
        ar: 'ضغط استراتيجي طويل المدى على بيدق e5 عبر تهديد الحصان المدافع عنه على c6، مع احتفاظ الأبيض ببنية مرنة ومركز قوي.',
        en: 'Long-term strategic pressure on e5 by harassing its Nc6 defender while building a harmonious classical center.'
      },
      dev: {
        ar: 'حافظ على التوتر، بيّت مبكرًا، ضع الرخ في e1 لحماية e4، ثم خطط للانتقال c3 و d4 وتدوير حصان b1-d2-f1-g3.',
        en: 'Maintain tension, castle early, defend e4 with Re1, and prepare c3-d4 with the classic Nb1-d2-f1-g3 maneuver.'
      },
      trap: {
        name: { ar: 'فخ نوح (Noah’s Ark Trap)', en: 'Noah’s Ark Trap' },
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'd6', 'd4', 'b5', 'Bb3', 'Nxd4', 'Nxd4', 'exd4', 'Qxd4', 'c5', 'Qd5', 'Be6', 'Qc6+', 'Bd7', 'Qd5', 'c4'],
        desc: {
          ar: 'يحذر الأبيض من أخذ d4 بالوزير بعد Qxd4? لأن الأسود يصطاد الفيل في b3 بتقدم البيادق c5 ثم c4!',
          en: 'A classic warning: grabbing Qxd4? lets Black trap the light-squared bishop on b3 with c5 and c4.'
        }
      }
    },
    {
      id: 'london',
      eco: 'D02',
      style: 'solid',
      forColor: 'w',
      levelMin: 1,
      levelMax: 8,
      name: { ar: 'نظام لندن', en: 'London System' },
      moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'c5', 'c3', 'Nc6', 'Nd2', 'e6', 'Ngf3', 'Bd6', 'Bg3'],
      idea: {
        ar: 'هرم بيادق صلب جدًا (c3-d4-e3) مع نشر الفيل مبكرًا إلى f4 قبل غلق الوتر، ما يمنح الأبيض خطة ثابتة وآمنة ضد معظم ردود الأسود.',
        en: 'A rock-solid pawn pyramid (c3-d4-e3) with an early Bf4 before closing the diagonal—reliable against almost any setup.'
      },
      dev: {
        ar: 'ضع البيادق على المربعات البيضاء (d4, e3, c3) وانشر الحصانين إلى d2 و f3 ثم الفيل إلى d3 مع التبييت القصير أو الهجوم بـ Ne5.',
        en: 'Build the d4-e3-c3 triangle, put knights on d2 and f3, bishop on d3, and eye the e5 outpost.'
      },
      trap: {
        name: { ar: 'فخ المربع e5 والـ Bxh7+', en: 'Greek Gift / e5 Attack' },
        moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'e6', 'Nd2', 'Bd6', 'Bg3', 'O-O', 'Bd3', 'c5', 'c3', 'Nc6', 'f4'],
        desc: {
          ar: 'تركيز الأبيض على المربع e5 يمنح فرص هجوم حادة بالوزير والفيل على ملك الأسود إن أهمل التغطية.',
          en: 'Strong grip over e5 sets up dangerous kingside attacks with Bd3, Qf3, and a timely Ne5.'
        }
      }
    },
    {
      id: 'queens-gambit',
      eco: 'D30',
      style: 'classical',
      forColor: 'w',
      levelMin: 3,
      levelMax: 10,
      name: { ar: 'غامبيت الوزير', en: "Queen's Gambit" },
      moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O', 'Nf3', 'h6', 'Bh4'],
      idea: {
        ar: 'عرض بيدق c4 لصرف بيدق الأسود عن الوسط d5 والسيطرة على المربعين e4 و d5 بسهولة.',
        en: 'Offer the c4 pawn to deflect Black’s d5 pawn and claim effortless central dominance.'
      },
      dev: {
        ar: 'أضف ضغطًا على d5 بـ Nc3 و Bg5، ثم ادعم الوسط بـ e3 و Nf3 وتبييت قصير مع استهداف عمود c المفتوح.',
        en: 'Pressure d5 with Nc3 and Bg5, reinforce with e3 and Nf3, castle kingside, and fight for the c-file.'
      },
      trap: {
        name: { ar: 'فخ القاعدة الخلفية في المرفوض', en: 'Elephant Trap' },
        moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Nbd7', 'cxd5', 'exd5', 'Nxd5', 'Nxd5', 'Bxd8', 'Bb4+'],
        desc: {
          ar: 'إذا ظن الأبيض أن بيدق d5 مجاني بعد cxd5 exd5 Nxd5؟ يفاجئه الأسود بـ Nxd5! وبعد Bxd8 Bb4+ يسترد الوزير ويكسب قطعة!',
          en: 'If White grabs Nxd5? thinking the f6 knight is pinned, Black plays Nxd5! Bxd8 Bb4+ and wins a full piece.'
        }
      }
    },
    {
      id: 'scotch',
      eco: 'C45',
      style: 'aggressive',
      forColor: 'w',
      levelMin: 2,
      levelMax: 9,
      name: { ar: 'الافتتاح الإسكتلندي', en: 'Scotch Game' },
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Bc5', 'Be3', 'Qf6', 'c3', 'Nge7'],
      idea: {
        ar: 'فتح الوسط فورًا في النقلة الثالثة بـ d4 للسيطرة على المساحة ومنح القطع مسارات نشطة وسريعة.',
        en: 'Immediately challenge the center on move 3 with d4 to open lines for fast, active piece play.'
      },
      dev: {
        ar: 'بعد Nxd4 احمِ الحصان بـ Be3 أو c3، انشر الفيل الآخر وبيّت مبكرًا للاستفادة من تفوقك في المساحة.',
        en: 'Support the centralized d4 knight with Be3 and c3, complete development, and leverage your space edge.'
      },
      trap: {
        name: { ar: 'فخ Bb4 أو النقطة c7', en: 'Scotch c7 Fork Threat' },
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Qh4', 'Nc3', 'Bb4', 'Be2', 'Qxe4', 'Nb5'],
        desc: {
          ar: 'انطلاق الوزير المبكر Qh4؟ يواجه Nb5! مهددًا Nxc7+ مع شوكة ملكية على الملك والرخ.',
          en: 'Premature Qxe4 runs into Nb5! threatening the brutal fork Nxc7+ winning the rook.'
        }
      }
    },
    {
      id: 'kings-gambit',
      eco: 'C30',
      style: 'gambit',
      forColor: 'w',
      levelMin: 4,
      levelMax: 10,
      name: { ar: 'غامبيت الملك', en: "King's Gambit" },
      moves: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'd6', 'd4', 'g5', 'h4', 'g4', 'Ng5'],
      idea: {
        ar: 'تضحية جريئة ببيدق f لإزالة بيدق الوسط e5 وفتح عمود f للهجوم المباشر على ملك الأسود.',
        en: 'A bold romantic sacrifice aiming to deflect e5, build a dream center, and attack down the f-file.'
      },
      dev: {
        ar: 'العب Nf3 لمنع Qh4+، ثم سيطر على الوسط بـ d4 وانشر Bc4 لاستهداف المربع f7 بأسرع وقت.',
        en: 'Play Nf3 to prevent Qh4+, claim the center with d4, and aim Bc4 straight at f7.'
      },
      trap: {
        name: { ar: 'تحذير فخ المات الخاطف', en: 'Qh4+ Counterplay Warning' },
        moves: ['e4', 'e5', 'f4', 'exf4', 'Bc4', 'Qh4+', 'Kf1'],
        desc: {
          ar: 'إذا تأخر الأبيض في Nf3 ولعب Bc4، يحرمه الأسود من التبييت عبر Qh4+.',
          en: 'Skipping Nf3 allows Qh4+ forcing Kf1 and stripping White of castling rights.'
        }
      }
    },
    {
      id: 'sicilian-najdorf',
      eco: 'B90',
      style: 'aggressive',
      forColor: 'b',
      levelMin: 4,
      levelMax: 10,
      name: { ar: 'الدفاع الصقلي (ناجدورف)', en: 'Sicilian Defense (Najdorf)' },
      moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e5'],
      idea: {
        ar: 'أكثر دفاعات الأسود قتالية: كسر التماثل للسيطرة على d4 بأغلبية بيادق مركزية وبحث عن هجوم مضاد على جناح الوزير.',
        en: 'Chess’s sharpest counterattacking defense: asymmetric structure, extra central pawn, and queenside counterplay.'
      },
      dev: {
        ar: 'نقلة a6 تمنع Bb5/Nb5 وتحضّر b5 أو e5؛ انشر Bf8-e7 ثم O-O أو ابقِ الملك مرنًا مع الضغط على عمود c.',
        en: 'a6 stops Nb5/Bb5 and prepares b5 or e5; follow with e5 or e6, Be7, and counterplay down the c-file.'
      },
      trap: {
        name: { ar: 'فخ الشوكة التكتيكية بـ Qa5+', en: 'c-file Qa5+ Tactics' },
        moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bc4', 'e6', 'Bb3', 'b5', 'O-O', 'Be7'],
        desc: {
          ar: 'تقدم b5 ثم Bb7 يضغط بقوة على e4، وأي غفلة من الأبيض تعرّضه لخسارة البيدق المركزي أو هجوم مضاد سريع.',
          en: 'Expanding with b5 and Bb7 hits e4 while keeping the White knight tied down along the c-file.'
        }
      }
    },
    {
      id: 'french',
      eco: 'C00',
      style: 'solid',
      forColor: 'b',
      levelMin: 2,
      levelMax: 10,
      name: { ar: 'الدفاع الفرنسي', en: 'French Defense' },
      moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4', 'e5', 'c5', 'a3', 'Bxc3+', 'bxc3', 'Ne7'],
      idea: {
        ar: 'منافسة فورية لوسط الأبيض بـ d5 مع بنية صلبة جدًا، ثم ضرب قاعدة السلسلة d4 بنقلة c5.',
        en: 'Immediately contest d5 with a fortress-like pawn chain, then undermine White’s base on d4 using c5.'
      },
      dev: {
        ar: 'بعد c5 اضغط على d4 عبر Nc6 و Qb6 و Nge7-f5؛ احرص على إيجاد مسار لفيل c8 عبر b6 أو التبديل.',
        en: 'Attack d4 with c5, Nc6, Qb6, and Ne7-f5 while planning how to activate or trade the c8 bishop.'
      },
      trap: {
        name: { ar: 'فخ خسارة الوزير أو بيدق d4', en: 'French Advance d4 Squeeze' },
        moves: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5', 'c3', 'Nc6', 'Nf3', 'Qb6', 'Bd3', 'cxd4', 'cxd4', 'Nxd4', 'Nxd4', 'Qxd4', 'Bb5+'],
        desc: {
          ar: 'انتبه! أخذ Nxd4 Qxd4؟ هنا يقع الأسود في فخ Bb5+ الشهير مع كش ملك وكسب الوزير!',
          en: 'Watch out! Grabbing the d4 pawn allows Bb5+ discovered attack winning the Black queen.'
        }
      }
    },
    {
      id: 'caro-kann',
      eco: 'B12',
      style: 'solid',
      forColor: 'b',
      levelMin: 1,
      levelMax: 10,
      name: { ar: 'دفاع كارو-كان', en: 'Caro-Kann Defense' },
      moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5', 'Ng3', 'Bg6', 'h4', 'h6'],
      idea: {
        ar: 'تحضير d5 بدعم c6 مع إبقاء فيل المربعات البيضاء c8 حرًا خارج سلسلة البيادق على عكس الدفاع الفرنسي.',
        en: 'Support d5 with c6 while keeping the light-squared bishop free to develop actively outside the pawn chain.'
      },
      dev: {
        ar: 'انشر Bf5 أو Bf5-g6، العب e6 لحماية d5، ثم Nd7 و Ngf6 و Be7 وتبييت آمن.',
        en: 'Develop Bf5-g6, lock the chain with e6, then develop Nd7, Ngf6, and Be7 before castling.'
      },
      trap: {
        name: { ar: 'فخ الكش مات الخانق (Smothered Mate)', en: 'Caro-Kann Smothered Mate' },
        moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nd7', 'Qe2', 'Ngf6', 'Nd6#'],
        desc: {
          ar: 'إذا لعب الأسود Nd7 ثم Ngf6؟ متجاهلاً ربط البيدق e7 بالوزير في e2، يسدد الأبيض ضربة Nd6# مات خانق مذهلة!',
          en: 'If Black carelessly plays Ngf6? ignoring Qe2 pinning the e7 pawn, White delivers the famous smothered mate Nd6#!'
        }
      }
    },
    {
      id: 'kings-indian',
      eco: 'E60',
      style: 'aggressive',
      forColor: 'b',
      levelMin: 4,
      levelMax: 10,
      name: { ar: 'الدفاع الهندي للملك', en: "King's Indian Defense" },
      moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5', 'O-O', 'Nc6'],
      idea: {
        ar: 'السماح للأبيض مؤقتًا ببناء وسط عريض ثم تدميره بـ e5 أو c5 مع هجوم عاصف على جناح الملك بمساعدة الفيل القاتل في g7.',
        en: 'Let White build a big center, then undermine it with e5/c5 while unleashing a raging kingside attack behind the g7 bishop.'
      },
      dev: {
        ar: 'جهّز g6 و Bg7 والتبييت القصير فورًا، ثم d6 و e5 لتنشيط الحصان b8 نحو c6 أو d7.',
        en: 'Fianchetto with g6 and Bg7, castle immediately, then strike the center with e5.'
      },
      trap: {
        name: { ar: 'ضغط الفيل المخفي على b2', en: 'KID Diagonal Ambush' },
        moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f3', 'O-O', 'Be3', 'e5', 'd5', 'Nh5'],
        desc: {
          ar: 'إغلاق الوسط بـ d5 يمنح الأسود خطة f5-f4 والهجوم الكاسح على ملك الأبيض.',
          en: 'Once d5 closes the center, Black launches the trademark f5-f4 kingside pawn storm.'
        }
      }
    },
    {
      id: 'stafford',
      eco: 'C42',
      style: 'gambit',
      forColor: 'b',
      levelMin: 2,
      levelMax: 7,
      name: { ar: 'غامبيت ستافورد', en: 'Stafford Gambit' },
      moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'Nc6', 'Nxc6', 'dxc6', 'd3', 'Bc5', 'Be2', 'h5'],
      idea: {
        ar: 'تضحية بيدق سريعة مقابل انتشار ناري للأفيل والوزير مع أفخاخ تكتيكية متواصلة ضد اللاعبين غير المستعدين.',
        en: 'A fiery blitz gambit sacrificing a pawn for blazing piece activity and lethal tactical traps.'
      },
      dev: {
        ar: 'بعد dxc6 افتح طريق الفيل Bc5 والوزير، هدّد f2 و g4 بـ Ng4 و h5.',
        en: 'Recapture dxc6 to unleash Bc5 and Qd8; eye f2 with Ng4 and h5.'
      },
      trap: {
        name: { ar: 'فخ Bg4! على الوزير', en: 'Classic Bg4 Trap' },
        moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'Nc6', 'Nxc6', 'dxc6', 'd3', 'Bc5', 'Bg5', 'Nxe4', 'Bxd8', 'Bxf2+', 'Ke2', 'Bg4#'],
        desc: {
          ar: 'بعد Bg5? يلعب الأسود Nxe4! فإذا أكل الأبيض الوزير Bxd8؟ ينهي الأسود الدور بـ Bxf2+ ثم Bg4# مات!',
          en: 'After Bg5?, Black plays Nxe4! If White greedily takes Bxd8??, Black delivers Bxf2+ Ke2 Bg4#!'
        }
      }
    },
    {
      id: 'scandinavian',
      eco: 'B01',
      style: 'solid',
      forColor: 'b',
      levelMin: 1,
      levelMax: 6,
      name: { ar: 'الدفاع الإسكندنافي', en: 'Scandinavian Defense' },
      moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6', 'Nf3', 'Bf5'],
      idea: {
        ar: 'تحدي فوري لبيدق e4 في النقلة الأولى بأبسط هيكل للمبتدئين، مع خطة سهلة لإخراج فيل c8 قبل e6.',
        en: 'Immediate challenge to e4 on move 1 with clear, easy-to-remember plans and an active light-squared bishop.'
      },
      dev: {
        ar: 'ارجع بالوزير إلى a5 أو d6، ثم انشر Nf6 و Bf5 قبل إغلاق الوتر بـ e6 و c6.',
        en: 'Retreat Qa5 (or Qd6), bring out Nf6 and Bf5 before playing e6 and c6.'
      },
      trap: {
        name: { ar: 'فخ الربط على عمود d', en: 'd-file Pin Warning' },
        moves: ['e4', 'd5', 'exd5', 'Nf6', 'd4', 'Nxd5', 'c4', 'Nb4', 'Qa4+', 'N8c6', 'd5'],
        desc: {
          ar: 'إذا لعبت Nf6 بدل Qxd5، تجنّب ترك الحصانين عالقين في هجوم البيادق c4 ثم d5.',
          en: 'In the Modern variation (2...Nf6), avoid getting both knights kicked around by c4 and d5.'
        }
      }
    }
  ];

  // Instructive sample game (for immediate Analysis & Audit preview)
  const SAMPLE_GAME = {
    name: {
      ar: 'مباراة نموذجية — هجوم إيطالي كلاسيكي (أبيض vs أسود)',
      en: 'Sample Game — Classic Italian Attack (White vs Black)'
    },
    playerColor: 'w',
    engineLevel: 6,
    moves: [
      'e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6',
      'd4', 'exd4', 'cxd4', 'Bb4+', 'Bd2', 'Bxd2+', 'Nbxd2', 'd5',
      'exd5', 'Nxd5', 'Qb3', 'Nce7', 'O-O', 'O-O', 'Rfe1', 'c6',
      'a4', 'a5', 'Ne5', 'Rb8', 'Rac1', 'Be6', 'Ne4', 'Nf4',
      'Bxe6', 'Nxe6', 'Nxf7', 'Kxf7', 'Ng5+', 'Kg8', 'Qxe6+', 'Kh8',
      'Nf7+', 'Rxf7', 'Qxf7', 'Nd5', 'Re5', 'Qg8', 'Qxg8+', 'Kxg8'
    ]
  };

  function normalizeSan(s) {
    return (s || '').replace(/[+#!?]+$/g, '').trim();
  }

  /**
   * Match a list of SAN strings played so far against our opening book.
   */
  function auditOpening(playedSans, lang = 'ar') {
    if (!playedSans || playedSans.length === 0) return null;
    const cleanPlayed = playedSans.map(normalizeSan);

    let bestMatch = null;
    let bestMatchLen = 0;

    for (const op of OPENINGS) {
      const book = op.moves.map(normalizeSan);
      let len = 0;
      while (len < cleanPlayed.length && len < book.length && cleanPlayed[len] === book[len]) {
        len++;
      }
      if (len > bestMatchLen) {
        bestMatchLen = len;
        bestMatch = op;
      }
    }

    // Even partial first move check
    if (!bestMatch || bestMatchLen === 0) {
      // Fallback: pick default suggestion matching first move
      const first = cleanPlayed[0];
      const fallback = first === 'd4'
        ? OPENINGS.find(o => o.id === 'london')
        : OPENINGS.find(o => o.id === 'italian');
      return {
        detected: fallback,
        matchedPlies: 0,
        inBook: false,
        outOfBookPly: 1,
        outOfBookSan: playedSans[0],
        bestAltSan: fallback.moves[0],
        score: 52,
        grade: 'C',
        summary: lang === 'ar'
          ? 'خرجت عن الخطوط الكلاسيكية منذ النقلة الأولى — يُفضل بدء اللعب بالسيطرة المباشرة على الوسط (e4 أو d4).'
          : 'You stepped outside classical opening theory on move 1 — aim to claim the center immediately with e4 or d4.'
      };
    }

    const totalCompare = Math.min(cleanPlayed.length, bestMatch.moves.length);
    const stillInBook = bestMatchLen === totalCompare;
    const outOfBookPly = stillInBook ? null : bestMatchLen + 1;
    const outOfBookSan = stillInBook ? null : playedSans[bestMatchLen];
    const bestAltSan = stillInBook
      ? (bestMatch.moves[bestMatchLen] || null)
      : bestMatch.moves[bestMatchLen];

    // Score calculation based on book depth + clean adherence
    let score = 58 + bestMatchLen * 6;
    if (stillInBook) score = Math.min(98, score + 14);
    else score = Math.max(48, Math.min(89, score - 6));

    // Also reward castling / center if game has progressed
    const joined = cleanPlayed.slice(0, 16).join(' ');
    if (joined.includes('O-O')) score = Math.min(99, score + 4);

    const grade = score >= 93 ? 'A+' :
      score >= 87 ? 'A' :
      score >= 80 ? 'B+' :
      score >= 72 ? 'B' :
      score >= 64 ? 'C+' :
      score >= 55 ? 'C' : 'D';

    return {
      detected: bestMatch,
      matchedPlies: bestMatchLen,
      inBook: stillInBook,
      outOfBookPly,
      outOfBookSan,
      bestAltSan,
      score,
      grade,
      playedSlice: playedSans.slice(0, Math.min(playedSans.length, 14)),
      summary: stillInBook
        ? (lang === 'ar'
            ? `أداء كتابي متميز! حافظت على التسلسل الصحيح لـ ${bestMatch.name.ar} (${bestMatch.eco}).`
            : `Clean book play! You stayed on track in the ${bestMatch.name.en} (${bestMatch.eco}).`)
        : (lang === 'ar'
            ? `خرجت عن الكتاب عند النقلة ${Math.ceil(outOfBookPly / 2)} (${outOfBookSan}). البديل النظري الأقوى كان ${bestAltSan}.`
            : `Left book on move ${Math.ceil(outOfBookPly / 2)} (${outOfBookSan}). The stronger theoretical alternative was ${bestAltSan}.`)
    };
  }

  /**
   * Detect current opening name concisely for Play screen status bar.
   */
  function detectOpeningBadge(playedSans) {
    if (!playedSans || playedSans.length < 2) return null;
    const clean = playedSans.map(normalizeSan);
    let best = null, bestLen = 1;
    for (const op of OPENINGS) {
      let len = 0;
      while (len < clean.length && len < op.moves.length && clean[len] === normalizeSan(op.moves[len])) len++;
      if (len > bestLen) { bestLen = len; best = op; }
    }
    return best ? { opening: best, matchedPlies: bestLen, inBook: bestLen === Math.min(clean.length, best.moves.length) } : null;
  }

  global.GM_OPENINGS = {
    OPENINGS,
    SAMPLE_GAME,
    auditOpening,
    detectOpeningBadge,
    normalizeSan
  };
})(window);
