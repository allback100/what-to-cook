#!/bin/bash
# 검사 묶음. bash tests/run_all.sh        → 기본 검사 (약 2분, 글자 대비·알레르기·기한 지난 재료·요리 모드·타이머·저장 포함)
#           bash tests/run_all.sh full   → 전수테스트 (기본 + 모든 버튼·무작위·검색·유통기한·뽑기·태블릿·터치)
# 포트를 나눠 최대 4개씩 동시에 돌린다. 하나라도 실패하면 종료 코드 1
cd "$(dirname "$0")"; P=8800; OUT=$(mktemp -d); JOBS=()
add(){ P=$((P+1)); JOBS+=("PORT=$P $*"); }
add node unit.js; add node integ.js; add node layout.js; add node flat.js; add node scale_sizes.js; add node photo.js; add node icons.js
add node allergy.js; add node expired.js; add node cookmode.js; add node timer.js; add node store.js; add node qa2.js; add node qa3.js
for w in 320,338 360,390 411,412 600,800; do add W=$w node device_matrix.js; done
for x in dark light; do add THEME=$x node contrast.js; done
if [ "$1" = full ]; then
  for x in flow quickadd noti search_syn expiry roulette tablet touch_targets control; do add node $x.js; done
  add ALL=1 node cookmode.js   # 7,357단계 전부
  for i in 0 1 2 3; do add PART=$i/4 node click_all.js; done
  for i in 1 2 3 4; do add SEED=$i node fuzz.js; done
fi
i=0; for j in "${JOBS[@]}"; do i=$((i+1)); printf '%s\0' "s=\$(date +%s); env $j > $OUT/$(printf %02d $i) 2>&1; r=\$?; echo \"  (종료 \$r, \$((\$(date +%s)-s))초) ${j#* }\" >> $OUT/$(printf %02d $i); exit \$r"; done | xargs -0 -P "${NP:-4}" -I{} bash -c '{}'; R=$?
cat $OUT/* | grep -v 'agent-proxy\|^- \|If you need\|Use the Read\|If a host'; rm -r "$OUT"; exit $((R ? 1 : 0))
