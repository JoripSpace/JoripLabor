CREATE INDEX idx_public_posts_order ON posts(board,display_order,id) WHERE deleted_at IS NULL AND approval_status='approved' AND visibility='public';
CREATE INDEX idx_consultation_recent ON form_submissions(form_id,created_at DESC,id,status);
UPDATE site_settings SET setting_value='["dashboard","users","posts","media","settings","modules","audit","forms"]' WHERE setting_key='enabled_modules';
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('info','기본 정보','첫 번째 글의 전화번호, 주소, 상담 시간과 안내가 홈페이지 전체에 표시됩니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,required,options_json,description,placeholder,sort_order,created_at,updated_at) VALUES
 ('info-phone','info','phone','전화번호','text',1,'[]','','02-000-0000',0,unixepoch()*1000,unixepoch()*1000),
 ('info-address','info','address','주소','text',1,'[]','','',1,unixepoch()*1000,unixepoch()*1000),
 ('info-hours','info','hours','상담 시간','text',0,'[]','','',2,unixepoch()*1000,unixepoch()*1000),
 ('info-notice','info','notice','추가 안내','textarea',0,'[]','한 줄에 하나씩 적습니다.','',3,unixepoch()*1000,unixepoch()*1000),
 ('info-business','info','business','사업자 정보','text',0,'[]','','사업자등록번호 000-00-00000',4,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('info','info-1','조립노무사사무소','','<p>조립노무사사무소</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000);
WITH v(slug,field_id,value_text) AS (VALUES
 ('info-1','info-phone','02-000-0000'),
 ('info-1','info-address','서울특별시 영등포구 조립로 8, 3층'),
 ('info-1','info-hours','평일 오전 9시부터 저녁 8시까지'),
 ('info-1','info-notice','근로계약서와 급여명세서가 있으면 가져와 주세요. 없어도 상담할 수 있습니다.'),
 ('info-1','info-business','사업자등록번호 000-00-00000'))
INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) SELECT p.id,v.field_id,v.value_text,unixepoch()*1000 FROM v JOIN posts p ON p.board='info' AND p.slug=v.slug;
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('deadlines','신청 기한','제목과 요약이 표시되고, 일수에 맞춰 막대 길이가 자동으로 정해집니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,required,options_json,description,placeholder,sort_order,created_at,updated_at) VALUES
 ('deadlines-limit','deadlines','limit','기한','text',1,'[]','','3개월',0,unixepoch()*1000,unixepoch()*1000),
 ('deadlines-days','deadlines','days','일수','number',1,'[]','막대 길이를 정합니다. 1년은 365로 적습니다.','90',1,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('deadlines','deadlines-1','퇴직금과 남은 월급 정산','회사는 퇴사한 날부터 14일 안에 모두 지급해야 합니다. 서로 합의하면 미룰 수 있습니다.','<p>회사는 퇴사한 날부터 14일 안에 모두 지급해야 합니다. 서로 합의하면 미룰 수 있습니다.</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('deadlines','deadlines-2','부당해고 구제신청','해고된 날부터 3개월 안에 노동위원회에 신청해야 합니다. 직원이 5명 이상인 곳에 적용됩니다.','<p>해고된 날부터 3개월 안에 노동위원회에 신청해야 합니다. 직원이 5명 이상인 곳에 적용됩니다.</p>',1,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('deadlines','deadlines-3','실업급여','퇴사한 다음 날부터 12개월이 지나면 받을 날이 남아 있어도 끝납니다.','<p>퇴사한 다음 날부터 12개월이 지나면 받을 날이 남아 있어도 끝납니다.</p>',2,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('deadlines','deadlines-4','밀린 임금과 퇴직금 청구','월급은 받기로 한 날마다 따로 3년을 셉니다. 오래된 달부터 차례로 사라집니다.','<p>월급은 받기로 한 날마다 따로 3년을 셉니다. 오래된 달부터 차례로 사라집니다.</p>',3,'published',1,unixepoch()*1000,unixepoch()*1000);
WITH v(slug,field_id,value_text) AS (VALUES
 ('deadlines-1','deadlines-limit','14일'),
 ('deadlines-1','deadlines-days','14'),
 ('deadlines-2','deadlines-limit','3개월'),
 ('deadlines-2','deadlines-days','91'),
 ('deadlines-3','deadlines-limit','12개월'),
 ('deadlines-3','deadlines-days','365'),
 ('deadlines-4','deadlines-limit','3년'),
 ('deadlines-4','deadlines-days','1095'))
INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) SELECT p.id,v.field_id,v.value_text,unixepoch()*1000 FROM v JOIN posts p ON p.board='deadlines' AND p.slug=v.slug;
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('works','맡는 일','구분에 따라 직원 쪽과 사장님 쪽에 나뉘어 표시됩니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,required,options_json,description,placeholder,sort_order,created_at,updated_at) VALUES
 ('works-side','works','side','구분','select',1,'["직원","사장님"]','','',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('works','works-1','밀린 임금과 퇴직금','출퇴근 기록과 통장 내역으로 받을 금액을 계산합니다.','<p>출퇴근 기록과 통장 내역으로 받을 금액을 계산합니다.</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('works','works-2','해고와 징계','해고 통지서를 검토하고 노동위원회에 함께 나갑니다.','<p>해고 통지서를 검토하고 노동위원회에 함께 나갑니다.</p>',1,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('works','works-3','산업재해','치료비와 쉬는 동안의 급여를 신청합니다.','<p>치료비와 쉬는 동안의 급여를 신청합니다.</p>',2,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('works','works-4','근로계약서와 취업규칙','가게의 근무 방식에 맞춰 새로 쓰고 직원에게 설명합니다.','<p>가게의 근무 방식에 맞춰 새로 쓰고 직원에게 설명합니다.</p>',3,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('works','works-5','급여와 4대 보험','매달 급여를 계산하고 명세서를 직원에게 보냅니다.','<p>매달 급여를 계산하고 명세서를 직원에게 보냅니다.</p>',4,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('works','works-6','노동청 조사','출석 요구를 받은 날부터 자료 준비와 답변을 맡습니다.','<p>출석 요구를 받은 날부터 자료 준비와 답변을 맡습니다.</p>',5,'published',1,unixepoch()*1000,unixepoch()*1000);
WITH v(slug,field_id,value_text) AS (VALUES
 ('works-1','works-side','직원'),
 ('works-2','works-side','직원'),
 ('works-3','works-side','직원'),
 ('works-4','works-side','사장님'),
 ('works-5','works-side','사장님'),
 ('works-6','works-side','사장님'))
INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) SELECT p.id,v.field_id,v.value_text,unixepoch()*1000 FROM v JOIN posts p ON p.board='works' AND p.slug=v.slug;
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('shops','업종','대표 이미지와 제목이 표시됩니다. 앞의 3개 글까지 나옵니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('shops','shop-1','공방과 제조업','','<p>공방과 제조업</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('shops','shop-2','음식점과 카페','','<p>음식점과 카페</p>',1,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('shops','shop-3','배송과 온라인 판매','','<p>배송과 온라인 판매</p>',2,'published',1,unixepoch()*1000,unixepoch()*1000);
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('fees','비용','제목은 업무 이름, 요약은 조건, 금액 항목은 오른쪽에 표시됩니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,required,options_json,description,placeholder,sort_order,created_at,updated_at) VALUES
 ('fees-price','fees','price','금액','text',1,'[]','','55,000원',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('fees','fees-1','첫 상담','30분, 전화나 방문','<p>30분, 전화나 방문</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('fees','fees-2','임금과 퇴직금 사건','받은 금액에 따라 성공 보수가 더해집니다','<p>받은 금액에 따라 성공 보수가 더해집니다</p>',1,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('fees','fees-3','부당해고 구제신청','','<p>부당해고 구제신청</p>',2,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('fees','fees-4','매달 급여 관리','직원 5명까지','<p>직원 5명까지</p>',3,'published',1,unixepoch()*1000,unixepoch()*1000);
WITH v(slug,field_id,value_text) AS (VALUES
 ('fees-1','fees-price','55,000원'),
 ('fees-2','fees-price','330,000원부터'),
 ('fees-3','fees-price','1,650,000원부터'),
 ('fees-4','fees-price','월 165,000원'))
INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) SELECT p.id,v.field_id,v.value_text,unixepoch()*1000 FROM v JOIN posts p ON p.board='fees' AND p.slug=v.slug;
INSERT INTO forms(id,slug,title,description,kind,fields_json,consent_text,enabled,created_at,updated_at) VALUES('consultation','consultation','상담 신청','남겨 주신 번호로 원하는 시간에 전화드립니다. 회사 이름은 적지 않으셔도 됩니다.','consultation','[{"key":"name","label":"이름","type":"text","required":true},{"key":"phone","label":"전화번호","type":"tel","required":true},{"key":"side","label":"어느 쪽이신가요","type":"select","required":true,"options":["직원","사장님"]},{"key":"topic","label":"상담할 일","type":"select","required":true,"options":["임금과 퇴직금","해고와 징계","산업재해","근로계약서와 취업규칙","급여와 4대 보험","노동청 조사"]},{"key":"time","label":"통화하기 편한 시간","type":"select","required":true,"options":["오전","오후","퇴근 후"]},{"key":"message","label":"미리 알려 주실 내용","type":"textarea","required":false}]','이름, 전화번호, 문의 내용을 상담 안내에 사용하는 데 동의합니다.',1,unixepoch()*1000,unixepoch()*1000);
