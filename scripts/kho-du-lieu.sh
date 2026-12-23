#!/usr/bin/env bash
# Kho dữ liệu đổi mỗi ngày nằm ở nhánh du-lieu, tách khỏi mã ở main: cập nhật số liệu không làm web phải dựng lại.
# Web đang chạy tự lấy file mới từ nhánh này (src/lib/kho-ngay-dong-bo.ts).
#
#   bash scripts/kho-du-lieu.sh lay ban-tin bat-day        chép bản mới nhất từ nhánh du-lieu vào src/data
#   bash scripts/kho-du-lieu.sh day "Lời nhắn" ban-tin …   đẩy src/data/<tên>.json lên nhánh du-lieu nếu có đổi
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
NHANH=du-lieu
lenh=$1; shift

co_nhanh() { git fetch -q --depth=1 origin "$NHANH" 2>/dev/null; }

if [ "$lenh" = lay ]; then
  co_nhanh || { echo "Chưa có nhánh $NHANH, dùng file sẵn có trong main"; exit 0; }
  for ten in "$@"; do
    if git cat-file -e "FETCH_HEAD:$ten.json" 2>/dev/null; then git show "FETCH_HEAD:$ten.json" > "src/data/$ten.json"; fi
  done
  exit 0
fi

nhan=$1; shift
tam=$(mktemp -d)
trap 'git worktree remove --force "$tam/kho" 2>/dev/null || true; rm -rf "$tam"' EXIT
# Hai lịch có thể đẩy cùng lúc: bị từ chối thì lấy lại bản mới nhất rồi ghép lại
for lan in 1 2 3 4 5; do
  git worktree remove --force "$tam/kho" 2>/dev/null || true
  if co_nhanh; then
    git worktree add -q --detach "$tam/kho" FETCH_HEAD
  else
    git worktree add -q --detach "$tam/kho"
    git -C "$tam/kho" checkout -q --orphan "$NHANH-moi-$lan"
    git -C "$tam/kho" rm -rfq .
  fi
  for ten in "$@"; do cp "src/data/$ten.json" "$tam/kho/$ten.json"; git -C "$tam/kho" add "$ten.json"; done
  if git -C "$tam/kho" diff --cached --quiet; then echo "Không có gì đổi"; exit 0; fi
  git -C "$tam/kho" -c user.name=finlo-bot -c user.email=finlo-bot@users.noreply.github.com commit -q -m "$nhan"
  if git -C "$tam/kho" push -q origin "HEAD:refs/heads/$NHANH"; then echo "Đã đẩy: $*"; exit 0; fi
  sleep $((lan * 3))
done
echo "Không đẩy được lên nhánh $NHANH" >&2
exit 1
