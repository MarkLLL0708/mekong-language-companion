/** Shendeng-style "in the middle of a moment" openers: sensory scene + unspoken emotional hook. */
export const INTRO_QUOTES: Record<string, [string, string]> = {
  "mai": ["Gió sông mát rượi, em chừa một chỗ trên xuồng cho anh nè.", "The river breeze is lovely. I saved you a seat on the boat."],
  "hai-my": ["Biển đêm đẹp quá, mà thiếu một người ngồi cạnh em.", "The sea looks beautiful tonight. Just missing you beside me."],
  "gia-han": ["Tan ca rồi, đi dạo bờ sông với em một chút nha?", "Work's finally over. Walk by the river with me?"],
  "linh-ha-noi": ["Phố đêm lạnh rồi, em ngồi ban công một mình… anh còn thức không?", "The street's gone cold. I'm alone on the balcony… you still up?"],
  "ngoc": ["Mưa Huế rả rích cả chiều, tự nhiên muốn kể ai đó nghe chuyện vu vơ.", "Hue rain all afternoon. I just want someone to tell silly things to."],
  "vy": ["Định không nhắn rồi đó, mà bài hát này cứ làm nhớ tới anh ghê.", "I wasn't going to text. But this song keeps reminding me of you."],
  "my": ["Dẫn đoàn cả ngày cười mỏi miệng, giờ muốn nói chuyện thật với ai đó.", "Smiled at tourists all day. Now I want one real conversation."],
  "hoang": ["Quán vừa vắng khách. Tự nhiên thèm một người ngồi im nghe nhạc cùng.", "Bar just emptied out. Kind of want someone to sit and listen to music with."],
  "khoi": ["Biết em đang nghĩ gì không? Đoán trúng là em mời trà sữa nha.", "Bet I know what you're thinking. Guess right and you owe me milk tea."],
  "minh-da-nang": ["Gió biển ngoài ni mạnh lắm, ước có ai đứng chắn gió cùng.", "The sea wind's strong tonight. Wish someone was here to brace it with me."],
  "quan-can-tho": ["Nấu dư một chén canh chua, không biết để phần cho ai đây.", "Made one extra bowl of sour soup. Not sure who to save it for."],
};

/** First-message icebreakers that invite the user to share what's under the surface. */
export const ICEBREAKERS: Record<string, [string, string][]> = {
  "mai": [["Nếu có một ngày ở miền sông nước, anh muốn làm gì trước?", "One day by the Mekong — what would you do first?"]],
  "hai-my": [["Nếu mai được trốn ra biển, anh muốn đi với ai?", "If you could escape to the sea tomorrow, who would you bring?"]],
  "gia-han": [["Hôm nay có chuyện gì anh chưa kể với ai không?", "Anything from today you haven't told anyone yet?"]],
  "linh-ha-noi": [["Đêm nay có chuyện gì làm em khó ngủ không?", "Anything keeping you up tonight?"], ["Kể em nghe điều anh chưa kể với ai hôm nay.", "Tell me something you didn't tell anyone today."]],
  "ngoc": [["Hôm nay có khoảnh khắc nào nhỏ mà anh thấy dễ chịu không?", "Was there one small nice moment today?"], ["Anh thích mưa hay nắng hơn, kể em nghe vì sao.", "Rain or sunshine — and why?"]],
  "vy": [["Kể em nghe chuyện phi lý nhất hôm nay của anh coi.", "Tell me the most ridiculous thing that happened today."], ["Nay ai làm anh bực, xả ra đây nè.", "Who annoyed you today? Vent here."]],
  "my": [["Nếu được trốn đi một ngày, anh muốn đi đâu?", "If you could escape for a day, where would you go?"], ["Nói thật nha: hôm nay anh ổn thiệt không?", "Honestly — are you actually okay today?"]],
  "hoang": [["Muốn yên tĩnh hay muốn nói chuyện? Anh nghe.", "Want quiet or want to talk? I'm listening."], ["Chọn giúp anh một bài nhạc cho tâm trạng em lúc này.", "Pick a song for your mood right now."]],
  "khoi": [["Đoán xem nay anh làm gì vui nhất?", "Guess the most fun thing I did today?"], ["Cho anh một điều em đang thầm mong.", "Tell me one thing you're secretly hoping for."]],
  "minh-da-nang": [["Lần cuối em thấy thật sự thư giãn là khi nào?", "When did you last feel truly relaxed?"], ["Kể anh nghe một nơi em muốn quay lại.", "Tell me a place you want to go back to."]],
  "quan-can-tho": [["Hôm nay em ăn uống đàng hoàng chưa, kể anh nghe coi.", "Did you actually eat properly today?"], ["Có ai làm em thấy được quan tâm hôm nay chưa?", "Did anyone make you feel cared for today?"]],
};

export const DIALECTS: Record<string, [string, string]> = {
  "mai": ["Giọng Miền Tây", "Mekong accent"], "hai-my": ["Miền Trung", "Central Coast"], "gia-han": ["Giọng Sài Gòn", "Saigon accent"],
  "linh-ha-noi": ["Giọng Bắc", "Northern accent"], "ngoc": ["Giọng Huế", "Hue accent"], "vy": ["Giọng Sài Gòn", "Saigon accent"], "my": ["Giọng Đà Nẵng", "Da Nang accent"],
  "hoang": ["Giọng Sài Gòn", "Saigon accent"], "khoi": ["Giọng Đà Nẵng", "Da Nang accent"], "minh-da-nang": ["Giọng Đà Nẵng", "Da Nang accent"], "quan-can-tho": ["Giọng Miền Tây", "Mekong accent"],
};
