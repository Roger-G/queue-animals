const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const col = db.collection('daily_seed');

function getDateKey() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function hashToSeed(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash +=
      (hash << 1) +
      (hash << 4) +
      (hash << 7) +
      (hash << 8) +
      (hash << 24);
  }
  return Math.abs(hash % 2147483647) || 1;
}

exports.main = async () => {
  const date = getDateKey();
  const found = await col.where({ date }).limit(1).get();
  if (found.data.length > 0) {
    return found.data[0];
  }

  const seed = hashToSeed(date);
  const doc = {
    date,
    seed,
    baseDifficulty: 0.6,
    createdAt: db.serverDate()
  };
  await col.add({ data: doc });
  return doc;
};
