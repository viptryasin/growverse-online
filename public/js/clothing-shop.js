'use strict';

// ============================================================
// 4. CLOTHING, WINGS, WEAPONS & SKIN TONES (GROWTOPIA INSPIRED)
// ============================================================
const SKIN_TONES = [
  { id: 'classic', name: 'Klasik Ten', light: '#f6d8c0', base: '#cfa78b', shade: '#a87f64', deep: '#75533d' },
  { id: 'tan', name: 'Bronz Ten', light: '#f0bc8c', base: '#d99b66', shade: '#b57845', deep: '#7c4b23' },
  { id: 'pale', name: 'Açık Ten', light: '#fff0e6', base: '#f5d2be', shade: '#cfa690', deep: '#9c725c' },
  { id: 'dark', name: 'Koyu Ten', light: '#b0723b', base: '#8d5524', shade: '#663a14', deep: '#3f2108' },
  { id: 'alien', name: 'Uzaylı Yeşili', light: '#a7f3d0', base: '#6ee7b7', shade: '#10b981', deep: '#065f46' },
  { id: 'frost', name: 'Buz Mavisi', light: '#dbeafe', base: '#93c5fd', shade: '#3b82f6', deep: '#1e3a8a' },
  { id: 'gold', name: 'Altın Golem', light: '#fef9c3', base: '#fde047', shade: '#ca8a04', deep: '#713f12' }
];

