// ==========================================================================
// SPEAKING PART 1 — 10 STANDALONE TOPICS (TRAVELLING, TRIPS, TRAVEL PLANS, SEASONS, WEATHER, AI TOOLS, MOBILE PHONES, EMAIL, ADVERTISING, YOUR BIGGEST ACHIEVEMENT)
// Áp dụng công thức A-R-E (Answer + Reason -> Example -> Feeling/Result)
// Thiết kế ngắn gọn, dễ đọc cho học sinh yếu (Band 5.0: ~29–36 từ | Band 6.5: ~34–40 từ)
// Mục V: 8 từ/cụm từ mở rộng có đầy đủ IPA & ví dụ cho mỗi Level
// ==========================================================================

window.SPEAKING_TOPICS = [
  // ==========================================================================
  // ĐỀ 01: TRAVELLING
  // ==========================================================================
  {
    id: "topic-travelling",
    number: "01",
    title: "Travelling",
    titleVi: "Đi du lịch & Chuẩn bị chuyến đi",
    description:
      "Luyện 3 câu hỏi về sở thích đi du lịch cùng bạn bè hay đi một mình, những thứ thường chuẩn bị trước chuyến đi và mùa du lịch đẹp nhất ở quê hương.",
    questionsCount: 3,
    questions: [
      {
        id: "travelling_q1",
        num: 1,
        prompt: "Do you prefer traveling with friends or traveling alone?",
        analysis: {
          questionType: "Câu hỏi lựa chọn ('Do you prefer... or...'). Chọn rõ một phương án, nêu lý do, ví dụ hoạt động cùng nhau rồi chốt lại lựa chọn.",
          tense: "Hiện tại đơn ('I prefer travelling...' hoặc 'I definitely prefer travelling...').",
          length: "4 câu mạch lạc (Band 5.0 ~49 từ | Band 6.5 ~64 từ), nêu hoạt động trải nghiệm, hỗ trợ lẫn nhau và chia sẻ chi phí."
        },
        pitfalls: [
          "Quên dùng V-ing sau 'prefer' và 'enjoy' (đúng: 'prefer travelling', 'enjoy sharing', không nói 'prefer travel').",
          "Chia nhầm to be số nhiều sau cụm danh động từ (đúng: 'travelling with friends is a better choice', không dùng 'are').",
          "Quên thêm '-s' vào danh từ số nhiều ('new places', 'new experiences', 'travel costs', 'hotel rooms')."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + R (Chọn đi cùng bạn bè + Lý do)",
                text: "I prefer travelling with friends because it's more fun and enjoyable."
              },
              {
                label: "E (Hoạt động cùng nhau + Hỗ trợ nhau khi gặp sự cố)",
                text: "Kể 3 hoạt động (visit new places, try local food, take photos together) và bổ sung ý giúp đỡ nhau (help each other) nếu gặp vấn đề trong chuyến đi."
              },
              {
                label: "Chốt lựa chọn (So, I think...)",
                text: "So, I think travelling with friends is a better choice for me."
              }
            ],
            modelAnswer:
              "I prefer <strong>travelling with friends</strong> because it's more fun and <strong>enjoyable</strong>. We can <strong>visit new places</strong>, <strong>try local food</strong>, and <strong>take photos together</strong>. Also, if we have any problems <strong>during the trip</strong>, we can <strong>help each other</strong>. So, I think travelling with friends is a <strong>better choice</strong> for me.",
            vocab: [
              {
                word: "travelling with friends",
                ipa: "/ˈtrævəlɪŋ wɪð frendz/",
                pos: "n. phr.",
                meaning: "việc đi du lịch cùng bạn bè",
                example: "I prefer <strong>travelling with friends</strong> because it's more fun."
              },
              {
                word: "enjoyable",
                ipa: "/ɪnˈdʒɔɪəbl/",
                pos: "adj.",
                meaning: "thú vị, vui vẻ",
                example: "Going on a group trip is always more <strong>enjoyable</strong>."
              },
              {
                word: "visit new places",
                ipa: "/ˈvɪzɪt nuː ˈpleɪsɪz/",
                pos: "v. phr.",
                meaning: "tham quan những địa điểm mới",
                example: "We can <strong>visit new places</strong> and learn about local culture."
              },
              {
                word: "try local food",
                ipa: "/traɪ ˈloʊkl fuːd/",
                pos: "v. phr.",
                meaning: "thử các món ăn địa phương",
                example: "Whenever we travel, we love to <strong>try local food</strong>."
              },
              {
                word: "take photos together",
                ipa: "/teɪk ˈfoʊtoʊz təˈɡeðər/",
                pos: "v. phr.",
                meaning: "chụp ảnh cùng nhau",
                example: "Friends can visit sights and <strong>take photos together</strong>."
              },
              {
                word: "during the trip",
                ipa: "/ˈdʊrɪŋ ðə trɪp/",
                pos: "adv. phr.",
                meaning: "trong suốt chuyến đi",
                example: "If any problem happens <strong>during the trip</strong>, we solve it together."
              },
              {
                word: "help each other",
                ipa: "/help iːtʃ ˈʌðər/",
                pos: "v. phr.",
                meaning: "giúp đỡ lẫn nhau",
                example: "Good friends always <strong>help each other</strong> when they travel."
              },
              {
                word: "better choice",
                ipa: "/ˈbetər tʃɔɪs/",
                pos: "n. phr.",
                meaning: "lựa chọn tốt hơn",
                example: "I think travelling with friends is a <strong>better choice</strong> for me."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A + R (Khẳng định mạnh - I definitely prefer + sharing new experiences)",
                text: "I definitely prefer travelling with friends because I enjoy sharing new experiences with people I know."
              },
              {
                label: "E (Ví dụ trải nghiệm cụ thể - For example)",
                text: "Khám phá nơi mới (explore new places), thử nhiều món ăn địa phương (different kinds of local food) và chụp nhiều ảnh cùng nhau."
              },
              {
                label: "Lý do 2 & Kết luận (Another reason is that... + That's why...)",
                text: "Chia sẻ chi phí chuyến đi (share the travel costs) như phòng khách sạn, đi lại (transportation), rồi chốt lại lựa chọn."
              }
            ],
            modelAnswer:
              "I <strong>definitely prefer</strong> travelling with friends because I enjoy <strong>sharing new experiences</strong> with people I know. For example, we can <strong>explore new places</strong>, try <strong>different kinds of local food</strong>, and take lots of photos together. <strong>Another reason is that</strong> we can <strong>share the travel costs</strong>, such as <strong>hotel rooms</strong> and <strong>transportation</strong>. <strong>That's why</strong> I think travelling with friends is a better choice for me.",
            vocab: [
              {
                word: "sharing new experiences",
                ipa: "/ˈʃerɪŋ nuː ɪkˈspɪriənsɪz/",
                pos: "v. phr.",
                meaning: "chia sẻ những trải nghiệm mới",
                example: "I enjoy <strong>sharing new experiences</strong> with people I know."
              },
              {
                word: "explore new places",
                ipa: "/ɪkˈsplɔːr nuː ˈpleɪsɪz/",
                pos: "v. phr.",
                meaning: "khám phá những vùng đất mới",
                example: "We can <strong>explore new places</strong> and take lots of photos."
              },
              {
                word: "different kinds of local food",
                ipa: "/ˈdɪfrənt kaɪndz əv ˈloʊkl fuːd/",
                pos: "n. phr.",
                meaning: "nhiều loại món ăn địa phương khác nhau",
                example: "Group trips let us order and try <strong>different kinds of local food</strong>."
              },
              {
                word: "another reason is that",
                ipa: "/əˈnʌðər ˈriːzn ɪz ðæt/",
                pos: "phr.",
                meaning: "một lý do khác là...",
                example: "<strong>Another reason is that</strong> we feel much safer together."
              },
              {
                word: "share the travel costs",
                ipa: "/ʃer ðə ˈtrævl kɔːsts/",
                pos: "v. phr.",
                meaning: "chia sẻ chi phí du lịch",
                example: "Travelling in a group helps us <strong>share the travel costs</strong>."
              },
              {
                word: "hotel rooms",
                ipa: "/hoʊˈtel ruːmz/",
                pos: "n. phr.",
                meaning: "phòng khách sạn",
                example: "We can split the price of <strong>hotel rooms</strong> and taxis."
              },
              {
                word: "transportation",
                ipa: "/ˌtrænspɔːrˈteɪʃn/",
                pos: "n.",
                meaning: "phương tiện đi lại, giao thông",
                example: "Sharing <strong>transportation</strong> saves everyone a lot of money."
              },
              {
                word: "that's why",
                ipa: "/ðæts waɪ/",
                pos: "phr.",
                meaning: "đó là lý do tại sao",
                example: "<strong>That's why</strong> I think travelling with friends is a better choice."
              }
            ]
          }
        }
      },
      {
        id: "travelling_q2",
        num: 2,
        prompt: "What do you usually prepare before going on a trip?",
        analysis: {
          questionType: "Câu hỏi thói quen chuẩn bị ('What do you usually prepare...'). Liệt kê đồ dùng cá nhân thiết yếu, các bước đặt trước và thói quen sạc pin điện thoại.",
          tense: "Hiện tại đơn ('Before going on a trip, I usually prepare...' hoặc 'Well, I usually make a checklist...').",
          length: "2–4 câu rõ ràng (Band 5.0 ~35 từ | Band 6.5 ~55 từ), đi từ đồ cá nhân, giấy tờ, đặt phòng đến chuẩn bị điện thoại."
        },
        pitfalls: [
          "Quên dạng V-ing sau giới từ 'Before' (đúng: 'Before going on a trip', không nói 'Before go on a trip').",
          "Đọc nhầm từ 'clothes' (/kloʊðz/ — 1 âm tiết) thành 'close' và quên '-s' trong 'personal items', 'toiletries', 'personal documents'.",
          "Dùng nhầm 'phone is full charge' thay vì cụm chuẩn 'my phone is fully charged'."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A (Liệt kê đồ dùng cơ bản)",
                text: "Before going on a trip, I usually prepare my clothes, personal items, and some basic medicines."
              },
              {
                label: "Mở rộng (Besides + make sure)",
                text: "Besides, I make sure my phone is fully charged"
              },
              {
                label: "R (Lý do cần điện thoại đầy pin)",
                text: "because I need it to take photos and find directions."
              }
            ],
            modelAnswer:
              "Before <strong>going on a trip</strong>, I usually prepare my clothes, <strong>personal items</strong>, and some <strong>basic medicines</strong>. <strong>Besides</strong>, I <strong>make sure</strong> my phone is <strong>fully charged</strong> because I need it to take photos and <strong>find directions</strong>.",
            vocab: [
              {
                word: "going on a trip",
                ipa: "/ˈɡoʊɪŋ ɑːn ə trɪp/",
                pos: "v. phr.",
                meaning: "đi du lịch, thực hiện một chuyến đi",
                example: "Before <strong>going on a trip</strong>, I always pack my bag early."
              },
              {
                word: "personal items",
                ipa: "/ˈpɜːrsənl ˈaɪtəmz/",
                pos: "n. phr.",
                meaning: "các vật dụng cá nhân",
                example: "I put my clothes and <strong>personal items</strong> in a backpack."
              },
              {
                word: "basic medicines",
                ipa: "/ˈbeɪsɪk ˈmedɪsnz/",
                pos: "n. phr.",
                meaning: "thuốc men cơ bản",
                example: "I always carry some <strong>basic medicines</strong> for headaches or colds."
              },
              {
                word: "besides",
                ipa: "/bɪˈsaɪdz/",
                pos: "adv.",
                meaning: "bên cạnh đó, ngoài ra",
                example: "<strong>Besides</strong>, I bring some cash and a bottle of water."
              },
              {
                word: "make sure",
                ipa: "/meɪk ʃʊr/",
                pos: "v. phr.",
                meaning: "đảm bảo chắc chắn",
                example: "I always <strong>make sure</strong> I lock the door before leaving."
              },
              {
                word: "fully charged",
                ipa: "/ˈfʊli tʃɑːrdʒd/",
                pos: "adj. phr.",
                meaning: "được sạc đầy pin",
                example: "I make sure my phone is <strong>fully charged</strong> before we leave."
              },
              {
                word: "find directions",
                ipa: "/faɪnd dəˈrekʃnz/",
                pos: "v. phr.",
                meaning: "tìm đường đi",
                example: "I need Google Maps on my phone to <strong>find directions</strong>."
              },
              {
                word: "take photos",
                ipa: "/teɪk ˈfoʊtoʊz/",
                pos: "v. phr.",
                meaning: "chụp ảnh",
                example: "My smartphone helps me <strong>take photos</strong> of beautiful places."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A (Mở đầu tự nhiên - Well + make a checklist)",
                text: "Well, I usually make a checklist to make sure I don't forget anything important."
              },
              {
                label: "E (Chuẩn bị đồ dùng & đặt trước - First... + in advance)",
                text: "Xếp quần áo, đồ vệ sinh cá nhân (toiletries), giấy tờ cá nhân (personal documents); đồng thời đặt khách sạn và lên kế hoạch điểm đến trước (in advance)."
              },
              {
                label: "Bổ sung (Besides + fully charged)",
                text: "Đảm bảo điện thoại được sạc đầy pin (fully charged) để chụp ảnh và tìm đường (find directions)."
              }
            ],
            modelAnswer:
              "<strong>Well</strong>, I usually <strong>make a checklist</strong> to make sure I don't forget <strong>anything important</strong>. First, I pack my clothes, <strong>toiletries</strong>, and <strong>personal documents</strong>. I also <strong>book a hotel</strong> and plan some places to visit <strong>in advance</strong>. <strong>Besides</strong>, I make sure my phone is <strong>fully charged</strong> because I need it to take photos and <strong>find directions</strong>.",
            vocab: [
              {
                word: "make a checklist",
                ipa: "/meɪk ə ˈtʃeklɪst/",
                pos: "v. phr.",
                meaning: "lập một danh sách kiểm tra đồ",
                example: "I usually <strong>make a checklist</strong> so I don't leave anything behind."
              },
              {
                word: "anything important",
                ipa: "/ˈeniθɪŋ ɪmˈpɔːrtnt/",
                pos: "n. phr.",
                meaning: "bất cứ thứ gì quan trọng",
                example: "Checking my bag twice ensures I don't forget <strong>anything important</strong>."
              },
              {
                word: "toiletries",
                ipa: "/ˈtɔɪlətriz/",
                pos: "n.",
                meaning: "đồ vệ sinh cá nhân (bàn chải, sữa rửa mặt...)",
                example: "I pack my clothes, <strong>toiletries</strong>, and a small towel."
              },
              {
                word: "personal documents",
                ipa: "/ˈpɜːrsənl ˈdɑːkjumənts/",
                pos: "n. phr.",
                meaning: "giấy tờ tùy thân / cá nhân",
                example: "Never forget your ID card and other <strong>personal documents</strong>."
              },
              {
                word: "book a hotel",
                ipa: "/bʊk ə hoʊˈtel/",
                pos: "v. phr.",
                meaning: "đặt phòng khách sạn",
                example: "I always <strong>book a hotel</strong> online before peak holidays."
              },
              {
                word: "in advance",
                ipa: "/ɪn ədˈvæns/",
                pos: "adv. phr.",
                meaning: "trước (về mặt thời gian)",
                example: "Planning places to visit <strong>in advance</strong> saves a lot of time."
              },
              {
                word: "fully charged",
                ipa: "/ˈfʊli tʃɑːrdʒd/",
                pos: "adj. phr.",
                meaning: "sạc đầy pin",
                example: "I check that my phone and power bank are <strong>fully charged</strong>."
              },
              {
                word: "find directions",
                ipa: "/faɪnd dəˈrekʃnz/",
                pos: "v. phr.",
                meaning: "tìm đường đi",
                example: "A smartphone makes it easy to <strong>find directions</strong> in a new city."
              }
            ]
          }
        }
      },
      {
        id: "travelling_q3",
        num: 3,
        prompt: "Which season is the best for traveling in your hometown?",
        analysis: {
          questionType: "Câu hỏi lựa chọn mùa đẹp nhất ('Which season is the best...'). Nêu tên mùa, mô tả thời tiết thuận lợi rồi đưa ví dụ hoạt động nổi bật ở quê hương.",
          tense: "Hiện tại đơn ('I think the dry season is...' hoặc 'I would say the dry season is...').",
          length: "2–3 câu súc tích (Band 5.0 ~30 từ | Band 6.5 ~56 từ), gắn với mùa khô, hoạt động ngoài trời và chợ nổi."
        },
        pitfalls: [
          "Quên mạo từ 'the' trước tên mùa cụ thể ('the dry season', không nói 'dry season is...').",
          "Quên dùng V-ing sau giới từ 'without' (đúng: 'without worrying too much about heavy rain', không nói 'without worry').",
          "Dùng nhầm 'there aren't much rain' (đúng: 'there isn't much rain' vì 'rain' là danh từ không đếm được)."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A (Chọn mùa khô)",
                text: "I think the dry season is the best time to travel in my hometown."
              },
              {
                label: "R (Mô tả thời tiết nắng ráo)",
                text: "The weather is usually sunny,"
              },
              {
                label: "Kết quả (so it's easier to...)",
                text: "so it's easier to visit different places and enjoy outdoor activities."
              }
            ],
            modelAnswer:
              "I think <strong>the dry season</strong> is the <strong>best time to travel</strong> in my hometown. The weather is usually <strong>sunny</strong>, so it's easier to <strong>visit different places</strong> and enjoy <strong>outdoor activities</strong>.",
            vocab: [
              {
                word: "the dry season",
                ipa: "/ðə draɪ ˈsiːzn/",
                pos: "n. phr.",
                meaning: "mùa khô",
                example: "I think <strong>the dry season</strong> is the best time to visit."
              },
              {
                word: "best time to travel",
                ipa: "/best taɪm tuː ˈtrævl/",
                pos: "n. phr.",
                meaning: "thời điểm tốt nhất để đi du lịch",
                example: "Spring is also the <strong>best time to travel</strong> in many cities."
              },
              {
                word: "sunny",
                ipa: "/ˈsʌni/",
                pos: "adj.",
                meaning: "có nắng, nắng đẹp",
                example: "The weather is usually <strong>sunny</strong> and bright in March."
              },
              {
                word: "visit different places",
                ipa: "/ˈvɪzɪt ˈdɪfrənt ˈpleɪsɪz/",
                pos: "v. phr.",
                meaning: "tham quan nhiều địa điểm khác nhau",
                example: "Good weather makes it easy to <strong>visit different places</strong>."
              },
              {
                word: "outdoor activities",
                ipa: "/ˈaʊtdɔːr ækˈtɪvətiz/",
                pos: "n. phr.",
                meaning: "các hoạt động ngoài trời",
                example: "Tourists can enjoy many <strong>outdoor activities</strong> on sunny days."
              },
              {
                word: "my hometown",
                ipa: "/maɪ ˈhoʊmtaʊn/",
                pos: "n. phr.",
                meaning: "quê hương của tôi",
                example: "Many visitors come to <strong>my hometown</strong> during the dry season."
              },
              {
                word: "the rainy season",
                ipa: "/ðə ˈreɪni ˈsiːzn/",
                pos: "n. phr.",
                meaning: "mùa mưa",
                example: "It is harder to go sightseeing in <strong>the rainy season</strong>."
              },
              {
                word: "local food",
                ipa: "/ˈloʊkl fuːd/",
                pos: "n. phr.",
                meaning: "đồ ăn đặc sản địa phương",
                example: "Travelers love trying fresh <strong>local food</strong> at the market."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A (Mở đầu tự nhiên - I would say)",
                text: "I would say the dry season is the best time to visit my hometown."
              },
              {
                label: "R (Thời tiết thuận lợi - During this time...)",
                text: "Thời tiết thường nắng và không có nhiều mưa (there isn't much rain), nên dễ tham quan nhiều nơi và tham gia hoạt động ngoài trời."
              },
              {
                label: "E (Ví dụ đặc trưng địa phương - For example + without worrying)",
                text: "Du khách có thể đi chợ nổi (floating markets) và thử đồ ăn địa phương mà không phải lo lắng quá nhiều về mưa lớn (heavy rain)."
              }
            ],
            modelAnswer:
              "<strong>I would say</strong> <strong>the dry season</strong> is the best time to visit my hometown. <strong>During this time</strong>, the weather is usually sunny and <strong>there isn't much rain</strong>, so it's easier to visit different places and enjoy <strong>outdoor activities</strong>. For example, tourists can visit <strong>floating markets</strong> and <strong>try local food</strong> <strong>without worrying too much about</strong> <strong>heavy rain</strong>.",
            vocab: [
              {
                word: "during this time",
                ipa: "/ˈdʊrɪŋ ðɪs taɪm/",
                pos: "adv. phr.",
                meaning: "trong khoảng thời gian này",
                example: "<strong>During this time</strong>, the skies are clear almost every day."
              },
              {
                word: "there isn't much rain",
                ipa: "/ðer ˈɪznt mʌtʃ reɪn/",
                pos: "phr.",
                meaning: "không có nhiều mưa",
                example: "It is easy to walk around because <strong>there isn't much rain</strong>."
              },
              {
                word: "floating markets",
                ipa: "/ˈfloʊtɪŋ ˈmɑːrkɪts/",
                pos: "n. phr.",
                meaning: "các khu chợ nổi",
                example: "Tourists love taking a boat early to visit <strong>floating markets</strong>."
              },
              {
                word: "try local food",
                ipa: "/traɪ ˈloʊkl fuːd/",
                pos: "v. phr.",
                meaning: "thưởng thức món ăn địa phương",
                example: "Visitors can sit by the river and <strong>try local food</strong>."
              },
              {
                word: "without worrying too much about",
                ipa: "/wɪˈðaʊt ˈwɜːriɪŋ tuː mʌtʃ əˈbaʊt/",
                pos: "phr.",
                meaning: "mà không phải lo lắng quá nhiều về...",
                example: "We can explore all day <strong>without worrying too much about</strong> storms."
              },
              {
                word: "heavy rain",
                ipa: "/ˈhevi reɪn/",
                pos: "n. phr.",
                meaning: "mưa lớn, mưa rào nặng hạt",
                example: "Sudden <strong>heavy rain</strong> often ruins outdoor sightseeing plans."
              },
              {
                word: "tourists",
                ipa: "/ˈtʊrɪsts/",
                pos: "n.",
                meaning: "khách du lịch",
                example: "Many <strong>tourists</strong> take pictures of the colorful fruit boats."
              },
              {
                word: "best time to visit",
                ipa: "/best taɪm tuː ˈvɪzɪt/",
                pos: "n. phr.",
                meaning: "thời điểm đẹp nhất để ghé thăm",
                example: "I would say the dry season is the <strong>best time to visit</strong>."
              }
            ]
          }
        }
      }
    ]
  },

  // ==========================================================================
  // ĐỀ 02: TRIPS
  // ==========================================================================
  {
    id: "topic-trips",
    number: "02",
    title: "Trips",
    titleVi: "Những chuyến đi & Kỳ nghỉ ngắn ngày",
    description:
      "Luyện 3 câu hỏi xoay quanh sở thích đi chơi xa để thư giãn, dự định cho chuyến đi sắp tới và loại hình chuyến đi phù hợp nhất với bản thân.",
    questionsCount: 3,
    questions: [
      {
        id: "trips_q1",
        num: 1,
        prompt: "Do you like going on trips?",
        analysis: {
          questionType: "Câu hỏi Yes/No ('Do you like...'). Áp dụng công thức Dạng 1 + A-R-E (Yes, I do → Reason → Example → Feeling).",
          tense: "Hiện tại đơn. Trả lời thẳng 'Yes, I do' (Band 5.0) hoặc 'Yes, I really do' (Band 6.5).",
          length: "3 câu ngắn gọn (~31–37 từ), rất dễ nhớ và trôi chảy."
        },
        pitfalls: [
          "Chỉ nói 'Yes, I do.' rồi dừng lại ngay — mất điểm vì trả lời quá cụt.",
          "Dùng sai cụm 'go to trips' thay vì đúng là 'go on trips'.",
          "Quên chia '-s' ở động từ 'helps' hoặc 'makes' sau chủ ngữ 'it'."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + R (Trả lời + Lý do)",
                text: "Yes, I do. I like going on trips because it helps me reduce stress after school."
              },
              {
                label: "E (Ví dụ cụ thể - For example)",
                text: "For example, I love visiting the beach with my family."
              },
              {
                label: "Cảm xúc (Chốt câu)",
                text: "It makes me feel relaxed."
              }
            ],
            modelAnswer:
              "Yes, I do. I like <strong>going on trips</strong> because it helps me <strong>reduce stress</strong> after school. For example, I love visiting the beach with my family. It makes me <strong>feel relaxed</strong>.",
            vocab: [
              {
                word: "go on trips",
                ipa: "/ɡoʊ ɒn trɪps/",
                pos: "v. phr.",
                meaning: "đi du lịch, đi chơi xa",
                example: "I really like <strong>going on trips</strong> with my family."
              },
              {
                word: "reduce stress",
                ipa: "/rɪˈduːs stres/",
                pos: "v. phr.",
                meaning: "giảm căng thẳng",
                example: "Traveling helps me <strong>reduce stress</strong> after school."
              },
              {
                word: "feel relaxed",
                ipa: "/fiːl rɪˈlækst/",
                pos: "v. phr.",
                meaning: "cảm thấy thư giãn",
                example: "Every short trip makes me <strong>feel relaxed</strong>."
              },
              {
                word: "visit new places",
                ipa: "/ˈvɪzɪt nuː ˈpleɪsɪz/",
                pos: "v. phr.",
                meaning: "thăm những địa điểm mới",
                example: "I love to <strong>visit new places</strong> on holidays."
              },
              {
                word: "try local food",
                ipa: "/traɪ ˈloʊkl fuːd/",
                pos: "v. phr.",
                meaning: "thử đồ ăn địa phương",
                example: "I always <strong>try local food</strong> when I travel."
              },
              {
                word: "spend time with family",
                ipa: "/spend taɪm wɪð ˈfæməli/",
                pos: "v. phr.",
                meaning: "dành thời gian cho gia đình",
                example: "Trips let me <strong>spend time with family</strong>."
              },
              {
                word: "forget about school",
                ipa: "/fərˈɡet əˈbaʊt skuːl/",
                pos: "v. phr.",
                meaning: "quên đi áp lực bài vở",
                example: "Going out helps me <strong>forget about school</strong> for a day."
              },
              {
                word: "have a good time",
                ipa: "/hæv ə ɡʊd taɪm/",
                pos: "v. phr.",
                meaning: "có khoảng thời gian vui vẻ",
                example: "We always <strong>have a good time</strong> together."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A + R (Mở đầu Dạng 1 - Yes, I really do)",
                text: "Dùng 'Yes, I really do. Honestly, it always cheers me up after a busy week.'"
              },
              {
                label: "E (Ví dụ ngắn - For example)",
                text: "Đi chơi biển cuối tuần cùng bạn thân: taking a short weekend trip to the beach."
              },
              {
                label: "Cảm xúc (Cụm Band 6.5 tự nhiên)",
                text: "Chốt bằng cụm 'a little reward' (phần thưởng nhỏ) và 'unwind'."
              }
            ],
            modelAnswer:
              "<strong>Yes, I really do. Honestly,</strong> it always <strong>cheers me up</strong> after a busy week. For example, I love taking a short weekend trip to the beach. It feels like <strong>a little reward</strong> and helps me <strong>unwind</strong>.",
            vocab: [
              {
                word: "cheer me up",
                ipa: "/tʃɪr miː ʌp/",
                pos: "phr. v.",
                meaning: "làm tôi vui lên, phấn chấn lên",
                example: "A short trip always <strong>cheers me up</strong> after a busy week."
              },
              {
                word: "a little reward",
                ipa: "/ə ˈlɪtl rɪˈwɔːrd/",
                pos: "n. phr.",
                meaning: "một phần thưởng nhỏ cho bản thân",
                example: "Every weekend trip feels like <strong>a little reward</strong>."
              },
              {
                word: "unwind",
                ipa: "/ˌʌnˈwaɪnd/",
                pos: "v.",
                meaning: "thư giãn, giải tỏa áp lực",
                example: "Going to the beach really helps me <strong>unwind</strong>."
              },
              {
                word: "take a break",
                ipa: "/teɪk ə breɪk/",
                pos: "v. phr.",
                meaning: "nghỉ xả hơi một chút",
                example: "Going away helps me <strong>take a break</strong> from work."
              },
              {
                word: "short weekend trip",
                ipa: "/ʃɔːrt ˈwiːkend trɪp/",
                pos: "n. phr.",
                meaning: "chuyến đi ngắn ngày cuối tuần",
                example: "I enjoy a <strong>short weekend trip</strong> near the sea."
              },
              {
                word: "recharge my battery",
                ipa: "/ˌriːˈtʃɑːrdʒ maɪ ˈbætəri/",
                pos: "v. phr.",
                meaning: "nạp lại năng lượng",
                example: "Traveling helps me <strong>recharge my battery</strong> quickly."
              },
              {
                word: "fresh atmosphere",
                ipa: "/freʃ ˈætməsfɪr/",
                pos: "n. phr.",
                meaning: "bầu không khí trong lành, mới mẻ",
                example: "I love the <strong>fresh atmosphere</strong> of coastal towns."
              },
              {
                word: "broaden my horizons",
                ipa: "/ˈbrɔːdn maɪ həˈraɪznz/",
                pos: "v. phr.",
                meaning: "mở mang tầm mắt",
                example: "Visiting new cities helps <strong>broaden my horizons</strong>."
              }
            ]
          }
        }
      },
      {
        id: "trips_q2",
        num: 2,
        prompt: "Do you have any plans for your next trip?",
        analysis: {
          questionType: "Câu hỏi dự định tương lai ('Do you have any plans...'). Áp dụng A-R-E + mở đầu tự nhiên 'Not right now' / 'Not really, to be honest'.",
          tense: "Hiện tại đơn nêu lý do bận rộn + 'plan to' / 'I'm planning to' nói về dự định sắp tới.",
          length: "3 câu ngắn gọn (~30–38 từ), rất tự nhiên khi chưa có lịch đi cụ thể."
        },
        pitfalls: [
          "Trả lời toàn thì Hiện tại đơn mà quên dùng cụm dự định tương lai ('plan to', 'going to', 'will').",
          "Dùng sai giới từ 'busy for school' thay vì đúng là 'busy with school'.",
          "Nói 'No, I don't' rồi im lặng."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + R (Trả lời + Lý do)",
                text: "Chưa có ngay vì đang bận học: Not right now, because I am busy with school."
              },
              {
                label: "E (Ví dụ lý do - For example)",
                text: "Tháng tới có nhiều kỳ thi nên cần học chăm: For example, I have many exams next month, so I must study hard first."
              },
              {
                label: "Dự định (Chốt câu tương lai)",
                text: "Chốt dự định đơn giản: Later, I plan to visit Da Lat."
              }
            ],
            modelAnswer:
              "Not right now, because I am <strong>busy with school</strong>. For example, I have many exams next month, so I must <strong>study hard</strong> first. Later, I <strong>plan to visit</strong> Da Lat.",
            vocab: [
              {
                word: "busy with school",
                ipa: "/ˈbɪzi wɪð skuːl/",
                pos: "adj. phr.",
                meaning: "bận rộn với việc học",
                example: "Not right now, because I am <strong>busy with school</strong>."
              },
              {
                word: "study hard",
                ipa: "/ˈstʌdi hɑːrd/",
                pos: "v. phr.",
                meaning: "học tập chăm chỉ",
                example: "I have many exams next month, so I must <strong>study hard</strong> first."
              },
              {
                word: "plan to visit",
                ipa: "/plæn tuː ˈvɪzɪt/",
                pos: "v. phr.",
                meaning: "dự định đi thăm",
                example: "Later, I <strong>plan to visit</strong> Da Lat with my friends."
              },
              {
                word: "next holiday",
                ipa: "/nekst ˈhɒlədeɪ/",
                pos: "n. phr.",
                meaning: "kỳ nghỉ tiếp theo",
                example: "I will travel during my <strong>next holiday</strong>."
              },
              {
                word: "save enough money",
                ipa: "/seɪv ɪˈnʌf ˈmʌni/",
                pos: "v. phr.",
                meaning: "tiết kiệm đủ tiền",
                example: "I need to <strong>save enough money</strong> for my trip."
              },
              {
                word: "go with friends",
                ipa: "/ɡoʊ wɪð frendz/",
                pos: "v. phr.",
                meaning: "đi cùng bạn bè",
                example: "I want to <strong>go with friends</strong> after exams."
              },
              {
                word: "stay for two days",
                ipa: "/steɪ fɔːr tuː deɪz/",
                pos: "v. phr.",
                meaning: "ở lại hai ngày",
                example: "We plan to <strong>stay for two days</strong> in a hotel."
              },
              {
                word: "book bus tickets",
                ipa: "/bʊk bʌs ˈtɪkɪts/",
                pos: "v. phr.",
                meaning: "đặt vé xe khách",
                example: "Later, I will <strong>book bus tickets</strong> online."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A + R (Mở đầu tự nhiên - to be honest)",
                text: "Not really, to be honest, since I have tight deadlines this month."
              },
              {
                label: "Dự định tương lai (I'm planning to...)",
                text: "Once my exams finish, I'm planning to go to Da Nang."
              },
              {
                label: "Cảm xúc / Kết quả",
                text: "Chốt lợi ích bằng 'fresh sea air' và 'clear my mind'."
              }
            ],
            modelAnswer:
              "<strong>Not really, to be honest,</strong> since I have tight deadlines this month. Once my exams finish, <strong>I'm planning to</strong> go to Da Nang. Enjoying the <strong>fresh sea air</strong> will help me <strong>clear my mind</strong>.",
            vocab: [
              {
                word: "to be honest",
                ipa: "/tuː biː ˈɒnɪst/",
                pos: "phr.",
                meaning: "thành thật mà nói",
                example: "Not really, <strong>to be honest</strong>, because I am quite busy."
              },
              {
                word: "I'm planning to",
                ipa: "/aɪm ˈplænɪŋ tuː/",
                pos: "phr.",
                meaning: "tôi đang dự định sẽ...",
                example: "Once my exams finish, <strong>I'm planning to</strong> go to Da Nang."
              },
              {
                word: "fresh sea air",
                ipa: "/freʃ siː er/",
                pos: "n. phr.",
                meaning: "không khí biển trong lành",
                example: "Enjoying the <strong>fresh sea air</strong> makes me feel great."
              },
              {
                word: "clear my mind",
                ipa: "/klɪər maɪ maɪnd/",
                pos: "v. phr.",
                meaning: "giúp đầu óc nhẹ nhõm, thư thái",
                example: "A beach trip will help me <strong>clear my mind</strong>."
              },
              {
                word: "tight deadlines",
                ipa: "/taɪt ˈdedlaɪnz/",
                pos: "n. phr.",
                meaning: "những hạn chót công việc gấp",
                example: "I have <strong>tight deadlines</strong> at work this month."
              },
              {
                word: "coastal city",
                ipa: "/ˈkoʊstl ˈsɪti/",
                pos: "n. phr.",
                meaning: "thành phố biển",
                example: "Da Nang is a clean and lively <strong>coastal city</strong>."
              },
              {
                word: "take a short getaway",
                ipa: "/teɪk ə ʃɔːrt ˈɡetəweɪ/",
                pos: "v. phr.",
                meaning: "làm chuyến đi nghỉ ngắn ngày",
                example: "I want to <strong>take a short getaway</strong> next month."
              },
              {
                word: "as soon as",
                ipa: "/æz suːn æz/",
                pos: "conj.",
                meaning: "ngay sau khi",
                example: "I will travel <strong>as soon as</strong> my exams finish."
              }
            ]
          }
        }
      },
      {
        id: "trips_q3",
        num: 3,
        prompt: "What kind of trips do you enjoy the most?",
        analysis: {
          questionType: "Câu hỏi sở thích cụ thể (Dạng 3: 'What kind of...'). Áp dụng mở đầu 'I like...' (Band 5.0) / 'I usually go for...' (Band 6.5) + A-R-E.",
          tense: "Hiện tại đơn.",
          length: "3 câu ngắn gọn (~31–39 từ)."
        },
        pitfalls: [
          "Nói thiếu '-s' ở danh từ đếm được số nhiều ('short trips', 'on weekends').",
          "Dùng 'I like go' hoặc 'I prefer go' thiếu '-ing' hoặc 'to'.",
          "Chỉ nêu tên loại chuyến đi mà quên nói ví dụ đi đâu."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + R (Loại chuyến đi + Lý do)",
                text: "I like short trips because I am quite busy on weekdays."
              },
              {
                label: "E (Ví dụ - For example)",
                text: "For example, I often visit a quiet town near my home."
              },
              {
                label: "Cảm xúc / Kết quả",
                text: "It is cheap and makes me feel relaxed."
              }
            ],
            modelAnswer:
              "I like <strong>short trips</strong> because I am quite <strong>busy on weekdays</strong>. For example, I often visit a <strong>quiet town</strong> near my home. It is cheap and makes me feel relaxed.",
            vocab: [
              {
                word: "short trips",
                ipa: "/ʃɔːrt trɪps/",
                pos: "n. phr.",
                meaning: "những chuyến đi ngắn ngày",
                example: "I like <strong>short trips</strong> on Saturday and Sunday."
              },
              {
                word: "busy on weekdays",
                ipa: "/ˈbɪzi ɒn ˈwiːkdeɪz/",
                pos: "adj. phr.",
                meaning: "bận rộn vào các ngày trong tuần",
                example: "I am quite <strong>busy on weekdays</strong> at school."
              },
              {
                word: "quiet town",
                ipa: "/ˈkwaɪət taʊn/",
                pos: "n. phr.",
                meaning: "thị trấn yên tĩnh",
                example: "For example, I often visit a <strong>quiet town</strong> near my home."
              },
              {
                word: "beach trip",
                ipa: "/biːtʃ trɪp/",
                pos: "n. phr.",
                meaning: "chuyến đi biển",
                example: "A <strong>beach trip</strong> is great in hot weather."
              },
              {
                word: "mountain trip",
                ipa: "/ˈmaʊntɪn trɪp/",
                pos: "n. phr.",
                meaning: "chuyến đi lên núi",
                example: "I also like a <strong>mountain trip</strong> for cool air."
              },
              {
                word: "food tour",
                ipa: "/fuːd tʊr/",
                pos: "n. phr.",
                meaning: "chuyến đi khám phá ẩm thực",
                example: "My friends love doing a local <strong>food tour</strong>."
              },
              {
                word: "family trip",
                ipa: "/ˈfæməli trɪp/",
                pos: "n. phr.",
                meaning: "chuyến du lịch gia đình",
                example: "We go on a <strong>family trip</strong> once a year."
              },
              {
                word: "cheap and easy",
                ipa: "/tʃiːp ænd ˈiːzi/",
                pos: "adj. phr.",
                meaning: "rẻ và dễ chuẩn bị",
                example: "Going near home is <strong>cheap and easy</strong>."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A + R (Mở đầu Dạng 3 - I usually go for...)",
                text: "I usually go for short weekend trips because my schedule is quite busy."
              },
              {
                label: "E (Ví dụ + Mệnh đề quan hệ where)",
                text: "Thăm thị trấn yên bình (peaceful town) nơi có thể uống cà phê và chụp ảnh."
              },
              {
                label: "Cảm xúc (Cụm Band 6.5 tự nhiên)",
                text: "Chốt bằng 'affordable' và 'calm and recharged'."
              }
            ],
            modelAnswer:
              "<strong>I usually go for</strong> <strong>short weekend trips</strong> because my schedule is quite busy. For example, I love visiting a <strong>peaceful town</strong> where I can drink coffee and take photos. They are <strong>affordable</strong> and leave me feeling <strong>calm and recharged</strong>.",
            vocab: [
              {
                word: "usually go for",
                ipa: "/ˈjuːʒuəli ɡoʊ fɔːr/",
                pos: "v. phr.",
                meaning: "thường hay chọn",
                example: "<strong>I usually go for</strong> short weekend trips."
              },
              {
                word: "short weekend trips",
                ipa: "/ʃɔːrt ˈwiːkend trɪps/",
                pos: "n. phr.",
                meaning: "những chuyến đi ngắn cuối tuần",
                example: "I enjoy <strong>short weekend trips</strong> with close friends."
              },
              {
                word: "peaceful town",
                ipa: "/ˈpiːsfl taʊn/",
                pos: "n. phr.",
                meaning: "thị trấn yên bình",
                example: "I love visiting a <strong>peaceful town</strong> near the city."
              },
              {
                word: "calm and recharged",
                ipa: "/kɑːm ænd ˌriːˈtʃɑːrdʒd/",
                pos: "adj. phr.",
                meaning: "bình yên và tràn đầy năng lượng trở lại",
                example: "Short trips leave me feeling <strong>calm and recharged</strong>."
              },
              {
                word: "affordable",
                ipa: "/əˈfɔːrdəbl/",
                pos: "adj.",
                meaning: "giá cả phải chăng",
                example: "Weekend getaways are very <strong>affordable</strong> for students."
              },
              {
                word: "day trip",
                ipa: "/deɪ trɪp/",
                pos: "n. phr.",
                meaning: "chuyến đi trong ngày",
                example: "Sometimes a <strong>day trip</strong> is enough to relax."
              },
              {
                word: "cultural trip",
                ipa: "/ˈkʌltʃərəl trɪp/",
                pos: "n. phr.",
                meaning: "chuyến đi tìm hiểu văn hóa",
                example: "Visiting old museums makes a nice <strong>cultural trip</strong>."
              },
              {
                word: "get back to nature",
                ipa: "/ɡet bæk tuː ˈneɪtʃər/",
                pos: "v. phr.",
                meaning: "hòa mình về với thiên nhiên",
                example: "I go camping to <strong>get back to nature</strong>."
              }
            ]
          }
        }
      }
    ]
  },

  // ==========================================================================
  // ĐỀ 03: TRAVEL PLANS
  // ==========================================================================
  {
    id: "topic-travel-plans",
    number: "03",
    title: "Travel plans",
    titleVi: "Kế hoạch du lịch & Điểm đến yêu thích",
    description:
      "Luyện 3 câu hỏi về kế hoạch đi du lịch trong tháng tới, địa điểm bạn mong muốn ghé thăm nhất và cách chuẩn bị hành lý.",
    questionsCount: 3,
    questions: [
      {
        id: "plans_q1",
        num: 1,
        prompt: "Do you have any plans for a trip next month?",
        analysis: {
          questionType: "Câu hỏi kế hoạch tháng tới ('Do you have any plans... next month?'). Áp dụng công thức A-R-E kết hợp tương lai.",
          tense: "Hiện tại đơn nói lý do + Tương lai ('will', 'I'm planning to').",
          length: "3 câu ngắn gọn (~32–36 từ), dễ nhớ và dễ phát âm."
        },
        pitfalls: [
          "Chỉ nói 'No' mà không nêu lý do và kế hoạch bù sau khi rảnh.",
          "Dùng 'stay at home' thì được, hoặc 'stay home' (tuyệt đối không nói 'go to home').",
          "Quên dấu hiệu thì tương lai cho câu hỏi về tháng tới."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + R (Trả lời + Lý do)",
                text: "Chưa có vì có bài thi cuối kỳ: Not yet, because I have my final exams next month."
              },
              {
                label: "E (Ví dụ việc phải làm - For example)",
                text: "Ở nhà ôn bài mỗi ngày: For example, I need to stay home and study hard every day."
              },
              {
                label: "Dự định tương lai (If + will)",
                text: "Nếu xong sớm sẽ đi chơi ngắn ngày: If I finish early, I will go on a short trip."
              }
            ],
            modelAnswer:
              "Not yet, because I have my <strong>final exams</strong> next month. For example, I need to <strong>stay home</strong> and study hard every day. If I finish early, I will <strong>go on a short trip</strong>.",
            vocab: [
              {
                word: "final exams",
                ipa: "/ˈfaɪnl ɪɡˈzæmz/",
                pos: "n. phr.",
                meaning: "các bài thi cuối kỳ",
                example: "I have my <strong>final exams</strong> next month."
              },
              {
                word: "stay home",
                ipa: "/steɪ hoʊm/",
                pos: "v. phr.",
                meaning: "ở nhà (không dùng 'to home')",
                example: "I need to <strong>stay home</strong> and study hard."
              },
              {
                word: "go on a short trip",
                ipa: "/ɡoʊ ɒn ə ʃɔːrt trɪp/",
                pos: "v. phr.",
                meaning: "đi một chuyến du lịch ngắn",
                example: "If I finish early, I will <strong>go on a short trip</strong>."
              },
              {
                word: "next month",
                ipa: "/nekst mʌnθ/",
                pos: "n. phr.",
                meaning: "tháng tới",
                example: "I am quite busy <strong>next month</strong>."
              },
              {
                word: "not sure yet",
                ipa: "/nɒt ʃʊr jet/",
                pos: "phr.",
                meaning: "vẫn chưa chắc chắn",
                example: "I am <strong>not sure yet</strong> about my weekend plan."
              },
              {
                word: "have free time",
                ipa: "/hæv friː taɪm/",
                pos: "v. phr.",
                meaning: "có thời gian rảnh",
                example: "When I <strong>have free time</strong>, I will visit Vung Tau."
              },
              {
                word: "busy with work",
                ipa: "/ˈbɪzi wɪð wɜːrk/",
                pos: "adj. phr.",
                meaning: "bận rộn với công việc",
                example: "My parents are very <strong>busy with work</strong>."
              },
              {
                word: "travel by bus",
                ipa: "/ˈtrævl baɪ bʌs/",
                pos: "v. phr.",
                meaning: "đi du lịch bằng xe buýt/xe khách",
                example: "If I go, I will <strong>travel by bus</strong>."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A + R (Mở đầu tự nhiên - to be honest)",
                text: "Not really, to be honest, because I have some important projects next month."
              },
              {
                label: "Dự định tương lai (I'm planning to...)",
                text: "Sau khi xong hết việc, dự định đi Đà Lạt với bạn thân."
              },
              {
                label: "Kết quả / Cảm xúc (recharge)",
                text: "Nghỉ ngơi một chút sẽ giúp nạp lại năng lượng."
              }
            ],
            modelAnswer:
              "<strong>Not really, to be honest,</strong> because I have some <strong>important projects</strong> next month. However, once everything is done, <strong>I'm planning to</strong> visit Da Lat with <strong>close friends</strong>. Taking a break then will help me <strong>recharge</strong>.",
            vocab: [
              {
                word: "important projects",
                ipa: "/ɪmˈpɔːrtnt ˈprɒdʒekts/",
                pos: "n. phr.",
                meaning: "các dự án quan trọng",
                example: "I have some <strong>important projects</strong> next month."
              },
              {
                word: "close friends",
                ipa: "/kloʊs frendz/",
                pos: "n. phr.",
                meaning: "những người bạn thân",
                example: "I am planning to visit Da Lat with <strong>close friends</strong>."
              },
              {
                word: "recharge",
                ipa: "/ˌriːˈtʃɑːrdʒ/",
                pos: "v.",
                meaning: "nạp lại năng lượng",
                example: "Taking a short break will help me <strong>recharge</strong>."
              },
              {
                word: "finish a project",
                ipa: "/ˈfɪnɪʃ ə ˈprɒdʒekt/",
                pos: "v. phr.",
                meaning: "hoàn thành một dự án",
                example: "I have to <strong>finish a project</strong> before going away."
              },
              {
                word: "spontaneous trip",
                ipa: "/spɒnˈteɪniəs trɪp/",
                pos: "n. phr.",
                meaning: "chuyến đi ngẫu hứng không hẹn trước",
                example: "I might take a <strong>spontaneous trip</strong> if I have time."
              },
              {
                word: "check my schedule",
                ipa: "/tʃek maɪ ˈskedʒuːl/",
                pos: "v. phr.",
                meaning: "kiểm tra lại lịch trình",
                example: "I need to <strong>check my schedule</strong> first."
              },
              {
                word: "take a few days off",
                ipa: "/teɪk ə fjuː deɪz ɒf/",
                pos: "v. phr.",
                meaning: "xin nghỉ vài ngày",
                example: "Next month I hope to <strong>take a few days off</strong>."
              },
              {
                word: "look forward to",
                ipa: "/lʊk ˈfɔːrwərd tuː/",
                pos: "phr. v.",
                meaning: "mong chờ (+ V-ing)",
                example: "I really <strong>look forward to</strong> visiting Da Lat."
              }
            ]
          }
        }
      },
      {
        id: "plans_q2",
        num: 2,
        prompt: "Where would you like to go?",
        analysis: {
          questionType: "Câu hỏi địa điểm mong muốn ('Where would you like to go?'). Áp dụng mẫu Dạng 1 'My go-to destination is...' hoặc 'I would like to visit...' + A-R-E.",
          tense: "'I would like to...' / 'I would love to...' + Hiện tại đơn miêu tả.",
          length: "3 câu ngắn gọn (~33–39 từ)."
        },
        pitfalls: [
          "Dùng thừa giới từ 'to' sau 'visit' (sai: 'visit to Da Lat'; đúng: 'visit Da Lat').",
          "Nói 'I would like visit' mà quên 'to' trước động từ nguyên mẫu.",
          "Quên miêu tả điểm nổi bật (thời tiết, hoạt động) và cảm xúc."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + R (Địa điểm + Lý do)",
                text: "I would like to visit Da Lat because the weather is cool and nice."
              },
              {
                label: "E (Ví dụ hoạt động - For example)",
                text: "For example, I want to see the flowers and sit in a nice cafe."
              },
              {
                label: "Cảm xúc (Chốt câu)",
                text: "It makes me feel peaceful."
              }
            ],
            modelAnswer:
              "I <strong>would like to visit</strong> Da Lat because the weather is <strong>cool and nice</strong>. For example, I want to see the flowers and sit in a nice cafe. It makes me <strong>feel peaceful</strong>.",
            vocab: [
              {
                word: "would like to visit",
                ipa: "/wʊd laɪk tuː ˈvɪzɪt/",
                pos: "v. phr.",
                meaning: "muốn đi thăm (không có 'to' sau visit)",
                example: "I <strong>would like to visit</strong> Da Lat this year."
              },
              {
                word: "cool and nice",
                ipa: "/kuːl ænd naɪs/",
                pos: "adj. phr.",
                meaning: "mát mẻ và dễ chịu",
                example: "The weather in Da Lat is <strong>cool and nice</strong>."
              },
              {
                word: "feel peaceful",
                ipa: "/fiːl ˈpiːsfl/",
                pos: "v. phr.",
                meaning: "cảm thấy yên bình",
                example: "Sitting in a nice cafe makes me <strong>feel peaceful</strong>."
              },
              {
                word: "fresh air",
                ipa: "/freʃ er/",
                pos: "n. phr.",
                meaning: "không khí trong lành",
                example: "I love the <strong>fresh air</strong> in the mountains."
              },
              {
                word: "flower gardens",
                ipa: "/ˈflaʊər ˈɡɑːrdnz/",
                pos: "n. phr.",
                meaning: "những vườn hoa",
                example: "Tourists take many photos in <strong>flower gardens</strong>."
              },
              {
                word: "beautiful beaches",
                ipa: "/ˈbjuːtɪfl ˈbiːtʃɪz/",
                pos: "n. phr.",
                meaning: "những bãi biển đẹp",
                example: "Phu Quoc has very <strong>beautiful beaches</strong>."
              },
              {
                word: "clean streets",
                ipa: "/kliːn striːts/",
                pos: "n. phr.",
                meaning: "những con đường sạch đẹp",
                example: "That city is famous for its <strong>clean streets</strong>."
              },
              {
                word: "tasty food",
                ipa: "/ˈteɪsti fuːd/",
                pos: "n. phr.",
                meaning: "đồ ăn ngon",
                example: "I also want to enjoy <strong>tasty food</strong> at night."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A + R (Mở đầu Dạng 1 - My go-to destination is...)",
                text: "My go-to destination is Da Lat because its pace of life is slow and peaceful."
              },
              {
                label: "E (Ví dụ + Mệnh đề quan hệ , which helps...)",
                text: "Uống cà phê nóng ở đó giúp đầu óc thư thái (clear my mind)."
              },
              {
                label: "Chốt cảm xúc (ideal place + unwind)",
                text: "Thật sự là nơi lý tưởng để thư giãn."
              }
            ],
            modelAnswer:
              "My <strong>go-to</strong> <strong>destination</strong> is Da Lat because its <strong>pace of life</strong> is slow and peaceful. For example, I would love to drink hot coffee there, <strong>which helps me clear my mind</strong>. It is truly an <strong>ideal place</strong> to unwind.",
            vocab: [
              {
                word: "go-to",
                ipa: "/ˈɡoʊ tuː/",
                pos: "adj.",
                meaning: "lựa chọn yêu thích hàng đầu",
                example: "My <strong>go-to</strong> destination is always Da Lat."
              },
              {
                word: "destination",
                ipa: "/ˌdestɪˈneɪʃn/",
                pos: "n.",
                meaning: "điểm đến du lịch",
                example: "Da Lat is a popular <strong>destination</strong> in Vietnam."
              },
              {
                word: "pace of life",
                ipa: "/peɪs əv laɪf/",
                pos: "n. phr.",
                meaning: "nhịp sống",
                example: "Its <strong>pace of life</strong> is slow and relaxing."
              },
              {
                word: "ideal place",
                ipa: "/aɪˈdiːəl pleɪs/",
                pos: "n. phr.",
                meaning: "nơi lý tưởng",
                example: "Da Lat is an <strong>ideal place</strong> to unwind."
              },
              {
                word: "get away from",
                ipa: "/ɡet əˈweɪ frɒm/",
                pos: "phr. v.",
                meaning: "tạm rời xa (ồn ào, khói bụi)",
                example: "I go there to <strong>get away from</strong> city noise."
              },
              {
                word: "cool climate",
                ipa: "/kuːl ˈklaɪmət/",
                pos: "n. phr.",
                meaning: "khí hậu mát mẻ",
                example: "Its <strong>cool climate</strong> is great all year round."
              },
              {
                word: "scenic views",
                ipa: "/ˈsiːnɪk vjuːz/",
                pos: "n. phr.",
                meaning: "phong cảnh hữu tình",
                example: "The hills offer amazing <strong>scenic views</strong>."
              },
              {
                word: "breathtaking scenery",
                ipa: "/ˈbreθteɪkɪŋ ˈsiːnəri/",
                pos: "n. phr.",
                meaning: "cảnh đẹp ngoạn mục",
                example: "Ha Long Bay has <strong>breathtaking scenery</strong>."
              }
            ]
          }
        }
      },
      {
        id: "plans_q3",
        num: 3,
        prompt: "What do you usually prepare before going on a trip?",
        analysis: {
          questionType: "Câu hỏi thói quen chuẩn bị ('What do you usually prepare...'). Áp dụng công thức Dạng 2 + A-R-E.",
          tense: "Hiện tại đơn ('I usually...' hoặc 'Actually, I tend to...').",
          length: "3 câu ngắn gọn (~34–36 từ), dễ thuộc các cụm đồ dùng."
        },
        pitfalls: [
          "Đếm sai danh từ không đếm được 'money' và 'luggage' (không thêm 'a' hay '-s').",
          "Quên 'to' sau 'want' ('want to forget').",
          "Đọc nhầm từ 'clothes' thành 'close'."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + R (Thói quen + Lý do)",
                text: "I usually pack my clothes early because I do not want to forget anything."
              },
              {
                label: "E (Ví dụ đồ dùng - For example)",
                text: "For example, I bring my ID card, money, and a phone charger."
              },
              {
                label: "Cảm xúc (Chốt câu)",
                text: "It makes me feel safe."
              }
            ],
            modelAnswer:
              "I usually <strong>pack my clothes</strong> early because I do not want to forget anything. For example, I bring my <strong>ID card</strong>, money, and a <strong>phone charger</strong>. It makes me feel safe.",
            vocab: [
              {
                word: "pack my clothes",
                ipa: "/pæk maɪ kloʊðz/",
                pos: "v. phr.",
                meaning: "xếp quần áo vào hành lý",
                example: "I usually <strong>pack my clothes</strong> the night before."
              },
              {
                word: "ID card",
                ipa: "/ˌaɪˈdiː kɑːrd/",
                pos: "n. phr.",
                meaning: "thẻ căn cước / giấy tờ tùy thân",
                example: "I always bring my <strong>ID card</strong> and phone charger."
              },
              {
                word: "phone charger",
                ipa: "/foʊn ˈtʃɑːrdʒər/",
                pos: "n. phr.",
                meaning: "cục sạc điện thoại",
                example: "Do not forget your <strong>phone charger</strong> before a trip."
              },
              {
                word: "cash and bank card",
                ipa: "/kæʃ ænd bæŋk kɑːrd/",
                pos: "n. phr.",
                meaning: "tiền mặt và thẻ ngân hàng",
                example: "I carry both <strong>cash and a bank card</strong>."
              },
              {
                word: "bus ticket",
                ipa: "/bʌs ˈtɪkɪt/",
                pos: "n. phr.",
                meaning: "vé xe khách",
                example: "I check my <strong>bus ticket</strong> on my phone."
              },
              {
                word: "raincoat",
                ipa: "/ˈreɪnkoʊt/",
                pos: "n.",
                meaning: "áo mưa",
                example: "I bring a light <strong>raincoat</strong> in my backpack."
              },
              {
                word: "sunglasses",
                ipa: "/ˈsʌnɡlæsɪz/",
                pos: "n.",
                meaning: "kính râm",
                example: "Do not forget <strong>sunglasses</strong> on sunny trips."
              },
              {
                word: "small backpack",
                ipa: "/smɔːl ˈbækpæk/",
                pos: "n. phr.",
                meaning: "ba lô nhỏ gọn",
                example: "I put my things in a <strong>small backpack</strong>."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A + R (Mở đầu tự nhiên - Actually, I tend to...)",
                text: "Đặt phòng khách sạn trước (book in advance) vì giá đặt sát ngày khá cao."
              },
              {
                label: "E (Ví dụ - For example)",
                text: "Mang quần áo nhẹ và đồ thiết yếu (essential items) để tránh hành lý nặng (heavy luggage)."
              },
              {
                label: "Kết quả / Cảm xúc",
                text: "Chuẩn bị sớm giúp mình thấy thoải mái suốt chuyến đi."
              }
            ],
            modelAnswer:
              "<strong>Actually, I tend to</strong> book my hotel <strong>in advance</strong> because last-minute prices are quite high. For example, I also pack light clothes and <strong>essential items</strong> like sunscreen to avoid <strong>heavy luggage</strong>. Preparing early keeps me comfortable.",
            vocab: [
              {
                word: "in advance",
                ipa: "/ɪn ədˈvæns/",
                pos: "adv. phr.",
                meaning: "trước (về thời gian)",
                example: "I tend to book my hotel <strong>in advance</strong>."
              },
              {
                word: "essential items",
                ipa: "/ɪˈsenʃl ˈaɪtəmz/",
                pos: "n. phr.",
                meaning: "các món đồ thiết yếu",
                example: "I pack light clothes and <strong>essential items</strong> like sunscreen."
              },
              {
                word: "heavy luggage",
                ipa: "/ˈhevi ˈlʌɡɪdʒ/",
                pos: "n. phr.",
                meaning: "hành lý nặng (luggage không đếm được)",
                example: "Packing smartly helps me avoid <strong>heavy luggage</strong>."
              },
              {
                word: "book accommodation",
                ipa: "/bʊk əˌkɒməˈdeɪʃn/",
                pos: "v. phr.",
                meaning: "đặt chỗ ở / khách sạn",
                example: "It is safer to <strong>book accommodation</strong> early."
              },
              {
                word: "travel itinerary",
                ipa: "/ˈtrævl aɪˈtɪnəreri/",
                pos: "n. phr.",
                meaning: "lịch trình chuyến đi",
                example: "I write down a simple <strong>travel itinerary</strong>."
              },
              {
                word: "pack light",
                ipa: "/pæk laɪt/",
                pos: "v. phr.",
                meaning: "đóng gói hành lý gọn nhẹ",
                example: "I prefer to <strong>pack light</strong> so moving is easier."
              },
              {
                word: "first-aid kit",
                ipa: "/fɜːrst eɪd kɪt/",
                pos: "n. phr.",
                meaning: "bộ dụng cụ sơ cứu nhỏ",
                example: "A small <strong>first-aid kit</strong> is useful for long trips."
              },
              {
                word: "check travel reviews",
                ipa: "/tʃek ˈtrævl rɪˈvjuːz/",
                pos: "v. phr.",
                meaning: "xem đánh giá du lịch",
                example: "I always <strong>check travel reviews</strong> before booking."
              }
            ]
          }
        }
      }
    ]
  },

  // ==========================================================================
  // ĐỀ 04: THE SEASONS IN YOUR COUNTRY
  // ==========================================================================
  {
    id: "topic-seasons",
    number: "04",
    title: "The seasons in your country",
    titleVi: "Các mùa trong năm & Thời tiết địa phương",
    description:
      "Luyện 3 câu hỏi về các mùa ở khu vực bạn sống, mùa bạn yêu thích nhất và thời điểm đẹp nhất cho du khách ghé thăm.",
    questionsCount: 3,
    questions: [
      {
        id: "seasons_q1",
        num: 1,
        prompt: "How many seasons are there in your country?",
        analysis: {
          questionType: "Câu hỏi mô tả số lượng ('How many seasons are there...'). Áp dụng 'There are...' + A-R-E (Answer → Example → Result).",
          tense: "Hiện tại đơn.",
          length: "3 câu ngắn gọn (~33–38 từ), mô tả rõ 2 mùa và ảnh hưởng thực tế."
        },
        pitfalls: [
          "Nói 'Have two seasons' hoặc 'There is two seasons' (đúng: 'There are two main seasons').",
          "Quên '-s' trong 'two seasons' hoặc 'rains' khi đi với 'it'.",
          "Chỉ nêu tên mùa mà không miêu tả thời tiết mùa đó thế nào."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A (Trả lời thẳng - There are...)",
                text: "In my city, there are two main seasons: dry and rainy."
              },
              {
                label: "E (Ví dụ thời tiết 2 mùa - For example)",
                text: "For example, it is very sunny in the dry months, and it rains a lot in the rainy months."
              },
              {
                label: "Kết quả thực tế",
                text: "Wet streets make riding hard."
              }
            ],
            modelAnswer:
              "In my city, there are <strong>two main seasons</strong>: dry and rainy. For example, it is very sunny in the <strong>dry months</strong>, and it <strong>rains a lot</strong> in the rainy months. Wet streets make riding hard.",
            vocab: [
              {
                word: "two main seasons",
                ipa: "/tuː meɪn ˈsiːznz/",
                pos: "n. phr.",
                meaning: "hai mùa chính",
                example: "In my city, there are <strong>two main seasons</strong>: dry and rainy."
              },
              {
                word: "dry months",
                ipa: "/draɪ mʌnθs/",
                pos: "n. phr.",
                meaning: "những tháng mùa khô",
                example: "It is very sunny in the <strong>dry months</strong>."
              },
              {
                word: "rains a lot",
                ipa: "/reɪnz ə lɒt/",
                pos: "v. phr.",
                meaning: "mưa rất nhiều",
                example: "It <strong>rains a lot</strong> in the rainy months."
              },
              {
                word: "four seasons",
                ipa: "/fɔːr ˈsiːznz/",
                pos: "n. phr.",
                meaning: "bốn mùa (ở miền Bắc)",
                example: "Northern Vietnam has <strong>four seasons</strong> in a year."
              },
              {
                word: "spring",
                ipa: "/sprɪŋ/",
                pos: "n.",
                meaning: "mùa xuân",
                example: "Flowers bloom everywhere in <strong>spring</strong>."
              },
              {
                word: "summer",
                ipa: "/ˈsʌmər/",
                pos: "n.",
                meaning: "mùa hè",
                example: "<strong>Summer</strong> is quite hot and sunny."
              },
              {
                word: "autumn",
                ipa: "/ˈɔːtəm/",
                pos: "n.",
                meaning: "mùa thu",
                example: "<strong>Autumn</strong> feels cool and nice."
              },
              {
                word: "winter",
                ipa: "/ˈwɪntər/",
                pos: "n.",
                meaning: "mùa đông",
                example: "<strong>Winter</strong> is cold in the north."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A (Mở đầu linh hoạt - It depends on the region)",
                text: "Tùy vùng miền (honestly), nhưng ở miền Nam nơi mình sống có 2 mùa chính."
              },
              {
                label: "E (Ví dụ miêu tả - For example)",
                text: "Mùa khô thì nóng và oi bức (hot and humid), còn mùa mưa có mưa lớn."
              },
              {
                label: "Kết quả thực tế",
                text: "Việc đi lại trên đường (traveling on the roads) khá bất tiện (inconvenient)."
              }
            ],
            modelAnswer:
              "It <strong>depends on the region</strong>, honestly. In southern Vietnam where I live, there are two main seasons: dry and rainy. For example, dry days feel <strong>hot and humid</strong>, while heavy rain makes <strong>traveling on the roads</strong> quite <strong>inconvenient</strong>.",
            vocab: [
              {
                word: "depends on the region",
                ipa: "/dɪˈpendz ɒn ðə ˈriːdʒən/",
                pos: "v. phr.",
                meaning: "tùy thuộc vào từng vùng",
                example: "It <strong>depends on the region</strong>, honestly."
              },
              {
                word: "hot and humid",
                ipa: "/hɒt ænd ˈhjuːmɪd/",
                pos: "adj. phr.",
                meaning: "nóng và ẩm/oi bức",
                example: "Dry days often feel <strong>hot and humid</strong>."
              },
              {
                word: "traveling on the roads",
                ipa: "/ˈtrævəlɪŋ ɒn ðə roʊdz/",
                pos: "n. phr.",
                meaning: "việc đi lại trên đường",
                example: "Heavy rain makes <strong>traveling on the roads</strong> difficult."
              },
              {
                word: "inconvenient",
                ipa: "/ˌɪnkənˈviːniənt/",
                pos: "adj.",
                meaning: "bất tiện",
                example: "Wet streets are quite <strong>inconvenient</strong> for riders."
              },
              {
                word: "tropical climate",
                ipa: "/ˈtrɒpɪkl ˈklaɪmət/",
                pos: "n. phr.",
                meaning: "khí hậu nhiệt đới",
                example: "My country has a warm <strong>tropical climate</strong>."
              },
              {
                word: "northern region",
                ipa: "/ˈnɔːrðərn ˈriːdʒən/",
                pos: "n. phr.",
                meaning: "khu vực miền Bắc",
                example: "The <strong>northern region</strong> experiences four distinct seasons."
              },
              {
                word: "heavy downpours",
                ipa: "/ˈhevi ˈdaʊnpɔːrz/",
                pos: "n. phr.",
                meaning: "những trận mưa như trút nước",
                example: "We often get <strong>heavy downpours</strong> in August."
              },
              {
                word: "mild temperature",
                ipa: "/maɪld ˈtemprətʃər/",
                pos: "n. phr.",
                meaning: "nhiệt độ ôn hòa, dễ chịu",
                example: "December brings a <strong>mild temperature</strong> at night."
              }
            ]
          }
        }
      },
      {
        id: "seasons_q2",
        num: 2,
        prompt: "What is your favorite season?",
        analysis: {
          questionType: "Câu hỏi sở thích mùa yêu thích (Dạng 1: 'What is your favorite...'). Áp dụng mẫu 'My favorite season is...' (Band 5.0) / 'Honestly, my go-to season is...' (Band 6.5) + A-R-E.",
          tense: "Hiện tại đơn.",
          length: "3 câu ngắn gọn (~33–37 từ)."
        },
        pitfalls: [
          "Quên đưa ví dụ cụ thể mình thường làm gì vào mùa đó.",
          "Quên dùng mạo từ 'a' trong cụm 'go for a walk'.",
          "Lặp lại từ 'very good, very nice' thay vì nói cảm xúc cụ thể hơn."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + R (Mùa yêu thích + Lý do)",
                text: "My favorite season is the dry season because the sky is bright and clean."
              },
              {
                label: "E (Ví dụ hoạt động - For example)",
                text: "For example, I can easily go for a walk in the park with friends."
              },
              {
                label: "Cảm xúc (Chốt câu)",
                text: "It makes me feel happy."
              }
            ],
            modelAnswer:
              "My <strong>favorite season</strong> is the dry season because the sky is bright and clean. For example, I can easily <strong>go for a walk</strong> in the park with friends. It makes me <strong>feel happy</strong>.",
            vocab: [
              {
                word: "favorite season",
                ipa: "/ˈfeɪvərɪt ˈsiːzn/",
                pos: "n. phr.",
                meaning: "mùa yêu thích nhất",
                example: "My <strong>favorite season</strong> is the dry season."
              },
              {
                word: "go for a walk",
                ipa: "/ɡoʊ fɔːr ə wɔːk/",
                pos: "v. phr.",
                meaning: "đi dạo bộ",
                example: "I can easily <strong>go for a walk</strong> in the park."
              },
              {
                word: "feel happy",
                ipa: "/fiːl ˈhæpi/",
                pos: "v. phr.",
                meaning: "cảm thấy vui vẻ",
                example: "Walking with friends makes me <strong>feel happy</strong>."
              },
              {
                word: "cool breeze",
                ipa: "/kuːl briːz/",
                pos: "n. phr.",
                meaning: "làn gió mát",
                example: "I enjoy the <strong>cool breeze</strong> in the evening."
              },
              {
                word: "wear nice clothes",
                ipa: "/wer naɪs kloʊðz/",
                pos: "v. phr.",
                meaning: "mặc quần áo đẹp",
                example: "In cool weather, I can <strong>wear nice clothes</strong>."
              },
              {
                word: "play sports",
                ipa: "/pleɪ spɔːrts/",
                pos: "v. phr.",
                meaning: "chơi thể thao",
                example: "My friends and I <strong>play sports</strong> on Sunday."
              },
              {
                word: "bright sunshine",
                ipa: "/braɪt ˈsʌnʃaɪn/",
                pos: "n. phr.",
                meaning: "ánh nắng tươi sáng",
                example: "I love the <strong>bright sunshine</strong> in the morning."
              },
              {
                word: "sleep well",
                ipa: "/sliːp wel/",
                pos: "v. phr.",
                meaning: "ngủ ngon giấc",
                example: "When it is cool at night, I <strong>sleep well</strong>."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A + R (Mở đầu Dạng 1 - Honestly, my go-to...)",
                text: "Honestly, my go-to season is the dry season because the air is very pleasant."
              },
              {
                label: "E (Ví dụ - For example)",
                text: "Tụ tập bạn bè (hang out with my friends) ngoài trời mà không lo mưa."
              },
              {
                label: "Cảm xúc (calm and recharged)",
                text: "Chốt cảm giác thư thái, nạp năng lượng."
              }
            ],
            modelAnswer:
              "<strong>Honestly, my go-to</strong> season is the dry season because the air is very <strong>pleasant</strong>. For example, I can <strong>hang out with my friends</strong> outdoors without worrying about rain. It leaves me feeling <strong>calm and recharged</strong>.",
            vocab: [
              {
                word: "pleasant",
                ipa: "/ˈpleznt/",
                pos: "adj.",
                meaning: "dễ chịu, ôn hòa",
                example: "The air in the dry season is very <strong>pleasant</strong>."
              },
              {
                word: "hang out with my friends",
                ipa: "/hæŋ aʊt wɪð maɪ frendz/",
                pos: "v. phr.",
                meaning: "đi chơi cùng bạn bè",
                example: "I can <strong>hang out with my friends</strong> outdoors."
              },
              {
                word: "calm and recharged",
                ipa: "/kɑːm ænd ˌriːˈtʃɑːrdʒd/",
                pos: "adj. phr.",
                meaning: "bình yên và tràn đầy năng lượng",
                example: "It leaves me feeling <strong>calm and recharged</strong>."
              },
              {
                word: "refreshing air",
                ipa: "/rɪˈfreʃɪŋ er/",
                pos: "n. phr.",
                meaning: "bầu không khí sảng khoái",
                example: "Early morning walks offer <strong>refreshing air</strong>."
              },
              {
                word: "rarely rains",
                ipa: "/ˈrerli reɪnz/",
                pos: "v. phr.",
                meaning: "hiếm khi mưa",
                example: "It <strong>rarely rains</strong> from December to March."
              },
              {
                word: "outdoor dining",
                ipa: "/ˈaʊtdɔːr ˈdaɪnɪŋ/",
                pos: "n. phr.",
                meaning: "ăn uống ngoài trời",
                example: "Dry evenings are great for <strong>outdoor dining</strong>."
              },
              {
                word: "mild weather",
                ipa: "/maɪld ˈweðər/",
                pos: "n. phr.",
                meaning: "thời tiết ôn hòa, dịu nhẹ",
                example: "Everyone enjoys <strong>mild weather</strong> after summer."
              },
              {
                word: "enjoyable atmosphere",
                ipa: "/ɪnˈdʒɔɪəbl ˈætməsfɪr/",
                pos: "n. phr.",
                meaning: "không khí dễ chịu, vui vẻ",
                example: "The city has a very <strong>enjoyable atmosphere</strong> then."
              }
            ]
          }
        }
      },
      {
        id: "seasons_q3",
        num: 3,
        prompt: "What is the best season to visit your country?",
        analysis: {
          questionType: "Câu hỏi gợi ý thời điểm du lịch ('What is the best season to visit...'). Áp dụng A-R-E (Answer + Reason → Example → Feeling/Result).",
          tense: "Hiện tại đơn.",
          length: "3 câu ngắn gọn (~34–38 từ), nêu lý do ít mưa và ví dụ hoạt động của du khách."
        },
        pitfalls: [
          "Dùng nhầm 'fewer rain' thay vì đúng lượng từ 'less rain' (vì rain không đếm được).",
          "Quên nhắc tới trải nghiệm của du khách ('visitors', 'tourists').",
          "Dùng 'in the beach' thay vì 'on the beach' hoặc 'go to the beach'."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + R (Mùa đẹp nhất + Lý do)",
                text: "The dry season is the best time because it is sunny and there is less rain."
              },
              {
                label: "E (Ví dụ cho du khách - For example)",
                text: "For example, visitors can go to the beach and eat street food."
              },
              {
                label: "Cảm xúc / Kết quả",
                text: "Every trip feels easy and fun."
              }
            ],
            modelAnswer:
              "<strong>The dry season</strong> is the best time because it is sunny and there is <strong>less rain</strong>. For example, visitors can <strong>go to the beach</strong> and eat street food. Every trip feels easy and fun.",
            vocab: [
              {
                word: "less rain",
                ipa: "/les reɪn/",
                pos: "n. phr.",
                meaning: "ít mưa hơn",
                example: "It is sunny and there is <strong>less rain</strong>."
              },
              {
                word: "go to the beach",
                ipa: "/ɡoʊ tuː ðə biːtʃ/",
                pos: "v. phr.",
                meaning: "đi biển",
                example: "Visitors can <strong>go to the beach</strong> and swim."
              },
              {
                word: "street food",
                ipa: "/striːt fuːd/",
                pos: "n. phr.",
                meaning: "ẩm thực đường phố",
                example: "They can eat delicious <strong>street food</strong>."
              },
              {
                word: "sunny weather",
                ipa: "/ˈsʌni ˈweðər/",
                pos: "n. phr.",
                meaning: "thời tiết nắng đẹp",
                example: "Tourists love <strong>sunny weather</strong> when visiting Vietnam."
              },
              {
                word: "swim in the sea",
                ipa: "/swɪm ɪn ðə siː/",
                pos: "v. phr.",
                meaning: "bơi lội ở biển",
                example: "Guests can <strong>swim in the sea</strong> every morning."
              },
              {
                word: "visit local markets",
                ipa: "/ˈvɪzɪt ˈloʊkl ˈmɑːrkɪts/",
                pos: "v. phr.",
                meaning: "thăm các khu chợ địa phương",
                example: "They like to <strong>visit local markets</strong> for souvenirs."
              },
              {
                word: "festivals",
                ipa: "/ˈfestɪvlz/",
                pos: "n.",
                meaning: "các lễ hội truyền thống",
                example: "Spring has many colorful <strong>festivals</strong>."
              },
              {
                word: "warm climate",
                ipa: "/wɔːrm ˈklaɪmət/",
                pos: "n. phr.",
                meaning: "khí hậu ấm áp",
                example: "Visitors come for the <strong>warm climate</strong> in winter."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A + R (Mở đầu tự nhiên - I'd say)",
                text: "I'd say the best time is the dry season because the weather is warm and pleasant."
              },
              {
                label: "E (Ví dụ + Mệnh đề quan hệ where)",
                text: "Tham gia hoạt động ngoài trời (outdoor activities) hoặc ghé chợ ăn hải sản (seafood)."
              },
              {
                label: "Kết quả (sudden showers)",
                text: "Không có những cơn mưa rào bất chợt nên việc ngắm cảnh rất thư giãn."
              }
            ],
            modelAnswer:
              "<strong>I'd say</strong> the best time is the dry season because the weather is warm and <strong>pleasant</strong>. For example, tourists can enjoy <strong>outdoor activities</strong> or visit markets where they can try fresh <strong>seafood</strong>. Without <strong>sudden showers</strong>, sightseeing feels relaxing.",
            vocab: [
              {
                word: "outdoor activities",
                ipa: "/ˈaʊtdɔːr ækˈtɪvətiz/",
                pos: "n. phr.",
                meaning: "các hoạt động ngoài trời",
                example: "Tourists can enjoy <strong>outdoor activities</strong> all day."
              },
              {
                word: "seafood",
                ipa: "/ˈsiːfuːd/",
                pos: "n.",
                meaning: "hải sản",
                example: "They visit markets where they can try fresh <strong>seafood</strong>."
              },
              {
                word: "sudden showers",
                ipa: "/ˈsʌdn ˈʃaʊərz/",
                pos: "n. phr.",
                meaning: "những cơn mưa rào bất chợt",
                example: "Without <strong>sudden showers</strong>, sightseeing feels relaxing."
              },
              {
                word: "ideal weather",
                ipa: "/aɪˈdiːəl ˈweðər/",
                pos: "n. phr.",
                meaning: "thời tiết lý tưởng",
                example: "Spring offers <strong>ideal weather</strong> for sightseeing."
              },
              {
                word: "water sports",
                ipa: "/ˈwɔːtər spɔːrts/",
                pos: "n. phr.",
                meaning: "các môn thể thao dưới nước",
                example: "Visitors can try fun <strong>water sports</strong> on the coast."
              },
              {
                word: "local specialties",
                ipa: "/ˈloʊkl ˈspeʃəltiz/",
                pos: "n. phr.",
                meaning: "đặc sản địa phương",
                example: "Don't miss tasting <strong>local specialties</strong> at night."
              },
              {
                word: "vibrant nightlife",
                ipa: "/ˈvaɪbrənt ˈnaɪtlaɪf/",
                pos: "n. phr.",
                meaning: "cuộc sống về đêm sôi động",
                example: "Big cities have a very <strong>vibrant nightlife</strong>."
              },
              {
                word: "crowded beaches",
                ipa: "/ˈkraʊdɪd ˈbiːtʃɪz/",
                pos: "n. phr.",
                meaning: "các bãi biển đông đúc",
                example: "Be ready for <strong>crowded beaches</strong> during holidays."
              }
            ]
          }
        }
      }
    ]
  },

  // ==========================================================================
  // ĐỀ 05: WEATHER
  // ==========================================================================
  {
    id: "topic-weather",
    number: "05",
    title: "Weather",
    titleVi: "Thời tiết & Ảnh hưởng đến tâm trạng, sinh hoạt",
    description:
      "Luyện 3 câu hỏi về thời tiết ở quê hương, kiểu thời tiết bạn thích nhất và tác động của thời tiết tới tâm trạng cũng như sinh hoạt hằng ngày.",
    questionsCount: 3,
    questions: [
      {
        id: "weather_q1",
        num: 1,
        prompt: "What is the weather like in your hometown?",
        analysis: {
          questionType: "Câu hỏi mô tả thời tiết ('What is the weather like...'). Áp dụng công thức A-R-E (Answer → Example → Feeling).",
          tense: "Hiện tại đơn ('The weather in my hometown is...' / 'Well, the weather...').",
          length: "3 câu ngắn gọn (~33–39 từ), dùng các tính từ thời tiết quen thuộc."
        },
        pitfalls: [
          "Dùng nhầm động từ 'like' trong 'What is the weather like?' thành 'The weather is like hot' (đúng: 'The weather is hot').",
          "Quên chủ ngữ 'it' khi miêu tả trời nóng/mưa (sai: 'Is sunny'; đúng: 'It is sunny').",
          "Không nối thêm chi tiết ví dụ giữa ban ngày và buổi tối hoặc giữa các mùa."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A (Trả lời thẳng đặc trưng thời tiết)",
                text: "The weather in my hometown is usually hot and sunny."
              },
              {
                label: "E (Ví dụ sáng/trưa và tối - For example)",
                text: "For example, it is very warm at noon, and it gets cooler in the evening."
              },
              {
                label: "Cảm xúc (Chốt câu)",
                text: "The cool air at night makes me feel good."
              }
            ],
            modelAnswer:
              "The weather in my hometown is usually <strong>hot and sunny</strong>. For example, it is very warm at noon, and it gets <strong>cooler in the evening</strong>. The cool air at night makes me <strong>feel good</strong>.",
            vocab: [
              {
                word: "hot and sunny",
                ipa: "/hɒt ænd ˈsʌni/",
                pos: "adj. phr.",
                meaning: "nóng và nhiều nắng",
                example: "The weather in my hometown is usually <strong>hot and sunny</strong>."
              },
              {
                word: "cooler in the evening",
                ipa: "/ˈkuːlər ɪn ði ˈiːvnɪŋ/",
                pos: "phr.",
                meaning: "mát mẻ hơn vào buổi tối",
                example: "It is warm at noon, and it gets <strong>cooler in the evening</strong>."
              },
              {
                word: "feel good",
                ipa: "/fiːl ɡʊd/",
                pos: "v. phr.",
                meaning: "cảm thấy dễ chịu, thoải mái",
                example: "The cool air at night makes me <strong>feel good</strong>."
              },
              {
                word: "warm at noon",
                ipa: "/wɔːrm æt nuːn/",
                pos: "phr.",
                meaning: "ấm / nóng vào buổi trưa",
                example: "It is quite <strong>warm at noon</strong> in summer."
              },
              {
                word: "windy",
                ipa: "/ˈwɪndi/",
                pos: "adj.",
                meaning: "có nhiều gió",
                example: "By the river, it is often <strong>windy</strong>."
              },
              {
                word: "cloudy",
                ipa: "/ˈklaʊdi/",
                pos: "adj.",
                meaning: "nhiều mây, âm u",
                example: "Before it rains, the sky looks very <strong>cloudy</strong>."
              },
              {
                word: "light rain",
                ipa: "/laɪt reɪn/",
                pos: "n. phr.",
                meaning: "mưa nhẹ, mưa phùn",
                example: "Sometimes we get a <strong>light rain</strong> in the afternoon."
              },
              {
                word: "cold in winter",
                ipa: "/koʊld ɪn ˈwɪntər/",
                pos: "phr.",
                meaning: "lạnh vào mùa đông",
                example: "Northern towns get very <strong>cold in winter</strong>."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A (Mở đầu tự nhiên - Well)",
                text: "Well, the weather in my hometown is mostly hot and humid all year round."
              },
              {
                label: "E (Ví dụ cụ thể - For example)",
                text: "Buổi chiều nhiều nắng và có mưa rào bất chợt (sudden showers) vào mùa mưa."
              },
              {
                label: "Cảm xúc (Mệnh đề when + cool and pleasant)",
                text: "Yêu thích buổi tối khi không khí mát mẻ và dễ chịu."
              }
            ],
            modelAnswer:
              "<strong>Well</strong>, the weather in my hometown is mostly <strong>hot and humid</strong> all year round. For example, afternoons are quite sunny, and we often get <strong>sudden showers</strong> in the rainy months. I love evenings when the air feels <strong>cool and pleasant</strong>.",
            vocab: [
              {
                word: "hot and humid",
                ipa: "/hɒt ænd ˈhjuːmɪd/",
                pos: "adj. phr.",
                meaning: "nóng và ẩm",
                example: "The weather in my hometown is mostly <strong>hot and humid</strong>."
              },
              {
                word: "sudden showers",
                ipa: "/ˈsʌdn ˈʃaʊərz/",
                pos: "n. phr.",
                meaning: "những cơn mưa rào bất chợt",
                example: "We often get <strong>sudden showers</strong> in the rainy months."
              },
              {
                word: "cool and pleasant",
                ipa: "/kuːl ænd ˈpleznt/",
                pos: "adj. phr.",
                meaning: "mát mẻ và dễ chịu",
                example: "Evenings feel really <strong>cool and pleasant</strong>."
              },
              {
                word: "unpredictable",
                ipa: "/ˌʌnprɪˈdɪktəbl/",
                pos: "adj.",
                meaning: "khó đoán, thay đổi thất thường",
                example: "Rainy season weather can be quite <strong>unpredictable</strong>."
              },
              {
                word: "scorching hot",
                ipa: "/ˈskɔːrtʃɪŋ hɒt/",
                pos: "adj. phr.",
                meaning: "nóng như đổ lửa",
                example: "In April, the sun is <strong>scorching hot</strong> at midday."
              },
              {
                word: "chilly at night",
                ipa: "/ˈtʃɪli æt naɪt/",
                pos: "phr.",
                meaning: "se lạnh vào ban đêm",
                example: "Mountain towns get a bit <strong>chilly at night</strong>."
              },
              {
                word: "gentle breeze",
                ipa: "/ˈdʒentl briːz/",
                pos: "n. phr.",
                meaning: "cơn gió nhẹ dịu mát",
                example: "A <strong>gentle breeze</strong> makes evening walks enjoyable."
              },
              {
                word: "tropical weather",
                ipa: "/ˈtrɒpɪkl ˈweðər/",
                pos: "n. phr.",
                meaning: "thời tiết nhiệt đới",
                example: "My hometown has warm <strong>tropical weather</strong> all year."
              }
            ]
          }
        }
      },
      {
        id: "weather_q2",
        num: 2,
        prompt: "What kind of weather do you like most? Why?",
        analysis: {
          questionType: "Câu hỏi sở thích kèm lý do (Dạng 3: 'What kind of... Why?'). Áp dụng 'I like... because...' (Band 5.0) hoặc 'Honestly, I usually go for...' (Band 6.5) + A-R-E.",
          tense: "Hiện tại đơn.",
          length: "3 câu ngắn gọn (~34–38 từ), trả lời thẳng kiểu thời tiết, lý do, ví dụ và cảm xúc."
        },
        pitfalls: [
          "Quên trả lời phần 'Why?' ngay trong câu đầu bằng 'because...'.",
          "Lặp lại nhiều lần từ 'very good' hoặc 'very nice'.",
          "Quên giới từ hoặc mạo từ trong cụm 'in the park', 'at outdoor cafes'."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + R (Thời tiết thích nhất + Lý do)",
                text: "I like cool and sunny weather the most because it is easy to go outside."
              },
              {
                label: "E (Ví dụ hoạt động - For example)",
                text: "For example, I can walk in the park or drink coffee with my friends."
              },
              {
                label: "Cảm xúc (Chốt câu)",
                text: "It always makes me feel very happy."
              }
            ],
            modelAnswer:
              "I like <strong>cool and sunny weather</strong> the most because it is easy to <strong>go outside</strong>. For example, I can walk in the park or drink coffee with my friends. It always makes me <strong>feel very happy</strong>.",
            vocab: [
              {
                word: "cool and sunny weather",
                ipa: "/kuːl ænd ˈsʌni ˈweðər/",
                pos: "n. phr.",
                meaning: "thời tiết mát mẻ và có nắng",
                example: "I like <strong>cool and sunny weather</strong> the most."
              },
              {
                word: "go outside",
                ipa: "/ɡoʊ ˈaʊtsaɪd/",
                pos: "v. phr.",
                meaning: "đi ra ngoài trời",
                example: "It is very easy to <strong>go outside</strong> when the sky is cool."
              },
              {
                word: "feel very happy",
                ipa: "/fiːl ˈveri ˈhæpi/",
                pos: "v. phr.",
                meaning: "cảm thấy rất vui vẻ",
                example: "Nice weather always makes me <strong>feel very happy</strong>."
              },
              {
                word: "cool wind",
                ipa: "/kuːl wɪnd/",
                pos: "n. phr.",
                meaning: "gió mát",
                example: "I love walking when there is a <strong>cool wind</strong>."
              },
              {
                word: "cold days",
                ipa: "/koʊld deɪz/",
                pos: "n. phr.",
                meaning: "những ngày trời lạnh",
                example: "On <strong>cold days</strong>, I like eating hot soup."
              },
              {
                word: "ride a motorbike",
                ipa: "/raɪd ə ˈmoʊtərbaɪk/",
                pos: "v. phr.",
                meaning: "chạy xe máy",
                example: "It is nice to <strong>ride a motorbike</strong> without rain."
              },
              {
                word: "not too hot",
                ipa: "/nɒt tuː hɒt/",
                pos: "phr.",
                meaning: "không quá nóng bức",
                example: "I love days that are <strong>not too hot</strong>."
              },
              {
                word: "eat hot pot",
                ipa: "/iːt hɒt pɒt/",
                pos: "v. phr.",
                meaning: "ăn lẩu",
                example: "Friends love to <strong>eat hot pot</strong> in cool weather."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A + R (Mở đầu Dạng 3 - Honestly, I usually go for...)",
                text: "Chọn thời tiết mát mẻ vì rất hợp với các hoạt động ngoài trời (outdoor activities)."
              },
              {
                label: "E (Ví dụ - For example)",
                text: "Tụ tập với bạn bè (hang out with my friends) ở quán cà phê ngoài trời mà không thấy mệt."
              },
              {
                label: "Cảm xúc (feel at ease + unwind)",
                text: "Cảm thấy nhẹ nhõm, thoải mái và dễ thư giãn."
              }
            ],
            modelAnswer:
              "<strong>Honestly, I usually go for</strong> cool weather because it is perfect for <strong>outdoor activities</strong>. For example, I often <strong>hang out with my friends</strong> at outdoor cafes without feeling tired. It always makes me <strong>feel at ease</strong> and helps me <strong>unwind</strong>.",
            vocab: [
              {
                word: "outdoor activities",
                ipa: "/ˈaʊtdɔːr ækˈtɪvətiz/",
                pos: "n. phr.",
                meaning: "các hoạt động ngoài trời",
                example: "Cool weather is perfect for <strong>outdoor activities</strong>."
              },
              {
                word: "hang out with my friends",
                ipa: "/hæŋ aʊt wɪð maɪ frendz/",
                pos: "v. phr.",
                meaning: "đi chơi, tụ tập cùng bạn bè",
                example: "I often <strong>hang out with my friends</strong> at outdoor cafes."
              },
              {
                word: "feel at ease",
                ipa: "/fiːl æt iːz/",
                pos: "v. phr.",
                meaning: "cảm thấy thoải mái, dễ chịu",
                example: "It always makes me <strong>feel at ease</strong> and helps me unwind."
              },
              {
                word: "mild temperature",
                ipa: "/maɪld ˈtemprətʃər/",
                pos: "n. phr.",
                meaning: "nhiệt độ dịu mát, vừa phải",
                example: "I really prefer a <strong>mild temperature</strong> around 22 degrees."
              },
              {
                word: "refreshing breeze",
                ipa: "/rɪˈfreʃɪŋ briːz/",
                pos: "n. phr.",
                meaning: "làn gió mát sảng khoái",
                example: "A <strong>refreshing breeze</strong> helps me forget the heat."
              },
              {
                word: "comfortable atmosphere",
                ipa: "/ˈkʌmftəbl ˈætməsfɪr/",
                pos: "n. phr.",
                meaning: "bầu không khí dễ chịu",
                example: "Autumn creates a <strong>comfortable atmosphere</strong> outdoors."
              },
              {
                word: "stay active",
                ipa: "/steɪ ˈæktɪv/",
                pos: "v. phr.",
                meaning: "duy trì vận động năng nổ",
                example: "Nice weather helps me <strong>stay active</strong> after school."
              },
              {
                word: "boost my energy",
                ipa: "/buːst maɪ ˈenərdʒi/",
                pos: "v. phr.",
                meaning: "tăng cường năng lượng",
                example: "Morning sunlight always <strong>boosts my energy</strong>."
              }
            ]
          }
        }
      },
      {
        id: "weather_q3",
        num: 3,
        prompt: "Does the weather affect your mood or your daily activities?",
        analysis: {
          questionType: "Câu hỏi Yes/No về sự ảnh hưởng ('Does the weather affect...'). Áp dụng A-R-E (Yes → Contrast Example → Feeling/Result).",
          tense: "Hiện tại đơn. Chú ý chia '-s' ở động từ 'affects' khi chủ ngữ là 'the weather'.",
          length: "3 câu ngắn gọn (~33–38 từ), nêu rõ ảnh hưởng ở cả tâm trạng và hoạt động."
        },
        pitfalls: [
          "Quên thêm '-s' sau chủ ngữ số ít 'the weather' (đúng: 'the weather affects my mood').",
          "Dùng nhầm giới từ 'on sunny days' / 'on rainy days' (không dùng 'in sunny days').",
          "Chỉ trả lời 'Yes, it does' mà không nói rõ nắng thì làm gì, mưa thì làm gì."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A (Trả lời thẳng mức độ ảnh hưởng)",
                text: "Yes, it does. The weather affects my mood a lot."
              },
              {
                label: "E (Ví dụ so sánh ngày nắng - ngày mưa)",
                text: "For example, on sunny days I go out with friends, but on rainy days I just stay home."
              },
              {
                label: "Cảm xúc (Chốt câu)",
                text: "Sunny weather makes me feel happy."
              }
            ],
            modelAnswer:
              "Yes, it does. The weather <strong>affects my mood</strong> a lot. For example, on <strong>sunny days</strong> I go out with friends, but on rainy days I just <strong>stay home</strong>. Sunny weather makes me feel happy.",
            vocab: [
              {
                word: "affect my mood",
                ipa: "/əˈfekt maɪ muːd/",
                pos: "v. phr.",
                meaning: "ảnh hưởng đến tâm trạng của tôi",
                example: "The weather <strong>affects my mood</strong> and plans a lot."
              },
              {
                word: "sunny days",
                ipa: "/ˈsʌni deɪz/",
                pos: "n. phr.",
                meaning: "những ngày nắng đẹp",
                example: "On <strong>sunny days</strong>, I go out with my friends."
              },
              {
                word: "stay home",
                ipa: "/steɪ hoʊm/",
                pos: "v. phr.",
                meaning: "ở nhà",
                example: "On rainy days, I just <strong>stay home</strong> and rest."
              },
              {
                word: "rainy days",
                ipa: "/ˈreɪni deɪz/",
                pos: "n. phr.",
                meaning: "những ngày trời mưa",
                example: "On <strong>rainy days</strong>, I prefer to sleep longer."
              },
              {
                word: "feel lazy",
                ipa: "/fiːl ˈleɪzi/",
                pos: "v. phr.",
                meaning: "cảm thấy lười biếng, uể oải",
                example: "Cold rain makes me <strong>feel lazy</strong> at home."
              },
              {
                word: "feel active",
                ipa: "/fiːl ˈæktɪv/",
                pos: "v. phr.",
                meaning: "cảm thấy năng động, hào hứng",
                example: "Bright mornings help me <strong>feel active</strong>."
              },
              {
                word: "cancel plans",
                ipa: "/ˈkænsl plænz/",
                pos: "v. phr.",
                meaning: "hủy bỏ kế hoạch",
                example: "Sometimes heavy rain makes me <strong>cancel plans</strong>."
              },
              {
                word: "traffic jam",
                ipa: "/ˈtræfɪk dʒæm/",
                pos: "n. phr.",
                meaning: "kẹt xe, tắc đường",
                example: "Rain often causes a bad <strong>traffic jam</strong>."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A (Mở đầu khẳng định - Definitely)",
                text: "Definitely, the weather affects both my mood and my daily plans."
              },
              {
                label: "E (Ví dụ đối lập: cheers me up vs inconvenient)",
                text: "Ngày nắng đẹp làm phấn chấn lên (cheers me up), còn mưa lớn làm việc đi lại bất tiện (inconvenient)."
              },
              {
                label: "Kết quả / Cảm xúc (clear my mind)",
                text: "Thời tiết đẹp giúp đầu óc minh mẫn và làm việc tốt hơn."
              }
            ],
            modelAnswer:
              "<strong>Definitely</strong>, the weather affects both my mood and my daily plans. For example, a bright sunny day always <strong>cheers me up</strong>, while heavy rain makes going out quite <strong>inconvenient</strong>. Nice weather really helps me <strong>clear my mind</strong> and work better.",
            vocab: [
              {
                word: "cheers me up",
                ipa: "/tʃɪrz miː ʌp/",
                pos: "phr. v.",
                meaning: "làm tôi vui vẻ, phấn chấn hơn",
                example: "A bright sunny day always <strong>cheers me up</strong>."
              },
              {
                word: "inconvenient",
                ipa: "/ˌɪnkənˈviːniənt/",
                pos: "adj.",
                meaning: "bất tiện, gây trở ngại",
                example: "Heavy rain makes going out quite <strong>inconvenient</strong>."
              },
              {
                word: "clear my mind",
                ipa: "/klɪər maɪ maɪnd/",
                pos: "v. phr.",
                meaning: "giúp đầu óc nhẹ nhõm, tỉnh táo",
                example: "Nice weather helps me <strong>clear my mind</strong> and focus better."
              },
              {
                word: "daily routine",
                ipa: "/ˈdeɪli ruːˈtiːn/",
                pos: "n. phr.",
                meaning: "thói quen sinh hoạt hằng ngày",
                example: "Sudden storms easily change my <strong>daily routine</strong>."
              },
              {
                word: "boost my productivity",
                ipa: "/buːst maɪ ˌprɒdʌkˈtɪvəti/",
                pos: "v. phr.",
                meaning: "nâng cao hiệu suất học tập/làm việc",
                example: "Cool sunny mornings <strong>boost my productivity</strong>."
              },
              {
                word: "feel sluggish",
                ipa: "/fiːl ˈslʌɡɪʃ/",
                pos: "v. phr.",
                meaning: "cảm thấy uể oải, chậm chạp",
                example: "Extreme heat often makes me <strong>feel sluggish</strong>."
              },
              {
                word: "ruin my plans",
                ipa: "/ˈruːɪn maɪ plænz/",
                pos: "v. phr.",
                meaning: "làm hỏng kế hoạch của tôi",
                example: "Heavy showers can <strong>ruin my plans</strong> for the weekend."
              },
              {
                word: "stay indoors",
                ipa: "/steɪ ˌɪnˈdɔːrz/",
                pos: "v. phr.",
                meaning: "ở trong nhà",
                example: "I prefer to <strong>stay indoors</strong> and read when it storms."
              }
            ]
          }
        }
      }
    ]
  },

  // ==========================================================================
  // ĐỀ 06: AI TOOLS
  // ==========================================================================
  {
    id: "topic-ai-tools",
    number: "06",
    title: "AI tools",
    titleVi: "Công cụ AI & Ứng dụng trí tuệ nhân tạo",
    description:
      "Luyện 3 câu hỏi về việc sử dụng các ứng dụng AI như ChatGPT và Gemini, lý do bạn dùng chúng và mức độ phổ biến của AI ở Việt Nam.",
    questionsCount: 3,
    questions: [
      {
        id: "ai_q1",
        num: 1,
        prompt: "Do you use any AI applications?",
        analysis: {
          questionType: "Câu hỏi Yes/No về thói quen sử dụng ('Do you use any...'). Khẳng định rõ ràng rồi nêu ứng dụng cụ thể, lý do và ví dụ cách dùng.",
          tense: "Hiện tại đơn ('Yes, of course. I use...' hoặc 'Yes, definitely. I mainly use...').",
          length: "3–4 câu ngắn gọn (Band 5.0 ~36 từ | Band 6.5 ~50 từ), gắn với tình huống học tiếng Anh và công việc hằng ngày."
        },
        pitfalls: [
          "Chỉ nói 'Yes, of course.' rồi dừng lại mà không nêu tên ứng dụng (ChatGPT) và mục đích sử dụng cụ thể.",
          "Quên dạng V-ing trong cấu trúc 'have difficulty + V-ing' (đúng: 'have difficulty understanding', không nói 'have difficulty to understand').",
          "Quên 'to' trong cấu trúc 'ask + somebody/something + to V' (đúng: 'ask ChatGPT to explain it')."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A (Khẳng định + Ứng dụng quen thuộc)",
                text: "Mở đầu tự nhiên và nêu tần suất dùng ChatGPT: Yes, of course. I use AI applications like ChatGPT almost every day."
              },
              {
                label: "R (Đánh giá chung)",
                text: "Nêu 2 ưu điểm ngắn gọn: I think it is very useful and easy to use."
              },
              {
                label: "E (Mục đích sử dụng thực tế)",
                text: "Nêu việc thường làm với AI: I use it to ask anything I want and help me with my study."
              }
            ],
            modelAnswer:
              "Yes, of course. I use <strong>AI applications</strong> like ChatGPT <strong>almost every day</strong>. I think it is very <strong>useful</strong> and <strong>easy to use</strong>. I use it to ask anything I want and <strong>help me with my study</strong>.",
            vocab: [
              {
                word: "AI applications",
                ipa: "/ˌeɪˈaɪ ˌæplɪˈkeɪʃnz/",
                pos: "n. phr.",
                meaning: "các ứng dụng trí tuệ nhân tạo",
                example: "I use <strong>AI applications</strong> like ChatGPT almost every day."
              },
              {
                word: "almost every day",
                ipa: "/ˈɔːlmoʊst ˈevri deɪ/",
                pos: "adv. phr.",
                meaning: "hầu như mỗi ngày",
                example: "I open ChatGPT on my phone <strong>almost every day</strong>."
              },
              {
                word: "useful",
                ipa: "/ˈjuːsfl/",
                pos: "adj.",
                meaning: "hữu ích",
                example: "I think this app is very <strong>useful</strong> for students."
              },
              {
                word: "easy to use",
                ipa: "/ˈiːzi tuː juːz/",
                pos: "adj. phr.",
                meaning: "dễ sử dụng",
                example: "ChatGPT is free and very <strong>easy to use</strong>."
              },
              {
                word: "help me with my study",
                ipa: "/help miː wɪð maɪ ˈstʌdi/",
                pos: "v. phr.",
                meaning: "giúp tôi trong việc học",
                example: "I use AI tools to <strong>help me with my study</strong>."
              },
              {
                word: "ask anything",
                ipa: "/æsk ˈeniθɪŋ/",
                pos: "v. phr.",
                meaning: "hỏi bất cứ điều gì",
                example: "You can <strong>ask anything</strong> you want and get a quick reply."
              },
              {
                word: "check grammar",
                ipa: "/tʃek ˈɡræmər/",
                pos: "v. phr.",
                meaning: "kiểm tra lỗi ngữ pháp",
                example: "I also use ChatGPT to <strong>check grammar</strong> in my writing."
              },
              {
                word: "save time",
                ipa: "/seɪv taɪm/",
                pos: "v. phr.",
                meaning: "tiết kiệm thời gian",
                example: "Smart apps help me <strong>save time</strong> every evening."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A + R (Khẳng định mạnh + Lý do chính)",
                text: "Mở đầu bằng 'Yes, definitely. I mainly use ChatGPT...' để nêu lợi ích cho cả việc học và các công việc hằng ngày (everyday tasks)."
              },
              {
                label: "E (Ví dụ cụ thể với 'have difficulty + V-ing')",
                text: "Đưa tình huống gặp khó khi hiểu một cách diễn đạt tiếng Anh (English expression) và nhờ ChatGPT giải thích kèm ví dụ."
              },
              {
                label: "Kết quả (Tiết kiệm thời gian + tiện lợi hơn)",
                text: "Chốt bằng 2 lợi ích thiết thực: It saves me a lot of time and makes learning more convenient."
              }
            ],
            modelAnswer:
              "<strong>Yes, definitely.</strong> I <strong>mainly use</strong> ChatGPT because it helps me with both studying and <strong>everyday tasks</strong>. For example, when I <strong>have difficulty understanding</strong> an <strong>English expression</strong>, I can ask ChatGPT to explain it and give me some examples. It <strong>saves me a lot of time</strong> and makes learning more <strong>convenient</strong>.",
            vocab: [
              {
                word: "mainly use",
                ipa: "/ˈmeɪnli juːz/",
                pos: "v. phr.",
                meaning: "chủ yếu sử dụng",
                example: "I <strong>mainly use</strong> ChatGPT for studying and daily work."
              },
              {
                word: "everyday tasks",
                ipa: "/ˈevrideɪ tæsks/",
                pos: "n. phr.",
                meaning: "các công việc hằng ngày",
                example: "AI tools help me finish <strong>everyday tasks</strong> much faster."
              },
              {
                word: "have difficulty understanding",
                ipa: "/hæv ˈdɪfɪkəlti ˌʌndərˈstændɪŋ/",
                pos: "v. phr.",
                meaning: "gặp khó khăn trong việc hiểu",
                example: "When I <strong>have difficulty understanding</strong> a lesson, I ask ChatGPT."
              },
              {
                word: "English expression",
                ipa: "/ˈɪŋɡlɪʃ ɪkˈspreʃn/",
                pos: "n. phr.",
                meaning: "cách diễn đạt trong tiếng Anh",
                example: "It can explain a new <strong>English expression</strong> very clearly."
              },
              {
                word: "saves me a lot of time",
                ipa: "/seɪvz miː ə lɑːt əv taɪm/",
                pos: "v. phr.",
                meaning: "giúp tôi tiết kiệm rất nhiều thời gian",
                example: "Using AI <strong>saves me a lot of time</strong> when I review lessons."
              },
              {
                word: "convenient",
                ipa: "/kənˈviːniənt/",
                pos: "adj.",
                meaning: "thuận tiện, tiện lợi",
                example: "Online AI apps make learning much more <strong>convenient</strong>."
              },
              {
                word: "give me some examples",
                ipa: "/ɡɪv miː sʌm ɪɡˈzæmplz/",
                pos: "v. phr.",
                meaning: "cho tôi một vài ví dụ",
                example: "I ask ChatGPT to <strong>give me some examples</strong> for each new phrase."
              },
              {
                word: "user-friendly",
                ipa: "/ˌjuːzər ˈfrendli/",
                pos: "adj.",
                meaning: "thân thiện với người dùng",
                example: "Modern AI apps have a very <strong>user-friendly</strong> interface."
              }
            ]
          }
        }
      },
      {
        id: "ai_q2",
        num: 2,
        prompt: "Why do you use them?",
        analysis: {
          questionType: "Câu hỏi lý do ('Why do you use them?'). Nêu 1–2 lý do rõ ràng kèm thao tác hoặc ví dụ thực tế.",
          tense: "Hiện tại đơn ('I use them because...' hoặc 'Well, the main reason is that...').",
          length: "2–4 câu tự nhiên (Band 5.0 ~31 từ | Band 6.5 ~56 từ), tập trung vào tính tiện lợi, tiết kiệm thời gian và hỗ trợ tự học."
        },
        pitfalls: [
          "Quên giới từ trong cụm động từ 'type in' (nhập vào) và 'search for' (tìm kiếm — không nói 'search information').",
          "Quên dùng V-ing sau 'Instead of' (đúng: 'Instead of spending hours searching...', không nói 'Instead of spend').",
          "Dùng nhầm 'it' thay vì 'them / they' khi câu hỏi đang hỏi về số nhiều ('Why do you use them?')."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + R (Nêu 2 lý do đơn giản)",
                text: "Trả lời thẳng vì hữu ích và dễ dùng: I use them because they are helpful and easy to use."
              },
              {
                label: "E (Thao tác cài đặt đơn giản)",
                text: "Chỉ cần cài ứng dụng trên điện thoại: I just need to install the ChatGPT application on my phone,"
              },
              {
                label: "Chi tiết cách dùng (type in)",
                text: "Và gõ bất cứ điều gì muốn hỏi: and type in anything that I'd like to ask."
              }
            ],
            modelAnswer:
              "I use them because they are <strong>helpful</strong> and <strong>easy to use</strong>. I just need to <strong>install</strong> the ChatGPT application on my phone, and <strong>type in</strong> anything that <strong>I'd like to ask</strong>.",
            vocab: [
              {
                word: "helpful",
                ipa: "/ˈhelpfl/",
                pos: "adj.",
                meaning: "hữu ích, có ích",
                example: "I use AI tools because they are very <strong>helpful</strong>."
              },
              {
                word: "easy to use",
                ipa: "/ˈiːzi tuː juːz/",
                pos: "adj. phr.",
                meaning: "dễ sử dụng",
                example: "The app has a clean screen and is <strong>easy to use</strong>."
              },
              {
                word: "install",
                ipa: "/ɪnˈstɔːl/",
                pos: "v.",
                meaning: "cài đặt (ứng dụng, phần mềm)",
                example: "I just need to <strong>install</strong> the ChatGPT application on my phone."
              },
              {
                word: "type in",
                ipa: "/taɪp ɪn/",
                pos: "phr. v.",
                meaning: "gõ vào, nhập vào",
                example: "You can <strong>type in</strong> any question you want to ask."
              },
              {
                word: "application",
                ipa: "/ˌæplɪˈkeɪʃn/",
                pos: "n.",
                meaning: "ứng dụng",
                example: "Many students download this <strong>application</strong> for free."
              },
              {
                word: "on my phone",
                ipa: "/ɑːn maɪ foʊn/",
                pos: "adv. phr.",
                meaning: "trên điện thoại của tôi",
                example: "I keep several study apps <strong>on my phone</strong>."
              },
              {
                word: "get quick answers",
                ipa: "/ɡet kwɪk ˈænsərz/",
                pos: "v. phr.",
                meaning: "nhận được câu trả lời nhanh",
                example: "Students like AI because they can <strong>get quick answers</strong>."
              },
              {
                word: "learn faster",
                ipa: "/lɜːrn ˈfæstər/",
                pos: "v. phr.",
                meaning: "học nhanh hơn",
                example: "Clear explanations help me <strong>learn faster</strong>."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "Lý do 1 (Well, the main reason is that...)",
                text: "Nêu lý do chính là tiết kiệm thời gian, kèm tương phản 'Instead of spending hours searching for information' → hỏi AI Chatbot và có câu trả lời gần như ngay lập tức (almost immediately)."
              },
              {
                label: "Lý do 2 (Another reason is that...)",
                text: "Bổ sung lý do thứ hai: rất hữu ích khi học những điều mới (learning new things)."
              },
              {
                label: "E (Ví dụ tự luyện tiếng Anh)",
                text: "Ví dụ thực tế: For example, I can practise English when my teacher is unavailable."
              }
            ],
            modelAnswer:
              "<strong>Well, the main reason is that</strong> they <strong>save me a lot of time</strong>. <strong>Instead of</strong> spending hours <strong>searching for information</strong>, I can simply ask an <strong>AI Chatbot</strong> and get an answer <strong>almost immediately</strong>. <strong>Another reason is that</strong> they are quite helpful for learning new things. For example, I can <strong>practise English</strong> when my teacher is <strong>unavailable</strong>.",
            vocab: [
              {
                word: "the main reason is that",
                ipa: "/ðə meɪn ˈriːzn ɪz ðæt/",
                pos: "phr.",
                meaning: "lý do chính là...",
                example: "<strong>The main reason is that</strong> AI tools save me a lot of time."
              },
              {
                word: "instead of",
                ipa: "/ɪnˈsted əv/",
                pos: "prep.",
                meaning: "thay vì (+ V-ing / N)",
                example: "<strong>Instead of</strong> reading ten websites, I ask one clear question."
              },
              {
                word: "searching for information",
                ipa: "/ˈsɜːrtʃɪŋ fɔːr ˌɪnfərˈmeɪʃn/",
                pos: "v. phr.",
                meaning: "tìm kiếm thông tin",
                example: "People used to spend hours <strong>searching for information</strong> online."
              },
              {
                word: "AI Chatbot",
                ipa: "/ˌeɪˈaɪ ˈtʃætbɑːt/",
                pos: "n. phr.",
                meaning: "trợ lý trò chuyện AI",
                example: "I can simply ask an <strong>AI Chatbot</strong> when I get stuck."
              },
              {
                word: "almost immediately",
                ipa: "/ˈɔːlmoʊst ɪˈmiːdiətli/",
                pos: "adv. phr.",
                meaning: "gần như ngay lập tức",
                example: "The app gives me a detailed answer <strong>almost immediately</strong>."
              },
              {
                word: "practise English",
                ipa: "/ˈpræktɪs ˈɪŋɡlɪʃ/",
                pos: "v. phr.",
                meaning: "luyện tập tiếng Anh",
                example: "I can <strong>practise English</strong> speaking at home every night."
              },
              {
                word: "unavailable",
                ipa: "/ˌʌnəˈveɪləbl/",
                pos: "adj.",
                meaning: "không có mặt, đang bận",
                example: "AI is a great backup when my teacher is <strong>unavailable</strong>."
              },
              {
                word: "instant feedback",
                ipa: "/ˈɪnstənt ˈfiːdbæk/",
                pos: "n. phr.",
                meaning: "phản hồi tức thì",
                example: "Learners enjoy getting <strong>instant feedback</strong> on their sentences."
              }
            ]
          }
        }
      },
      {
        id: "ai_q3",
        num: 3,
        prompt: "Is AI popular in your country?",
        analysis: {
          questionType: "Câu hỏi Yes/No về mức độ phổ biến ('Is AI popular...'). Khẳng định mức độ phổ biến rồi nêu ví dụ các nhóm người dùng ở Việt Nam.",
          tense: "Hiện tại đơn (Band 5.0) kết hợp Hiện tại hoàn thành & Hiện tại tiếp diễn (Band 6.5: 'has become', 'are starting to realise').",
          length: "3–5 câu rõ ý (Band 5.0 ~43 từ | Band 6.5 ~56 từ), đề cập sinh viên, giáo viên và nhân viên văn phòng."
        },
        pitfalls: [
          "Quên chia động từ theo chủ ngữ số ít 'AI' ('AI is very popular', 'AI has become...').",
          "Dùng sai 'help me doing homework' (đúng: 'help me do homework' hoặc 'help me with my homework').",
          "Quên '-s' ở các danh từ số nhiều chỉ nhóm người ('many students', 'teachers', 'office workers')."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + R (Khẳng định + Lý do tiện lợi)",
                text: "Yes, of course. AI is very popular in my country because it is so convenient."
              },
              {
                label: "Mở rộng phạm vi sử dụng",
                text: "Nêu các lĩnh vực quen thuộc: People use AI for their work, study and even daily problems."
              },
              {
                label: "E (Ví dụ bản thân với ChatGPT / Gemini)",
                text: "For example, I often use ChatGPT or Gemini to explain difficult lessons or help me do homework."
              }
            ],
            modelAnswer:
              "Yes, of course. AI is <strong>very popular</strong> in my country because it is <strong>so convenient</strong>. People use AI for their work, study and even <strong>daily problems</strong>. For example, I often use ChatGPT or Gemini to <strong>explain difficult lessons</strong> or help me <strong>do homework</strong>.",
            vocab: [
              {
                word: "very popular",
                ipa: "/ˈveri ˈpɑːpjələr/",
                pos: "adj. phr.",
                meaning: "rất phổ biến",
                example: "AI is <strong>very popular</strong> in my country nowadays."
              },
              {
                word: "convenient",
                ipa: "/kənˈviːniənt/",
                pos: "adj.",
                meaning: "thuận tiện, tiện lợi",
                example: "People like AI because it is so <strong>convenient</strong>."
              },
              {
                word: "daily problems",
                ipa: "/ˈdeɪli ˈprɑːbləmz/",
                pos: "n. phr.",
                meaning: "các vấn đề hằng ngày",
                example: "Many people use AI to solve <strong>daily problems</strong>."
              },
              {
                word: "explain difficult lessons",
                ipa: "/ɪkˈspleɪn ˈdɪfɪkəlt ˈlesnz/",
                pos: "v. phr.",
                meaning: "giải thích những bài học khó",
                example: "ChatGPT and Gemini can <strong>explain difficult lessons</strong> clearly."
              },
              {
                word: "do homework",
                ipa: "/duː ˈhoʊmwɜːrk/",
                pos: "v. phr.",
                meaning: "làm bài tập về nhà",
                example: "Students often use AI apps to help them <strong>do homework</strong>."
              },
              {
                word: "in my country",
                ipa: "/ɪn maɪ ˈkʌntri/",
                pos: "adv. phr.",
                meaning: "ở đất nước tôi",
                example: "Smart technology is growing fast <strong>in my country</strong>."
              },
              {
                word: "work and study",
                ipa: "/wɜːrk ænd ˈstʌdi/",
                pos: "n. phr.",
                meaning: "công việc và học tập",
                example: "AI supports people in both <strong>work and study</strong>."
              },
              {
                word: "helpful tool",
                ipa: "/ˈhelpfl tuːl/",
                pos: "n. phr.",
                meaning: "công cụ hữu ích",
                example: "Gemini has become a <strong>helpful tool</strong> for learners."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A (Khẳng định tự nhiên - Yes, I would say so)",
                text: "Dùng hiện tại hoàn thành 'AI has become quite popular in Vietnam, especially among young people.'"
              },
              {
                label: "E (Ví dụ theo từng nhóm người dùng)",
                text: "Sinh viên dùng ChatGPT để hỗ trợ việc học (support their studies); giáo viên và nhân viên văn phòng (office workers) dùng để tiết kiệm thời gian và cải thiện công việc."
              },
              {
                label: "Nhận xét xu hướng (more and more people)",
                text: "Chốt bằng xu hướng nhận thức: I think more and more people are starting to realise how useful this technology can be."
              }
            ],
            modelAnswer:
              "<strong>Yes, I would say so.</strong> AI <strong>has become quite popular</strong> in Vietnam, <strong>especially among young people</strong>. Many students use tools like ChatGPT to <strong>support their studies</strong>. Teachers and <strong>office workers</strong> also use AI to save time and <strong>improve their work</strong>. I think <strong>more and more people</strong> are starting to <strong>realise</strong> how useful this technology can be.",
            vocab: [
              {
                word: "I would say so",
                ipa: "/aɪ wʊd seɪ soʊ/",
                pos: "phr.",
                meaning: "tôi nghĩ là vậy / có thể nói như vậy",
                example: "Yes, <strong>I would say so</strong>, because almost everyone knows ChatGPT."
              },
              {
                word: "especially among",
                ipa: "/ɪˈspeʃəli əˈmʌŋ/",
                pos: "phr.",
                meaning: "đặc biệt là trong nhóm...",
                example: "AI is very popular, <strong>especially among</strong> young people."
              },
              {
                word: "support their studies",
                ipa: "/səˈpɔːrt ðer ˈstʌdiz/",
                pos: "v. phr.",
                meaning: "hỗ trợ việc học của họ",
                example: "Many university students use AI tools to <strong>support their studies</strong>."
              },
              {
                word: "office workers",
                ipa: "/ˈɔːfɪs ˈwɜːrkərz/",
                pos: "n. phr.",
                meaning: "nhân viên văn phòng",
                example: "Teachers and <strong>office workers</strong> use AI to draft reports faster."
              },
              {
                word: "improve their work",
                ipa: "/ɪmˈpruːv ðer wɜːrk/",
                pos: "v. phr.",
                meaning: "cải thiện công việc của họ",
                example: "Smart software helps staff save time and <strong>improve their work</strong>."
              },
              {
                word: "more and more people",
                ipa: "/mɔːr ænd mɔːr ˈpiːpl/",
                pos: "n. phr.",
                meaning: "ngày càng nhiều người",
                example: "<strong>More and more people</strong> are learning how to use AI effectively."
              },
              {
                word: "realise",
                ipa: "/ˈriːəlaɪz/",
                pos: "v.",
                meaning: "nhận ra",
                example: "People are starting to <strong>realise</strong> how useful this technology can be."
              },
              {
                word: "technology",
                ipa: "/tekˈnɑːlədʒi/",
                pos: "n.",
                meaning: "công nghệ",
                example: "Modern <strong>technology</strong> makes studying and working much easier."
              }
            ]
          }
        }
      }
    ]
  },

  // ==========================================================================
  // ĐỀ 07: MOBILE PHONES
  // ==========================================================================
  {
    id: "topic-mobile-phones",
    number: "07",
    title: "Mobile phones",
    titleVi: "Điện thoại di động & Thói quen sử dụng",
    description:
      "Luyện 3 câu hỏi về lý do sử dụng điện thoại di động, những việc bạn làm nhiều nhất trên điện thoại và quan điểm về việc dùng điện thoại quá nhiều.",
    questionsCount: 3,
    questions: [
      {
        id: "phone_q1",
        num: 1,
        prompt: "Do you use a mobile phone? Why?",
        analysis: {
          questionType: "Câu hỏi Yes/No kèm lý do ('Do you use... Why?'). Khẳng định tần suất sử dụng mỗi ngày rồi nêu các công dụng chính.",
          tense: "Hiện tại đơn ('Yes, of course. I use...' hoặc 'Yes, definitely. I use... on a daily basis').",
          length: "2–4 câu mạch lạc (Band 5.0 ~39 từ | Band 6.5 ~58 từ), nêu đủ lợi ích liên lạc, học tập và giải trí."
        },
        pitfalls: [
          "Quên giới từ 'with' trong cụm 'stay in touch with somebody' (không nói 'stay in touch my family').",
          "Quên giới từ 'for' trong 'search for information' hoặc dùng sai 'informations' (danh từ không đếm được).",
          "Nhầm cấu trúc 'use it to + V' với 'use it for + V-ing/N' (đúng: 'use it to study' / 'use it for studying')."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + R (Khẳng định + Giữ liên lạc)",
                text: "Yes, of course. I use my mobile phone every day because it helps me stay in touch with my family and friends."
              },
              {
                label: "Mở rộng công dụng (tìm thông tin, học tiếng Anh)",
                text: "I can also use it to search for information, study English,"
              },
              {
                label: "Chốt lợi ích thư giãn",
                text: "and relax after a long day."
              }
            ],
            modelAnswer:
              "Yes, of course. I use my mobile phone <strong>every day</strong> because it helps me <strong>stay in touch</strong> with my family and friends. I can also use it to <strong>search for information</strong>, <strong>study English</strong>, and <strong>relax after a long day</strong>.",
            vocab: [
              {
                word: "stay in touch",
                ipa: "/steɪ ɪn tʌtʃ/",
                pos: "v. phr.",
                meaning: "giữ liên lạc",
                example: "My phone helps me <strong>stay in touch</strong> with my family and friends."
              },
              {
                word: "search for information",
                ipa: "/sɜːrtʃ fɔːr ˌɪnfərˈmeɪʃn/",
                pos: "v. phr.",
                meaning: "tìm kiếm thông tin",
                example: "I can use my phone to <strong>search for information</strong> quickly."
              },
              {
                word: "study English",
                ipa: "/ˈstʌdi ˈɪŋɡlɪʃ/",
                pos: "v. phr.",
                meaning: "học tiếng Anh",
                example: "I watch short videos on my phone to <strong>study English</strong>."
              },
              {
                word: "relax after a long day",
                ipa: "/rɪˈlæks ˈæftər ə lɔːŋ deɪ/",
                pos: "v. phr.",
                meaning: "thư giãn sau một ngày dài",
                example: "Listening to music helps me <strong>relax after a long day</strong>."
              },
              {
                word: "every day",
                ipa: "/ˈevri deɪ/",
                pos: "adv. phr.",
                meaning: "mỗi ngày",
                example: "I use my mobile phone <strong>every day</strong>."
              },
              {
                word: "family and friends",
                ipa: "/ˈfæməli ænd frendz/",
                pos: "n. phr.",
                meaning: "gia đình và bạn bè",
                example: "I often send messages to my <strong>family and friends</strong>."
              },
              {
                word: "mobile phone",
                ipa: "/ˈmoʊbl foʊn/",
                pos: "n. phr.",
                meaning: "điện thoại di động",
                example: "A <strong>mobile phone</strong> is very useful for students today."
              },
              {
                word: "make a phone call",
                ipa: "/meɪk ə foʊn kɔːl/",
                pos: "v. phr.",
                meaning: "gọi điện thoại",
                example: "It is easy to <strong>make a phone call</strong> anytime."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A + R (Mở đầu mạnh - Yes, definitely + on a daily basis)",
                text: "Nêu điện thoại đóng vai trò quan trọng trong cuộc sống (plays an important role in my life)."
              },
              {
                label: "Chi tiết giữ liên lạc (even when...)",
                text: "Giúp giữ liên lạc với gia đình và bạn bè ngay cả khi ở xa nhau (far away from each other)."
              },
              {
                label: "Mở rộng công dụng (Not only that...)",
                text: "Dùng 'Not only that' liệt kê học tập, làm việc, giải trí rồi chốt 'so I find it really convenient'."
              }
            ],
            modelAnswer:
              "<strong>Yes, definitely.</strong> I use my mobile phone <strong>on a daily basis</strong> because it <strong>plays an important role</strong> in my life. It helps me <strong>stay in touch</strong> with my family and friends, <strong>even when</strong> we are <strong>far away from each other</strong>. <strong>Not only that</strong>, I can use it for studying, working, and <strong>entertainment</strong>, so I find it really <strong>convenient</strong>.",
            vocab: [
              {
                word: "on a daily basis",
                ipa: "/ɑːn ə ˈdeɪli ˈbeɪsɪs/",
                pos: "adv. phr.",
                meaning: "hằng ngày, mỗi ngày",
                example: "I use my mobile phone <strong>on a daily basis</strong> for work and study."
              },
              {
                word: "plays an important role",
                ipa: "/pleɪz ən ɪmˈpɔːrtnt roʊl/",
                pos: "v. phr.",
                meaning: "đóng một vai trò quan trọng",
                example: "My smartphone <strong>plays an important role</strong> in my daily life."
              },
              {
                word: "far away from each other",
                ipa: "/fɑːr əˈweɪ frʌm iːtʃ ˈʌðər/",
                pos: "phr.",
                meaning: "ở xa nhau",
                example: "We can still talk easily even when we are <strong>far away from each other</strong>."
              },
              {
                word: "not only that",
                ipa: "/nɑːt ˈoʊnli ðæt/",
                pos: "phr.",
                meaning: "không chỉ vậy, hơn thế nữa",
                example: "<strong>Not only that</strong>, I can also use it to pay bills online."
              },
              {
                word: "entertainment",
                ipa: "/ˌentərˈteɪnmənt/",
                pos: "n.",
                meaning: "sự giải trí",
                example: "I use my phone for studying, working, and <strong>entertainment</strong>."
              },
              {
                word: "convenient",
                ipa: "/kənˈviːniənt/",
                pos: "adj.",
                meaning: "thuận tiện, tiện lợi",
                example: "Having everything in one device makes life really <strong>convenient</strong>."
              },
              {
                word: "stay connected",
                ipa: "/steɪ kəˈnektɪd/",
                pos: "v. phr.",
                meaning: "giữ kết nối",
                example: "Smartphones help us <strong>stay connected</strong> with loved ones."
              },
              {
                word: "essential item",
                ipa: "/ɪˈsenʃl ˈaɪtəm/",
                pos: "n. phr.",
                meaning: "vật dụng thiết yếu",
                example: "A mobile phone has become an <strong>essential item</strong> for everyone."
              }
            ]
          }
        }
      },
      {
        id: "phone_q2",
        num: 2,
        prompt: "What do you use your mobile phone for most?",
        analysis: {
          questionType: "Câu hỏi mục đích sử dụng nhiều nhất ('What do you use... for most?'). Nêu 1–2 mục đích chính rồi lấy ví dụ ứng dụng cụ thể (YouTube, TikTok).",
          tense: "Hiện tại đơn ('I mostly use my phone for...' hoặc 'I would say I use it mostly for...').",
          length: "3–4 câu tự nhiên (Band 5.0 ~37 từ | Band 6.5 ~56 từ), kết hợp nhu cầu giải trí và học tiếng Anh."
        },
        pitfalls: [
          "Dùng sai giới từ sau 'use my phone' (đúng: 'use it for + N/V-ing', ví dụ 'for entertainment / for learning').",
          "Dùng sai giới từ trước tên nền tảng (đúng: 'on YouTube', 'on TikTok', không dùng 'in YouTube').",
          "Đọc nhầm từ 'vocabulary' (/voʊˈkæbjəleri/) hoặc quên '-s' trong 'listening skills', 'funny videos'."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A (Mục đích chính + Nền tảng quen thuộc)",
                text: "I mostly use my phone for entertainment, especially watching videos on YouTube and TikTok."
              },
              {
                label: "E (Thời điểm thường dùng)",
                text: "I usually do this when I have some free time or feel tired after studying."
              },
              {
                label: "Cảm xúc / Kết quả",
                text: "It's a good way for me to relax."
              }
            ],
            modelAnswer:
              "I mostly use my phone for <strong>entertainment</strong>, especially <strong>watching videos</strong> on YouTube and TikTok. I usually do this when I have some <strong>free time</strong> or <strong>feel tired</strong> after studying. It's a <strong>good way for me to relax</strong>.",
            vocab: [
              {
                word: "entertainment",
                ipa: "/ˌentərˈteɪnmənt/",
                pos: "n.",
                meaning: "sự giải trí",
                example: "I mostly use my phone for <strong>entertainment</strong> in the evening."
              },
              {
                word: "watching videos",
                ipa: "/ˈwɑːtʃɪŋ ˈvɪdioʊz/",
                pos: "v. phr.",
                meaning: "xem video",
                example: "I enjoy <strong>watching videos</strong> on YouTube and TikTok."
              },
              {
                word: "free time",
                ipa: "/friː taɪm/",
                pos: "n. phr.",
                meaning: "thời gian rảnh",
                example: "I check funny clips whenever I have some <strong>free time</strong>."
              },
              {
                word: "feel tired",
                ipa: "/fiːl ˈtaɪərd/",
                pos: "v. phr.",
                meaning: "cảm thấy mệt mỏi",
                example: "I take a short break when I <strong>feel tired</strong> after studying."
              },
              {
                word: "good way to relax",
                ipa: "/ɡʊd weɪ tuː rɪˈlæks/",
                pos: "n. phr.",
                meaning: "cách tốt để thư giãn",
                example: "Watching short videos is a <strong>good way to relax</strong>."
              },
              {
                word: "after studying",
                ipa: "/ˈæftər ˈstʌdiɪŋ/",
                pos: "adv. phr.",
                meaning: "sau khi học xong",
                example: "I like listening to music <strong>after studying</strong>."
              },
              {
                word: "funny videos",
                ipa: "/ˈfʌni ˈvɪdioʊz/",
                pos: "n. phr.",
                meaning: "những video hài hước",
                example: "Many students watch <strong>funny videos</strong> on TikTok."
              },
              {
                word: "chat with friends",
                ipa: "/tʃæt wɪð frendz/",
                pos: "v. phr.",
                meaning: "trò chuyện với bạn bè",
                example: "I also use my phone to <strong>chat with friends</strong>."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A (Mở đầu tự nhiên - I would say + 2 mục đích)",
                text: "Nêu cân bằng cả học tập và giải trí: I would say I use it mostly for learning and entertainment."
              },
              {
                label: "E (Ví dụ học trên YouTube & giải trí trên TikTok)",
                text: "Xem video học tiếng Anh trên YouTube để cải thiện kỹ năng nghe (listening skills) và học từ vựng mới; khi mệt thì xem video hài trên TikTok để thư giãn."
              },
              {
                label: "Kết luận (both ... and ...)",
                text: "Chốt câu gọn gàng: So, my phone is both a learning tool and a source of entertainment."
              }
            ],
            modelAnswer:
              "<strong>I would say</strong> I use it mostly for learning and entertainment. For example, I often watch <strong>English-learning videos</strong> on YouTube to <strong>improve my listening skills</strong> and <strong>learn new vocabulary</strong>. And when I feel tired, I sometimes watch <strong>funny videos</strong> on TikTok to relax. So, my phone is both a <strong>learning tool</strong> and a <strong>source of entertainment</strong>.",
            vocab: [
              {
                word: "I would say",
                ipa: "/aɪ wʊd seɪ/",
                pos: "phr.",
                meaning: "tôi có thể nói là / theo tôi thì",
                example: "<strong>I would say</strong> I use my phone mostly for learning and entertainment."
              },
              {
                word: "English-learning videos",
                ipa: "/ˈɪŋɡlɪʃ ˈlɜːrnɪŋ ˈvɪdioʊz/",
                pos: "n. phr.",
                meaning: "các video học tiếng Anh",
                example: "I often watch <strong>English-learning videos</strong> on YouTube."
              },
              {
                word: "improve my listening skills",
                ipa: "/ɪmˈpruːv maɪ ˈlɪsnɪŋ skɪlz/",
                pos: "v. phr.",
                meaning: "cải thiện kỹ năng nghe của tôi",
                example: "Watching podcasts helps me <strong>improve my listening skills</strong>."
              },
              {
                word: "learn new vocabulary",
                ipa: "/lɜːrn nuː voʊˈkæbjəleri/",
                pos: "v. phr.",
                meaning: "học từ vựng mới",
                example: "Short YouTube lessons make it easy to <strong>learn new vocabulary</strong>."
              },
              {
                word: "learning tool",
                ipa: "/ˈlɜːrnɪŋ tuːl/",
                pos: "n. phr.",
                meaning: "công cụ học tập",
                example: "A smartphone can be a very effective <strong>learning tool</strong>."
              },
              {
                word: "source of entertainment",
                ipa: "/sɔːrs əv ˌentərˈteɪnmənt/",
                pos: "n. phr.",
                meaning: "nguồn giải trí",
                example: "My phone is both a study aid and a <strong>source of entertainment</strong>."
              },
              {
                word: "funny videos",
                ipa: "/ˈfʌni ˈvɪdioʊz/",
                pos: "n. phr.",
                meaning: "các video hài hước",
                example: "When I feel tired, I watch <strong>funny videos</strong> on TikTok to relax."
              },
              {
                word: "scroll through",
                ipa: "/skroʊl θruː/",
                pos: "phr. v.",
                meaning: "lướt xem (trên màn hình)",
                example: "I sometimes <strong>scroll through</strong> TikTok for ten minutes after class."
              }
            ]
          }
        }
      },
      {
        id: "phone_q3",
        num: 3,
        prompt: "Do you think people spend too much time on their mobile phones?",
        analysis: {
          questionType: "Câu hỏi quan điểm Yes/No ('Do you think...'). Nêu quan điểm rõ ràng (Band 5.0: đồng tình; Band 6.5: đồng tình ở một mức độ) kèm thực trạng, hậu quả và lời khuyên.",
          tense: "Hiện tại đơn kết hợp động từ khuyết thiếu ('should', 'may', 'can').",
          length: "4–5 câu chặt chẽ (Band 5.0 ~45 từ | Band 6.5 ~71 từ), nêu thực trạng lướt mạng xã hội và cách quản lý thời gian màn hình."
        },
        pitfalls: [
          "Dùng sai 'spend time to V' thay vì đúng là 'spend + thời gian + V-ing' ('spend hours using / scrolling').",
          "Dùng nhầm 'too many time' hoặc 'fewer time' (đúng: 'too much time', 'less time' vì 'time' không đếm được).",
          "Quên giới từ 'to' trong cụm 'pay attention to' (đúng: 'pay less attention to the people around them')."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + Thực trạng (spend hours + V-ing)",
                text: "Yes, I think so. Many people spend hours using their phones, especially on social media."
              },
              {
                label: "Hậu quả (As a result...)",
                text: "As a result, they have less time for outdoor activities or talking with their family."
              },
              {
                label: "Lời khuyên kết câu (should)",
                text: "I think people should use their phones less and spend more time doing other things."
              }
            ],
            modelAnswer:
              "Yes, I think so. Many people <strong>spend hours</strong> using their phones, especially on <strong>social media</strong>. <strong>As a result</strong>, they have less time for <strong>outdoor activities</strong> or talking with their family. I think people should <strong>use their phones less</strong> and spend more time doing other things.",
            vocab: [
              {
                word: "spend hours",
                ipa: "/spend ˈaʊərz/",
                pos: "v. phr.",
                meaning: "dành hàng giờ đồng hồ (+ V-ing)",
                example: "Many people <strong>spend hours</strong> using their phones every day."
              },
              {
                word: "social media",
                ipa: "/ˈsoʊʃl ˈmiːdiə/",
                pos: "n. phr.",
                meaning: "mạng xã hội",
                example: "Young people spend a lot of time on <strong>social media</strong>."
              },
              {
                word: "as a result",
                ipa: "/æz ə rɪˈzʌlt/",
                pos: "phr.",
                meaning: "kết quả là, do đó",
                example: "<strong>As a result</strong>, they have less time for their family."
              },
              {
                word: "outdoor activities",
                ipa: "/ˈaʊtdɔːr ækˈtɪvətiz/",
                pos: "n. phr.",
                meaning: "các hoạt động ngoài trời",
                example: "Children need more time for <strong>outdoor activities</strong>."
              },
              {
                word: "less time",
                ipa: "/les taɪm/",
                pos: "n. phr.",
                meaning: "ít thời gian hơn",
                example: "They have <strong>less time</strong> for talking with their family."
              },
              {
                word: "use their phones less",
                ipa: "/juːz ðer foʊnz les/",
                pos: "v. phr.",
                meaning: "sử dụng điện thoại ít hơn",
                example: "I think people should <strong>use their phones less</strong> at home."
              },
              {
                word: "talking with their family",
                ipa: "/ˈtɔːkɪŋ wɪð ðer ˈfæməli/",
                pos: "v. phr.",
                meaning: "trò chuyện cùng gia đình",
                example: "People should spend more time <strong>talking with their family</strong>."
              },
              {
                word: "doing other things",
                ipa: "/ˈduːɪŋ ˈʌðər θɪŋz/",
                pos: "v. phr.",
                meaning: "làm những việc khác",
                example: "Put your phone away and enjoy <strong>doing other things</strong>."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A + Thực trạng (Yes, to some extent + scrolling through)",
                text: "Mở đầu cân bằng bằng 'Yes, to some extent.' rồi nêu cảnh nhiều người lướt mạng xã hội (scrolling through social media) hoặc xem video ngắn nhiều giờ mỗi ngày."
              },
              {
                label: "Phân tích hậu quả (waste time + pay less attention to)",
                text: "Nêu vấn đề: họ có thể lãng phí nhiều thời gian và ít chú ý đến những người xung quanh (pay less attention to the people around them)."
              },
              {
                label: "Góc nhìn đa chiều & Giải pháp (However + manage our screen time)",
                text: "Dùng 'However' khẳng định bản thân điện thoại không xấu, quan trọng là cách dùng và học cách quản lý thời gian màn hình (manage our screen time)."
              }
            ],
            modelAnswer:
              "<strong>Yes, to some extent.</strong> Nowadays, many people spend several hours a day <strong>scrolling through social media</strong> or watching short videos. I think this can be a problem because they may <strong>waste a lot of time</strong> and <strong>pay less attention to</strong> the people around them. <strong>However</strong>, I don't think mobile phones are bad themselves. It's more about how people use them, so I think we should learn to <strong>manage our screen time</strong>.",
            vocab: [
              {
                word: "to some extent",
                ipa: "/tuː sʌm ɪkˈstent/",
                pos: "phr.",
                meaning: "ở một mức độ nào đó",
                example: "Yes, <strong>to some extent</strong>, people do spend too much time online."
              },
              {
                word: "scrolling through social media",
                ipa: "/ˈskroʊlɪŋ θruː ˈsoʊʃl ˈmiːdiə/",
                pos: "v. phr.",
                meaning: "lướt xem mạng xã hội",
                example: "Many people spend hours <strong>scrolling through social media</strong>."
              },
              {
                word: "waste a lot of time",
                ipa: "/weɪst ə lɑːt əv taɪm/",
                pos: "v. phr.",
                meaning: "lãng phí rất nhiều thời gian",
                example: "Watching endless short clips can make us <strong>waste a lot of time</strong>."
              },
              {
                word: "pay less attention to",
                ipa: "/peɪ les əˈtenʃn tuː/",
                pos: "v. phr.",
                meaning: "ít chú ý đến...",
                example: "Phone users often <strong>pay less attention to</strong> the people around them."
              },
              {
                word: "themselves",
                ipa: "/ðəmˈselvz/",
                pos: "pron.",
                meaning: "bản thân chúng (dùng để nhấn mạnh)",
                example: "I don't think mobile phones are bad <strong>themselves</strong>."
              },
              {
                word: "manage our screen time",
                ipa: "/ˈmænɪdʒ ˈaʊər skriːn taɪm/",
                pos: "v. phr.",
                meaning: "quản lý thời gian sử dụng màn hình",
                example: "We should learn to <strong>manage our screen time</strong> better."
              },
              {
                word: "short videos",
                ipa: "/ʃɔːrt ˈvɪdioʊz/",
                pos: "n. phr.",
                meaning: "các video ngắn",
                example: "Watching <strong>short videos</strong> late at night affects our sleep."
              },
              {
                word: "nowadays",
                ipa: "/ˈnaʊədeɪz/",
                pos: "adv.",
                meaning: "ngày nay, hiện nay",
                example: "<strong>Nowadays</strong>, almost everyone carries a smartphone everywhere."
              }
            ]
          }
        }
      }
    ]
  },

  // ==========================================================================
  // ĐỀ 08: EMAIL
  // ==========================================================================
  {
    id: "topic-email",
    number: "08",
    title: "Email",
    titleVi: "Thư điện tử & Giao tiếp trực tuyến",
    description:
      "Luyện 3 câu hỏi về tần suất kiểm tra email, lựa chọn giữa email và ứng dụng nhắn tin, cùng các loại email bạn thường nhận nhất.",
    questionsCount: 3,
    questions: [
      {
        id: "email_q1",
        num: 1,
        prompt: "How often do you check your email?",
        analysis: {
          questionType: "Câu hỏi tần suất ('How often...'). Nêu rõ tần suất, khung giờ kiểm tra và lý do không muốn bỏ lỡ thông tin quan trọng.",
          tense: "Hiện tại đơn ('I usually check...' hoặc 'I would say I check...').",
          length: "2–4 câu tự nhiên (Band 5.0 ~31 từ | Band 6.5 ~68 từ), có thể so sánh thêm với ứng dụng nhắn tin ở mức Band 6.5."
        },
        pitfalls: [
          "Dùng 'see my email' thay vì cụm chuẩn 'check my email'.",
          "Quên thêm '-s' trong danh từ số nhiều ('important messages', 'deadlines', 'announcements').",
          "Dùng sai 'prefer to using' (đúng: 'prefer using' hoặc 'prefer to use')."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A (Tần suất + Khung giờ)",
                text: "I usually check my email once or twice a day, especially in the morning."
              },
              {
                label: "R (Mục đích - make sure)",
                text: "I want to make sure I don't miss any important messages"
              },
              {
                label: "Đối tượng gửi thư",
                text: "from my teachers or other people."
              }
            ],
            modelAnswer:
              "I usually <strong>check my email</strong> <strong>once or twice a day</strong>, especially in the morning. I want to <strong>make sure</strong> I don't <strong>miss any important messages</strong> from my teachers or other people.",
            vocab: [
              {
                word: "check my email",
                ipa: "/tʃek maɪ ˈiːmeɪl/",
                pos: "v. phr.",
                meaning: "kiểm tra thư điện tử",
                example: "I usually <strong>check my email</strong> before going to school."
              },
              {
                word: "once or twice a day",
                ipa: "/wʌns ɔːr twaɪs ə deɪ/",
                pos: "adv. phr.",
                meaning: "một hoặc hai lần một ngày",
                example: "I open my inbox <strong>once or twice a day</strong>."
              },
              {
                word: "make sure",
                ipa: "/meɪk ʃʊr/",
                pos: "v. phr.",
                meaning: "đảm bảo chắc chắn",
                example: "I check my phone to <strong>make sure</strong> I don't miss any news."
              },
              {
                word: "miss any important messages",
                ipa: "/mɪs ˈeni ɪmˈpɔːrtnt ˈmesɪdʒɪz/",
                pos: "v. phr.",
                meaning: "bỏ lỡ bất kỳ tin nhắn quan trọng nào",
                example: "I don't want to <strong>miss any important messages</strong> from my teachers."
              },
              {
                word: "in the morning",
                ipa: "/ɪn ðə ˈmɔːrnɪŋ/",
                pos: "adv. phr.",
                meaning: "vào buổi sáng",
                example: "I usually read my emails <strong>in the morning</strong>."
              },
              {
                word: "teachers",
                ipa: "/ˈtiːtʃərz/",
                pos: "n.",
                meaning: "các thầy cô giáo",
                example: "My <strong>teachers</strong> often send class notices by email."
              },
              {
                word: "reply quickly",
                ipa: "/rɪˈplaɪ ˈkwɪkli/",
                pos: "v. phr.",
                meaning: "trả lời nhanh chóng",
                example: "I try to <strong>reply quickly</strong> when someone emails me."
              },
              {
                word: "new messages",
                ipa: "/nuː ˈmesɪdʒɪz/",
                pos: "n. phr.",
                meaning: "các tin nhắn / thư mới",
                example: "I check my app every day to see if there are <strong>new messages</strong>."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A (Mở đầu tự nhiên - I would say + tần suất)",
                text: "I would say I check my email a few times a day, mainly in the morning and evening."
              },
              {
                label: "R (Mục đích kiểm tra bài học, hạn chót, thông báo)",
                text: "Xem tin mới về việc học/công việc để không bỏ lỡ thông tin quan trọng, nhất là hạn chót (deadlines) hay thông báo (announcements) từ giáo viên."
              },
              {
                label: "Mở rộng đối lập (However + messaging apps)",
                text: "Dùng 'However' giải thích không kiểm tra quá thường xuyên vì thích dùng ứng dụng nhắn tin để liên lạc (communicate with) với bạn bè."
              }
            ],
            modelAnswer:
              "<strong>I would say</strong> I check my email <strong>a few times a day</strong>, mainly in the morning and evening. I usually check it to see if there are any new messages about my studies or work. I don't want to miss any <strong>important information</strong>, especially <strong>deadlines</strong> or <strong>announcements</strong> from my teachers. <strong>However</strong>, I don't check it too often because I prefer using <strong>messaging apps</strong> to <strong>communicate with</strong> my friends.",
            vocab: [
              {
                word: "a few times a day",
                ipa: "/ə fjuː taɪmz ə deɪ/",
                pos: "adv. phr.",
                meaning: "vài lần mỗi ngày",
                example: "I check my email <strong>a few times a day</strong> during exam weeks."
              },
              {
                word: "important information",
                ipa: "/ɪmˈpɔːrtnt ˌɪnfərˈmeɪʃn/",
                pos: "n. phr.",
                meaning: "thông tin quan trọng",
                example: "I never want to miss any <strong>important information</strong> about class."
              },
              {
                word: "deadlines",
                ipa: "/ˈdedlaɪnz/",
                pos: "n.",
                meaning: "hạn chót nộp bài / công việc",
                example: "Teachers always send assignment <strong>deadlines</strong> by email."
              },
              {
                word: "announcements",
                ipa: "/əˈnaʊnsmənts/",
                pos: "n.",
                meaning: "các thông báo chính thức",
                example: "I read email <strong>announcements</strong> from my university every week."
              },
              {
                word: "messaging apps",
                ipa: "/ˈmesɪdʒɪŋ æps/",
                pos: "n. phr.",
                meaning: "các ứng dụng nhắn tin",
                example: "I prefer using <strong>messaging apps</strong> for quick chats."
              },
              {
                word: "communicate with",
                ipa: "/kəˈmjuːnɪkeɪt wɪð/",
                pos: "v. phr.",
                meaning: "giao tiếp, liên lạc với",
                example: "I use Zalo to <strong>communicate with</strong> my friends every day."
              },
              {
                word: "mainly",
                ipa: "/ˈmeɪnli/",
                pos: "adv.",
                meaning: "chủ yếu là",
                example: "I check my inbox <strong>mainly</strong> in the morning and evening."
              },
              {
                word: "check it too often",
                ipa: "/tʃek ɪt tuː ˈɔːfn/",
                pos: "v. phr.",
                meaning: "kiểm tra nó quá thường xuyên",
                example: "I don't <strong>check it too often</strong> on weekends."
              }
            ]
          }
        }
      },
      {
        id: "email_q2",
        num: 2,
        prompt: "Do you prefer email or messaging apps? Why?",
        analysis: {
          questionType: "Câu hỏi lựa chọn kèm lý do ('Do you prefer... or... Why?'). Nêu rõ lựa chọn, so sánh tốc độ/độ tiện lợi và ngữ cảnh sử dụng.",
          tense: "Hiện tại đơn ('I prefer...' hoặc 'I definitely prefer...').",
          length: "3–4 câu mạch lạc (Band 5.0 ~43 từ | Band 6.5 ~56 từ), nhắc Messenger/Zalo và phân biệt giao tiếp hằng ngày vs trang trọng."
        },
        pitfalls: [
          "Quên so sánh hơn đúng dạng ('faster and easier to use', không nói 'more fast' hoặc 'more easy').",
          "Dùng sai giới từ sau 'suitable' (đúng: 'suitable for formal communication') và 'apply' (đúng: 'applying for a job').",
          "Nhầm giới từ 'depend of' thay vì đúng là 'depending on the situation'."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + R (Chọn messaging apps + So sánh hơn)",
                text: "I prefer messaging apps because they are faster and easier to use."
              },
              {
                label: "E (Ví dụ nhận phản hồi ngay - right away)",
                text: "For example, I can send a message to my friends and get a reply right away."
              },
              {
                label: "Bổ sung ứng dụng quen thuộc (Messenger, Zalo)",
                text: "I also use apps like Messenger and Zalo to stay in touch with my friends."
              }
            ],
            modelAnswer:
              "I prefer <strong>messaging apps</strong> because they are <strong>faster and easier to use</strong>. For example, I can send a message to my friends and <strong>get a reply right away</strong>. I also use apps like Messenger and Zalo to <strong>stay in touch</strong> with my friends.",
            vocab: [
              {
                word: "messaging apps",
                ipa: "/ˈmesɪdʒɪŋ æps/",
                pos: "n. phr.",
                meaning: "các ứng dụng nhắn tin",
                example: "I prefer <strong>messaging apps</strong> for talking with friends."
              },
              {
                word: "faster and easier to use",
                ipa: "/ˈfæstər ænd ˈiːziər tuː juːz/",
                pos: "adj. phr.",
                meaning: "nhanh hơn và dễ sử dụng hơn",
                example: "Chat apps are <strong>faster and easier to use</strong> than email."
              },
              {
                word: "get a reply",
                ipa: "/ɡet ə rɪˈplaɪ/",
                pos: "v. phr.",
                meaning: "nhận được phản hồi",
                example: "When I text my friends, I usually <strong>get a reply</strong> in seconds."
              },
              {
                word: "right away",
                ipa: "/raɪt əˈweɪ/",
                pos: "adv. phr.",
                meaning: "ngay lập tức",
                example: "I can send a message and get an answer <strong>right away</strong>."
              },
              {
                word: "stay in touch",
                ipa: "/steɪ ɪn tʌtʃ/",
                pos: "v. phr.",
                meaning: "giữ liên lạc",
                example: "I use Zalo to <strong>stay in touch</strong> with my classmates."
              },
              {
                word: "send a message",
                ipa: "/send ə ˈmesɪdʒ/",
                pos: "v. phr.",
                meaning: "gửi tin nhắn",
                example: "It takes just a few seconds to <strong>send a message</strong>."
              },
              {
                word: "Messenger and Zalo",
                ipa: "/ˈmesɪndʒər ænd ˈzɑːloʊ/",
                pos: "n. phr.",
                meaning: "ứng dụng Messenger và Zalo",
                example: "Most people in Vietnam use <strong>Messenger and Zalo</strong> every day."
              },
              {
                word: "group chat",
                ipa: "/ɡruːp tʃæt/",
                pos: "n. phr.",
                meaning: "nhóm trò chuyện",
                example: "Our class shares homework reminders in a <strong>group chat</strong>."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A + R (Khẳng định cho giao tiếp hằng ngày - daily communication)",
                text: "I definitely prefer messaging apps for daily communication because they are faster and easier to use."
              },
              {
                label: "E (Ví dụ nhiều tính năng - without much effort)",
                text: "Gửi tin nhắn, chia sẻ ảnh hoặc gọi video (make video calls) rất dễ dàng, không tốn nhiều công sức (without much effort)."
              },
              {
                label: "Tương phản & Kết luận (However + formal communication + depending on the situation)",
                text: "Email phù hợp hơn cho giao tiếp trang trọng (liên hệ giáo viên, xin việc), nên dùng cả hai tùy vào tình huống."
              }
            ],
            modelAnswer:
              "I <strong>definitely prefer</strong> messaging apps for <strong>daily communication</strong> because they are faster and easier to use. I can send messages, <strong>share photos</strong>, or <strong>make video calls</strong> <strong>without much effort</strong>. <strong>However</strong>, I think email is more <strong>suitable for</strong> <strong>formal communication</strong>, such as contacting teachers or <strong>applying for a job</strong>. So, I use both, <strong>depending on the situation</strong>.",
            vocab: [
              {
                word: "daily communication",
                ipa: "/ˈdeɪli kəˌmjuːnɪˈkeɪʃn/",
                pos: "n. phr.",
                meaning: "giao tiếp hằng ngày",
                example: "Messaging apps are ideal for <strong>daily communication</strong>."
              },
              {
                word: "make video calls",
                ipa: "/meɪk ˈvɪdioʊ kɔːlz/",
                pos: "v. phr.",
                meaning: "gọi video",
                example: "I often <strong>make video calls</strong> to my parents on weekends."
              },
              {
                word: "without much effort",
                ipa: "/wɪˈðaʊt mʌtʃ ˈefərt/",
                pos: "adv. phr.",
                meaning: "không tốn nhiều công sức, rất dễ dàng",
                example: "I can share photos and files <strong>without much effort</strong>."
              },
              {
                word: "suitable for",
                ipa: "/ˈsuːtəbl fɔːr/",
                pos: "adj. phr.",
                meaning: "phù hợp cho",
                example: "Email is more <strong>suitable for</strong> official school notices."
              },
              {
                word: "formal communication",
                ipa: "/ˈfɔːrml kəˌmjuːnɪˈkeɪʃn/",
                pos: "n. phr.",
                meaning: "giao tiếp trang trọng",
                example: "Email is still the best choice for <strong>formal communication</strong>."
              },
              {
                word: "applying for a job",
                ipa: "/əˈplaɪɪŋ fɔːr ə dʒɑːb/",
                pos: "v. phr.",
                meaning: "nộp đơn xin việc",
                example: "You should always use email when <strong>applying for a job</strong>."
              },
              {
                word: "depending on the situation",
                ipa: "/dɪˈpendɪŋ ɑːn ðə ˌsɪtʃuˈeɪʃn/",
                pos: "phr.",
                meaning: "tùy thuộc vào tình huống",
                example: "I use both tools, <strong>depending on the situation</strong>."
              },
              {
                word: "contacting teachers",
                ipa: "/ˈkɑːntæktɪŋ ˈtiːtʃərz/",
                pos: "v. phr.",
                meaning: "liên hệ với giáo viên",
                example: "Email feels more polite when <strong>contacting teachers</strong>."
              }
            ]
          }
        }
      },
      {
        id: "email_q3",
        num: 3,
        prompt: "What kind of emails do you receive most?",
        analysis: {
          questionType: "Câu hỏi liệt kê loại hình ('What kind of emails...'). Nêu nhóm email nhận nhiều nhất rồi cho ví dụ cụ thể về nội dung.",
          tense: "Hiện tại đơn ('I mostly receive...' hoặc 'Most of the emails I receive are related to...').",
          length: "2–3 câu rõ ràng (Band 5.0 ~25 từ | Band 6.5 ~47 từ), gắn với thông báo đại học, lịch học và email xác nhận tài khoản/mua sắm."
        },
        pitfalls: [
          "Quên giới từ 'to' trong cụm 'be related to' (đúng: 'are related to my studies').",
          "Quên giới từ 'for' trong 'register for an online account' hoặc quên '-s' trong 'emails', 'announcements', 'activities'.",
          "Đọc nhầm từ 'schedule' (/ˈskedʒuːl/) và 'confirmation' (/ˌkɑːnfərˈmeɪʃn/)."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A (2 nhóm email nhận nhiều nhất)",
                text: "I mostly receive emails about my studies and online services."
              },
              {
                label: "E (Ví dụ từ trường đại học - For example)",
                text: "For example, I sometimes get emails from my university"
              },
              {
                label: "Chi tiết nội dung email",
                text: "about important announcements or school activities."
              }
            ],
            modelAnswer:
              "I mostly <strong>receive emails</strong> about my studies and <strong>online services</strong>. For example, I sometimes get emails from my <strong>university</strong> about <strong>important announcements</strong> or <strong>school activities</strong>.",
            vocab: [
              {
                word: "receive emails",
                ipa: "/rɪˈsiːv ˈiːmeɪlz/",
                pos: "v. phr.",
                meaning: "nhận được thư điện tử",
                example: "I mostly <strong>receive emails</strong> about my studies every week."
              },
              {
                word: "online services",
                ipa: "/ˈɑːnlaɪn ˈsɜːrvɪsɪz/",
                pos: "n. phr.",
                meaning: "các dịch vụ trực tuyến",
                example: "Many <strong>online services</strong> send updates to my inbox."
              },
              {
                word: "university",
                ipa: "/ˌjuːnɪˈvɜːrsəti/",
                pos: "n.",
                meaning: "trường đại học",
                example: "I often get notices from my <strong>university</strong>."
              },
              {
                word: "important announcements",
                ipa: "/ɪmˈpɔːrtnt əˈnaʊnsmənts/",
                pos: "n. phr.",
                meaning: "các thông báo quan trọng",
                example: "Teachers send <strong>important announcements</strong> before exams."
              },
              {
                word: "school activities",
                ipa: "/skuːl ækˈtɪvətiz/",
                pos: "n. phr.",
                meaning: "các hoạt động của trường",
                example: "Our club sends emails about upcoming <strong>school activities</strong>."
              },
              {
                word: "my studies",
                ipa: "/maɪ ˈstʌdiz/",
                pos: "n. phr.",
                meaning: "việc học của tôi",
                example: "Most of my emails are about <strong>my studies</strong>."
              },
              {
                word: "study schedule",
                ipa: "/ˈstʌdi ˈskedʒuːl/",
                pos: "n. phr.",
                meaning: "lịch học",
                example: "The school emails us when our <strong>study schedule</strong> changes."
              },
              {
                word: "useful messages",
                ipa: "/ˈjuːsfl ˈmesɪdʒɪz/",
                pos: "n. phr.",
                meaning: "những tin nhắn hữu ích",
                example: "I always keep <strong>useful messages</strong> in a separate folder."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A (Mở đầu bằng mệnh đề quan hệ rút gọn + be related to)",
                text: "Most of the emails I receive are related to my studies and online services."
              },
              {
                label: "E (Ví dụ thông báo trường học & thay đổi lịch học)",
                text: "For example, I often get announcements about school activities, important dates, or changes in my study schedule."
              },
              {
                label: "Mở rộng (confirmation emails + register for an online account)",
                text: "Bổ sung email xác nhận khi đăng ký tài khoản trực tuyến hoặc mua hàng online."
              }
            ],
            modelAnswer:
              "Most of the emails I receive <strong>are related to</strong> my studies and <strong>online services</strong>. For example, I often get <strong>announcements</strong> about school activities, <strong>important dates</strong>, or changes in my <strong>study schedule</strong>. I also receive <strong>confirmation emails</strong> when I <strong>register for an online account</strong> or <strong>buy something online</strong>.",
            vocab: [
              {
                word: "are related to",
                ipa: "/ɑːr rɪˈleɪtɪd tuː/",
                pos: "phr.",
                meaning: "liên quan đến",
                example: "Most emails in my inbox <strong>are related to</strong> my studies."
              },
              {
                word: "announcements",
                ipa: "/əˈnaʊnsmənts/",
                pos: "n.",
                meaning: "các thông báo",
                example: "I often get <strong>announcements</strong> about school activities."
              },
              {
                word: "important dates",
                ipa: "/ɪmˈpɔːrtnt deɪts/",
                pos: "n. phr.",
                meaning: "các ngày quan trọng (lịch thi, hạn nộp)",
                example: "I write down all <strong>important dates</strong> from school emails."
              },
              {
                word: "study schedule",
                ipa: "/ˈstʌdi ˈskedʒuːl/",
                pos: "n. phr.",
                meaning: "lịch học, thời khóa biểu",
                example: "The department emails us about changes in our <strong>study schedule</strong>."
              },
              {
                word: "confirmation emails",
                ipa: "/ˌkɑːnfərˈmeɪʃn ˈiːmeɪlz/",
                pos: "n. phr.",
                meaning: "email xác nhận (đơn hàng, tài khoản)",
                example: "I always receive <strong>confirmation emails</strong> after shopping online."
              },
              {
                word: "register for an online account",
                ipa: "/ˈredʒɪstər fɔːr ən ˈɑːnlaɪn əˈkaʊnt/",
                pos: "v. phr.",
                meaning: "đăng ký một tài khoản trực tuyến",
                example: "You get a code by email when you <strong>register for an online account</strong>."
              },
              {
                word: "buy something online",
                ipa: "/baɪ ˈsʌmθɪŋ ˈɑːnlaɪn/",
                pos: "v. phr.",
                meaning: "mua thứ gì đó trên mạng",
                example: "Stores send receipts whenever I <strong>buy something online</strong>."
              },
              {
                word: "online services",
                ipa: "/ˈɑːnlaɪn ˈsɜːrvɪsɪz/",
                pos: "n. phr.",
                meaning: "các dịch vụ trực tuyến",
                example: "Banking apps and <strong>online services</strong> often notify me via email."
              }
            ]
          }
        }
      }
    ]
  },

  // ==========================================================================
  // ĐỀ 09: ADVERTISING
  // ==========================================================================
  {
    id: "topic-advertising",
    number: "09",
    title: "Advertising",
    titleVi: "Quảng cáo & Thói quen mua sắm",
    description:
      "Luyện 3 câu hỏi về việc chú ý đến quảng cáo xung quanh, nơi bạn thường thấy quảng cáo và trải nghiệm mua đồ vì bị thu hút bởi quảng cáo.",
    questionsCount: 3,
    questions: [
      {
        id: "ads_q1",
        num: 1,
        prompt: "Do you often notice advertisements around you?",
        analysis: {
          questionType: "Câu hỏi Yes/No về tần suất chú ý ('Do you often notice...'). Khẳng định mức độ thường gặp, nêu nơi thấy và cảm nhận hai mặt (thú vị vs phiền toái).",
          tense: "Hiện tại đơn ('Yes, quite often. I see...' hoặc 'Yes, definitely. I come across...').",
          length: "3–4 câu cân bằng (Band 5.0 ~38 từ | Band 6.5 ~45 từ), phản ánh thực tế quảng cáo trên Facebook, TikTok, YouTube."
        },
        pitfalls: [
          "Nhầm tính từ đuôi '-ing' và '-ed' ('annoying' dùng để mô tả quảng cáo gây phiền, không nói 'ads are annoyed').",
          "Phát âm sai từ 'advertisements' (/ˌædvərˈtaɪzmənts/ hoặc /ədˈvɜːrtɪsmənts/) và 'interrupt' (/ˌɪntəˈrʌpt/).",
          "Quên số nhiều khi nói chung ('advertisements', 'interesting products', 'special discounts')."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A (Khẳng định + Thời điểm thường thấy)",
                text: "Yes, quite often. I see advertisements almost every day, especially when I use social media or watch videos online."
              },
              {
                label: "Cảm nhận hai mặt (interesting vs annoying)",
                text: "Some advertisements are interesting, but others can be annoying because they appear too frequently."
              },
              {
                label: "Phản ứng thực tế (skip them)",
                text: "Sometimes, I just skip them."
              }
            ],
            modelAnswer:
              "Yes, <strong>quite often</strong>. I see <strong>advertisements</strong> almost every day, especially when I use <strong>social media</strong> or watch videos online. Some advertisements are interesting, but others can be <strong>annoying</strong> because they <strong>appear too frequently</strong>. Sometimes, I just <strong>skip them</strong>.",
            vocab: [
              {
                word: "quite often",
                ipa: "/kwaɪt ˈɔːfn/",
                pos: "adv. phr.",
                meaning: "khá thường xuyên",
                example: "Yes, <strong>quite often</strong>, because I see ads every time I go online."
              },
              {
                word: "advertisements",
                ipa: "/ədˈvɜːrtɪsmənts/",
                pos: "n.",
                meaning: "các mẩu quảng cáo",
                example: "I see <strong>advertisements</strong> almost every day on my phone."
              },
              {
                word: "social media",
                ipa: "/ˈsoʊʃl ˈmiːdiə/",
                pos: "n. phr.",
                meaning: "mạng xã hội",
                example: "Many ads show up when I use <strong>social media</strong>."
              },
              {
                word: "annoying",
                ipa: "/əˈnɔɪɪŋ/",
                pos: "adj.",
                meaning: "gây khó chịu, phiền toái",
                example: "Long ads before a short video can be really <strong>annoying</strong>."
              },
              {
                word: "appear too frequently",
                ipa: "/əˈpɪr tuː ˈfriːkwəntli/",
                pos: "v. phr.",
                meaning: "xuất hiện quá thường xuyên",
                example: "Some commercials are boring because they <strong>appear too frequently</strong>."
              },
              {
                word: "skip them",
                ipa: "/skɪp ðem/",
                pos: "v. phr.",
                meaning: "bỏ qua chúng",
                example: "When ads pop up on YouTube, I usually wait and <strong>skip them</strong>."
              },
              {
                word: "watch videos online",
                ipa: "/wɑːtʃ ˈvɪdioʊz ˈɑːnlaɪn/",
                pos: "v. phr.",
                meaning: "xem video trực tuyến",
                example: "I notice a lot of ads when I <strong>watch videos online</strong>."
              },
              {
                word: "interesting",
                ipa: "/ˈɪntrəstɪŋ/",
                pos: "adj.",
                meaning: "thú vị, hấp dẫn",
                example: "Some funny ads are quite <strong>interesting</strong> to watch."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A (Mở đầu mạnh + cụm động từ 'come across')",
                text: "Yes, definitely. I come across advertisements almost everywhere, especially on social media platforms like Facebook, TikTok, and YouTube."
              },
              {
                label: "Mặt tích cực (catch my attention + special discounts)",
                text: "Một số thu hút sự chú ý (catch my attention) vì giới thiệu sản phẩm thú vị hoặc giảm giá đặc biệt (special discounts)."
              },
              {
                label: "Mặt hạn chế (However + find them annoying + interrupt)",
                text: "Tuy nhiên đôi lúc thấy phiền (find them annoying) vì chúng làm gián đoạn (interrupt) video đang xem."
              }
            ],
            modelAnswer:
              "<strong>Yes, definitely.</strong> I <strong>come across</strong> advertisements almost everywhere, especially on <strong>social media platforms</strong> like Facebook, TikTok, and YouTube. Some of them <strong>catch my attention</strong> because they introduce interesting products or <strong>special discounts</strong>. <strong>However</strong>, I sometimes <strong>find them annoying</strong> because they <strong>interrupt</strong> the videos I'm watching.",
            vocab: [
              {
                word: "come across",
                ipa: "/kʌm əˈkrɔːs/",
                pos: "phr. v.",
                meaning: "tình cờ bắt gặp",
                example: "I <strong>come across</strong> advertisements almost everywhere I go."
              },
              {
                word: "social media platforms",
                ipa: "/ˈsoʊʃl ˈmiːdiə ˈplætfɔːrmz/",
                pos: "n. phr.",
                meaning: "các nền tảng mạng xã hội",
                example: "Brands advertise heavily on <strong>social media platforms</strong>."
              },
              {
                word: "catch my attention",
                ipa: "/kætʃ maɪ əˈtenʃn/",
                pos: "v. phr.",
                meaning: "thu hút sự chú ý của tôi",
                example: "Creative product videos easily <strong>catch my attention</strong>."
              },
              {
                word: "special discounts",
                ipa: "/ˈspeʃl ˈdɪskaʊnts/",
                pos: "n. phr.",
                meaning: "các ưu đãi giảm giá đặc biệt",
                example: "Students often click on ads offering <strong>special discounts</strong>."
              },
              {
                word: "find them annoying",
                ipa: "/faɪnd ðem əˈnɔɪɪŋ/",
                pos: "v. phr.",
                meaning: "cảm thấy chúng gây khó chịu",
                example: "I sometimes <strong>find them annoying</strong> when I am in a hurry."
              },
              {
                word: "interrupt",
                ipa: "/ˌɪntəˈrʌpt/",
                pos: "v.",
                meaning: "làm gián đoạn, chen ngang",
                example: "Mid-video ads often <strong>interrupt</strong> the clips I'm watching."
              },
              {
                word: "introduce",
                ipa: "/ˌɪntrəˈduːs/",
                pos: "v.",
                meaning: "giới thiệu",
                example: "Good commercials <strong>introduce</strong> useful new products clearly."
              },
              {
                word: "almost everywhere",
                ipa: "/ˈɔːlmoʊst ˈevriwer/",
                pos: "adv. phr.",
                meaning: "gần như ở khắp mọi nơi",
                example: "Digital ads appear <strong>almost everywhere</strong> nowadays."
              }
            ]
          }
        }
      },
      {
        id: "ads_q2",
        num: 2,
        prompt: "Where do you usually see or hear advertisements?",
        analysis: {
          questionType: "Câu hỏi nơi chốn & thói quen ('Where do you usually...'). Kể các kênh online (mạng xã hội, YouTube, TikTok) rồi mở rộng sang ngoài đời (biển quảng cáo, trung tâm thương mại).",
          tense: "Hiện tại đơn ('I usually see...' hoặc 'I mostly see...').",
          length: "2–3 câu rõ ràng (Band 5.0 ~24 từ | Band 6.5 ~47 từ), liệt kê cụ thể địa điểm trực tuyến và ngoài trời."
        },
        pitfalls: [
          "Dùng sai giới từ địa điểm: 'on social media / websites', 'along the streets', 'in shopping malls'.",
          "Dùng sai 'advertisements of clothes' thay vì tự nhiên là 'advertisements for clothes, food, and electronic products'.",
          "Quên '-s' trong danh từ số nhiều ('platforms', 'websites', 'billboards', 'shopping malls')."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A (Nơi thấy nhiều nhất - social media)",
                text: "I usually see advertisements on social media, especially Facebook and TikTok."
              },
              {
                label: "E (Kênh xem video trực tuyến)",
                text: "I also see them when watching YouTube videos"
              },
              {
                label: "Mở rộng ngoài đời thực (shopping malls)",
                text: "or walking around shopping malls."
              }
            ],
            modelAnswer:
              "I usually see advertisements on <strong>social media</strong>, especially Facebook and TikTok. I also see them when <strong>watching YouTube videos</strong> or <strong>walking around</strong> <strong>shopping malls</strong>.",
            vocab: [
              {
                word: "social media",
                ipa: "/ˈsoʊʃl ˈmiːdiə/",
                pos: "n. phr.",
                meaning: "mạng xã hội",
                example: "I usually see advertisements on <strong>social media</strong> every day."
              },
              {
                word: "watching YouTube videos",
                ipa: "/ˈwɑːtʃɪŋ ˈjuːtuːb ˈvɪdioʊz/",
                pos: "v. phr.",
                meaning: "xem video trên YouTube",
                example: "Short ads often play when I am <strong>watching YouTube videos</strong>."
              },
              {
                word: "walking around",
                ipa: "/ˈwɔːkɪŋ əˈraʊnd/",
                pos: "v. phr.",
                meaning: "đi dạo quanh",
                example: "I see colorful posters when <strong>walking around</strong> the mall."
              },
              {
                word: "shopping malls",
                ipa: "/ˈʃɑːpɪŋ mɔːlz/",
                pos: "n. phr.",
                meaning: "các trung tâm thương mại",
                example: "Big <strong>shopping malls</strong> display ads on bright screens."
              },
              {
                word: "advertisements",
                ipa: "/ədˈvɜːrtɪsmənts/",
                pos: "n.",
                meaning: "quảng cáo",
                example: "There are <strong>advertisements</strong> on almost every app I use."
              },
              {
                word: "Facebook and TikTok",
                ipa: "/ˈfeɪsbʊk ænd ˈtɪktɑːk/",
                pos: "n. phr.",
                meaning: "nền tảng Facebook và TikTok",
                example: "Young people see lots of ads on <strong>Facebook and TikTok</strong>."
              },
              {
                word: "on TV",
                ipa: "/ɑːn ˌtiːˈviː/",
                pos: "adv. phr.",
                meaning: "trên truyền hình",
                example: "My parents still watch many commercials <strong>on TV</strong>."
              },
              {
                word: "billboards",
                ipa: "/ˈbɪlbɔːrdz/",
                pos: "n.",
                meaning: "biển quảng cáo cỡ lớn",
                example: "There are huge <strong>billboards</strong> near busy crossroads."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A (Kênh trực tuyến chính)",
                text: "I mostly see advertisements on social media platforms and websites."
              },
              {
                label: "E (Ví dụ sản phẩm hay thấy khi lướt TikTok/YouTube)",
                text: "For example, when I watch YouTube videos or scroll through TikTok, I often see advertisements for clothes, food, and electronic products."
              },
              {
                label: "Mở rộng ngoài trời (Apart from that + large billboards)",
                text: "Dùng 'Apart from that' để kể thêm biển quảng cáo lớn dọc đường phố (large billboards along the streets) và trong trung tâm thương mại."
              }
            ],
            modelAnswer:
              "I mostly see advertisements on <strong>social media platforms</strong> and websites. For example, when I watch YouTube videos or <strong>scroll through</strong> TikTok, I often see <strong>advertisements for</strong> clothes, food, and <strong>electronic products</strong>. <strong>Apart from that</strong>, I sometimes see <strong>large billboards</strong> <strong>along the streets</strong> or advertisements in <strong>shopping malls</strong>.",
            vocab: [
              {
                word: "social media platforms",
                ipa: "/ˈsoʊʃl ˈmiːdiə ˈplætfɔːrmz/",
                pos: "n. phr.",
                meaning: "các nền tảng mạng xã hội",
                example: "I mostly see ads on <strong>social media platforms</strong> and websites."
              },
              {
                word: "scroll through",
                ipa: "/skroʊl θruː/",
                pos: "phr. v.",
                meaning: "lướt xem (trên màn hình)",
                example: "Whenever I <strong>scroll through</strong> TikTok, I see new fashion ads."
              },
              {
                word: "advertisements for",
                ipa: "/ədˈvɜːrtɪsmənts fɔːr/",
                pos: "n. phr.",
                meaning: "quảng cáo cho (sản phẩm gì)",
                example: "I often see <strong>advertisements for</strong> clothes and street food."
              },
              {
                word: "electronic products",
                ipa: "/ɪˌlekˈtrɑːnɪk ˈprɑːdʌkts/",
                pos: "n. phr.",
                meaning: "các sản phẩm điện tử",
                example: "Tech brands promote <strong>electronic products</strong> on YouTube."
              },
              {
                word: "apart from that",
                ipa: "/əˈpɑːrt frʌm ðæt/",
                pos: "phr.",
                meaning: "ngoài ra, bên cạnh đó",
                example: "<strong>Apart from that</strong>, I also notice posters at bus stops."
              },
              {
                word: "large billboards",
                ipa: "/lɑːrdʒ ˈbɪlbɔːrdz/",
                pos: "n. phr.",
                meaning: "các biển quảng cáo cỡ lớn",
                example: "There are <strong>large billboards</strong> lighting up the main streets."
              },
              {
                word: "along the streets",
                ipa: "/əˈlɔːŋ ðə striːts/",
                pos: "adv. phr.",
                meaning: "dọc theo các con đường",
                example: "I see colorful banners <strong>along the streets</strong> on my way home."
              },
              {
                word: "websites",
                ipa: "/ˈwebsaɪts/",
                pos: "n.",
                meaning: "các trang web",
                example: "Banner ads appear on almost all news <strong>websites</strong>."
              }
            ]
          }
        }
      },
      {
        id: "ads_q3",
        num: 3,
        prompt: "Have you ever bought something because of an advertisement?",
        analysis: {
          questionType: "Câu hỏi trải nghiệm quá khứ ('Have you ever bought...'). Xác nhận bằng Hiện tại hoàn thành rồi kể lại câu chuyện mua hàng bằng Quá khứ đơn.",
          tense: "Hiện tại hoàn thành mở đầu ('Yes, I have.') + Quá khứ đơn kể trải nghiệm ('bought', 'looked', 'were', 'showed', 'offered', 'decided', 'worked').",
          length: "4–5 câu có cốt truyện rõ ràng (Band 5.0 ~42 từ | Band 6.5 ~61 từ), gồm món đồ đã mua, lý do bị thu hút và kết quả hài lòng."
        },
        pitfalls: [
          "Quên dùng V-ing sau 'remember' khi nhớ lại việc đã làm trong quá khứ ('I remember buying...', không dùng 'I remember to buy').",
          "Quên chuyển động từ sang Quá khứ đơn khi kể chuyện ('bought', 'showed', 'offered', 'became', 'decided', 'didn't regret').",
          "Quên '-s' trong cụm 'a pair of shoes' và 'a pair of headphones'."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A + E (Xác nhận + Kể món đồ đã mua)",
                text: "Yes, I have. I remember buying a pair of shoes after seeing an advertisement on Facebook."
              },
              {
                label: "R (Lý do thu hút - looked nice & on sale)",
                text: "The shoes looked really nice, and they were on sale at that time."
              },
              {
                label: "Kết quả & Cảm xúc (Luckily + happy with my purchase)",
                text: "Luckily, the quality was quite good, so I was happy with my purchase."
              }
            ],
            modelAnswer:
              "Yes, I have. I <strong>remember buying</strong> a <strong>pair of shoes</strong> after seeing an advertisement on Facebook. The shoes looked really nice, and they were <strong>on sale</strong> at that time. <strong>Luckily</strong>, the <strong>quality</strong> was quite good, so I was <strong>happy with my purchase</strong>.",
            vocab: [
              {
                word: "remember buying",
                ipa: "/rɪˈmembər ˈbaɪɪŋ/",
                pos: "v. phr.",
                meaning: "nhớ đã từng mua",
                example: "I <strong>remember buying</strong> a nice jacket after seeing a Facebook ad."
              },
              {
                word: "pair of shoes",
                ipa: "/per əv ʃuːz/",
                pos: "n. phr.",
                meaning: "một đôi giày",
                example: "I bought a <strong>pair of shoes</strong> online last month."
              },
              {
                word: "on sale",
                ipa: "/ɑːn seɪl/",
                pos: "adj. phr.",
                meaning: "đang giảm giá",
                example: "The shoes were <strong>on sale</strong> at that time, so I ordered them."
              },
              {
                word: "at that time",
                ipa: "/æt ðæt taɪm/",
                pos: "adv. phr.",
                meaning: "vào thời điểm đó",
                example: "I needed new sneakers <strong>at that time</strong>."
              },
              {
                word: "luckily",
                ipa: "/ˈlʌkɪli/",
                pos: "adv.",
                meaning: "may mắn thay",
                example: "<strong>Luckily</strong>, the shoes fit me well and looked great."
              },
              {
                word: "quality",
                ipa: "/ˈkwɑːləti/",
                pos: "n.",
                meaning: "chất lượng",
                example: "The <strong>quality</strong> was quite good for the price."
              },
              {
                word: "happy with my purchase",
                ipa: "/ˈhæpi wɪð maɪ ˈpɜːrtʃəs/",
                pos: "adj. phr.",
                meaning: "hài lòng với món đồ mình đã mua",
                example: "The bag arrived quickly, and I was very <strong>happy with my purchase</strong>."
              },
              {
                word: "advertisement",
                ipa: "/ˌædvərˈtaɪzmənt/",
                pos: "n.",
                meaning: "mẩu quảng cáo",
                example: "I clicked on the link after seeing an <strong>advertisement</strong> on Facebook."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A + E (Mở đầu kể chuyện - There was a time when...)",
                text: "Yes, I have. There was a time when I bought a pair of headphones after seeing an advertisement on Facebook."
              },
              {
                label: "R (Điểm thuyết phục + Kiểm tra đánh giá khách hàng)",
                text: "Quảng cáo giới thiệu tính năng (features) và ưu đãi giảm giá (special discount) khiến mình hứng thú; sau khi xem đánh giá khách hàng (customer reviews) thì quyết định mua."
              },
              {
                label: "Kết quả (Fortunately + didn't regret my decision)",
                text: "May mắn là tai nghe hoạt động khá tốt nên không hối hận với quyết định của mình."
              }
            ],
            modelAnswer:
              "Yes, I have. <strong>There was a time when</strong> I bought a <strong>pair of headphones</strong> after seeing an advertisement on Facebook. The advertisement showed some of their <strong>features</strong> and <strong>offered a special discount</strong>, so I <strong>became interested in</strong> the product. After checking a few <strong>customer reviews</strong>, I decided to buy them. <strong>Fortunately</strong>, they worked quite well, so I <strong>didn't regret my decision</strong>.",
            vocab: [
              {
                word: "there was a time when",
                ipa: "/ðer wʌz ə taɪm wen/",
                pos: "phr.",
                meaning: "đã có một lần khi mà...",
                example: "<strong>There was a time when</strong> I bought a gadget from a Facebook ad."
              },
              {
                word: "pair of headphones",
                ipa: "/per əv ˈhedfoʊnz/",
                pos: "n. phr.",
                meaning: "một chiếc tai nghe chụp tai",
                example: "I ordered a wireless <strong>pair of headphones</strong> for studying."
              },
              {
                word: "features",
                ipa: "/ˈfiːtʃərz/",
                pos: "n.",
                meaning: "các tính năng",
                example: "The short video showed all the useful <strong>features</strong> of the product."
              },
              {
                word: "offered a special discount",
                ipa: "/ˈɔːfərd ə ˈspeʃl ˈdɪskaʊnt/",
                pos: "v. phr.",
                meaning: "đưa ra ưu đãi giảm giá đặc biệt",
                example: "The shop <strong>offered a special discount</strong> for first-time buyers."
              },
              {
                word: "became interested in",
                ipa: "/bɪˈkeɪm ˈɪntrəstɪd ɪn/",
                pos: "v. phr.",
                meaning: "trở nên hứng thú với",
                example: "I <strong>became interested in</strong> the product after watching the demo."
              },
              {
                word: "customer reviews",
                ipa: "/ˈkʌstəmər rɪˈvjuːz/",
                pos: "n. phr.",
                meaning: "đánh giá của khách hàng",
                example: "I always read <strong>customer reviews</strong> before buying anything online."
              },
              {
                word: "fortunately",
                ipa: "/ˈfɔːrtʃənətli/",
                pos: "adv.",
                meaning: "may mắn thay",
                example: "<strong>Fortunately</strong>, the headphones worked even better than expected."
              },
              {
                word: "regret my decision",
                ipa: "/rɪˈɡret maɪ dɪˈsɪʒn/",
                pos: "v. phr.",
                meaning: "hối hận về quyết định của mình",
                example: "The quality was great, so I didn't <strong>regret my decision</strong>."
              }
            ]
          }
        }
      }
    ]
  },

  // ==========================================================================
  // ĐỀ 10: YOUR BIGGEST ACHIEVEMENT
  // ==========================================================================
  {
    id: "topic-biggest-achievement",
    number: "10",
    title: "Your biggest achievement",
    titleVi: "Thành tựu lớn nhất của bản thân",
    description:
      "Luyện 3 câu hỏi về thành tựu lớn nhất bạn từng đạt được, cảm xúc khi đạt được điều đó và người hoặc yếu tố đã giúp bạn thành công.",
    questionsCount: 3,
    questions: [
      {
        id: "achievement_q1",
        num: 1,
        prompt: "What is the biggest achievement you have made so far?",
        analysis: {
          questionType: "Câu hỏi chia sẻ thành tựu cá nhân ('What is the biggest achievement...'). Áp dụng A-R-E (Achievement → Past effort example → Result/Feeling).",
          tense: "Hiện tại đơn giới thiệu thành tựu + Quá khứ đơn kể quá trình cố gắng ('had to study', 'changed').",
          length: "3 câu ngắn gọn (~36–39 từ), dùng mốc quen thuộc là thi đỗ đại học."
        },
        pitfalls: [
          "Dùng thiếu V-ing sau 'is' khi nói thành tựu là một việc làm ('My biggest achievement is pass' → sai; đúng: 'is passing...').",
          "Dùng nhầm 'go to outside' hoặc 'stay at home/stay home' sai giới từ.",
          "Quên chia quá khứ động từ khi kể lại nỗ lực trước kỳ thi ('had to...', 'changed')."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A (Thành tựu lớn nhất - thi đỗ đại học)",
                text: "My biggest achievement so far is passing my university entrance exam."
              },
              {
                label: "E (Ví dụ sự cố gắng - tái sử dụng 'study hard', 'stay home')",
                text: "I had to study hard every day and stay home on weekends to review."
              },
              {
                label: "Kết quả / Cảm xúc (Tái sử dụng 'feel very happy')",
                text: "Getting into my dream school made my parents feel very happy."
              }
            ],
            modelAnswer:
              "My <strong>biggest achievement</strong> so far is <strong>passing my university entrance exam</strong>. I had to <strong>study hard</strong> every day and <strong>stay home</strong> on weekends to review. Getting into my dream school made my parents <strong>feel very happy</strong>.",
            vocab: [
              {
                word: "biggest achievement",
                ipa: "/ˈbɪɡɪst əˈtʃiːvmənt/",
                pos: "n. phr.",
                meaning: "thành tựu lớn nhất",
                example: "My <strong>biggest achievement</strong> so far is passing a big exam."
              },
              {
                word: "passing my university entrance exam",
                ipa: "/ˈpæsɪŋ maɪ ˌjuːnɪˈvɜːrsəti ˈentrəns ɪɡˈzæm/",
                pos: "n. phr.",
                meaning: "thi đỗ kỳ thi tuyển sinh đại học",
                example: "<strong>Passing my university entrance exam</strong> made me proud."
              },
              {
                word: "study hard",
                ipa: "/ˈstʌdi hɑːrd/",
                pos: "v. phr.",
                meaning: "học tập chăm chỉ",
                example: "I had to <strong>study hard</strong> for many months."
              },
              {
                word: "stay home",
                ipa: "/steɪ hoʊm/",
                pos: "v. phr.",
                meaning: "ở nhà",
                example: "I chose to <strong>stay home</strong> on weekends to review lessons."
              },
              {
                word: "feel very happy",
                ipa: "/fiːl ˈveri ˈhæpi/",
                pos: "v. phr.",
                meaning: "cảm thấy rất vui",
                example: "Good news made my parents <strong>feel very happy</strong>."
              },
              {
                word: "dream school",
                ipa: "/driːm skuːl/",
                pos: "n. phr.",
                meaning: "ngôi trường mơ ước",
                example: "I worked hard to get into my <strong>dream school</strong>."
              },
              {
                word: "so far",
                ipa: "/soʊ fɑːr/",
                pos: "adv. phr.",
                meaning: "cho đến bây giờ",
                example: "That is the best result I have got <strong>so far</strong>."
              },
              {
                word: "get a certificate",
                ipa: "/ɡet ə sərˈtɪfɪkət/",
                pos: "v. phr.",
                meaning: "đạt được một chứng chỉ",
                example: "My next goal is to <strong>get a certificate</strong> in English."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A (Mở đầu tự nhiên - I'd say + proudest achievement)",
                text: "I'd say my proudest achievement so far is getting into my dream university."
              },
              {
                label: "E (Ví dụ sự hy sinh - tái sử dụng 'tight deadlines', 'close friends')",
                text: "Phải xoay xở với hạn chót gấp và tạm gác việc đi chơi với bạn thân suốt nhiều tháng."
              },
              {
                label: "Kết quả / Ý nghĩa (Tái sử dụng 'meaningful')",
                text: "Đỗ kỳ thi đó thực sự ý nghĩa (meaningful) và thay đổi cuộc sống của mình."
              }
            ],
            modelAnswer:
              "<strong>I'd say</strong> my <strong>proudest achievement</strong> so far is <strong>getting into my dream university</strong>. I had to handle <strong>tight deadlines</strong> and give up going out with <strong>close friends</strong> for months. Passing that exam was truly <strong>meaningful</strong> and changed my life.",
            vocab: [
              {
                word: "proudest achievement",
                ipa: "/ˈpraʊdɪst əˈtʃiːvmənt/",
                pos: "n. phr.",
                meaning: "thành tựu đáng tự hào nhất",
                example: "Graduating with honors is my <strong>proudest achievement</strong>."
              },
              {
                word: "getting into my dream university",
                ipa: "/ˈɡetɪŋ ˈɪntuː maɪ driːm ˌjuːnɪˈvɜːrsəti/",
                pos: "n. phr.",
                meaning: "trúng tuyển vào trường đại học mơ ước",
                example: "<strong>Getting into my dream university</strong> took real effort."
              },
              {
                word: "tight deadlines",
                ipa: "/taɪt ˈdedlaɪnz/",
                pos: "n. phr.",
                meaning: "những hạn chót gấp gáp",
                example: "Students often handle <strong>tight deadlines</strong> before exams."
              },
              {
                word: "close friends",
                ipa: "/kloʊs frendz/",
                pos: "n. phr.",
                meaning: "những người bạn thân",
                example: "I had less time to hang out with <strong>close friends</strong>."
              },
              {
                word: "meaningful",
                ipa: "/ˈmiːnɪŋfl/",
                pos: "adj.",
                meaning: "đầy ý nghĩa",
                example: "Receiving that scholarship was a <strong>meaningful</strong> moment."
              },
              {
                word: "pay off",
                ipa: "/peɪ ɒf/",
                pos: "phr. v.",
                meaning: "được đền đáp xứng đáng",
                example: "All my late nights finally <strong>paid off</strong>."
              },
              {
                word: "overcome challenges",
                ipa: "/ˌoʊvərˈkʌm ˈtʃælɪndʒɪz/",
                pos: "v. phr.",
                meaning: "vượt qua các thử thách",
                example: "Working hard taught me how to <strong>overcome challenges</strong>."
              },
              {
                word: "turning point",
                ipa: "/ˈtɜːrnɪŋ pɔɪnt/",
                pos: "n. phr.",
                meaning: "bước ngoặt quan trọng",
                example: "Entering university was a big <strong>turning point</strong> for me."
              }
            ]
          }
        }
      },
      {
        id: "achievement_q2",
        num: 2,
        prompt: "How did you feel when you achieved it?",
        analysis: {
          questionType: "Câu hỏi cảm xúc trong quá khứ ('How did you feel...'). Áp dụng A-R-E (Immediate feeling → Celebration example → Lasting result).",
          tense: "Quá khứ đơn xuyên suốt ('saw', 'felt', 'called', 'had', 'disappeared', 'gave').",
          length: "3 câu ngắn gọn (~35–39 từ), dùng cảm xúc tự nhiên và bữa ăn mừng cùng gia đình."
        },
        pitfalls: [
          "Lẫn lộn thì Hiện tại đơn và Quá khứ đơn ('When I see my score, I feel...' → sai; phải là 'saw... felt...').",
          "Nhầm danh từ 'pride' và tính từ 'proud' (đúng: 'felt really proud').",
          "Dùng 'celebrate a party' (đúng: 'celebrate' đi thẳng hoặc 'had tasty food together to celebrate')."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A (Cảm xúc đầu tiên khi xem điểm)",
                text: "When I saw my score, I felt really proud and excited."
              },
              {
                label: "E (Ví dụ ăn mừng - tái sử dụng 'tasty food')",
                text: "Gọi điện cho bố mẹ và cùng ăn món ngon: I called my parents right away, and we had tasty food together to celebrate."
              },
              {
                label: "Kết quả cảm xúc (Tái sử dụng 'feel relaxed' ở quá khứ)",
                text: "Lo lắng tan biến và cuối cùng thấy nhẹ nhõm: All my worry disappeared, and I finally felt relaxed."
              }
            ],
            modelAnswer:
              "When I saw my score, I felt <strong>really proud</strong> and excited. I called my parents right away, and we had <strong>tasty food</strong> together to celebrate. All my worry disappeared, and I finally <strong>felt relaxed</strong>.",
            vocab: [
              {
                word: "really proud",
                ipa: "/ˈriːəli praʊd/",
                pos: "adj. phr.",
                meaning: "thực sự tự hào",
                example: "When I saw my exam score, I felt <strong>really proud</strong>."
              },
              {
                word: "tasty food",
                ipa: "/ˈteɪsti fuːd/",
                pos: "n. phr.",
                meaning: "đồ ăn ngon",
                example: "My family had <strong>tasty food</strong> together to celebrate."
              },
              {
                word: "felt relaxed",
                ipa: "/felt rɪˈlækst/",
                pos: "v. phr.",
                meaning: "đã cảm thấy thư giãn, nhẹ nhõm",
                example: "After the exam ended, I finally <strong>felt relaxed</strong>."
              },
              {
                word: "excited",
                ipa: "/ɪkˈsaɪtɪd/",
                pos: "adj.",
                meaning: "phấn khích, hào hứng",
                example: "My classmates were super <strong>excited</strong> about the results."
              },
              {
                word: "right away",
                ipa: "/raɪt əˈweɪ/",
                pos: "adv. phr.",
                meaning: "ngay lập tức",
                example: "I texted my best friend <strong>right away</strong>."
              },
              {
                word: "celebrate",
                ipa: "/ˈselɪbreɪt/",
                pos: "v.",
                meaning: "ăn mừng, kỷ niệm",
                example: "We went out for dinner to <strong>celebrate</strong>."
              },
              {
                word: "good score",
                ipa: "/ɡʊd skɔːr/",
                pos: "n. phr.",
                meaning: "điểm số cao / tốt",
                example: "Studying every evening brought me a <strong>good score</strong>."
              },
              {
                word: "smile a lot",
                ipa: "/smaɪl ə lɒt/",
                pos: "v. phr.",
                meaning: "cười rất nhiều",
                example: "My mom started to <strong>smile a lot</strong> when I told her."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A (Mở đầu tự nhiên - Honestly + over the moon + deeply relieved)",
                text: "Cảm thấy sung sướng tột độ (over the moon) và nhẹ nhõm sâu sắc (deeply relieved) khi có kết quả."
              },
              {
                label: "E (Ví dụ ăn mừng - tái sử dụng 'a little reward')",
                text: "Sau nhiều tháng áp lực, ăn mừng cùng gia đình giống như một phần thưởng nhỏ (a little reward)."
              },
              {
                label: "Kết quả (Tái sử dụng 'peace of mind' + boosted my confidence)",
                text: "Mang lại sự an tâm thực sự và tăng thêm tự tin (boosted my confidence)."
              }
            ],
            modelAnswer:
              "<strong>Honestly,</strong> I felt <strong>over the moon</strong> and deeply <strong>relieved</strong> when the result came out. After months of pressure, celebrating with my family felt like <strong>a little reward</strong>. It gave me real <strong>peace of mind</strong> and <strong>boosted my confidence</strong>.",
            vocab: [
              {
                word: "over the moon",
                ipa: "/ˈoʊvər ðə muːn/",
                pos: "idiom",
                meaning: "vui sướng tột độ",
                example: "I was <strong>over the moon</strong> when I saw my acceptance letter."
              },
              {
                word: "relieved",
                ipa: "/rɪˈliːvd/",
                pos: "adj.",
                meaning: "nhẹ nhõm, trút bỏ được lo âu",
                example: "Everyone felt deeply <strong>relieved</strong> after the final score came out."
              },
              {
                word: "a little reward",
                ipa: "/ə ˈlɪtl rɪˈwɔːrd/",
                pos: "n. phr.",
                meaning: "một phần thưởng nhỏ xứng đáng",
                example: "A cozy family dinner felt like <strong>a little reward</strong>."
              },
              {
                word: "peace of mind",
                ipa: "/piːs əv maɪnd/",
                pos: "n. phr.",
                meaning: "sự bình yên, nhẹ nhõm trong tâm trí",
                example: "Knowing I passed gave me real <strong>peace of mind</strong>."
              },
              {
                word: "boosted my confidence",
                ipa: "/ˈbuːstɪd maɪ ˈkɒnfɪdəns/",
                pos: "v. phr.",
                meaning: "làm tăng sự tự tin của tôi",
                example: "Reaching that goal <strong>boosted my confidence</strong> a lot."
              },
              {
                word: "months of pressure",
                ipa: "/mʌnθs əv ˈpreʃər/",
                pos: "n. phr.",
                meaning: "nhiều tháng chịu áp lực",
                example: "After <strong>months of pressure</strong>, I could finally rest."
              },
              {
                word: "unforgettable moment",
                ipa: "/ˌʌnfərˈɡetəbl ˈmoʊmənt/",
                pos: "n. phr.",
                meaning: "khoảnh khắc khó quên",
                example: "Hearing my mom cheer was an <strong>unforgettable moment</strong>."
              },
              {
                word: "worth the effort",
                ipa: "/wɜːrθ ði ˈefərt/",
                pos: "adj. phr.",
                meaning: "xứng đáng với công sức bỏ ra",
                example: "Seeing the good result made everything <strong>worth the effort</strong>."
              }
            ]
          }
        }
      },
      {
        id: "achievement_q3",
        num: 3,
        prompt: "Who or what helped you to reach that achievement?",
        analysis: {
          questionType: "Câu hỏi về người/yếu tố hỗ trợ trong quá khứ ('Who or what helped you...'). Áp dụng A-R-E (Key people → Specific actions example → Feeling/Result).",
          tense: "Quá khứ đơn ('helped', 'cooked', 'studied', 'made', 'guided', 'cheered').",
          length: "3 câu ngắn gọn (~34–39 từ), nhắc đến cha mẹ, thầy cô và bạn thân."
        },
        pitfalls: [
          "Quên 'to' hoặc V nguyên mẫu sau 'helped me' (đúng: 'helped me to reach' hoặc 'helped me reach').",
          "Chia sai quá khứ của 'study' (đúng: 'studied') hoặc 'make' (đúng: 'made').",
          "Chỉ nêu mỗi tên người ('My parents') mà thiếu ví dụ cụ thể họ đã làm gì."
        ],
        levels: {
          b1: {
            strategy: [
              {
                label: "A (Người giúp đỡ nhiều nhất)",
                text: "My parents and teachers helped me the most to reach my goal."
              },
              {
                label: "E (Ví dụ cụ thể của mẹ và bạn bè - For example)",
                text: "Mẹ nấu ăn ngon mỗi ngày, bạn bè cùng ôn bài trước kỳ thi: For example, my mom cooked healthy meals every day, and my friends studied with me before the exam."
              },
              {
                label: "Cảm xúc / Kết quả",
                text: "Sự ủng hộ của họ giúp mình tự tin: Their support made me feel confident."
              }
            ],
            modelAnswer:
              "My <strong>parents and teachers</strong> helped me the most to <strong>reach my goal</strong>. For example, my mom cooked healthy meals every day, and my friends studied with me before the exam. Their <strong>support</strong> made me feel confident.",
            vocab: [
              {
                word: "parents and teachers",
                ipa: "/ˈperənts ænd ˈtiːtʃərz/",
                pos: "n. phr.",
                meaning: "cha mẹ và thầy cô giáo",
                example: "My <strong>parents and teachers</strong> always believed in me."
              },
              {
                word: "reach my goal",
                ipa: "/riːtʃ maɪ ɡoʊl/",
                pos: "v. phr.",
                meaning: "đạt được mục tiêu của tôi",
                example: "Good advice helped me <strong>reach my goal</strong>."
              },
              {
                word: "support",
                ipa: "/səˈpɔːrt/",
                pos: "n.",
                meaning: "sự ủng hộ, hỗ trợ",
                example: "Their warm <strong>support</strong> made me feel confident."
              },
              {
                word: "healthy meals",
                ipa: "/ˈhelθi miːlz/",
                pos: "n. phr.",
                meaning: "những bữa ăn lành mạnh, đủ chất",
                example: "My mom cooked <strong>healthy meals</strong> for me every evening."
              },
              {
                word: "study together",
                ipa: "/ˈstʌdi təˈɡeðər/",
                pos: "v. phr.",
                meaning: "học bài cùng nhau",
                example: "My friends and I used to <strong>study together</strong> at school."
              },
              {
                word: "feel confident",
                ipa: "/fiːl ˈkɒnfɪdənt/",
                pos: "v. phr.",
                meaning: "cảm thấy tự tin",
                example: "Practicing with a teacher helped me <strong>feel confident</strong>."
              },
              {
                word: "kind words",
                ipa: "/kaɪnd wɜːrdz/",
                pos: "n. phr.",
                meaning: "những lời động viên tử tế",
                example: "A few <strong>kind words</strong> from family meant a lot to me."
              },
              {
                word: "never give up",
                ipa: "/ˈnevər ɡɪv ʌp/",
                pos: "v. phr.",
                meaning: "không bao giờ bỏ cuộc",
                example: "My father always told me to <strong>never give up</strong>."
              }
            ]
          },
          b2: {
            strategy: [
              {
                label: "A (Mở đầu tự nhiên - To be honest + owe it to + close friends)",
                text: "Thú thật mình có được thành công đó nhờ (owe it to) cha mẹ và những người bạn thân (close friends)."
              },
              {
                label: "E (Ví dụ song song với 'while' - tái sử dụng 'feel at ease')",
                text: "Mẹ luôn giúp mình thấy nhẹ nhõm (feel at ease), trong khi thầy cô hướng dẫn từng bước (guided me step by step)."
              },
              {
                label: "Cảm xúc (Tái sử dụng 'cheered me up')",
                text: "Sự động viên (encouragement) của họ luôn làm mình phấn chấn (cheered me up) vào những ngày khó khăn."
              }
            ],
            modelAnswer:
              "<strong>To be honest,</strong> I <strong>owe it to</strong> my parents and <strong>close friends</strong>. My mom always made me <strong>feel at ease</strong>, <strong>while</strong> my teachers <strong>guided me step by step</strong>. Their <strong>encouragement</strong> always <strong>cheered me up</strong> on tough days.",
            vocab: [
              {
                word: "owe it to",
                ipa: "/oʊ ɪt tuː/",
                pos: "v. phr.",
                meaning: "có được điều gì là nhờ vào ai",
                example: "I <strong>owe it to</strong> my family for supporting me every day."
              },
              {
                word: "close friends",
                ipa: "/kloʊs frendz/",
                pos: "n. phr.",
                meaning: "những người bạn thân",
                example: "My <strong>close friends</strong> reviewed practice tests with me."
              },
              {
                word: "feel at ease",
                ipa: "/fiːl æt iːz/",
                pos: "v. phr.",
                meaning: "cảm thấy thoải mái, bớt lo âu",
                example: "My mom always made me <strong>feel at ease</strong> before exams."
              },
              {
                word: "step by step",
                ipa: "/step baɪ step/",
                pos: "adv. phr.",
                meaning: "từng bước một",
                example: "My teachers guided me <strong>step by step</strong> through hard topics."
              },
              {
                word: "encouragement",
                ipa: "/ɪnˈkɜːrɪdʒmənt/",
                pos: "n.",
                meaning: "sự động viên, khích lệ",
                example: "Their <strong>encouragement</strong> gave me strength to keep trying."
              },
              {
                word: "cheered me up",
                ipa: "/tʃɪrd miː ʌp/",
                pos: "phr. v.",
                meaning: "đã làm tôi vui lên, phấn chấn hơn",
                example: "Funny jokes from friends <strong>cheered me up</strong> on tough days."
              },
              {
                word: "tough days",
                ipa: "/tʌf deɪz/",
                pos: "n. phr.",
                meaning: "những ngày khó khăn, mệt mỏi",
                example: "Good study partners help you get through <strong>tough days</strong>."
              },
              {
                word: "stay motivated",
                ipa: "/steɪ ˈmoʊtɪveɪtɪd/",
                pos: "v. phr.",
                meaning: "giữ vững động lực",
                example: "Having clear study habits helped me <strong>stay motivated</strong>."
              }
            ]
          }
        }
      }
    ]
  }
];
