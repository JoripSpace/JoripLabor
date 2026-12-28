-- 원래 문구 그대로인 글과 안내만 다듬는다. 직접 고친 내용은 바꾸지 않는다.
UPDATE posts SET title='기본 상담' WHERE board='fees' AND slug='fees-1' AND title='첫 상담';
UPDATE boards SET description='맨 위 글의 전화번호, 주소, 상담 시간과 안내가 홈페이지 전체에 표시됩니다.' WHERE slug='info' AND description='첫 번째 글의 전화번호, 주소, 상담 시간과 안내가 홈페이지 전체에 표시됩니다.';