const CLOTHING = {
  // WINGS & CAPES (Back) — ALL grant Double Jump!
  obsidian_phoenix: { id: 'obsidian_phoenix', name: 'Obsidian Ember Phoenix', slot: 'back', price: 1100, desc: 'Özel Tasarım #4: Siyah-kızıl obsidyen tüyler ve kırmızı-siyah ışın izi! Çift Zıplama!', doubleJump: true, color: '#dc2626', trail: '#ef4444' },
  davinci_wings: { id: 'davinci_wings', name: 'Da Vinci Wings', slot: 'back', price: 1200, desc: 'Resmi 4 Kare 64×64 (ld_wn2.png) — Birebir resmi ld_wn2.', doubleJump: true, slowFall: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  nightmare_devil_wings: { id: 'nightmare_devil_wings', name: 'Nightmare Devil Wings', slot: 'back', price: 980, desc: 'Growtopia 1:1 piksel kopyası! Siyah-mor kabus şeytan kanatları. Çift Zıplama + mor aura!', doubleJump: true, color: '#7e22ce', trail: '#a855f7' },
  ripper_wings: { id: 'ripper_wings', name: 'Ripper Wings', slot: 'back', price: 720, desc: 'Growtopia 1:1 piksel kopyası! Kızıl-siyah enerji şeritli kanatlar. Çift Zıplama!', doubleJump: true, color: '#dc2626', trail: '#ef4444' },
  // === OFFICIAL GROWTOPIA WINGS (PAKET 1-4: 41 VERIFIED WINGS) ===
  gt_fairy_wings: { id: 'gt_fairy_wings', name: 'Fairy Wings', slot: 'back', price: 450, desc: '2 Kare Çırpma · Klasik — Pembe peri kanadı.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_crimson_eagle_wings: { id: 'gt_crimson_eagle_wings', name: 'Crimson Eagle Wings', slot: 'back', price: 450, desc: '2 Kare Çırpma · Klasik — Mavi omuzlu kızıl kartal kanadı.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_play_wings: { id: 'gt_play_wings', name: 'Play Wings', slot: 'back', price: 450, desc: '1 Kare Sabit · Moderatör — @Play moderatör kanadı (koyu gargoyle).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_devil_wings: { id: 'gt_devil_wings', name: 'Devil Wings', slot: 'back', price: 450, desc: '2 Kare Çırpma · Şeytan — Klasik kırmızı şeytan kanadı.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_bubble_wings: { id: 'gt_bubble_wings', name: 'Bubble Wings', slot: 'back', price: 750, desc: 'Sürekli Baloncuk + 2 Kare — Dururken ve yürürken bile etrafında sürekli yukarı yükselen resmi baloncuklar (0,1) çıkarır; zıplarken hızlanır (YouTube doğrulamalı).', doubleJump: true, gtWing: true, color: '#7dd3fc', trail: '#7dd3fc' },
  gt_parrot_wings: { id: 'gt_parrot_wings', name: 'Parrot Wings', slot: 'back', price: 450, desc: '2 Kare Çırpma · Tropikal — Kırmızı-yeşil-mavi papağan kanadı.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_legendary_wings: { id: 'gt_legendary_wings', name: 'Legendary Wings', slot: 'back', price: 1200, desc: 'Resmi 4 Kare 64×64 (ld_wn.png) — Birebir resmi ld_wn.', doubleJump: true, slowFall: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_autumn_wings: { id: 'gt_autumn_wings', name: 'Autumn Wings', slot: 'back', price: 750, desc: 'Sürekli Sonbahar Yaprağı + 2 Kare — Dururken ve yürürken bile etrafından süzülerek düşen 4 resmi sonbahar yaprağı (1.', doubleJump: true, gtWing: true, color: '#f59e0b', trail: '#f59e0b' },
  gt_blazing_electro_wings: { id: 'gt_blazing_electro_wings', name: 'Blazing Electro Wings', slot: 'back', price: 750, desc: 'Sürekli Çırpma + Yürüyüş/Zıplama Şimşek (12,5) — Parlak sarı-beyaz elektrik kanadı (YouTube f-r9fEvg05Q & Yu32lBeWsmI doğrulamalı).', doubleJump: true, gtWing: true, color: '#fde047', trail: '#fde047' },
  gt_diamond_wings: { id: 'gt_diamond_wings', name: 'Diamond Wings', slot: 'back', price: 750, desc: 'Sürekli Çırpma + Yürüyüş/Zıplama Mavi Alev (0,4) — Buz mavisi elmas kanat (YouTube Yu32lBeWsmI & cO0KTas15eo doğrulamalı).', doubleJump: true, gtWing: true, color: '#38bdf8', trail: '#38bdf8' },
  gt_red_crystal_wings: { id: 'gt_red_crystal_wings', name: 'Red Crystal Wings', slot: 'back', price: 450, desc: '2 Kare Gerçek Çırpma · Kristal — Kırmızı kristal kanat.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_blue_crystal_wings: { id: 'gt_blue_crystal_wings', name: 'Blue Crystal Wings', slot: 'back', price: 450, desc: '2 Kare Gerçek Çırpma · Kristal — Mavi kristal kanat.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_green_crystal_wings: { id: 'gt_green_crystal_wings', name: 'Green Crystal Wings', slot: 'back', price: 450, desc: '2 Kare Gerçek Çırpma · Kristal — Yeşil kristal kanat.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_purple_crystal_wings: { id: 'gt_purple_crystal_wings', name: 'Purple Crystal Wings', slot: 'back', price: 450, desc: '2 Kare Gerçek Çırpma · Kristal — Mor kristal kanat.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_golden_crystal_wings: { id: 'gt_golden_crystal_wings', name: 'Golden Crystal Wings', slot: 'back', price: 450, desc: '2 Kare Gerçek Çırpma · Kristal — Altın kristal kanat (YouTube wG-9EUgXjtY doğrulamalı).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_aqua_crystal_wings: { id: 'gt_aqua_crystal_wings', name: 'Aqua Crystal Wings', slot: 'back', price: 450, desc: '2 Kare Gerçek Çırpma · Kristal — Turkuaz kristal kanat.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_teeny_angel_wings: { id: 'gt_teeny_angel_wings', name: 'Teeny Angel Wings', slot: 'back', price: 450, desc: '2 Kare Çırpma · Mini Melek — Minik beyaz melek kanadı (YouTube fPNwAff8xXA doğrulamalı).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_teeny_golden_wings: { id: 'gt_teeny_golden_wings', name: 'Teeny Golden Wings', slot: 'back', price: 450, desc: '2 Kare Çırpma · Mini Altın — Minik altın melek kanadı (player_back2.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_teeny_devil_wings: { id: 'gt_teeny_devil_wings', name: 'Teeny Devil Wings', slot: 'back', price: 450, desc: 'Duruş + Zıplama Çırpma · Mini Şeytan — Minik kırmızı şeytan kanadı (player_back2.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_saturday_wings: { id: 'gt_saturday_wings', name: 'Saturday Wings', slot: 'back', price: 450, desc: 'Duruş + Zıplama Çırpma · Beyaz-Altın — Parlak beyaz-altın vitray melek kanadı (player_back2.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_golden_razor_wings: { id: 'gt_golden_razor_wings', name: 'Golden Razor Wings', slot: 'back', price: 450, desc: 'Aynalı Motor Kanadı · Kapalı↔Açık — Altın jilet kanadı (YouTube hUqQTHZVDyg HD doğrulamalı).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_inside_out_devil_wings: { id: 'gt_inside_out_devil_wings', name: 'Inside-Out Devil Wings', slot: 'back', price: 450, desc: 'Duruş + Zıplama Çırpma · Ters Şeytan — Ters kıvrımlı şeytan kanadı (YouTube yFF3juFlvmk doğrulamalı).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_draconic_wings: { id: 'gt_draconic_wings', name: 'Draconic Wings', slot: 'back', price: 450, desc: 'Duruş + Zıplama Çırpma · Ateş Ejderhası — Kırmızı-altın ejderha kanadı (YouTube 50VRpmiZqR4 doğrulamalı).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_aurora_wings: { id: 'gt_aurora_wings', name: 'Aurora Wings', slot: 'back', price: 450, desc: 'Aynalı + Kutup Işığı Renk Geçişi — Efsanevi Aurora kanadı (YouTube KjtoTKXdWv0 HD doğrulamalı).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_danieldds_chimera_wings: { id: 'gt_danieldds_chimera_wings', name: 'Danieldd\'s Chimera Wings', slot: 'back', price: 750, desc: 'Sürekli Çırpma + Mavi Alev İzi (0,4) — Mavi Phoenix/Chimera kanadı (YouTube SfGMjvcPh7s + Wiki doğrulamalı).', doubleJump: true, gtWing: true, color: '#38bdf8', trail: '#38bdf8' },
  gt_super_utility_wings: { id: 'gt_super_utility_wings', name: 'Super Utility Wings', slot: 'back', price: 450, desc: 'Duruş + Zıplama Çırpma · Mini Yardımcı — Sarı-gri mekanik yardımcı kanat (YouTube 2ypVZ5HobjQ HD doğrulamalı).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_nightwings: { id: 'gt_nightwings', name: 'Nightwings', slot: 'back', price: 450, desc: 'Duruş + Zıplama Çırpma · Gece Ejderhası — Koyu mor-lacivert gece kanadı (YouTube BUarbWlEFjY doğrulamalı).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_raven_wings: { id: 'gt_raven_wings', name: 'Raven Wings', slot: 'back', price: 450, desc: 'Duruş + Zıplama Çırpma · Kuzgun Tüyü — Koyu siyah-lacivert kadife kuzgun kanadı (player_back2.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_dark_aurora_wings: { id: 'gt_dark_aurora_wings', name: 'Dark Aurora Wings', slot: 'back', price: 450, desc: 'Aynalı + Karanlık Aurora Renk Geçişi — Karanlık Aurora kanadı (YouTube AdKlmnMgarE doğrulamalı).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_stone_gargoyle_wings: { id: 'gt_stone_gargoyle_wings', name: 'Stone Gargoyle Wings', slot: 'back', price: 450, desc: 'Duruş + Zıplama Çırpma · Taş Gargoyl — Koyu taş gargoyl yarasa kanadı (player_back3.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_monarch_butterfly_wings: { id: 'gt_monarch_butterfly_wings', name: 'Monarch Butterfly Wings', slot: 'back', price: 450, desc: 'Aynalı Kelebek Çırpması — Renkli kral kelebek kanadı (player_back3.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_snowflake_wings_of_winter: { id: 'gt_snowflake_wings_of_winter', name: 'Snowflake Wings of Winter', slot: 'back', price: 750, desc: 'Duruş + Zıplama · Kar Kristali İzi — Buzdan kar tanesi kanadı (player_back3.', doubleJump: true, gtWing: true, color: '#e0f2fe', trail: '#e0f2fe' },
  gt_overolls_wings: { id: 'gt_overolls_wings', name: 'OVEROLL\'s Wings', slot: 'back', price: 450, desc: 'Duruş + Zıplama Çırpma · Sponsor — OVEROLL sponsorlu saf beyaz tüylü melek kanadı (YouTube TALtNAlfHXE doğrulamalı).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_mothman_wings: { id: 'gt_mothman_wings', name: 'Mothman Wings', slot: 'back', price: 450, desc: 'Aynalı Güve Kanadı · Duruş + Zıplama — Koyu bordo-siyah Mothman güve kanadı (player_back3.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_grow_x_rocket_wings: { id: 'gt_grow_x_rocket_wings', name: 'Grow X Rocket Wings', slot: 'back', price: 1200, desc: 'Yüksek Zıplama + Yavaş Düşüş + Roket Alevi — Nisan 2021 IOTM roket kanadı (YouTube _RunMi7tgc0 HD doğrulamalı).', doubleJump: true, slowFall: true, highJump: true, gtWing: true, color: '#fb923c', trail: '#fb923c' },
  gt_robotic_mkiv_wings: { id: 'gt_robotic_mkiv_wings', name: 'Robotic MK.IV Wings', slot: 'back', price: 450, desc: 'Aynalı Meka Kanat · Duruş + Zıplama — Metalik gümüş ve mavi enerji bıçaklı robotik kanat (player_cosmetics1.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_legendary_dragon_knights_wings: { id: 'gt_legendary_dragon_knights_wings', name: 'Legendary Dragon Knight\'s Wings', slot: 'back', price: 1200, desc: 'Resmi 4 Kare 64×64 (dk_wn.png) · Süzülme — Da Vinci / Legendary ile aynı resmi 128×128 (4×64×64) motor dosyası (dk_wn.', doubleJump: true, slowFall: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_stained_glass_heartwings: { id: 'gt_stained_glass_heartwings', name: 'Stained Glass Heartwings', slot: 'back', price: 450, desc: 'Aynalı Vitray Kanat · Duruş + Zıplama — Pastel gökkuşağı vitray kalp kanadı (player_cosmetics1.', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_condor_wings: { id: 'gt_condor_wings', name: 'Condor Wings', slot: 'back', price: 500, desc: 'Paket 5 · Resmi Growtopia Kanadı (#7914).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_airplane_wings: { id: 'gt_airplane_wings', name: 'Airplane Wings', slot: 'back', price: 500, desc: 'Paket 5 · Resmi Growtopia Kanadı (#7916).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_steampunk_wings: { id: 'gt_steampunk_wings', name: 'Steampunk Wings', slot: 'back', price: 500, desc: 'Paket 5 · Resmi Growtopia Kanadı (#8302).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_reg4shis_archangel_wings: { id: 'gt_reg4shis_archangel_wings', name: 'Reg4shi\'s Archangel Wings', slot: 'back', price: 500, desc: 'Paket 5 · Resmi Growtopia Kanadı (#8308).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_angel_of_mercys_wings: { id: 'gt_angel_of_mercys_wings', name: 'Angel of Mercy\'s Wings', slot: 'back', price: 750, desc: 'Paket 5 · Resmi Growtopia Kanadı (#8552).', doubleJump: true, slowFall: true, gtWing: true, color: '#ffd866', trail: '#ffd866' },
  gt_muninns_unity_wings: { id: 'gt_muninns_unity_wings', name: 'Muninn\'s Unity Wings', slot: 'back', price: 500, desc: 'Paket 5 · Resmi Growtopia Kanadı (#8620).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_valkyries_wings: { id: 'gt_valkyries_wings', name: 'Valkyrie\'s Wings', slot: 'back', price: 500, desc: 'Paket 5 · Resmi Growtopia Kanadı (#8862).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_mosquito_kings_wings: { id: 'gt_mosquito_kings_wings', name: 'Mosquito King\'s Wings', slot: 'back', price: 500, desc: 'Paket 5 · Resmi Growtopia Kanadı (#8914).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_nightmare_teeny_devil_wings: { id: 'gt_nightmare_teeny_devil_wings', name: 'Nightmare Teeny Devil Wings', slot: 'back', price: 500, desc: 'Paket 5 · Resmi Growtopia Kanadı (#9114).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_frosty_wings: { id: 'gt_frosty_wings', name: 'Frosty Wings', slot: 'back', price: 500, desc: 'Paket 5 · Resmi Growtopia Kanadı (#9182).', doubleJump: true, gtWing: true, color: '#9be2ff', trail: '#9be2ff' },
  gt_pink_teeny_angel_wings: { id: 'gt_pink_teeny_angel_wings', name: 'Pink Teeny Angel Wings', slot: 'back', price: 550, desc: 'Paket 6 · Resmi Growtopia Kanadı (#9352).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_shamrock_wings: { id: 'gt_shamrock_wings', name: 'Shamrock Wings', slot: 'back', price: 550, desc: 'Paket 6 · Resmi Growtopia Kanadı (#9422).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_flamingo_wings: { id: 'gt_flamingo_wings', name: 'Flamingo Wings', slot: 'back', price: 550, desc: 'Paket 6 · Resmi Growtopia Kanadı (#9742).', doubleJump: true, gtWing: true, color: '#e2e8f0', trail: '#e2e8f0' },
  gt_pegasus_wings: { id: 'gt_pegasus_wings', name: 'Pegasus Wings', slot: 'back', price: 800, desc: 'Paket 6 · Resmi Growtopia Kanadı (#9760).', doubleJump: true, slowFall: true, gtWing: true, color: '#f8fafc', trail: '#f8fafc' },
  gt_zodiac_wings: { id: 'gt_zodiac_wings', name: 'Zodiac Wings', slot: 'back', price: 800, desc: 'Paket 6 · Resmi Growtopia Kanadı (#10054).', doubleJump: true, slowFall: true, gtWing: true, color: '#a5b4fc', trail: '#a5b4fc' },
  gt_bling_wings: { id: 'gt_bling_wings', name: 'Bling Wings', slot: 'back', price: 550, desc: 'Paket 6 · Resmi Growtopia Kanadı (#10168).', doubleJump: true, gtWing: true, color: '#fde047', trail: '#fde047' },
  gt_aqua_wings: { id: 'gt_aqua_wings', name: 'Aqua Wings', slot: 'back', price: 550, desc: 'Paket 6 · Resmi Growtopia Kanadı (#10170).', doubleJump: true, gtWing: true, color: '#38bdf8', trail: '#38bdf8' },
  gt_neon_wings: { id: 'gt_neon_wings', name: 'Neon Wings', slot: 'back', price: 550, desc: 'Paket 6 · Resmi Growtopia Kanadı (#10172).', doubleJump: true, gtWing: true, color: '#f472b6', trail: '#f472b6' },
  gt_growtopia_fried_wings: { id: 'gt_growtopia_fried_wings', name: 'Growtopia Fried Wings', slot: 'back', price: 550, desc: 'Paket 6 · Resmi Growtopia Kanadı (#10178).', doubleJump: true, gtWing: true, color: '#fb923c', trail: '#fb923c' },
  gt_party_plume_wings: { id: 'gt_party_plume_wings', name: 'Party Plume Wings', slot: 'back', price: 550, desc: 'Paket 6 · Resmi Growtopia Kanadı (#10180).', doubleJump: true, gtWing: true, color: '#c084fc', trail: '#c084fc' },
  gt_musical_wings: { id: 'gt_musical_wings', name: 'Musical Wings', slot: 'back', price: 550, desc: 'Paket 6 · Resmi Growtopia Kanadı (#10182).', doubleJump: true, gtWing: true, color: '#60a5fa', trail: '#60a5fa' },
  gt_ghoulish_wings: { id: 'gt_ghoulish_wings', name: 'Ghoulish Wings', slot: 'back', price: 550, desc: 'Paket 6 · Resmi Growtopia Kanadı (#10188).', doubleJump: true, gtWing: true, color: '#4ade80', trail: '#4ade80' },
  gt_immortal_da_vinci_wings: { id: 'gt_immortal_da_vinci_wings', name: 'Immortal Da Vinci Wings', slot: 'back', price: 1500, desc: 'Özel Tasarım · 1:1 Da Vinci inci-gümüş ve şampanya altını kanat (Süzülme).', doubleJump: true, slowFall: true, gtWing: true, color: '#ffe866', trail: '#ffe866' },
  gt_eclipse_wings: { id: 'gt_eclipse_wings', name: 'Eclipse Wings', slot: 'back', price: 1000, desc: 'Özel Tasarım · Güneş tutulması alev-tüy kanadı.', doubleJump: true, gtWing: true, color: '#ff8811', trail: '#ff8811' },
  gt_total_eclipse_wings: { id: 'gt_total_eclipse_wings', name: 'Total Eclipse Wings', slot: 'back', price: 1500, desc: 'Özel Tasarım · Asimetrik Güneş Alevi + Kozmik Boşluk kanadı (Süzülme).', doubleJump: true, slowFall: true, gtWing: true, color: '#b46eff', trail: '#b46eff' },
  gt_heartbreak_wings: { id: 'gt_heartbreak_wings', name: 'Heartbreak Wings', slot: 'back', price: 950, desc: 'Özel Tasarım · Lavanta-pembe kristal kırık kalp kanadı.', doubleJump: true, gtWing: true, color: '#e98bf1', trail: '#e98bf1' },
  gt_golden_heartbreak_wings: { id: 'gt_golden_heartbreak_wings', name: 'Golden Heartbreak Wings', slot: 'back', price: 1200, desc: 'Özel Tasarım · Altın kristal kırık kalp kanadı.', doubleJump: true, gtWing: true, color: '#fcc917', trail: '#fcc917' },
  gt_royal_bloodmoon_wings: { id: 'gt_royal_bloodmoon_wings', name: 'Royal Bloodmoon Wings', slot: 'back', price: 1250, desc: 'Özel Tasarım · Obsidyen-siyah ve kor kızılı Kanlı Ay kanadı.', doubleJump: true, gtWing: true, color: '#e6192e', trail: '#e6192e' },
  gt_constellation_wings: { id: 'gt_constellation_wings', name: 'Constellation Wings', slot: 'back', price: 1100, desc: 'Özel Tasarım · Kozmik mor ve yıldız düğümlü takımyıldız kanadı.', doubleJump: true, gtWing: true, color: '#f74fff', trail: '#f74fff' },
  gt_archangel_wings: { id: 'gt_archangel_wings', name: 'Archangel Wings', slot: 'back', price: 1200, desc: 'Özel Tasarım · Altın-çelik menteşeli çift katmanlı başmelek kanadı.', doubleJump: true, gtWing: true, color: '#ffc825', trail: '#ffc825' },

  // HEAD (Hats & Hair)
  messy_espresso_hair: { id: 'messy_espresso_hair', name: 'Dikenli Espresso Saç', slot: 'hair', price: 350, desc: 'Referans ikondan birebir piksel piksel aktarılmış dikenli kahve-espresso saç.', color: '#4e3b42' },
  imperial_velvet_crown: { id: 'imperial_velvet_crown', name: 'Yüksek Kubbeli İmparator Tacı', slot: 'head', price: 1500, desc: 'Özel Tasarım #2: 4 tonlu bordo kadife kubbe, küre-haç ve pırlanta parlamalı piksel taç!', color: '#e11d48' },

  // FACE
  focused_eyes:  { id: 'focused_eyes', name: 'Focused Eyes', slot: 'face', price: 950, desc: 'Gözlerinden piksel ⚡ şimşek fırlatan efsanevi odaklanmış gözler!', color: '#7dd3fc' },



  // FEET (Speed, Jump & Hoverboard!)
  frost_pulse_boots:   { id: 'frost_pulse_boots', name: 'Buzul Işını Botları', slot: 'feet', price: 680, desc: 'Mavi-beyaz piksel bot! Zıplarken altından beyaz-mavi ışınlar çıkar, yürürken arkasında mavi kareler bırakır!', speedBonus: 1.42, jumpBonus: 1.20, color: '#0284c7', accent: '#ffffff', stripe: '#7dd3fc', frostBeam: true },

  // HAND (Break Power, Reach & Gem Bonus!)
  rayman_fist:      { id: 'rayman_fist', name: 'Rayman\'s Fist', slot: 'hand', price: 1200, desc: 'Efsanevi uçan yumruk! 5x hasar + 2.5 blok menzil + %40 Gem!', breakDmg: 5, reachBonus: 2.5, gemMult: 1.4, color: '#a855f7' },
  zeus_bolt:        { id: 'zeus_bolt', name: 'Zeus\' Lightning Bolt', slot: 'hand', price: 1450, desc: 'Growtopia 1:1 piksel kopyası! Efsanevi şimşek: 5x hasar + 2 blok menzil + %35 Gem!', breakDmg: 5, reachBonus: 2.0, gemMult: 1.35, color: '#38bdf8' },
  // Theme Pack Wings (10 Items)
  th_winter_wings: { id: 'th_winter_wings', name: "Kar Tanesi Kristal Kanadı", slot: 'back', price: 650, desc: "❄️ Kış Kristali özel 16-bit piksel kanat! Çift Zıplama + tema parıltısı.", doubleJump: true, themeSprite: 'winter_wings', color: '#38bdf8', trail: '#38bdf8' },
  th_sakura_wings: { id: 'th_sakura_wings', name: "Sakura Yaprak Kanadı", slot: 'back', price: 650, desc: "🌸 Altın Sakura özel 16-bit piksel kanat! Çift Zıplama + tema parıltısı.", doubleJump: true, themeSprite: 'sakura_wings', color: '#f472b6', trail: '#f472b6' },
  th_autumn_wings: { id: 'th_autumn_wings', name: "Akçaağaç Yaprak Kanadı", slot: 'back', price: 650, desc: "🍂 Sonbahar Esintisi özel 16-bit piksel kanat! Çift Zıplama + tema parıltısı.", doubleJump: true, themeSprite: 'autumn_wings', color: '#f59e0b', trail: '#f59e0b' },
  th_fireflies_wings: { id: 'th_fireflies_wings', name: "Ateşböceği Peri Kanadı", slot: 'back', price: 650, desc: "✨ Gece Ateşböcekleri özel 16-bit piksel kanat! Çift Zıplama + tema parıltısı.", doubleJump: true, themeSprite: 'fireflies_wings', color: '#fde047', trail: '#fde047' },
  th_storm_wings: { id: 'th_storm_wings', name: "Şimşek Kristal Kanadı", slot: 'back', price: 650, desc: "⛈️ Zümrüt Muson Fırtınası özel 16-bit piksel kanat! Çift Zıplama + tema parıltısı.", doubleJump: true, themeSprite: 'storm_wings', color: '#10b981', trail: '#10b981' },
  th_desert_wings: { id: 'th_desert_wings', name: "Altın Kum Kanadı", slot: 'back', price: 650, desc: "🏜️ Altın Çöl Vahası özel 16-bit piksel kanat! Çift Zıplama + tema parıltısı.", doubleJump: true, themeSprite: 'desert_wings', color: '#fbbf24', trail: '#fbbf24' },
  th_mushroom_wings: { id: 'th_mushroom_wings', name: "Spor Perisi Kanadı", slot: 'back', price: 650, desc: "🍄 Büyülü Mantar Ormanı özel 16-bit piksel kanat! Çift Zıplama + tema parıltısı.", doubleJump: true, themeSprite: 'mushroom_wings', color: '#c084fc', trail: '#c084fc' },
  th_volcano_wings: { id: 'th_volcano_wings', name: "Anka Alev Kanadı", slot: 'back', price: 650, desc: "🌋 Korlu Volkan Vadisi özel 16-bit piksel kanat! Çift Zıplama + tema parıltısı.", doubleJump: true, themeSprite: 'volcano_wings', color: '#ef4444', trail: '#ef4444' },
  th_galaxy_wings: { id: 'th_galaxy_wings', name: "Gökkuşağı Nebula Kanadı", slot: 'back', price: 650, desc: "🌌 Yıldız Denizi & Galaksi özel 16-bit piksel kanat! Çift Zıplama + tema parıltısı.", doubleJump: true, themeSprite: 'galaxy_wings', color: '#818cf8', trail: '#818cf8' },
  th_tropical_wings: { id: 'th_tropical_wings', name: "Okyanus Dalga Kanadı", slot: 'back', price: 650, desc: "🌊 Tropikal Gece Sahili özel 16-bit piksel kanat! Çift Zıplama + tema parıltısı.", doubleJump: true, themeSprite: 'tropical_wings', color: '#22d3ee', trail: '#22d3ee' }
};

const SLOT_LABELS = {
  back: '🪽 Kanatlar',
  head: '👑 Şapka / Taç',
  hair: '💇 Saç',
  face: '😎 Göz / Yüz',
  pants: '👖 Alt',
  feet: '👟 Ayakkabı',
  hand: '⛏️ El / Alet'
};

// ============================================================
// 5. SHOP CATALOG BY CATEGORY
// ============================================================
const SHOP_TABS = [
  { id: 'locks', label: '🔒 Kilitler' },
  { id: 'wings', label: '🪽 Kanatlar' },
  { id: 'clothes', label: '👕 Kıyafetler' },
  { id: 'tools', label: '⛏️ Aletler' },
  { id: 'weather', label: '🌦️ Hava Durumu' },
  { id: 'themes', label: '🎨 Tema Paketleri' },
  { id: 'farm', label: '🌱 Farm Paketleri' }
];

// Çevrimiçiyken fiyatlar sunucudan gelir; sunucunun satmadığı teklifler gösterilmez.
function applyServerPrices(shop, clothPrices) {
  if (shop && typeof shop === 'object') state.serverShop = shop;
  if (clothPrices && typeof clothPrices === 'object') {
    for (const [id, price] of Object.entries(clothPrices)) {
      if (CLOTHING[id] && Number.isFinite(price)) CLOTHING[id].price = price;
    }
  }
}

function withServerPrice(offer) {
  if (!NET.connected || !state.serverShop) return true;
  if (offer.clothId) return true; // kıyafet fiyatları CLOTHING tablosunda güncellendi
  if (!(offer.id in state.serverShop)) return false;
  offer.price = state.serverShop[offer.id];
  return true;
}

function getShopItems(tabId) {
  if (tabId === 'locks') {
    return [
      { id: 'sl', title: 'Small Lock (SL)', price: 50, desc: 'Yakındaki 10 bloğu mavi alanla korur.', buy: () => addInv('small_lock', 1) },
      { id: 'bl', title: 'Big Lock (BL)', price: 150, desc: '48 blokluk geniş alanı yeşil koruma altına alır.', buy: () => addInv('big_lock', 1) },
      { id: 'hl', title: 'Huge Lock (HL)', price: 320, desc: '200 blokluk dev alanı mor koruma altına alır.', buy: () => addInv('huge_lock', 1) },
      { id: 'wl', title: 'World Lock (WL)', price: 250, desc: 'Tüm dünyayı sana bağlar ve ismini yeşil yapar! 100 WL = 1 DL.', buy: () => addInv('world_lock', 1) },
      { id: 'wl5', title: '5x World Lock Paketi', price: 1150, desc: 'Toplu alımda indirimli 5 adet World Lock!', buy: () => addInv('world_lock', 5) },
      { id: 'dl', title: 'Diamond Lock (DL)', price: 12000, desc: 'Elmas kilit prestiji! Dünyayı mavi elmas mührüyle kilitler.', buy: () => addInv('diamond_lock', 1) },
      { id: 'el', title: 'Emerald Lock (EL)', price: 25000, desc: 'Zümrüt kilit! Tüm dünyayı zümrüt yeşili mührüyle korur.', buy: () => addInv('emerald_lock', 1) },
      { id: 'gl', title: 'Gem Lock (GL)', price: 1200000, desc: '100 Diamond Lock değerinde! Tüm dünyayı mavi mühürle korur.', buy: () => addInv('gem_lock', 1) },
      { id: 'wood_gate_shop', title: 'Güvenlik Kapısı 🚪', price: 120, desc: 'Açılıp kapanan kapı! Anahtar ile sadece Sahip ve Adminlere özel kilitlenebilir.', buy: () => addInv('wood_gate', 1) }
    ];
  }
  if (tabId === 'wings') {
    return Object.values(CLOTHING).filter((c) => c.slot === 'back').map((c) => ({
      id: c.id, title: c.name, price: c.price, desc: c.desc, clothId: c.id
    }));
  }
  if (tabId === 'clothes') {
    return Object.values(CLOTHING).filter((c) => ['head', 'hair', 'face', 'pants'].includes(c.slot) && c.price > 0).map((c) => ({
      id: c.id, title: c.name, price: c.price, desc: c.desc, clothId: c.id
    }));
  }
  if (tabId === 'tools') {
    return Object.values(CLOTHING).filter((c) => ['hand', 'feet'].includes(c.slot)).map((c) => ({
      id: c.id, title: c.name, price: c.price, desc: c.desc, clothId: c.id
    }));
  }
  if (tabId === 'weather') {
    return [
      { id: 'wm_fireflies', title: 'Hava Makinesi: Gece Ateşböcekleri ✨', price: 250, desc: 'Ay ışıklı yüzen adalar, 6 şelale, yıldızlar ve süzülen ateşböcekleri!', buy: () => addInv('wm_fireflies', 1) },
      { id: 'wm_autumn', title: 'Hava Makinesi: Sonbahar Esintisi 🍂', price: 250, desc: 'Altın saat gökyüzü, sonbahar adaları, 6 şelale ve savrulan yapraklar!', buy: () => addInv('wm_autumn', 1) },
      { id: 'wm_winter_crystal', title: 'Hava Makinesi: Kış Kristali ❄️', price: 260, desc: 'Ay ışıklı donmuş çam ormanı, kuzey ışıkları, parlayan buz kristalleri ve hafif kar yağışı!', buy: () => addInv('wm_winter_crystal', 1) },
      { id: 'wm_sakura', title: 'Hava Makinesi: Altın Sakura 🌸', price: 270, desc: 'Gün batımı yüzen sakura adaları, 7 şelale, sıcak fenerler ve hafif süzülen yapraklar!', buy: () => addInv('wm_sakura', 1) },
      { id: 'wm_storm_mountains', title: 'Hava Makinesi: Şimşekli Çam Dağları ⛈️', price: 280, desc: 'Fırtına gölü, şimşek parıltıları, su halkaları ve hafif yağmur!', buy: () => addInv('wm_storm_mountains', 1) },
      { id: 'wm_storm_temple', title: 'Hava Makinesi: Yağmur Ormanı Tapınağı ⛈️', price: 280, desc: 'Antik orman tapınağı, 5 muson şelalesi, titrek fenerler ve hafif tropikal yağmur!', buy: () => addInv('wm_storm_temple', 1) },
      { id: 'wm_desert_floating', title: 'Hava Makinesi: Yüzen Çöl Vahası 🏜️', price: 280, desc: 'Yıldızlı çöl gecesinde yüzen vaha adaları, 5 şelale, hilal ve meşaleler!', buy: () => addInv('wm_desert_floating', 1) },
      { id: 'wm_desert_night', title: 'Hava Makinesi: Yıldızlı Çöl Gecesi 🏜️', price: 280, desc: 'Vaha gölünde yansıyan kayan yıldızlar, hilal ve kıyı fenerleri!', buy: () => addInv('wm_desert_night', 1) },
      { id: 'wm_mushroom_twi', title: 'Hava Makinesi: Alacakaranlık Mantar Adaları 🍄', price: 290, desc: 'Mor-turkuaz yüzen mantar adaları, 5 şelale ve parlayan sporlar!', buy: () => addInv('wm_mushroom_twi', 1) },
      { id: 'wm_mushroom_cave', title: 'Hava Makinesi: Işıltılı Mantar Mağarası 🍄', price: 290, desc: 'Yeraltı neon mantar mağarası, 4 şelale, parlayan kristaller ve nehir ışıltısı!', buy: () => addInv('wm_mushroom_cave', 1) },
      { id: 'wm_volcano_castle', title: 'Hava Makinesi: Kızıl Volkan Kalesi 🌋', price: 300, desc: 'Kızıl ay altında volkan kalesi, 2 lav şelalesi, meşaleler ve yükselen korlar!', buy: () => addInv('wm_volcano_castle', 1) },
      { id: 'wm_galaxy_trees', title: 'Hava Makinesi: Kristal Galaksi Adaları 🌌', price: 310, desc: 'Kristal ağaçlı galaksi adaları, 6 yıldız şelalesi ve kayan kuyruklu yıldızlar!', buy: () => addInv('wm_galaxy_trees', 1) },
      { id: 'wm_galaxy_planets', title: 'Hava Makinesi: Çift Gezegenli Adalar 🌌', price: 310, desc: 'Bulut denizi üzerinde çift gezegenli adalar, 5 şelale ve parlayan köprü kristalleri!', buy: () => addInv('wm_galaxy_planets', 1) },
      { id: 'wm_galaxy_ocean', title: 'Hava Makinesi: Yıldız Aynası Okyanusu 🌌', price: 310, desc: 'Dev halkalı gezegen, okyanusta yansıyan kuyruklu yıldızlar ve ada feneri!', buy: () => addInv('wm_galaxy_ocean', 1) },
      { id: 'wm_tropical_bio', title: 'Hava Makinesi: Parlayan Gece Sahili 🌊', price: 300, desc: 'Biyolüminesans parlayan turkuaz dalgalar, dolunay, kıyı fenerleri ve kayan yıldızlar!', buy: () => addInv('wm_tropical_bio', 1) }
    ];
  }
  if (tabId === 'themes') {
    return [
      { id: 'pack_winter', title: "❄️ Kış Kristali Yapı Paketi", price: 350, desc: '3 çeşit blok (x20), 2 ağaç (x5), kapı (x5), sütun (x5) ve fener (x5)!', iconKey: 'winter_door', buy: () => { addInv('th_winter_b1', 20); addInv('th_winter_b2', 20); addInv('th_winter_b3', 20); addInv('th_winter_t1', 5); addInv('th_winter_t2', 5); addInv('th_winter_door', 5); addInv('th_winter_pillar', 5); addInv('th_winter_lantern', 5); } },
      { id: 'pack_sakura', title: "🌸 Altın Sakura Yapı Paketi", price: 350, desc: '3 çeşit blok (x20), 2 ağaç (x5), kapı (x5), sütun (x5) ve fener (x5)!', iconKey: 'sakura_door', buy: () => { addInv('th_sakura_b1', 20); addInv('th_sakura_b2', 20); addInv('th_sakura_b3', 20); addInv('th_sakura_t1', 5); addInv('th_sakura_t2', 5); addInv('th_sakura_door', 5); addInv('th_sakura_pillar', 5); addInv('th_sakura_lantern', 5); } },
      { id: 'pack_autumn', title: "🍂 Sonbahar Esintisi Yapı Paketi", price: 350, desc: '3 çeşit blok (x20), 2 ağaç (x5), kapı (x5), sütun (x5) ve fener (x5)!', iconKey: 'autumn_door', buy: () => { addInv('th_autumn_b1', 20); addInv('th_autumn_b2', 20); addInv('th_autumn_b3', 20); addInv('th_autumn_t1', 5); addInv('th_autumn_t2', 5); addInv('th_autumn_door', 5); addInv('th_autumn_pillar', 5); addInv('th_autumn_lantern', 5); } },
      { id: 'pack_fireflies', title: "✨ Gece Ateşböcekleri Yapı Paketi", price: 350, desc: '3 çeşit blok (x20), 2 ağaç (x5), kapı (x5), sütun (x5) ve fener (x5)!', iconKey: 'fireflies_door', buy: () => { addInv('th_fireflies_b1', 20); addInv('th_fireflies_b2', 20); addInv('th_fireflies_b3', 20); addInv('th_fireflies_t1', 5); addInv('th_fireflies_t2', 5); addInv('th_fireflies_door', 5); addInv('th_fireflies_pillar', 5); addInv('th_fireflies_lantern', 5); } },
      { id: 'pack_storm', title: "⛈️ Zümrüt Muson Fırtınası Yapı Paketi", price: 350, desc: '3 çeşit blok (x20), 2 ağaç (x5), kapı (x5), sütun (x5) ve fener (x5)!', iconKey: 'storm_door', buy: () => { addInv('th_storm_b1', 20); addInv('th_storm_b2', 20); addInv('th_storm_b3', 20); addInv('th_storm_t1', 5); addInv('th_storm_t2', 5); addInv('th_storm_door', 5); addInv('th_storm_pillar', 5); addInv('th_storm_lantern', 5); } },
      { id: 'pack_desert', title: "🏜️ Altın Çöl Vahası Yapı Paketi", price: 350, desc: '3 çeşit blok (x20), 2 ağaç (x5), kapı (x5), sütun (x5) ve fener (x5)!', iconKey: 'desert_door', buy: () => { addInv('th_desert_b1', 20); addInv('th_desert_b2', 20); addInv('th_desert_b3', 20); addInv('th_desert_t1', 5); addInv('th_desert_t2', 5); addInv('th_desert_door', 5); addInv('th_desert_pillar', 5); addInv('th_desert_lantern', 5); } },
      { id: 'pack_mushroom', title: "🍄 Büyülü Mantar Ormanı Yapı Paketi", price: 350, desc: '3 çeşit blok (x20), 2 ağaç (x5), kapı (x5), sütun (x5) ve fener (x5)!', iconKey: 'mushroom_door', buy: () => { addInv('th_mushroom_b1', 20); addInv('th_mushroom_b2', 20); addInv('th_mushroom_b3', 20); addInv('th_mushroom_t1', 5); addInv('th_mushroom_t2', 5); addInv('th_mushroom_door', 5); addInv('th_mushroom_pillar', 5); addInv('th_mushroom_lantern', 5); } },
      { id: 'pack_volcano', title: "🌋 Korlu Volkan Vadisi Yapı Paketi", price: 350, desc: '3 çeşit blok (x20), 2 ağaç (x5), kapı (x5), sütun (x5) ve fener (x5)!', iconKey: 'volcano_door', buy: () => { addInv('th_volcano_b1', 20); addInv('th_volcano_b2', 20); addInv('th_volcano_b3', 20); addInv('th_volcano_t1', 5); addInv('th_volcano_t2', 5); addInv('th_volcano_door', 5); addInv('th_volcano_pillar', 5); addInv('th_volcano_lantern', 5); } },
      { id: 'pack_galaxy', title: "🌌 Yıldız Denizi & Galaksi Yapı Paketi", price: 350, desc: '3 çeşit blok (x20), 2 ağaç (x5), kapı (x5), sütun (x5) ve fener (x5)!', iconKey: 'galaxy_door', buy: () => { addInv('th_galaxy_b1', 20); addInv('th_galaxy_b2', 20); addInv('th_galaxy_b3', 20); addInv('th_galaxy_t1', 5); addInv('th_galaxy_t2', 5); addInv('th_galaxy_door', 5); addInv('th_galaxy_pillar', 5); addInv('th_galaxy_lantern', 5); } },
      { id: 'pack_tropical', title: "🌊 Tropikal Gece Sahili Yapı Paketi", price: 350, desc: '3 çeşit blok (x20), 2 ağaç (x5), kapı (x5), sütun (x5) ve fener (x5)!', iconKey: 'tropical_door', buy: () => { addInv('th_tropical_b1', 20); addInv('th_tropical_b2', 20); addInv('th_tropical_b3', 20); addInv('th_tropical_t1', 5); addInv('th_tropical_t2', 5); addInv('th_tropical_door', 5); addInv('th_tropical_pillar', 5); addInv('th_tropical_lantern', 5); } }
    ];
  }
  // Farmables & Packs
  return [
    { id: 'spray3', title: 'Büyüme İksiri (x5)', price: 60, desc: '5 adet ağaç olgunlaştırıcı iksir.', buy: () => addInv('spray', 5) },
    { id: 'p_starter', title: 'Başlangıç Farm Paketi', price: 90, desc: '4x Sugar Cane, 4x Venus Guytrap ve 4x Fish Tank tohumu!', buy: () => {
      addInv('sugar_cane_seed', 4); addInv('venus_seed', 4); addInv('fish_tank_seed', 4);
    }},
    { id: 'p_pepper', title: 'Pepper & Pinball Paketi', price: 180, desc: '5x Pepper Tree + 4x Pinball Bumper tohumu (bol Gem!).', buy: () => {
      addInv('pepper_seed', 5); addInv('pinball_seed', 4);
    }},
    { id: 'p_lgrid', title: 'Laser Grid Farm Paketi', price: 300, desc: '6x Laser Grid tohumu — en popüler Gem farm bloğu!', buy: () => {
      addInv('laser_grid_seed', 6);
    }},
    { id: 'p_chand', title: 'Chandelier & Sorcerer Paketi', price: 520, desc: '4x Chandelier + 4x Sorcerer Stone tohumu (dev Gem!).', buy: () => {
      addInv('chandelier_seed', 4); addInv('sorcerer_seed', 4);
    }},
    { id: 'ut_block', title: 'Unstable Tesseract 🔮', price: 1500, desc: 'Growtopia 1:1 piksel kopyası! Canlı mor 4D enerji çekirdekli blok.', buy: () => addInv('unstable_tesseract', 1) },
    { id: 'magplant_block', title: 'MAGPLANT 5000 🧲', price: 2200, desc: 'Growtopia 1:1 piksel kopyası! Hareketli mavi manyetik tarayıcı ışınlı blok.', buy: () => addInv('magplant', 1) },
    { id: 'p_plat', title: 'Farm Kurulum Paketi', price: 110, desc: '30x Ahşap Platform + 10x Kapı + 10x Tabela.', buy: () => {
      addInv('platform', 30); addInv('door', 10); addInv('sign', 10);
    }}
  ];
}
