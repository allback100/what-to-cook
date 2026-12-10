#!/bin/bash
# 기본 검사 묶음. 사용: bash tests/run_all.sh  (playwright 필요: npm i playwright)
cd "$(dirname "$0")"
for t in unit integ layout flat scale_sizes device_matrix; do node $t.js 2>&1 | grep -v 'agent-proxy\|^- \|If you need\|Use the Read'; done
