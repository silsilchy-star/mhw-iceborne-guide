"""진행 순서 편집표. ord = 해금 순서값(작을수록 먼저). 임무 명칭, 대상은 source/에서 읽는다."""
# 임무ID: (구간, ord, 선행(모두 필요), 비고)
ASSIGNED = {
101:('W01',10,[]),102:('W01',11,[101]),103:('W01',12,[102]),201:('W01',13,[103]),
205:('W02',20,[201]),301:('W02',21,[205]),302:('W02',22,[301]),305:('W02',22,[301]),
306:('W03',30,[302,305]),401:('W03',31,[306]),405:('W03',32,[401]),407:('W03',33,[405]),
408:('W04',40,[407]),501:('W04',41,[408]),502:('W04',42,[501]),503:('W04',42,[501]),504:('W04',43,[502,503]),
601:('W05',50,[504]),605:('W05',51,[601]),607:('W05',52,[605]),
701:('W06',60,[607]),801:('W06',61,[701]),802:('W06',61,[701]),803:('W06',61,[701]),
804:('W07',70,[801,802,803]),
805:('W08',80,[804]),806:('W08',81,[805]),
1101:('I01',100,[804]),1102:('I01',101,[1101]),
1201:('I02',110,[1102]),1202:('I02',111,[1201]),1203:('I02',111,[1201]),
1301:('I03',120,[1202,1203]),1302:('I03',121,[1301]),1303:('I03',121,[1301]),1304:('I03',122,[1302,1303]),1305:('I03',122,[1302,1303]),1306:('I03',123,[1304,1305]),
1401:('I04',130,[1306]),1402:('I04',131,[1401]),1403:('I04',131,[1401]),1405:('I04',131,[1401]),1404:('I04',132,[1402,1403,1405]),
1501:('I05',140,[1404]),1502:('I05',141,[1501]),1503:('I05',141,[1501]),1504:('I05',141,[1501]),
1601:('I05',142,[1502,1503,1504]),1602:('I05',143,[1601]),
1606:('I06',151,[1602]),1603:('I06',152,[1606]),1604:('I06',153,[1603]),1605:('I06',154,[1604]),
}
# 특별 임무, 집회 콘텐츠: 주 스토리의 필수 관문이 아니다
# 79 = HR 16 임무(제노-지바 토벌 뒤 해금). W07(70)보다 앞에 두지 않는다
SPECIAL = {
50601:('W08',79),50701:('W05',55),50801:('W08',79),50802:('W08',79),50803:('W08',79),50905:('W08',83),50906:('W08',84),50910:('W08',84),
50901:('W08',82),50902:('W08',82),
51601:('I07',160),51602:('I07',160),51603:('I07',161),51604:('I07',163),51605:('I07',163),51606:('I07',164),51607:('I07',165),66833:('I07',166),
51611:('I08',170),67802:('I08',171),67803:('I08',180),
}
OPT = {('LR',1):('W01',13),('LR',2):('W01',14),('LR',3):('W02',23),('LR',4):('W03',34),('LR',5):('W04',43),('LR',6):('W04',44),
('HR',6):('W05',53),('HR',7):('W05',54),('HR',8):('W06',62),('HR',9):('W08',80),
('MR',1):('I01',102),('MR',2):('I02',112),('MR',3):('I03',124),('MR',4):('I04',133),('MR',5):('I05',144),('MR',6):('I06',155)}
# 몬스터가 자유/특별 임무로만 처음 나올 때의 예외 ord
MON_ORD = {('Vespoid','LR'):14,('Gajau','LR'):14,  # 고대수의 숲에도 서식
('Bazelgeuse','HR'):54,('Deviljho','HR'):55,('Lunastra','HR'):79,('Kulve Taroth','HR'):82,('Kulve Taroth','MR'):166,('Vespoid','MR'):102,('Behemoth','HR'):83,('Leshen','HR'):84,('Ancient Leshen','HR'):84,
('Savage Deviljho','MR'):145,('Zinogre','MR'):151,('Yian Garuga','MR'):151,('Scarred Yian Garuga','MR'):155,('Brute Tigrex','MR'):155,('Gold Rathian','MR'):156,('Silver Rathalos','MR'):156,('Lunastra','MR'):155,
('Rajang','MR'):160,('Stygian Zinogre','MR'):161,("Safi'jiiva",'MR'):163,('Raging Brachydios','MR'):164,('Furious Rajang','MR'):165,('Frostfang Barioth','MR'):167,('Alatreon','MR'):170,('Fatalis','MR'):180,('Velkhana','MR'):140,('Zorah Magdaros','LR'):31,('Zorah Magdaros','HR'):50}
SMALL = {'Kestodon':(11,50,102),'Jagras':(10,50,102),'Shamos':(32,50,111),'Girros':(33,50,111),'Raphinos':(33,50,111),'Hornetaur':(33,50,111),'Barnos':(53,53,111),'Gastodon':(53,53,111)}
LOC = {'Ancient Forest':10,'Wildspire Waste':20,'Coral Highlands':32,'Rotten Vale':33,"Elder's Recess":53}
# 원자료에 입수처 행이 없는 소재: 분류만 편집 정리. (ord, 안내, 확정여부)
GL='인도하는 땅에서 채굴, 뼈 채집 또는 사냥 (지대별 상세 미확인)'
MANUAL = {}
for n in ['Jagras Shard','Shamos Shard','Girros Shard','Hornetaur Razorwing','Vespoid Razorwing','Gajau Thickhide','Steel Gajau Whisker','Barnos Hardclaw','Gastodon Husk']:
    MANUAL[n]=(102 if n in('Jagras Shard','Vespoid Razorwing','Gajau Thickhide','Steel Gajau Whisker') else 111,'마스터 랭크 소형 몬스터 갈무리 (원자료에 확률 없음)')
for n in ['Afflicted Frenzybone','Coral Crimsonbone','Cracked Crystal','Decayed Crystal','Deepsea Crystal','Distorted Crystal','Effluvial Crystal','Effluvial Frenzybone','Forest Crystal','Guiding Effluvial Crystal','Guiding Forest Crystal','Guiding Forest Dragonbone','Guiding Reef Crystal','Guiding Reef Dragonbone','Guiding Rime Crystal','Guiding Rotted Dragonbone','Guiding Tundra Dragonbone','Guiding Wasteland Crystal','Guiding Wasteland Dragonbone','Malformed Frenzybone','Mossy Greatbone','Pale Crystal','Prosperous Crystal','Reef Crystal','Rime Crystal','Serene Crystal','Tempered Cragbone','Tundra Icebone','Twilight Crystal','Vivid Crimsonbone','Wasteland Cragbone','Wasteland Crystal','Weathered Cragbone','Woodland Greatbone']:
    MANUAL[n]=(158 if n.startswith('Guiding') else 155,GL)
for n in ['Kulve Taroth Golden Nugget+','Kulve Taroth Golden Scale+','Kulve Taroth Golden Shell+','Kulve Taroth Golden Spiralhorn+','Kulve Taroth Golden Tailshell+','Golden Dragonsphire']:
    MANUAL[n]=(166,'마스터 랭크 맘-타로트 「끝없는 황금시대」 보수 (확률 미확인)')
