/* ===================== BLOCK FIRE — DADOS / CATÁLOGOS ===================== */
const RARITY = { common:{n:'Comum',c:'#9aa4b2'}, rare:{n:'Raro',c:'#3b9cff'}, epic:{n:'Épico',c:'#b05cff'}, legend:{n:'Lendário',c:'#ffb020'} };
const CATS = { assault:'Rifles de Assalto', smg:'Submetralhadoras', sniper:'Snipers', shotgun:'Escopetas', pistol:'Pistolas', special:'Armas Especiais' };
const SLOT_OF = { assault:1, smg:1, shotgun:1, sniper:2, special:2, pistol:3 };
// slot 1 = primária, 2 = pesada (sniper/especial), 3 = pistola, 4 = faca
const W = (o)=>Object.assign({ pel:1, head:2.2, auto:true, zoom:1.25, pierce:0, tr:0xffcf5a, price:0, lvl:1 }, o);
const WEAPONS = {
  ak:     W({id:'ak',name:'AK-BLOCK',cat:'assault',dmg:34,rate:.115,mag:30,res:120,reload:1.45,rec:.55,spr:.016,range:130,mob:.96,snd:'rifle',desc:'Rifle clássico. Dano alto e boa estabilidade.'}),
  m4:     W({id:'m4',name:'M4-VOX',cat:'assault',dmg:28,rate:.09,mag:30,res:150,reload:1.3,rec:.4,spr:.011,range:140,mob:1,snd:'rifle',price:3200,lvl:3,desc:'Cadência alta e recuo baixo. Precisa de mira firme.'}),
  scar:   W({id:'scar',name:'SCAR-B',cat:'assault',dmg:44,rate:.15,mag:20,res:100,reload:1.6,rec:.8,spr:.012,range:150,mob:.92,snd:'rifle',price:5200,lvl:10,desc:'Rifle pesado: poucos tiros para abater.'}),
  mp5:    W({id:'mp5',name:'MP5-B',cat:'smg',dmg:21,rate:.075,mag:30,res:150,reload:1.15,rec:.3,spr:.02,range:80,mob:1.06,snd:'smg',price:1800,lvl:2,desc:'Leve e rápida para combate próximo.'}),
  vector: W({id:'vector',name:'VECTOR-X',cat:'smg',dmg:17,rate:.048,mag:33,res:165,reload:1.25,rec:.34,spr:.026,range:70,mob:1.08,snd:'smg',price:3600,lvl:6,desc:'Cadência altíssima. Derrete a curta distância.'}),
  awp:    W({id:'awp',name:'AWP-VOX',cat:'sniper',dmg:100,rate:1.25,auto:false,mag:5,res:25,reload:1.9,rec:1,spr:.0015,range:220,mob:.82,zoom:3.2,head:1.6,snd:'sniper',tr:0x7ad8ff,desc:'Abate com um tiro no corpo. Lenta e letal.'}),
  scout:  W({id:'scout',name:'SCOUT-B',cat:'sniper',dmg:72,rate:.7,auto:false,mag:8,res:40,reload:1.5,rec:.7,spr:.002,range:200,mob:.9,zoom:2.6,head:1.7,snd:'sniper',tr:0x7ad8ff,price:3500,lvl:5,desc:'Sniper ágil com carregador maior.'}),
  pump:   W({id:'pump',name:'PUMP-12',cat:'shotgun',dmg:12,pel:8,rate:.95,auto:false,mag:6,res:36,reload:2.0,rec:.9,spr:.07,range:34,mob:.98,head:1.5,snd:'shotgun',price:2200,lvl:4,desc:'Devastadora a curta distância.'}),
  spas:   W({id:'spas',name:'AUTO-12',cat:'shotgun',dmg:9,pel:7,rate:.34,auto:true,mag:8,res:48,reload:2.1,rec:.7,spr:.08,range:30,mob:.95,head:1.5,snd:'shotgun',price:4500,lvl:9,desc:'Escopeta semiautomática de ritmo rápido.'}),
  deagle: W({id:'deagle',name:'DEAGLE-X',cat:'pistol',dmg:38,rate:.24,auto:false,mag:8,res:56,reload:1.15,rec:.6,spr:.01,range:100,mob:1.04,snd:'pistol',desc:'Pistola potente. Dois tiros na cabeça resolvem.'}),
  glock:  W({id:'glock',name:'G-BLOCK',cat:'pistol',dmg:20,rate:.1,auto:false,mag:17,res:102,reload:1.0,rec:.3,spr:.014,range:80,mob:1.08,snd:'pistol',price:600,lvl:1,desc:'Pistola rápida e precisa.'}),
  revolver:W({id:'revolver',name:'REVOLVER-R',cat:'pistol',dmg:62,rate:.55,auto:false,mag:6,res:36,reload:1.8,rec:.9,spr:.008,range:110,mob:1.02,head:2.0,snd:'pistol',price:2600,lvl:7,desc:'Cada tiro conta. Dano altíssimo.'}),
  rail:   W({id:'rail',name:'RAILGUN-Z',cat:'special',dmg:120,rate:1.7,auto:false,mag:3,res:15,reload:2.3,rec:.8,spr:.001,range:240,mob:.88,zoom:2,head:1.4,pierce:2,snd:'rail',tr:0xb05cff,price:7500,lvl:14,desc:'Trilho de energia que atravessa paredes finas e alvos.'}),
  laser:  W({id:'laser',name:'LASER-Q',cat:'special',dmg:13,rate:.045,mag:60,res:180,reload:1.6,rec:.18,spr:.006,range:110,mob:.98,snd:'laser',tr:0x19ffd0,price:6500,lvl:12,desc:'Feixe contínuo de baixo recuo.'}),
  mini:   W({id:'mini',name:'MINI-B',cat:'special',dmg:15,rate:.042,mag:100,res:200,reload:3.2,rec:.5,spr:.03,range:95,mob:.68,snd:'smg',price:8000,lvl:16,desc:'Metralhadora giratória. Pesada, mas esmagadora.'}),
};
Object.values(WEAPONS).forEach(w=>{w.slot=SLOT_OF[w.cat]});
const KNIFE_SPEC = { dmg:65, rate:.42, range:3.4, reach:3.4 };
const KNIVES = {
  tactical:{id:'tactical',name:'Faca Tática',rar:'common',price:0},
  machete:{id:'machete',name:'Facão',rar:'rare',price:900},
  karambit:{id:'karambit',name:'Karambit',rar:'epic',price:2400},
  katana:{id:'katana',name:'Katana',rar:'epic',price:3000},
  axe:{id:'axe',name:'Machado Tático',rar:'rare',price:1200},
  cyber:{id:'cyber',name:'Lâmina Neon',rar:'legend',price:5200},
};
const WSKINS = {
  carbon:{id:'carbon',name:'CARBONO',rar:'common',price:0,c:['#2b2f38','#4b5563','#111827','#9ca3af'],pat:'solid'},
  asiimov:{id:'asiimov',name:'BLAZE',rar:'common',price:0,c:['#f97316','#f8fafc','#1e293b','#fb923c'],pat:'patch'},
  cyber:{id:'cyber',name:'NEON',rar:'rare',price:900,c:['#06b6d4','#ec4899','#1e1b4b','#38bdf8'],pat:'stripe'},
  venom:{id:'venom',name:'VENOM',rar:'rare',price:900,c:['#10b981','#0f766e','#3b0764','#a3e635'],pat:'patch'},
  gold:{id:'gold',name:'OURO',rar:'epic',price:2200,c:['#facc15','#ca8a04','#292524','#fef08a'],pat:'solid'},
  frost:{id:'frost',name:'GELO',rar:'rare',price:1000,c:['#bae6fd','#38bdf8','#0c4a6e','#ffffff'],pat:'dots'},
  magma:{id:'magma',name:'MAGMA',rar:'epic',price:2400,c:['#7f1d1d','#ff4d0d','#1c0a0a','#ffb800'],pat:'patch'},
  camo:{id:'camo',name:'CAMUFLADO',rar:'common',price:500,c:['#4d5f2f','#2f3d1e','#1a2210','#8a9a5b'],pat:'camo'},
  royal:{id:'royal',name:'REAL',rar:'epic',price:2600,c:['#5b21b6','#facc15','#1e1b4b','#c4b5fd'],pat:'stripe'},
  sakura:{id:'sakura',name:'SAKURA',rar:'rare',price:1100,c:['#f9a8d4','#be185d','#3b0a24','#fff'],pat:'dots'},
  toxic:{id:'toxic',name:'TÓXICO',rar:'epic',price:2500,c:['#a3e635','#1a2e05','#0a0f02','#ecfccb'],pat:'camo'},
  void:{id:'void',name:'VAZIO',rar:'legend',price:5800,c:['#0f0a1e','#7c3aed','#000000','#22d3ee'],pat:'stripe'},
};
const TRACERS = { gold:{n:'Dourado',c:0xffcf5a}, cyan:{n:'Ciano',c:0x4fe0ff}, red:{n:'Vermelho',c:0xff4d4d}, green:{n:'Verde',c:0x5dff8a}, pink:{n:'Rosa',c:0xff6ad5}, white:{n:'Branco',c:0xffffff} };
// skins de personagem
const CSKINS = {
  marine:{id:'marine',name:'Fuzileiro Azul',sub:'Boina e colete tático',rar:'common',price:0,skin:'#eab084',hair:{s:'beanie',c:'#0ea5e9'},beard:'#64748b',brow:'#334155',shirt:{b:'#c8b68e',p:'stripes',c2:'#38bdf8',c3:'#e0f2fe'},sleeve:'#c8b68e',thigh:'#2563eb',shin:'#2563eb',boot:'#1e293b'},
  street:{id:'street',name:'Ronda Vermelha',sub:'Urbano clássico',rar:'common',price:0,skin:'#f3bc91',hair:{s:'short',c:'#d6b48c'},beard:'#3f3f46',brow:'#475569',shirt:{b:'#bfdbfe',p:'tank',c2:'#f3bc91'},sleeve:null,thigh:'#ef4444',shin:'#f3bc91',boot:null},
  jungle:{id:'jungle',name:'Comando Verde',sub:'Camuflagem de selva',rar:'rare',price:1600,skin:'#e3b38a',hair:{s:'short',c:'#3a2a1a'},beard:null,brow:'#3a2a1a',shirt:{b:'#1f5a30',p:'camo',c2:'#144021',c3:'#3d8a4a'},sleeve:'#1f5a30',thigh:'#7b6a45',shin:'#7b6a45',boot:'#15161a',gear:{s:'helmet',c:'#1c5a2c'}},
  ops:{id:'ops',name:'Sombra Azul',sub:'Operações especiais',rar:'epic',price:2800,skin:'#c8946a',hair:{s:'balaclava',c:'#101216'},beard:null,brow:'#101216',shirt:{b:'#1d4ed8',p:'plain'},sleeve:'#1d4ed8',thigh:'#3b3f47',shin:'#3b3f47',boot:'#17181c',gloves:'#25272d'},
  frost:{id:'frost',name:'Ártico',sub:'Parca de inverno',rar:'rare',price:1900,skin:'#f0c6a8',hair:{s:'short',c:'#cbd5e1'},beard:'#e2e8f0',brow:'#94a3b8',shirt:{b:'#e8eef6',p:'parka',c2:'#94a3b8'},sleeve:'#e8eef6',thigh:'#64748b',shin:'#64748b',boot:'#334155',gear:{s:'ushanka',c:'#cbd5e1'}},
  desert:{id:'desert',name:'Nômade',sub:'Veterano do deserto',rar:'rare',price:1800,skin:'#c88e62',hair:{s:'short',c:'#2a1a10'},beard:'#2a1a10',brow:'#2a1a10',shirt:{b:'#c9a96a',p:'vest',c2:'#8a6d36'},sleeve:'#c9a96a',thigh:'#9c7f4a',shin:'#9c7f4a',boot:'#4a2f1a',gear:{s:'wrap',c:'#e8dcc0'}},
  neon:{id:'neon',name:'Ciber',sub:'Agente futurista',rar:'epic',price:3200,skin:'#d9a98a',hair:{s:'short',c:'#ec4899'},beard:null,brow:'#ec4899',shirt:{b:'#14172b',p:'suit',c2:'#19d3ff'},sleeve:'#14172b',thigh:'#14172b',shin:'#14172b',boot:'#19d3ff',gear:{s:'goggles',c:'#19d3ff'}},
  gold:{id:'gold',name:'Imperador',sub:'Armadura dourada',rar:'legend',price:6500,skin:'#e8b890',hair:{s:'short',c:'#fde047'},beard:'#a16207',brow:'#a16207',shirt:{b:'#eab308',p:'suit',c2:'#fff7b0'},sleeve:'#eab308',thigh:'#a16207',shin:'#eab308',boot:'#292524',gear:{s:'crown',c:'#facc15'}},
};
const ACCS = {
  cap_blue:{id:'cap_blue',slot:'head',name:'Boné Azul',style:'cap',c:'#2563eb',rar:'common',price:300},
  cap_red:{id:'cap_red',slot:'head',name:'Boné Vermelho',style:'cap',c:'#dc2626',rar:'common',price:300},
  helmet_green:{id:'helmet_green',slot:'head',name:'Capacete Verde',style:'helmet',c:'#2f5d3a',rar:'rare',price:900},
  helmet_black:{id:'helmet_black',slot:'head',name:'Capacete Tático',style:'helmet',c:'#1f2937',rar:'rare',price:1100},
  bandana_red:{id:'bandana_red',slot:'head',name:'Bandana Vermelha',style:'bandana',c:'#e11d48',rar:'common',price:400},
  goggles_cyan:{id:'goggles_cyan',slot:'head',name:'Óculos Neon',style:'goggles',c:'#19d3ff',rar:'epic',price:1800},
  mask_skull:{id:'mask_skull',slot:'head',name:'Máscara Caveira',style:'mask',c:'#e5e7eb',rar:'epic',price:2200},
  crown_gold:{id:'crown_gold',slot:'head',name:'Coroa Dourada',style:'crown',c:'#facc15',rar:'legend',price:4200},
  gl_black:{id:'gl_black',slot:'gloves',name:'Luvas Pretas',style:'glove',c:'#1f2024',rar:'common',price:300},
  gl_orange:{id:'gl_orange',slot:'gloves',name:'Luvas Laranja',style:'glove',c:'#ff6b1a',rar:'rare',price:700},
  gl_neon:{id:'gl_neon',slot:'gloves',name:'Luvas Neon',style:'glove',c:'#19ffd0',rar:'epic',price:1500},
  gl_gold:{id:'gl_gold',slot:'gloves',name:'Luvas de Ouro',style:'glove',c:'#facc15',rar:'legend',price:3600},
  bp_green:{id:'bp_green',slot:'back',name:'Mochila Verde',style:'backpack',c:'#3f6b3a',rar:'common',price:600},
  bp_black:{id:'bp_black',slot:'back',name:'Mochila Preta',style:'backpack',c:'#22252b',rar:'rare',price:900},
  jetpack:{id:'jetpack',slot:'back',name:'Jetpack Blocado',style:'jetpack',c:'#ff6b1a',rar:'epic',price:2600},
  cape_red:{id:'cape_red',slot:'back',name:'Capa Vermelha',style:'cape',c:'#b91c1c',rar:'rare',price:1300},
};
const SLOT_NAME = { head:'Cabeça', gloves:'Luvas', back:'Costas' };
// Itens por id unificados (para loja/caixas)
const ITEM = {};
Object.values(WEAPONS).forEach(w=>ITEM['w:'+w.id]={t:'weapon',id:w.id,name:w.name,rar:w.price>=6000?'legend':w.price>=3000?'epic':w.price>=1500?'rare':'common',price:w.price,lvl:w.lvl});
Object.values(WSKINS).forEach(s=>ITEM['ws:'+s.id]={t:'wskin',id:s.id,name:'Skin '+s.name,rar:s.rar,price:s.price});
Object.values(CSKINS).forEach(s=>ITEM['cs:'+s.id]={t:'cskin',id:s.id,name:s.name,rar:s.rar,price:s.price});
Object.values(ACCS).forEach(s=>ITEM['ac:'+s.id]={t:'acc',id:s.id,name:s.name,rar:s.rar,price:s.price});
Object.values(KNIVES).forEach(s=>ITEM['kn:'+s.id]={t:'knife',id:s.id,name:s.name,rar:s.rar,price:s.price});
const CASES = {
  common:{id:'common',name:'Caixa Suprimento',price:600,w:{common:70,rare:24,epic:5,legend:1},col:'#9aa4b2'},
  rare:{id:'rare',name:'Caixa Elite',price:1800,w:{common:30,rare:48,epic:18,legend:4},col:'#3b9cff'},
  legend:{id:'legend',name:'Caixa Lendária',price:4500,w:{rare:38,epic:44,legend:18},col:'#ffb020'},
};
const PACKS = [
  {id:'p1',name:'Kit Recruta',price:2500,items:['w:m4','ws:frost','ac:cap_blue'],desc:'M4-VOX + skin Gelo + Boné Azul'},
  {id:'p2',name:'Kit Assalto',price:5600,items:['w:scar','ws:magma','ac:helmet_black','ac:gl_orange'],desc:'SCAR-B + skin Magma + capacete e luvas'},
  {id:'p3',name:'Kit Furtivo',price:4200,items:['w:scout','cs:ops','ac:bp_black'],desc:'SCOUT-B + Sombra Azul + mochila'},
  {id:'p4',name:'Kit Lenda',price:13000,items:['w:rail','ws:void','kn:katana','ac:jetpack','cs:gold'],desc:'Railgun + skin Vazio + Katana + Jetpack + Imperador'},
];
const MODES = {
  tdm:{id:'tdm',name:'Mata-mata 5x5',short:'MATA-MATA',desc:'Duas equipes de 5. Primeira a 30 abates vence.',teams:true,per:5,limit:30,time:300},
  ffa:{id:'ffa',name:'Todos contra Todos',short:'TODOS vs TODOS',desc:'8 jogadores, cada um por si. 20 abates vencem.',teams:false,total:8,limit:20,time:300},
  dom:{id:'dom',name:'Dominação',short:'DOMINAÇÃO',desc:'5x5. Domine os pontos A, B e C. Primeiro a 200.',teams:true,per:5,limit:200,time:300},
  duel:{id:'duel',name:'Duelo 1x1',short:'DUELO 1x1',desc:'Melhor de 5 rounds contra um oponente.',teams:false,total:2,limit:3,time:90},
};
const DIFFS = { easy:{n:'Fácil',err:.05,react:.65,dmg:.55,aimT:.5}, normal:{n:'Normal',err:.028,react:.4,dmg:.75,aimT:.8}, hard:{n:'Difícil',err:.014,react:.22,dmg:1,aimT:1.2} };
const RANKS = [[1,'Recruta','#9aa4b2',1],[5,'Soldado','#c9a77a',1],[10,'Cabo','#6cc4ff',2],[15,'Sargento','#6cc4ff',3],[22,'Subtenente','#5dff8a',3],[30,'Tenente','#5dff8a',4],[40,'Capitão','#ffb020',4],[50,'Major','#ffb020',5],[65,'Coronel','#ff6b1a',5],[80,'General','#ff4d4d',6],[100,'Lenda','#b05cff',7]];
const MISSION_POOL = [
  {k:'kill',t:'Elimine {n} inimigos',d:[15,25,40],w:[80,150,250]},
  {k:'headshot',t:'Faça {n} headshots',d:[4,8,12],w:[25,45,70]},
  {k:'win',t:'Vença {n} partidas',d:[1,2,3],w:[5,10,15]},
  {k:'match',t:'Jogue {n} partidas',d:[2,3,4],w:[8,14,20]},
  {k:'sniperKill',t:'Elimine {n} com sniper',d:[3,5,8],w:[12,25,40]},
  {k:'pistolKill',t:'Elimine {n} com pistola',d:[4,6,10],w:[15,30,45]},
  {k:'capture',t:'Capture {n} pontos (Dominação)',d:[2,3,5],w:[8,14,22]},
  {k:'knifeKill',t:'Elimine {n} com a faca',d:[1,2,3],w:[3,6,10]},
  {k:'duelWin',t:'Vença {n} duelos 1x1',d:[1,2,2],w:[3,5,8]},
  {k:'shotgunKill',t:'Elimine {n} com escopeta',d:[3,5,8],w:[10,20,30]},
];
const ACHS = [
  {id:'a1',n:'Primeiro Sangue',d:'Elimine 1 inimigo',s:'kills',t:1,r:100},
  {id:'a2',n:'Caçador',d:'100 eliminações',s:'kills',t:100,r:400},
  {id:'a3',n:'Exterminador',d:'1000 eliminações',s:'kills',t:1000,r:2500},
  {id:'a4',n:'Olho de Águia',d:'50 headshots',s:'headshots',t:50,r:500},
  {id:'a5',n:'Cabeça Dura',d:'300 headshots',s:'headshots',t:300,r:1800},
  {id:'a6',n:'Vencedor',d:'Vença 10 partidas',s:'wins',t:10,r:600},
  {id:'a7',n:'Veterano',d:'Jogue 50 partidas',s:'matches',t:50,r:900},
  {id:'a8',n:'Em Ascensão',d:'Alcance o nível 10',s:'level',t:10,r:700},
  {id:'a9',n:'Elite',d:'Alcance o nível 25',s:'level',t:25,r:2000},
  {id:'a10',n:'Colecionador',d:'Compre 5 itens',s:'purchases',t:5,r:500},
  {id:'a11',n:'Sortudo',d:'Abra 5 caixas',s:'cases',t:5,r:600},
  {id:'a12',n:'Dominador',d:'Capture 25 pontos',s:'captures',t:25,r:800},
  {id:'a13',n:'Duelista',d:'Vença 5 duelos',s:'duelWins',t:5,r:700},
  {id:'a14',n:'Lâmina Afiada',d:'10 abates com faca',s:'knifeKills',t:10,r:700},
  {id:'a15',n:'Atirador de Elite',d:'25 abates com sniper',s:'sniperKills',t:25,r:900},
  {id:'a16',n:'Sequência Letal',d:'Sequência de 7 abates',s:'maxStreak',t:7,r:1200},
];
const PASS_TIERS = 30, PASS_XP = 700, PASS_ELITE_PRICE = 5000;
const SEASON = { name:'Temporada 1', title:'OPERAÇÃO AREIA', days:45 };
function buildPass(){
  const free=[],elite=[];
  const eliteItems={5:'ac:cap_red',8:'ws:sakura',10:'cs:jungle',13:'ac:gl_orange',15:'ws:magma',18:'ac:bp_black',20:'cs:desert',23:'kn:machete',25:'ws:royal',27:'ac:goggles_cyan',30:'cs:neon'};
  for(let i=1;i<=PASS_TIERS;i++){
    let f={coins:150+i*20}; if(i%5===0)f={case:'common'}; if(i===10)f={ws:'camo'}; if(i===20)f={ac:'gl_black'}; if(i===30)f={case:'rare'};
    let e={coins:300+i*35}; if(eliteItems[i])e={item:eliteItems[i]}; else if(i%7===0)e={case:'rare'};
    if(i===30)e={item:'cs:neon',case:'legend'};
    free.push(f);elite.push(e);
  }
  return {free,elite};
}
const PASS = buildPass();
