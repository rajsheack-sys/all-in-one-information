# All in One Information

உலகம் முழுவதும் உள்ள செய்தி ஓடைகளை (RSS) ஒரே இடத்தில் காட்டும் இணையதளம்.

## எப்படி வேலை செய்கிறது
1. `.github/workflows/update-news.yml` ஒவ்வொரு 30 நிமிடமும் `scripts/fetch_news.py` ஐ இயக்கும்.
2. அது `feeds.json` இல் உள்ள ஊடகங்களின் தலைப்புகளைப் படித்து `data/news.json` ஐப் புதுப்பிக்கும்.
3. `index.html` அந்தக் கோப்பைப் படித்துக் காட்டும். GitHub Pages இலவசமாக இணையதளத்தை வழங்கும்.

## புதிய ஊடகம் சேர்க்க
`feeds.json` இல் ஒரு வரி சேர்க்கவும்: `{"name": "பெயர்", "category": "world", "url": "RSS முகவரி"}`
பிரிவுகள்: world, asia, europe, africa, middleeast, americas, india, tamilnadu, tamil, business, tech, science, sports

## ஆப்பாக நிறுவ
- Android (Chrome): தளத்தைத் திறந்து "ஆப்பாக நிறுவுங்கள்" பொத்தானை அழுத்தவும் அல்லது ⋮ → Install app.
- iPhone (Safari): Share → Add to Home Screen.
- கணினி (Chrome/Edge): முகவரிப் பட்டையில் உள்ள Install ஐகானை அழுத்தவும்.
