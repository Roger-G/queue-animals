const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const col = db.collection('scores_daily');

function getDateKey(inputDate) {
  if (inputDate) return inputDate;
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const date = getDateKey(event.date);

  const bestPlaced = Number(event.bestPlaced || 0);
  const winCount = Number(event.winCount || 0);
  const playCount = Number(event.playCount || 1);
  const province = event.province || '';

  const found = await col.where({ date, openid }).limit(1).get();
  if (found.data.length === 0) {
    await col.add({
      data: {
        date,
        openid,
        bestPlaced,
        winCount,
        playCount,
        province,
        updatedAt: db.serverDate()
      }
    });
    return { ok: true, created: true };
  }

  const old = found.data[0];
  await col.doc(old._id).update({
    data: {
      bestPlaced: Math.max(old.bestPlaced || 0, bestPlaced),
      winCount: (old.winCount || 0) + winCount,
      playCount: (old.playCount || 0) + playCount,
      province,
      updatedAt: db.serverDate()
    }
  });

  return { ok: true, created: false };
};
