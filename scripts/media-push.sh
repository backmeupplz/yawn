#!/bin/bash
# Uploads media/ (git-ignored) to the volume useyawn.com serves /media from. File names carry their hash, so nothing is
# ever overwritten and nothing is deleted: apps still offline may be playing or fetching an older recording.
set -euo pipefail
cd "$(dirname "$0")/.."
chmod 644 media/*
rsync -a --ignore-existing --stats --exclude='.*' media/ "${YAWN_MEDIA:-root@100.119.195.36:/var/lib/docker/volumes/tp-yawn-media/_data/}" | grep -E 'files transferred|total size'
node -e '
const list = JSON.parse(require("fs").readFileSync("catalogue/sessions.json", "utf8"));
Promise.all(list.map(async ({ id, audio }) => {
  const res = await fetch(`https://useyawn.com/media/${audio.file}`, { method: "HEAD" });
  if (!res.ok || Number(res.headers.get("content-length")) !== audio.bytes) throw new Error(`${id}: ${res.status}, ${res.headers.get("content-length")} of ${audio.bytes} bytes`);
})).then(() => console.log(`${list.length} recordings are on the server`), (e) => { console.error(e.message); process.exit(1); });'
